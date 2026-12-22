"use server";

import { randomUUID } from "node:crypto";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { isInfoAuthorized } from "@/lib/infoAuth";
import { updateInfoLinks } from "@/lib/infoLinks";

export interface AddLinkState {
  error?: string;
  title?: string;
  url?: string;
}

async function requireAuth() {
  const authorization = (await headers()).get("authorization");
  if (!isInfoAuthorized(authorization)) throw new Error("Unauthorized");
}

/** Accepts "seznam.cz" as well as a full address; only http(s) gets through. */
function normalizeUrl(input: string): string | null {
  const candidate = /^[a-z][a-z\d+.-]*:\/\//i.test(input) ? input : `https://${input}`;
  try {
    const url = new URL(candidate);
    const web = url.protocol === "https:" || url.protocol === "http:";
    return web && url.hostname.includes(".") && !url.username ? url.href : null;
  } catch {
    return null;
  }
}

export async function addLink(_previous: AddLinkState, form: FormData): Promise<AddLinkState> {
  await requireAuth();

  const title = String(form.get("title") ?? "").trim().slice(0, 100);
  const rawUrl = String(form.get("url") ?? "").trim().slice(0, 2000);
  const url = normalizeUrl(rawUrl);
  if (!url) return { error: "Tohle není platná webová adresa.", title, url: rawUrl };

  const link = {
    id: randomUUID(),
    title: title || new URL(url).hostname.replace(/^www\./, ""),
    url,
  };
  try {
    await updateInfoLinks((links) => [...links, link]);
  } catch (error) {
    console.error("info: saving a link failed", error);
    return { error: "Odkaz se nepodařilo uložit, zkus to znovu.", title, url: rawUrl };
  }
  revalidatePath("/info");
  return {};
}

export async function removeLink(id: string): Promise<void> {
  await requireAuth();
  await updateInfoLinks((links) => links.filter((link) => link.id !== id));
  revalidatePath("/info");
}

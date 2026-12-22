import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { BlobPreconditionFailedError, get, put } from "@vercel/blob";

export interface InfoLink {
  id: string;
  title: string;
  url: string;
}

/** Shown until the list is saved for the first time. */
const DEFAULT_LINKS: InfoLink[] = [
  { id: "seznam", title: "Seznam.cz (test)", url: "https://www.seznam.cz" },
];

const BLOB_PATH = "info/links.json";
const LOCAL_FILE = join(process.cwd(), ".data", "info-links.json");
const MAX_ATTEMPTS = 4;

interface Snapshot {
  links: InfoLink[];
  /** null = nothing saved yet */
  etag: string | null;
}

/** Outside Vercel (local dev) the list lives in a git-ignored file. */
const useLocalFile = () => !process.env.VERCEL;

async function read(): Promise<Snapshot> {
  if (useLocalFile()) {
    try {
      return { links: JSON.parse(await readFile(LOCAL_FILE, "utf8")), etag: "local" };
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
      return { links: DEFAULT_LINKS, etag: null };
    }
  }

  const result = await get(BLOB_PATH, { access: "private", useCache: false });
  if (!result || result.statusCode !== 200) return { links: DEFAULT_LINKS, etag: null };
  return {
    links: (await new Response(result.stream).json()) as InfoLink[],
    etag: result.blob.etag,
  };
}

async function write(links: InfoLink[], etag: string | null): Promise<void> {
  const body = JSON.stringify(links, null, 2);
  if (useLocalFile()) {
    await mkdir(dirname(LOCAL_FILE), { recursive: true });
    await writeFile(LOCAL_FILE, body);
    return;
  }
  await put(BLOB_PATH, body, {
    access: "private",
    contentType: "application/json",
    // only overwrite the version we read, so parallel edits are never lost
    ...(etag ? { allowOverwrite: true, ifMatch: etag } : { allowOverwrite: false }),
  });
}

export async function getInfoLinks(): Promise<InfoLink[]> {
  return (await read()).links;
}

export async function updateInfoLinks(
  change: (links: InfoLink[]) => InfoLink[],
): Promise<void> {
  for (let attempt = 1; ; attempt++) {
    const { links, etag } = await read();
    try {
      return await write(change(links), etag);
    } catch (error) {
      const conflict = error instanceof BlobPreconditionFailedError || etag === null;
      if (!conflict || attempt === MAX_ATTEMPTS) throw error;
    }
  }
}

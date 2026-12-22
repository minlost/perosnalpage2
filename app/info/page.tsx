import type { Metadata } from "next";
import { getInfoLinks } from "@/lib/infoLinks";
import { removeLink } from "./actions";
import AddLinkForm from "./AddLinkForm";

export const metadata: Metadata = {
  title: "Info",
  description: "Soukromé odkazy",
  alternates: { canonical: "/info" },
  robots: { index: false, follow: false },
};

// private and always fresh — never prerender or cache
export const dynamic = "force-dynamic";

export default async function InfoPage() {
  const links = await getInfoLinks();

  return (
    // the body does not scroll (single-screen homepage), so this page does
    <main lang="cs" className="h-dvh overflow-y-auto">
      <div className="mx-auto flex max-w-xl flex-col gap-10 px-6 py-12">
        <h1 className="font-pixel text-3xl">Info</h1>

        <section aria-label="Odkazy">
          {links.length === 0 ? (
            <p className="text-sm text-[var(--color-dim)]">Zatím tu nic není.</p>
          ) : (
            <ul className="border-t">
              {links.map((link) => (
                <li key={link.id} className="flex items-center gap-4 border-b">
                  <a
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-w-0 flex-1 py-3 hover:underline"
                  >
                    <span className="block break-words">{link.title}</span>
                    <span className="block truncate text-xs text-[var(--color-dim)]">
                      {link.url}
                    </span>
                  </a>
                  <form action={removeLink.bind(null, link.id)}>
                    <button
                      type="submit"
                      aria-label={`Smazat ${link.title}`}
                      className="cursor-pointer py-3 text-xs text-[var(--color-dim)] hover:text-[var(--color-ink)]"
                    >
                      smazat
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-label="Přidat odkaz">
          <AddLinkForm />
        </section>
      </div>
    </main>
  );
}

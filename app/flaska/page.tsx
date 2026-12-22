import type { Metadata } from "next";
import BottleGame from "./BottleGame";

const title = "Flaška";
const description = "Zadej jména, roztoč flašku a uvidíš, na koho ukáže.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/flaska" },
  openGraph: { title, description, url: "/flaska", locale: "cs_CZ" },
  twitter: { title, description },
};

export default function BottlePage() {
  return (
    // the body does not scroll (single-screen homepage), so this page does
    <main lang="cs" className="h-dvh overflow-y-auto">
      <BottleGame />
    </main>
  );
}

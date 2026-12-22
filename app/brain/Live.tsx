"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const REFRESH = 3 * 60_000;
/** The sender reports at least every 45 minutes; two missed reports = trouble. */
const SILENT = 100 * 60_000;

function ago(ms: number) {
  const minutes = Math.max(0, Math.round(ms / 60_000));
  if (minutes < 1) return "právě teď";
  if (minutes < 60) return `před ${minutes} min`;
  const hours = Math.round(minutes / 60);
  return hours < 48 ? `před ${hours} h` : `před ${Math.round(hours / 24)} dny`;
}

/** Age of the data; reloads it while the page is being looked at. */
export default function Live({ at, now: rendered }: { at: string; now: number }) {
  const router = useRouter();
  const [now, setNow] = useState(rendered);

  useEffect(() => {
    let loaded = Date.now();
    const tick = () => {
      if (document.hidden) return;
      setNow(Date.now());
      if (Date.now() - loaded >= REFRESH) {
        loaded = Date.now();
        router.refresh();
      }
    };
    tick();
    const timer = setInterval(tick, 20_000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [router]);

  const age = now - Date.parse(at);
  if (age > SILENT) {
    return (
      <p role="status" className="bg-[var(--color-ink)] px-2 py-1 text-sm text-[var(--color-void)]">
        Server se ozval naposledy {ago(age)}. Stav níže už nemusí platit.
      </p>
    );
  }
  return (
    <p role="status" className="text-sm text-[var(--color-dim)]">
      Stav ze serveru, aktualizováno {ago(age)}
    </p>
  );
}

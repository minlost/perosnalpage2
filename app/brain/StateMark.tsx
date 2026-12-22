import type { State } from "@/lib/brain";

export const STATE_LABEL: Record<State, string> = {
  ok: "v pořádku",
  error: "chyba",
  waiting: "čeká",
  off: "vypnuto",
  unknown: "neověřeno",
  none: "",
};

/** Monochrome status: shape and words carry the meaning, never colour. */
export function StateDot({ state }: { state: State }) {
  if (state === "none") return null;
  const shape: Record<Exclude<State, "none">, string> = {
    ok: "bg-[var(--color-ink)]",
    error: "bg-[var(--color-ink)] outline outline-2 outline-offset-2 outline-[var(--color-ink)]",
    waiting: "border-2 border-[var(--color-ink)]!",
    off: "border-2 border-[var(--color-faint)]!",
    unknown: "border-2 border-dashed border-[var(--color-dim)]!",
  };
  return <span aria-hidden className={`inline-block size-2.5 shrink-0 ${shape[state]}`} />;
}

export default function StateMark({ state }: { state: State }) {
  if (state === "none") return null;
  if (state === "error") {
    return (
      <span className="bg-[var(--color-ink)] px-1.5 font-bold text-[var(--color-void)]">
        {STATE_LABEL.error}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-2">
      <StateDot state={state} />
      {STATE_LABEL[state]}
    </span>
  );
}

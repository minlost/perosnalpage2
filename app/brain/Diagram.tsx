"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Brain } from "@/lib/brain";
import StateMark, { STATE_LABEL, StateDot } from "./StateMark";

type Line = { from: string; to: string; d: string };

/** Every node reachable from `start` when edges are followed one way. */
function reach(start: string, edges: [string, string][], forward: boolean) {
  const found = new Set<string>();
  const queue = [start];
  for (let id = queue.pop(); id !== undefined; id = queue.pop()) {
    for (const [a, b] of edges) {
      const [here, next] = forward ? [a, b] : [b, a];
      if (here === id && !found.has(next)) {
        found.add(next);
        queue.push(next);
      }
    }
  }
  return found;
}

// globals.css sets border-color on * outside any cascade layer, hence the "!" here

/** Layers side by side on wide screens, stacked on phones; lines are measured. */
export default function Diagram({
  layers,
  nodes,
  edges,
}: Pick<Brain, "layers" | "nodes" | "edges">) {
  const box = useRef<HTMLDivElement>(null);
  const cards = useRef(new Map<string, HTMLButtonElement>());
  const [lines, setLines] = useState<Line[]>([]);
  const [selected, setSelected] = useState<string | null>(null);

  const measure = useCallback(() => {
    const frame = box.current?.getBoundingClientRect();
    if (!frame) return;
    const sideways = window.matchMedia("(min-width: 1024px)").matches;
    // each source gets its own lane between two columns, so lines stay traceable
    const lane = (id: string) => {
      const layer = nodes.find((node) => node.id === id)?.layer;
      const siblings = nodes.filter(
        (node) => node.layer === layer && edges.some(([from]) => from === node.id),
      );
      return 10 + (siblings.findIndex((node) => node.id === id) * 44) / siblings.length;
    };
    setLines(
      edges.flatMap(([from, to]) => {
        const a = cards.current.get(from)?.getBoundingClientRect();
        const b = cards.current.get(to)?.getBoundingClientRect();
        if (!a || !b) return [];
        const r = Math.round;
        if (sideways) {
          const [x1, y1] = [r(a.right - frame.left), r(a.top + a.height / 2 - frame.top)];
          const [x2, y2] = [r(b.left - frame.left), r(b.top + b.height / 2 - frame.top)];
          const mid = r(x1 + lane(from));
          return [{ from, to, d: `M${x1} ${y1}H${mid}V${y2}H${x2}` }];
        }
        const [x1, y1] = [r(a.left + a.width / 2 - frame.left), r(a.bottom - frame.top)];
        const [x2, y2] = [r(b.left + b.width / 2 - frame.left), r(b.top - frame.top)];
        const mid = y2 - 12;
        return [{ from, to, d: `M${x1} ${y1}V${mid}H${x2}V${y2}` }];
      }),
    );
  }, [edges, nodes]);

  useEffect(() => {
    measure();
    const observer = new ResizeObserver(measure);
    if (box.current) observer.observe(box.current);
    void document.fonts?.ready.then(measure);
    return () => observer.disconnect();
  }, [measure]);

  const active = nodes.find((node) => node.id === selected);
  const path = useMemo(() => {
    if (!active) return null;
    const before = reach(active.id, edges, false);
    const after = reach(active.id, edges, true);
    return {
      nodes: new Set([active.id, ...before, ...after]),
      has: ([a, b]: [string, string]) =>
        ((before.has(a) || a === active.id) && (before.has(b) || b === active.id)) ||
        ((after.has(a) || a === active.id) && (after.has(b) || b === active.id)),
    };
  }, [active, edges]);

  const lit = (line: Line) => path?.has([line.from, line.to]) ?? false;
  const names = (ids: string[]) =>
    ids.map((id) => nodes.find((node) => node.id === id)?.title).join(", ");
  const sources = active ? edges.filter(([, to]) => to === active.id).map(([from]) => from) : [];
  const targets = active ? edges.filter(([from]) => from === active.id).map(([, to]) => to) : [];

  return (
    <div>
      <div ref={box} className="relative">
        <svg aria-hidden className="pointer-events-none absolute inset-0 size-full" fill="none">
          {[...lines]
            .sort((a, b) => Number(lit(a)) - Number(lit(b)))
            .map((line) => (
              <path
                key={`${line.from}>${line.to}`}
                d={line.d}
                shapeRendering="crispEdges"
                stroke={lit(line) ? "var(--color-ink)" : "var(--color-faint)"}
                strokeWidth={lit(line) ? 2 : 1}
                opacity={path && !lit(line) ? 0.35 : 1}
              />
            ))}
        </svg>

        <div className="relative flex flex-col gap-10 lg:flex-row lg:gap-16">
          {layers.map((layer) => (
            <section key={layer.id} aria-label={layer.title} className="flex-1 lg:min-w-0">
              <h3 className="mb-3 text-sm text-[var(--color-dim)]">
                <span className="bg-[var(--color-void)] pr-2">{layer.title}</span>
              </h3>
              <div className="grid grid-cols-2 gap-x-3 gap-y-4 lg:h-[calc(100%-2rem)] lg:grid-cols-1 lg:content-around">
                {nodes
                  .filter((node) => node.layer === layer.id)
                  .map((node) => (
                    <button
                      key={node.id}
                      type="button"
                      ref={(element) => {
                        if (element) cards.current.set(node.id, element);
                        else cards.current.delete(node.id);
                      }}
                      aria-pressed={node.id === selected}
                      onClick={() => setSelected(node.id === selected ? null : node.id)}
                      className={`flex cursor-pointer flex-col gap-1 border bg-[var(--color-void)] p-3 text-left ${
                        path?.nodes.has(node.id) || node.ai
                          ? "border-[var(--color-ink)]!"
                          : "border-[var(--color-faint)]! hover:border-[var(--color-ink)]!"
                      } ${node.id === selected ? "outline outline-2 outline-[var(--color-ink)]" : ""} ${
                        path && !path.nodes.has(node.id) ? "text-[var(--color-faint)]" : ""
                      }`}
                    >
                      <span className="flex items-start justify-between gap-2 text-sm font-bold leading-snug">
                        <span className="min-w-0 break-words">{node.title}</span>
                        <span className="pt-1">
                          <StateDot state={node.state} />
                          <span className="sr-only">{STATE_LABEL[node.state]}</span>
                        </span>
                      </span>
                      {node.sub && (
                        <span
                          className={`text-xs leading-snug ${
                            path && !path.nodes.has(node.id) ? "" : "text-[var(--color-dim)]"
                          }`}
                        >
                          {node.sub}
                        </span>
                      )}
                    </button>
                  ))}
              </div>
            </section>
          ))}
        </div>
      </div>

      <div
        aria-live="polite"
        className={`mt-8 min-h-28 border bg-[var(--color-void)] p-4 text-sm ${
          active
            ? "sticky bottom-0 border-[var(--color-ink)]! lg:static"
            : "border-[var(--color-faint)]!"
        }`}
      >
        {active ? (
          <div className="flex flex-col gap-2">
            <p className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1">
              <strong>{active.title}</strong>
              <span className="flex items-center gap-5">
                <StateMark state={active.state} />
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="cursor-pointer py-1 text-[var(--color-dim)] hover:text-[var(--color-ink)]"
                >
                  zavřít
                </button>
              </span>
            </p>
            {active.text && <p className="max-w-prose leading-relaxed">{active.text}</p>}
            {sources.length > 0 && (
              <p className="text-[var(--color-dim)]">Spouští ho: {names(sources)}</p>
            )}
            {targets.length > 0 && (
              <p className="text-[var(--color-dim)]">Pokračuje do: {names(targets)}</p>
            )}
          </div>
        ) : (
          <p className="text-[var(--color-dim)]">
            Klepni na kterýkoli blok. Zvýrazní se celá cesta, kterou požadavek projde, a tady se
            ukáže, co ten blok dělá.
          </p>
        )}
      </div>
    </div>
  );
}

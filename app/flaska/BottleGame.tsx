"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent, type PointerEvent } from "react";
import Bottle from "./Bottle";
import { MAX_PLAYERS, landingRotation, nearestSeat, seatPlayers } from "./seats";

const STORAGE_KEY = "flaska-players";
const MAX_NAME = 20;

const solidButton =
  "cursor-pointer border border-[var(--color-ink)] bg-[var(--color-ink)] px-6 py-3 font-bold text-[var(--color-void)] disabled:cursor-default disabled:opacity-40";
const quietButton =
  "cursor-pointer px-3 py-3 text-sm text-[var(--color-dim)] hover:text-[var(--color-ink)]";

function loadPlayers(): string[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
    if (!Array.isArray(saved)) return [];
    return saved.filter((name) => typeof name === "string").slice(0, MAX_PLAYERS);
  } catch {
    return [];
  }
}

function savePlayers(players: string[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(players));
  } catch {
    // private mode or full storage: the game works, names just won't be kept
  }
}

export default function BottleGame() {
  const [players, setPlayers] = useState<string[]>([]);
  const [playing, setPlaying] = useState(false);

  useEffect(() => setPlayers(loadPlayers()), []);

  const changePlayers = (next: string[]) => {
    setPlayers(next);
    savePlayers(next);
  };

  return playing ? (
    <Board players={players} onEdit={() => setPlaying(false)} />
  ) : (
    <Setup players={players} onChange={changePlayers} onStart={() => setPlaying(true)} />
  );
}

interface SetupProps {
  players: string[];
  onChange: (players: string[]) => void;
  onStart: () => void;
}

function Setup({ players, onChange, onStart }: SetupProps) {
  const [draft, setDraft] = useState("");
  const [message, setMessage] = useState("");
  const input = useRef<HTMLInputElement>(null);

  /** Adds the typed names; several can be separated by commas. */
  const addDraft = (event: FormEvent) => {
    event.preventDefault();
    const next = [...players];
    const problems: string[] = [];
    for (const part of draft.split(/[,;\n]/)) {
      const name = part.trim().replace(/\s+/g, " ").slice(0, MAX_NAME);
      if (!name) continue;
      if (next.some((other) => other.toLowerCase() === name.toLowerCase())) {
        problems.push(`${name} už hraje, přidej třeba přezdívku.`);
      } else if (next.length >= MAX_PLAYERS) {
        problems.push(`Kolem flašky se vejde nejvýš ${MAX_PLAYERS} hráčů.`);
        break;
      } else {
        next.push(name);
      }
    }
    if (next.length > players.length) onChange(next);
    setMessage(problems.join(" "));
    setDraft("");
    input.current?.focus();
  };

  return (
    <div className="mx-auto flex max-w-md flex-col gap-8 px-6 py-10">
      <div className="flex items-center gap-5">
        <div className="h-20 rotate-12">
          <Bottle />
        </div>
        <div>
          <h1 className="text-3xl font-bold">Flaška</h1>
          <p className="mt-1 text-sm text-[var(--color-dim)]">Kdo dneska hraje?</p>
        </div>
      </div>

      <form onSubmit={addDraft} className="flex flex-col gap-2">
        <label htmlFor="player" className="text-sm text-[var(--color-dim)]">
          Jméno (víc jmen odděl čárkou)
        </label>
        <div className="flex">
          <input
            ref={input}
            id="player"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            autoComplete="off"
            autoCapitalize="words"
            enterKeyHint="done"
            className="min-w-0 flex-1 border border-[var(--color-faint)] bg-transparent px-3 py-3 text-base focus-visible:border-[var(--color-ink)] focus-visible:outline-none"
          />
          <button
            type="submit"
            className="cursor-pointer border border-l-0 border-[var(--color-faint)] px-4 text-sm hover:bg-[var(--color-ink)] hover:text-[var(--color-void)]"
          >
            Přidat
          </button>
        </div>
        <p role="alert" className="text-sm empty:hidden">
          {message}
        </p>
      </form>

      {players.length > 0 && (
        <ul aria-label="Hráči" className="flex flex-wrap gap-2">
          {players.map((name) => (
            <li key={name} className="flex max-w-full items-center border border-[var(--color-faint)]">
              <span className="min-w-0 truncate py-2 pl-3">{name}</span>
              <button
                type="button"
                aria-label={`Odebrat ${name}`}
                onClick={() => {
                  onChange(players.filter((other) => other !== name));
                  setMessage("");
                }}
                className="cursor-pointer px-3 py-2 text-[var(--color-dim)] hover:text-[var(--color-ink)]"
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-col gap-2">
        <button type="button" disabled={players.length < 2} onClick={onStart} className={solidButton}>
          Hrát
        </button>
        {players.length < 2 && (
          <p className="text-center text-sm text-[var(--color-dim)]">Přidej aspoň dva hráče.</p>
        )}
      </div>
    </div>
  );
}

/** Fast start, long slow finish. */
const easeOut = (t: number) => 1 - (1 - t) ** 4;

function Board({ players, onEdit }: { players: string[]; onEdit: () => void }) {
  const seats = useMemo(() => seatPlayers(players.length), [players.length]);
  const [spinning, setSpinning] = useState(false);
  const [pointed, setPointed] = useState<number | null>(null);
  const bottle = useRef<HTMLDivElement>(null);
  const rotation = useRef(0);
  const frame = useRef(0);
  const press = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const spin = (direction: 1 | -1 = 1) => {
    if (spinning) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const target = Math.floor(Math.random() * seats.length);
    const from = rotation.current;
    const turns = calm ? 0 : 5 + Math.floor(Math.random() * 3);
    const to = landingRotation(seats, target, from, direction, turns);
    const duration = calm ? 800 : 4200 + Math.random() * 1200;
    let start: number | undefined;

    const step = (now: number) => {
      start ??= now;
      const t = Math.min(1, (now - start) / duration);
      rotation.current = from + (to - from) * easeOut(t);
      if (bottle.current) bottle.current.style.transform = `rotate(${rotation.current}deg)`;
      setPointed(nearestSeat(seats, rotation.current));
      if (t < 1) {
        frame.current = requestAnimationFrame(step);
      } else {
        rotation.current %= 360;
        setSpinning(false);
      }
    };
    setSpinning(true);
    frame.current = requestAnimationFrame(step);
  };

  /** A swipe spins the bottle the way it was flicked, a tap goes clockwise. */
  const release = (event: PointerEvent<HTMLButtonElement>) => {
    const from = press.current;
    press.current = null;
    if (!from) return;
    const box = event.currentTarget.getBoundingClientRect();
    const cx = box.left + box.width / 2;
    const cy = box.top + box.height / 2;
    const turn = (from.x - cx) * (event.clientY - cy) - (from.y - cy) * (event.clientX - cx);
    const swiped = Math.hypot(event.clientX - from.x, event.clientY - from.y) > 12;
    spin(swiped && turn < 0 ? -1 : 1);
  };

  const winner = !spinning && pointed !== null ? players[pointed] : null;

  return (
    <div className="mx-auto flex min-h-full w-[min(100%,30rem)] flex-col items-center justify-center gap-4 px-3 py-4">
      <h1 className="sr-only">Flaška</h1>
      <div className="relative aspect-[3/4] w-[max(17rem,min(100%,calc((100dvh-13rem)*0.75)))]">
        {players.map((name, i) => {
          const active = pointed === i;
          const look = !active
            ? "border-[var(--color-faint)] bg-[var(--color-void)]"
            : spinning
              ? "border-[var(--color-ink)] bg-[var(--color-void)]"
              : "border-[var(--color-ink)] bg-[var(--color-ink)] font-bold text-[var(--color-void)]";
          return (
            <span
              key={name}
              title={name}
              style={{ left: `${seats[i].x}%`, top: `${seats[i].y}%` }}
              className={`absolute max-w-[26%] -translate-x-1/2 -translate-y-1/2 truncate border px-1.5 py-1 text-[13px] leading-tight ${look}`}
            >
              {name}
            </span>
          );
        })}

        <button
          type="button"
          aria-label="Roztočit flašku"
          aria-disabled={spinning}
          onPointerDown={(event) => {
            press.current = { x: event.clientX, y: event.clientY };
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerUp={release}
          onPointerCancel={() => (press.current = null)}
          // pointer taps are handled above; detail 0 is a keyboard or screen reader click
          onClick={(event) => event.detail === 0 && spin()}
          className="absolute top-1/2 left-1/2 aspect-square w-[42%] -translate-x-1/2 -translate-y-1/2 cursor-grab touch-none select-none"
        >
          <div ref={bottle} className="flex h-full justify-center will-change-transform">
            <Bottle />
          </div>
        </button>
      </div>

      <p aria-live="polite" className="flex h-14 flex-col items-center justify-center text-center">
        {winner ? (
          <>
            <span className="text-xs text-[var(--color-dim)]">Flaška ukázala na</span>
            <span className="text-2xl font-bold">{winner}</span>
          </>
        ) : (
          <span className="text-sm text-[var(--color-dim)]">
            {spinning ? "Točí se…" : "Ťukni na flašku, nebo ji roztoč prstem."}
          </span>
        )}
      </p>

      <div className="flex items-center gap-2">
        <button type="button" disabled={spinning} onClick={() => spin()} className={solidButton}>
          {winner ? "Točit znovu" : "Roztočit"}
        </button>
        <button type="button" onClick={onEdit} className={quietButton}>
          Upravit hráče
        </button>
      </div>
    </div>
  );
}

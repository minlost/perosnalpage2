import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { get, put } from "@vercel/blob";

/**
 * The /brain overview. Everything shown there arrives from the home server via
 * POST /api/brain; nothing about it is kept in this (public) repository.
 */
export const STATES = ["ok", "error", "waiting", "off", "unknown", "none"] as const;
export type State = (typeof STATES)[number];

export interface BrainNode {
  id: string;
  layer: string;
  title: string;
  sub: string;
  text: string;
  state: State;
  ai: boolean;
}
export interface BrainJob {
  title: string;
  text: string;
  when: string;
  where: string;
  ai: boolean;
  state: State;
  last: string;
  next: string;
}
export interface Item {
  title: string;
  text: string;
}
export interface Brain {
  at: string;
  layers: { id: string; title: string }[];
  nodes: BrainNode[];
  edges: [string, string][];
  jobs: BrainJob[];
  steps: Item[];
  skills: Item[];
  safeguards: Item[];
  machine: Item[];
}

export const MAX_BODY = 100_000;

type Raw = Record<string, unknown>;
const text = (value: unknown, max = 400) =>
  typeof value === "string" ? value.trim().slice(0, max) : "";
const list = (value: unknown, max: number) =>
  (Array.isArray(value) ? value : [])
    .filter((item): item is Raw => typeof item === "object" && item !== null)
    .slice(0, max);
const date = (value: unknown) => {
  const time = typeof value === "string" ? Date.parse(value) : NaN;
  return Number.isNaN(time) ? "" : new Date(time).toISOString();
};
const state = (value: unknown): State =>
  STATES.includes(value as State) ? (value as State) : "none";
const items = (value: unknown): Item[] =>
  list(value, 60)
    .map((item) => ({ title: text(item.title, 120), text: text(item.text) }))
    .filter((item) => item.title);

/** Turns untrusted JSON into a Brain; null when it is not a usable snapshot. */
export function parseBrain(input: unknown): Brain | null {
  if (typeof input !== "object" || input === null) return null;
  const raw = input as Raw;
  const at = date(raw.at);

  const layers = list(raw.layers, 8)
    .map((layer) => ({ id: text(layer.id, 40), title: text(layer.title, 60) }))
    .filter((layer) => layer.id);
  const layerIds = new Set(layers.map((layer) => layer.id));

  const seen = new Set<string>();
  const nodes = list(raw.nodes, 80)
    .map((node) => ({
      id: text(node.id, 80),
      layer: text(node.layer, 40),
      title: text(node.title, 80),
      sub: text(node.sub, 120),
      text: text(node.text, 800),
      state: state(node.state),
      ai: node.ai === true,
    }))
    .filter((node) => {
      const valid = node.id && node.title && layerIds.has(node.layer) && !seen.has(node.id);
      if (valid) seen.add(node.id);
      return valid;
    });
  if (!at || nodes.length === 0) return null;

  const edges = (Array.isArray(raw.edges) ? raw.edges : [])
    .slice(0, 300)
    .filter(
      (edge): edge is [string, string] =>
        Array.isArray(edge) && edge.length === 2 && seen.has(edge[0]) && seen.has(edge[1]),
    );

  return {
    at,
    layers,
    nodes,
    edges,
    jobs: list(raw.jobs, 100)
      .map((job) => ({
        title: text(job.title, 120),
        text: text(job.text),
        when: text(job.when, 120),
        where: text(job.where, 60),
        ai: job.ai === true,
        state: state(job.state),
        last: date(job.last),
        next: date(job.next),
      }))
      .filter((job) => job.title),
    steps: items(raw.steps),
    skills: items(raw.skills),
    safeguards: items(raw.safeguards),
    machine: items(raw.machine),
  };
}

const BLOB_PATH = "brain/state.json";
const LOCAL_FILE = join(process.cwd(), ".data", "brain.json");

/** Outside Vercel (local dev) the snapshot lives in a git-ignored file. */
const useLocalFile = () => !process.env.VERCEL;

export async function getBrain(): Promise<Brain | null> {
  if (useLocalFile()) {
    try {
      return parseBrain(JSON.parse(await readFile(LOCAL_FILE, "utf8")));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
      throw error;
    }
  }
  const result = await get(BLOB_PATH, { access: "private", useCache: false });
  if (!result || result.statusCode !== 200) return null;
  return parseBrain(await new Response(result.stream).json());
}

export async function saveBrain(brain: Brain): Promise<void> {
  const body = JSON.stringify(brain);
  if (useLocalFile()) {
    await mkdir(dirname(LOCAL_FILE), { recursive: true });
    await writeFile(LOCAL_FILE, body);
    return;
  }
  await put(BLOB_PATH, body, {
    access: "private",
    contentType: "application/json",
    allowOverwrite: true,
  });
}

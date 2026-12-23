import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { gunzipSync } from "node:zlib";
import summary from "@/data/epa/summary.json";

// Reads the files that scripts/build_epa_dataset.py writes to data/epa. The
// tuples below follow the column order in that script. Definitions and limits
// are in data/epa/README.md.

/** begin, end, result in mg/L, below the reporting limit, flagged for checking */
export type LeadCopperPeriod = [string | null, string, number, boolean, boolean];

/** begin, end, category, violation code, contaminant code, result, unit, federal limit, status, resolved on */
export type HealthViolation = [
  string, string | null, string, string, string, number | null, string | null, string | null,
  "R" | "A" | "D" | "U", string | null,
];

/** name, samples, detections, highest result, highest location average, reporting limit, average above the 2024 limit */
export type PfasRow = [string, number, number, number, number | null, number, boolean | null];

export interface SystemRecord {
  id: string;
  name: string;
  state?: string;
  counties?: string[];
  population: number;
  connections: number;
  source?: string;
  owner?: string;
  /** Systems that EPA lists as selling water to this one. */
  sellers?: [string, string][];
  /** How EPA got the service-area boundary. Missing when EPA maps no boundary. */
  boundary?: "modeled" | "sourced";
  /** EPA's map gives this system far more residents than it serves, so its area is probably too large. */
  overmapped?: true;
  lead?: LeadCopperPeriod[];
  copper?: LeadCopperPeriod[];
  health?: { total: number; open: number; items: HealthViolation[] };
  other?: { total: number; open: number };
  pfas?: { from: string; to: string; rows: PfasRow[] };
}

export const EPA_DATA = summary;

const DIRECTORY = path.join(process.cwd(), "data", "epa");
const SHARDS = 256;
const MAX_CACHED_SHARDS = 32;

async function readGzip<T>(name: string): Promise<T> {
  return JSON.parse(gunzipSync(await readFile(path.join(DIRECTORY, name))).toString("utf8"));
}

/** FNV-1a, 32 bit. The build script has the same function. */
function shardOf(pwsid: string): string {
  let value = 2166136261;
  for (let i = 0; i < pwsid.length; i++) {
    value = Math.imul(value ^ pwsid.charCodeAt(i), 16777619) >>> 0;
  }
  return String(value % SHARDS).padStart(3, "0");
}

const shards = new Map<string, Promise<Record<string, SystemRecord>>>();

export async function findSystem(pwsid: string): Promise<SystemRecord | null> {
  if (!/^[A-Z0-9]{9}$/.test(pwsid)) return null;
  const name = shardOf(pwsid);
  let shard = shards.get(name);
  if (!shard) {
    if (shards.size >= MAX_CACHED_SHARDS) shards.delete(shards.keys().next().value!);
    shard = readGzip<Record<string, SystemRecord>>(`systems/${name}.json.gz`);
    shards.set(name, shard);
    shard.catch(() => shards.delete(name)); // let the next request try again
  }
  const systems = await shard;
  return Object.hasOwn(systems, pwsid) ? systems[pwsid] : null;
}

/** One row per system from directory.json.gz, most people served first. */
export type DirectoryRow = [
  id: string, name: string, state: string | null, counties: string | null, population: number,
  /** Latest lead 90th percentile in mg/L, whether it is below the reporting limit, and a note: 1 may be an entry error, 2 is far above the other periods. */
  lead: number | null, leadBelow: boolean, leadNote: 0 | 1 | 2,
  /** Health-based violations still open. */
  open: number,
  /** Whether any PFAS survey average is above its 2024 limit. Null when there is no average. */
  pfasAbove: boolean | null,
];

let directory: Promise<DirectoryRow[]> | null = null;

export function allSystems(): Promise<DirectoryRow[]> {
  directory ??= readGzip<DirectoryRow[]>("directory.json.gz").catch((error) => {
    directory = null;
    throw error;
  });
  return directory;
}

type ZipMatch = [pwsid: string, residents: number | null, checked?: true];
let zipIndex: Promise<Record<string, ZipMatch[]>> | null = null;

/**
 * Active community water systems for a ZIP code, most likely supplier first: by
 * mapped residents, scaled down for systems marked `overmapped`.
 * `residents` is null when EPA does not map the system there and the match comes
 * from the ZIP codes that systems reported for EPA's UCMR 5 survey, or, when
 * `checked` is true, from the supplier's or state's own published information.
 */
export async function systemsForZip(zip: string): Promise<{ system: SystemRecord; residents: number | null; checked: boolean }[]> {
  zipIndex ??= readGzip<Record<string, ZipMatch[]>>("zips.json.gz").catch((error) => {
    zipIndex = null;
    throw error;
  });
  const index = await zipIndex;
  const pairs = Object.hasOwn(index, zip) ? index[zip] : [];
  const found = await Promise.all(
    pairs.map(async ([pwsid, residents, checked]) => ({ system: await findSystem(pwsid), residents, checked: checked ?? false }))
  );
  return found.filter((item): item is { system: SystemRecord; residents: number | null; checked: boolean } => item.system !== null);
}

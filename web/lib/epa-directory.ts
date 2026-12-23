import "server-only";
import { allSystems, type DirectoryRow, type SystemRecord } from "./epa-dataset";
import { displayName } from "./epa-labels";
import { publicWaterSystem } from "./public-water-systems";
import { STATE_BY_CODE } from "./us-states";

/** EPA calls systems that serve more than 10,000 people "large" in its PFAS survey. */
export const LARGE_SYSTEM = 10_000;
/** State pages list at least this many systems, however small. */
const MIN_LISTED = 25;
export const MAX_MATCHES = 50;

/** Pages with enough of their own data to be worth finding in a search engine. */
export function isListed(system: SystemRecord): boolean {
  return system.population > LARGE_SYSTEM && Boolean(system.lead?.length) && Boolean(system.pfas);
}

export function systemName([id, name]: DirectoryRow): string {
  return publicWaterSystem(id)?.name ?? displayName(name);
}

export function countyLabel(counties: string | null): string {
  if (!counties) return "Not listed";
  const names = counties.split(", ");
  return names.length > 2 ? `${names[0]} and ${names.length - 1} more` : names.join(" and ");
}

export async function stateSummary(code: string) {
  const rows = (await allSystems()).filter((row) => row[2] === code);
  const tested = rows.filter((row) => row[5] !== null && row[7] !== 1);
  const surveyed = rows.filter((row) => row[9] !== null);
  const large = rows.filter((row) => row[4] > LARGE_SYSTEM);
  return {
    total: rows.length,
    large: large.length,
    tested: tested.length,
    surveyed: surveyed.length,
    open: rows.filter((row) => row[8] > 0).length,
    pfasAbove: surveyed.filter((row) => row[9]).length,
    leadAbove: (level: number) => tested.filter((row) => row[5]! > level).length,
    listed: rows.slice(0, Math.max(large.length, MIN_LISTED)), // most people served first
  };
}

const words = (text: string) => text.toUpperCase().replace(/['’.]/g, "").split(/[^A-Z0-9]+/).filter(Boolean);

/** Systems whose name, county, state or ID has a word starting with each search word. */
export async function searchSystems(query: string): Promise<{ total: number; rows: DirectoryRow[] }> {
  const wanted = words(query.slice(0, 80)).slice(0, 8);
  if (!wanted.length || wanted.join("").length < 2) return { total: 0, rows: [] };
  const inName: DirectoryRow[] = [];
  const elsewhere: DirectoryRow[] = [];
  for (const row of await allSystems()) {
    const [id, stored, state, counties] = row;
    const name = [...words(stored), ...words(publicWaterSystem(id)?.name ?? "")];
    const all = [id, ...name, ...words(counties ?? ""), ...(state ? [state, ...words(STATE_BY_CODE.get(state)?.name ?? "")] : [])];
    if (!wanted.every((word) => all.some((part) => part.startsWith(word)))) continue;
    // Better matches first: a whole word of the name, then the rest.
    (name.includes(wanted[0]) || id === wanted[0] ? inName : elsewhere).push(row);
  }
  return { total: inName.length + elsewhere.length, rows: [...inName, ...elsewhere].slice(0, MAX_MATCHES) };
}

import type { HealthViolation, LeadCopperPeriod, SystemRecord } from "./epa-dataset";
import summary from "@/data/epa/summary.json";

// Plain-language labels for the codes in EPA's files.

export const PRIMARY_SOURCE: Record<string, string> = {
  GW: "Groundwater",
  GWP: "Purchased groundwater",
  SW: "Surface water",
  SWP: "Purchased surface water",
  GU: "Groundwater influenced by surface water",
  GUP: "Purchased groundwater influenced by surface water",
};

export const OWNER: Record<string, string> = {
  F: "Federal government",
  L: "Local government",
  M: "Public and private",
  N: "Native American",
  P: "Private",
  S: "State government",
};

const CONTAMINANT_NAMES: Record<string, string> = {
  "1022": "Free copper",
  "1024": "Cyanide",
  "2010": "Lindane",
  "2456": "Haloacetic acids (HAA5)",
  "2920": "Total organic carbon",
  "2946": "Ethylene dibromide",
  "2950": "Total trihalomethanes",
  "2964": "Dichloromethane",
  "4000": "Gross alpha radiation",
  "5200": "Lead and Copper Rule Revisions",
};

export function contaminantLabel(code: string): string {
  return CONTAMINANT_NAMES[code] ?? (summary.contaminantNames as Record<string, string>)[code] ?? `EPA code ${code}`;
}

const CATEGORY: Record<string, string> = {
  MCL: "Above the legal limit",
  MRDL: "Disinfectant above the legal limit",
  TT: "Required treatment step not met",
};

export function violationLabel([, , category, code]: HealthViolation): { type: string; detail: string } {
  return {
    type: CATEGORY[category] ?? category,
    detail: (summary.violationNames as Record<string, string>)[code] ?? `EPA violation code ${code}`,
  };
}

export const VIOLATION_STATUS: Record<HealthViolation[8], string> = {
  R: "Resolved",
  A: "Archived",
  D: "Open, formal enforcement under way",
  U: "Open",
};

export function unitLabel(unit: string): string {
  return unit
    .replace(/\bMG\/L\b/i, "mg/L")
    .replace(/\bUG\/L\b/i, "µg/L")
    .replace(/\bPCI\/L\b/i, "pCi/L");
}

const LOWER = new Set(["and", "at", "for", "in", "of", "on", "the"]);
// Shortened words without a vowel. Other words without one are read as initials.
const SHORTENED = new Set([
  "ST", "MT", "FT", "RD", "DR", "LN", "PK", "MTN", "HTS", "SPGS", "TWP", "CTR", "HWY", "BLVD", "WTR", "LTD", "JCT",
  "PLT", "BLDG", "SCH", "BD", "LK", "MFG", "PT", "RT", "SVC", "WKS",
]);
const UPPER = new Set([
  "ACUED", "AFB", "AWWA", "COA", "CSA", "CSD", "DWID", "EPCOR", "HOA", "II", "III", "IV", "LLC", "LLP", "MCAS",
  "MCI", "MCMA", "MCTI", "MCWA", "MDWCA",
  "MHC", "MHP", "MUA", "MUD", "MWA", "MWC", "NAS", "NE", "NW", "POA", "PSD", "PUD", "PWA", "PWD", "PWS", "PWSD",
  "RV", "RWA", "RWD", "RWS", "SE", "SUD", "SW", "US", "USA", "USAF", "USMC", "UT", "WA", "WC", "WCID", "WD", "WID",
  "WS", "WSA", "WSC", "WSD", "WTP", "WUA",
]);

/** EPA stores most names in capitals, some as "FLINT, CITY OF". Names already in mixed case are left alone. */
export function displayName(stored: string): string {
  if (stored !== stored.toUpperCase()) return stored;
  const name = stored.replace(/^([^,]+?),? ((?:CHARTER )?(?:CITY|TOWN|VILLAGE|BOROUGH|TOWNSHIP|COUNTY) OF)$/, "$2 $1");
  // A period ends a word, so "DEPT." and "ST." read as words and "F.E." stays as initials.
  return name.replace(/[A-Z0-9'&]+/g, (word, offset: number) => {
    if (/^\d+(?:ST|ND|RD|TH)$/.test(word)) return word.toLowerCase();
    if (UPPER.has(word) || /[0-9&]/.test(word) || (!/[AEIOUY]/.test(word) && !SHORTENED.has(word))) return word;
    if (offset > 0 && LOWER.has(word.toLowerCase())) return word.toLowerCase();
    if (/^(?:O'[A-Z]{3,}|MC[A-Z]{3,})$/.test(word)) return word[0] + word[1].toLowerCase() + word[2] + word.slice(3).toLowerCase();
    return word[0] + word.slice(1).toLowerCase();
  });
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October",
  "November", "December"];

export function monthYear(date: string): string {
  return `${MONTHS[Number(date.slice(5, 7)) - 1]} ${date.slice(0, 4)}`;
}

/** "January to June 2026", "All of 2025" or "October 2024". */
export function periodLabel(begin: string | null, end: string | null): string {
  if (!begin || !end) return begin ? `Since ${monthYear(begin)}` : end ? `Through ${monthYear(end)}` : "Dates not listed";
  if (begin.slice(0, 7) === end.slice(0, 7)) return monthYear(begin);
  if (begin.slice(0, 4) !== end.slice(0, 4)) return `${monthYear(begin)} to ${monthYear(end)}`;
  if (begin.slice(5, 7) === "01" && end.slice(5, 7) === "12") return `All of ${end.slice(0, 4)}`;
  return `${MONTHS[Number(begin.slice(5, 7)) - 1]} to ${monthYear(end)}`;
}

/** Lead results arrive in mg/L. Readers and water reports mostly use parts per billion. */
export function ppb(mgPerLitre: number): string {
  return `${Number((mgPerLitre * 1000).toPrecision(3)).toLocaleString("en-US")} ppb`;
}

/**
 * One result above 100 ppb and at least 20 times every other period. It can be real, so pages still
 * show it as above the action level and ask readers to confirm it. The build script has the same rule.
 */
export function isLeadSpike(periods: LeadCopperPeriod[], index = 0): boolean {
  const [, , value, , flagged] = periods[index];
  const others = periods.filter((_, i) => i !== index).map((period) => period[2]);
  return !flagged && others.length > 0 && value > 0.1 && value >= 20 * Math.max(...others);
}

export function placeLabel(system: SystemRecord): string | null {
  const counties = system.counties?.length ? `${system.counties.join(", ")}` : null;
  return [counties, system.state].filter(Boolean).join(", ") || null;
}

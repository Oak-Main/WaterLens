import summary from "@/data/epa/summary.json";
import { CONTAMINANT_BY_CODE } from "./data";
import { PFAS_SURVEY } from "./regulatory-reference";

/** The date the limits, sources and rule status below were last checked against EPA and the eCFR. */
export const REFERENCE_CHECKED = "2026-12-22";

/** 40 CFR 141 subpart O, appendix A: sources and health language for water quality reports. */
export const CCR_LANGUAGE = "https://www.ecfr.gov/current/title-40/part-141/appendix-Appendix%20A%20to%20Subpart%20O%20of%20Part%20141";

const PLUMBING = "Corrosion of household plumbing. It also wears away from natural deposits.";
const NITROGEN = "Fertilizer runoff, leaking septic tanks and sewage. It also wears away from natural deposits.";
const PFAS = "Discharge from factories and chemical plants, some consumer products, certain firefighting activities and exposure at work.";
const BYPRODUCT = "Disinfecting drinking water. It forms when a disinfectant reacts with natural material in the water.";

/** Common sources in drinking water, paraphrased from EPA. Missing where EPA's table has no entry. */
export const COMMON_SOURCES: Record<string, string> = {
  PB90: "Corrosion of household plumbing and of the service lines that connect buildings to water mains. It also wears away from natural deposits.",
  CU90: PLUMBING,
  "1020": "Discharge from steel and pulp mills. It also wears away from natural deposits.",
  "1005": "Natural deposits, runoff from orchards, and runoff from glass and electronics production waste.",
  "1040": NITROGEN,
  "1041": NITROGEN,
  "1010": "Drilling waste and discharge from metal refineries. It also wears away from natural deposits.",
  "1015": "Corrosion of galvanized pipes, discharge from metal refineries, and runoff from waste batteries and paints. It also wears away from natural deposits.",
  "1035": "Discharge from refineries and factories, and runoff from landfills and cropland. It also wears away from natural deposits.",
  PFOA: PFAS, PFOS: PFAS, GENX: PFAS, PFHXS: PFAS, PFNA: PFAS, "6590": PFAS,
  "2950": BYPRODUCT,
  "2456": BYPRODUCT,
  "2990": "Discharge from factories, and leaks from gas storage tanks and landfills.",
  "2984": "Discharge from metal degreasing sites and other factories.",
  "2987": "Discharge from factories and dry cleaners.",
  "2050": "Runoff from herbicide used on row crops.",
  "4006": "Natural deposits.",
  "4010": "Natural deposits.",
  "1925": "Natural deposits, fluoride added to strengthen teeth, and discharge from fertilizer and aluminum factories.",
  "3014": "Human and animal waste.",
};

/** Two page addresses use codes that differ from EPA's. EPA uses 1925 for pH. */
const EPA_CODES: Record<string, string> = { "1925": "1025", "6590": "2801" };

/** The code EPA uses for a contaminant page. */
export function epaCode(pageCode: string): string {
  return EPA_CODES[pageCode] ?? pageCode;
}

const SURVEY_NAME: Record<string, string> = {
  PFOA: "PFOA", PFOS: "PFOS", GENX: "HFPO-DA", PFHXS: "PFHxS", PFNA: "PFNA", "6590": "PFBS",
};

const number = (value: number) => value.toLocaleString("en-US");

export interface NationalFigure {
  value: string;
  text: string;
  source: string;
  href: string;
}

const PAGE_CODES: Record<string, string> = {
  "1025": "1925", "1080": "CR6", "2801": "6590", "2803": "PFHXS", "2804": "PFNA", "2805": "PFOS", "2806": "PFOA",
};

/** The contaminant page for a code in EPA's violation file, if there is one. */
export function contaminantPage(code: string): string | null {
  const page = PAGE_CODES[code] ?? (code in EPA_CODES ? null : code);
  return page && CONTAMINANT_BY_CODE.has(page) ? `/contaminants/${page}` : null;
}

/** One national figure per substance, counted from the EPA files in data/epa. */
export function nationalFigure(code: string): NationalFigure | null {
  const file = { source: "Our count from EPA’s quarterly drinking water file", href: "/methodology#data" };
  if (code === "PB90") {
    const { systems, over10ppb, over15ppb } = summary.leadCopper.PB90;
    return {
      value: number(over15ppb),
      text: `community water systems had a latest lead result above 15 ppb, out of ${number(systems)} with a result since October 2021. Counting from 10 ppb, the level that starts in November 2027, there were ${number(over10ppb)}.`,
      ...file,
    };
  }
  if (code === "CU90") {
    return {
      value: number(summary.leadCopper.CU90.systems),
      text: "community water systems have a copper result above 1.3 mg/L in EPA’s file since October 2021. The file lists only results above that level, so it can’t show how many systems tested below it.",
      ...file,
    };
  }
  const survey = SURVEY_NAME[code];
  if (survey) {
    const row = (summary.pfas as Record<string, { systems: number; detected: number; averaged?: number; aboveLimit?: number }>)[survey];
    return {
      value: number(row.aboveLimit ?? row.detected),
      text: row.aboveLimit != null
        ? `of ${number(row.averaged!)} water systems had an average above the 2024 limit at one or more sampling points in EPA’s 2023–2025 survey. The survey doesn’t show whether a system complies.`
        : `of ${number(row.systems)} water systems had at least one detection in EPA’s 2023–2025 survey.`,
      source: "Our count from EPA’s UCMR 5 results",
      href: PFAS_SURVEY,
    };
  }
  const violations = (summary.violations as Record<string, { systems: number; violations: number }>)[epaCode(code)];
  if (!violations) return null;
  return {
    value: number(violations.systems),
    text: `community water system${violations.systems === 1 ? "" : "s"} had at least one violation of this limit from October 2021 through September 2026, out of ${number(summary.counts.systems)} active systems.`,
    ...file,
  };
}

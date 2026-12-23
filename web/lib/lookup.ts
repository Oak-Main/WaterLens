import "server-only";
import { DISCLAIMER_MEDICAL, DISCLAIMER_PLUMBING, ENGINE_VERSION } from "./constants";
import { EPA_DATA, systemsForZip, type SystemRecord } from "./epa-dataset";
import { displayName } from "./epa-labels";
import { SITE_URL } from "./site";
import type { DwellingType, WaterSystem } from "./types";

export interface ZipCandidate extends WaterSystem {
  /** 2020 residents of the ZIP area inside EPA's mapped service area. Null when EPA does not map the system there. */
  residents_in_zip: number | null;
  /** EPA's files don't link the system to this ZIP code. The supplier's or state's own information does. */
  matched_by_hand: boolean;
  /** "modeled" means EPA estimated the boundary. Null when EPA maps no boundary. */
  boundary: "modeled" | "sourced" | null;
  /** EPA's map gives this system far more residents than it serves, so its area is probably too large. */
  overmapped: boolean;
  record_url: string;
}

export interface ZipLookup {
  query: { address: string; dwelling_type: DwellingType };
  /** The most likely candidate; see `systemsForZip`. A ZIP match does not confirm service. */
  utility: ZipCandidate | null;
  candidates: ZipCandidate[];
  /** EPA's records for `utility`: lead and copper, violations and PFAS survey results. */
  records: SystemRecord | null;
  multi_system_warning: boolean;
  multi_system_count: number | null;
  data_freshness: {
    /** EPA's quarterly snapshot covers records reported to EPA through this date. */
    sdwis_reported_through: string;
    retrieved_at: string;
    violations_from: string;
    generated_at: string;
  };
  sources: { title: string; url: string }[];
  disclaimers: string[];
  meta: {
    engine_version: string;
    resolution: "ZIP_REGISTRY" | "NONE";
    registry_status: "candidates" | "no_candidates" | "unavailable" | "not_queried";
  };
}

export async function runLookup(address: string, dwelling: DwellingType = "UNKNOWN"): Promise<ZipLookup> {
  // Only the ZIP code is used. A street address is never stored or passed on.
  const zip = address.match(/(?:^|[\s,])(\d{5})(?:-\d{4})?\s*$/)?.[1];
  let status: ZipLookup["meta"]["registry_status"] = "not_queried";
  let found: Awaited<ReturnType<typeof systemsForZip>> = [];
  if (zip) {
    try {
      found = await systemsForZip(zip);
      status = found.length ? "candidates" : "no_candidates";
    } catch (error) {
      console.error("EPA dataset could not be read", error);
      status = "unavailable";
    }
  }

  const candidates = found.map(({ system, residents, checked }): ZipCandidate => ({
    pwsid: system.id,
    name: displayName(system.name),
    state: system.state ?? null,
    county: system.counties?.[0] ?? null,
    population_served: system.population,
    pws_type: "Community water system",
    primary_source: system.source ?? null,
    residents_in_zip: residents,
    matched_by_hand: checked,
    boundary: system.boundary ?? null,
    overmapped: system.overmapped ?? false,
    record_url: `${SITE_URL}/pws/${system.id}`,
  }));

  return {
    query: { address: zip ?? "", dwelling_type: dwelling },
    utility: candidates[0] ?? null,
    candidates,
    records: found[0]?.system ?? null,
    multi_system_warning: candidates.length > 1,
    multi_system_count: status === "candidates" || status === "no_candidates" ? candidates.length : null,
    data_freshness: {
      sdwis_reported_through: EPA_DATA.sdwisThrough,
      retrieved_at: EPA_DATA.retrieved,
      violations_from: EPA_DATA.violationsFrom,
      generated_at: new Date().toISOString(),
    },
    sources: EPA_DATA.sources.map(({ title, url }) => ({ title, url })),
    disclaimers: [
      "A ZIP match suggests a supplier and cannot confirm service. Check the name and system ID on the water bill.",
      "A missing record does not mean a contaminant is absent.",
      DISCLAIMER_MEDICAL,
      DISCLAIMER_PLUMBING,
    ],
    meta: {
      engine_version: ENGINE_VERSION,
      resolution: candidates.length ? "ZIP_REGISTRY" : "NONE",
      registry_status: status,
    },
  };
}

import "server-only";
import {
  DISCLAIMER_AFFILIATE,
  DISCLAIMER_MEDICAL,
  DISCLAIMER_PLUMBING,
  ENGINE_VERSION,
  MatchTier,
} from "./constants";
import { fetchZipCandidates } from "./epa-echo";

import type { DwellingType, LookupResult } from "./types";

export async function runLookup(
  address: string,
  dwelling: DwellingType = "UNKNOWN"
): Promise<LookupResult> {
  // Never submit a street address to a third-party geocoder.
  const zip = address.match(/(?:^|[\s,])(\d{5})(?:-\d{4})?\s*$/)?.[1];
  const registry = zip ? await fetchZipCandidates(zip) : null;
  const candidates = registry?.systems ?? [];

  // A registry ZIP association suggests candidates. It cannot confirm service.
  const utility = candidates[0] ?? null;
  const candidateCount = registry?.status === "candidates" || registry?.status === "no_candidates"
    ? candidates.length
    : null;

  return {
    query: {
      address: zip ?? "",
      normalized_address: null,
      dwelling_type: dwelling,
    },
    coordinate: null,
    match: {
      pwsid: utility?.pwsid ?? null,
      tier: utility ? MatchTier.MATCHED : MatchTier.NONE,
      confidence: 0,
      tierLabel: utility ? "ZIP registry candidate" : "Unmatched",
      requiresLabTestWarning: true,
    },
    utility,
    candidates,
    // The public report has no verified samples or complete violation window.
    detected_contaminants: [],
    history: [],
    service_boundary: null,
    active_violations: [],
    recommended_filters: [],
    nitrate_warning: null,
    multi_system_warning: candidates.length > 1,
    multi_system_count: candidateCount,
    data_freshness: { sdwis_fetched_at: null, generated_at: new Date().toISOString() },
    disclaimers: [
      "Verified measurements and violation records are unavailable in this lookup.",
      DISCLAIMER_MEDICAL,
      DISCLAIMER_PLUMBING,
      DISCLAIMER_AFFILIATE,
    ],
    meta: {
      cache_hit: false,
      engine_version: ENGINE_VERSION,
      resolution: utility ? "ZIP_REGISTRY" : "NONE",
      registry_status: registry?.status ?? "not_queried",
    },
  };
}

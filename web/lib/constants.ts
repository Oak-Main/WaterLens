// Policy constants shared across the web app — mirrors the backend (§12–§14).

import { PAID_OFFERS_ENABLED } from "./offers";

export const ENGINE_VERSION = "1.0.0";

export enum MatchTier {
  EXPLICIT = "TIER_1_EXPLICIT",
  MATCHED = "TIER_2_MATCHED",
  MODELED = "TIER_3_MODELED",
  NONE = "NONE",
}

export const TIER_CONFIDENCE: Record<MatchTier, number> = {
  [MatchTier.EXPLICIT]: 1.0,
  [MatchTier.MATCHED]: 0.85,
  [MatchTier.MODELED]: 0.5,
  [MatchTier.NONE]: 0.0,
};

export const TIER_LABEL: Record<MatchTier, string> = {
  [MatchTier.EXPLICIT]: "Explicit Boundary",
  [MatchTier.MATCHED]: "Matched Proxy",
  [MatchTier.MODELED]: "Modeled Radius",
  [MatchTier.NONE]: "Unmatched",
};

export const HEALTH_STANDARDS = ["53", "58", "401"] as const;
export const NON_HEALTH_STANDARDS = ["42", "372"] as const;
export const OBSOLETE_STANDARDS = ["P473"] as const;

export const MIN_RECOMMENDATIONS = 3;
export const MAX_RECOMMENDATIONS = 5;

export const NITRATE_CODES = new Set(["1040", "1041"]);

export const MODEL_RADIUS_KM = 15;

// Disclaimers (§13) --------------------------------------------------------
export const DISCLAIMER_MEDICAL =
  "This tool links to public water records and explains filter claims. It does not assess individual exposure or provide medical advice.";

export const DISCLAIMER_TIER3 =
  "A ZIP code can have several suppliers. Confirm the name on your water bill.";

export const DISCLAIMER_PLUMBING =
  "A system report cannot establish the water quality at your faucet. Ask your supplier about testing, especially if you are concerned about lead in plumbing.";

export const DISCLAIMER_AFFILIATE = PAID_OFFERS_ENABLED
  ? "Some links may earn us a commission. We identify paid links before you follow them."
  : "We earn no commission on these links. A model’s appearance in the registry does not establish its reduction claims.";

export const NITRATE_WARNING =
  "Check for a specific nitrate or nitrite reduction claim. Follow your water supplier’s instructions about drinking water and preparing infant formula.";

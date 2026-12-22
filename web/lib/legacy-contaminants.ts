/**
 * Contaminant addresses the site used before pages moved to EPA analyte codes,
 * mapped to the page that covers the same substance today. The old addresses are
 * the ones recorded in the repository's root sitemap.xml (September 2026).
 *
 * Keys are matched exactly, including case. "pfoa" is an old address and "PFOA" is
 * a live page, so a case-insensitive rule would redirect the live page to itself.
 * That rules out `redirects()` in next.config.mjs, which ignores case.
 */
export const LEGACY_CONTAMINANTS: ReadonlyMap<string, string> = new Map([
  ["lead", "PB90"],
  ["copper", "CU90"],
  ["hexavalent-chromium", "CR6"],
  ["total-chromium", "1020"],
  ["arsenic", "1005"],
  ["nitrate", "1040"],
  ["nitrite", "1041"],
  ["barium", "1010"],
  ["cadmium", "1015"],
  ["mercury-inorganic", "1035"],
  ["pfoa", "PFOA"],
  ["pfos", "PFOS"],
  ["genx-hfpo-da", "GENX"],
  ["pfhxs", "PFHXS"],
  ["pfna", "PFNA"],
  ["pfbs", "6590"],
  ["total-trihalomethanes", "2950"],
  ["haloacetic-acids-haa5", "2456"],
  ["benzene", "2990"],
  ["trichloroethylene", "2984"],
  ["tetrachloroethylene", "2987"],
  ["atrazine", "2050"],
  ["uranium", "4006"],
  ["combined-radium-226-228", "4010"],
  ["fluoride", "1925"],
  ["total-coliform", "3100"],
  ["e-coli", "3014"],
]);

import type { ContaminantDefinition } from "./types";
import { formatUnit, formatValue } from "./format";

export const LEAD_AND_COPPER_RULE = "https://www.epa.gov/dwreginfo/lead-and-copper-rule";

export function usesActionLevel(code: string): boolean {
  return code === "PB90" || code === "CU90";
}

export const CA_CHROMIUM = "https://www.waterboards.ca.gov/drinking_water/certlic/drinkingwater/Chromium6.html";
export const CA_SCHEDULE = "https://www.waterboards.ca.gov/drinking_water/certlic/drinkingwater/SWRCBDDW-21-003_hexavalent_chromium.html";
export const EPA_CHROMIUM = "https://www.epa.gov/sdwa/chromium-drinking-water";
export const EPA_STANDARDS = "https://www.epa.gov/ground-water-and-drinking-water/national-primary-drinking-water-regulations";
export const COLIFORM_RULE = "https://www.epa.gov/dwreginfo/revised-total-coliform-rule-and-total-coliform-rule";

// For community water systems, use the number of connections on Oct 1, 2024.
export const CA_DATES = [
  ["10,000 or more", "October 1, 2026"],
  ["1,000 to 9,999", "October 1, 2027"],
  ["Fewer than 1,000", "October 1, 2028"],
] as const;

// Labels are shared by the glossary, page metadata, summary and detailed record.
// A missing figure, a treatment technique and a numeric zero have different meanings.
export function reference(c: ContaminantDefinition) {
  const unit = formatUnit(c.unit);
  const goal = c.health_goal == null ? "Unavailable" :
    c.health_goal === 0 ? "0" : formatValue(c.health_goal, unit);
  const base = {
    label: "Legal MCL", value: c.mcl == null ? "Not set" : formatValue(c.mcl, unit),
    goalLabel: "Health goal (MCLG)", goal, unit,
    title: "Drinking Water Standards",
    summary: c.health_effects || "Check your supplier’s report for measurements and monitoring dates.",
  };
  switch (c.code) {
    case "2456":
    case "2950": return { ...base, goal: "No group goal",
      summary: "This limit covers a group of disinfection byproducts. Some individual compounds have their own health goals." };
    case "6590": return { ...base, label: "2024 EPA rule", value: "Mixture assessment",
      goalLabel: "Individual health goal", goal: "Not set in this rule",
      summary: "EPA’s 2024 rule includes PFBS in a mixture calculation. Check the rule for the reporting period." };
    case "CR6": return { ...base, title: "California limit and public health goal",
      label: "California MCL", value: "10 µg/L", goalLabel: "California PHG", goal: "0.02 µg/L",
      summary: "California regulates hexavalent chromium separately. The federal limit applies to total chromium." };
    case "1020": return { ...base, label: "Federal MCL", title: "Federal total chromium limit",
      summary: "The federal standard covers total chromium, including chromium-3 and chromium-6." };
    case "3100": return { ...base, title: "Testing and follow-up", label: "Federal rule",
      value: "Treatment technique", goalLabel: "Follow-up", goal: "Check utility findings", unit: "Presence or absence",
      summary: "A positive total coliform result calls for follow-up. One result alone does not establish a federal violation." };
    case "3014": return { ...base, title: "Routine and repeat testing", label: "Federal standard",
      value: "Based on routine and repeat testing", unit: "Presence or absence",
      summary: "E. coli in drinking water can indicate fecal contamination. Follow local advisories right away." };
    case "PB90":
    case "CU90": return { ...base, title: "Action Level", label: "Action level — Lead and Copper Rule",
      value: "Action level (90th percentile)",
      summary: "A utility report cannot tell you the " + c.name.toLowerCase() + " level at your own faucet." };
    default: return c.category === "PFAS" ? { ...base, label: "2024 EPA MCL", title: "EPA’s 2024 PFAS rule",
      summary: "This reference shows the 2024 federal rule. Check the EPA rule and compliance dates for your monitoring period." } : base;
  }
}

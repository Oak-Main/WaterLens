import {
  ContaminantDefinition,
  Filter,
  FilterClaim,
  NsfStandard,
} from "./types";

// -----------------------------------------------------------------------------
// Standalone contaminant and filter references from the backend migrations.
// -----------------------------------------------------------------------------

export const CONTAMINANTS: ContaminantDefinition[] = [
  { code: "PB90", name: "Lead", category: "Metal", mcl: null, health_goal: 0, unit: "ug/L", priority: 1,
    health_effects: "There is no safe level of lead in drinking water. It can slow children’s physical and mental development, and raise the risk of high blood pressure and kidney problems in adults." },
  { code: "CU90", name: "Copper", category: "Metal", mcl: null, health_goal: 1.3, unit: "mg/L", priority: 2,
    health_effects: "Copper is an essential nutrient. Above the action level, it can cause stomach upset within a short time, and liver or kidney damage over many years." },
  { code: "CR6", name: "Hexavalent Chromium", category: "Metal", mcl: null, health_goal: null, unit: "ug/L", priority: 1,
    health_effects: "California sets a separate limit and advisory public health goal for hexavalent chromium." },
  { code: "1020", name: "Total Chromium", category: "Metal", mcl: 100, health_goal: 100, unit: "ug/L", priority: 2,
    health_effects: "This limit covers every form of chromium. Water well above it for many years could cause skin reactions (allergic dermatitis)." },
  { code: "1005", name: "Arsenic", category: "Metal", mcl: 10, health_goal: 0, unit: "ug/L", priority: 1,
    health_effects: "Above the limit for many years, arsenic can cause skin damage and circulation problems, and may raise the risk of cancer." },
  { code: "1040", name: "Nitrate", category: "Inorganic", mcl: 10, health_goal: 10, unit: "mg/L as nitrogen", priority: 1,
    health_effects: "Above the limit, nitrate can make infants under six months seriously ill. Follow local public health instructions." },
  { code: "1041", name: "Nitrite", category: "Inorganic", mcl: 1, health_goal: 1, unit: "mg/L as nitrogen", priority: 1,
    health_effects: "Above the limit, nitrite can make infants under six months seriously ill. Follow local public health instructions." },
  { code: "1010", name: "Barium", category: "Metal", mcl: 2, health_goal: 2, unit: "mg/L", priority: 2,
    health_effects: "Above the limit for many years, barium can raise blood pressure." },
  { code: "1015", name: "Cadmium", category: "Metal", mcl: 0.005, health_goal: 0.005, unit: "mg/L", priority: 2,
    health_effects: "Above the limit for many years, cadmium can cause kidney damage." },
  { code: "1035", name: "Mercury (inorganic)", category: "Metal", mcl: 0.002, health_goal: 0.002, unit: "mg/L", priority: 2,
    health_effects: "Well above the limit for many years, inorganic mercury can cause kidney damage." },
  { code: "PFOA", name: "PFOA", category: "PFAS", mcl: 4, health_goal: 0, unit: "ng/L", priority: 1,
    health_effects: "Above the 2024 limit for many years, PFOA may affect the heart, immune system and liver, raise the risk of some cancers, and affect development during pregnancy and childhood." },
  { code: "PFOS", name: "PFOS", category: "PFAS", mcl: 4, health_goal: 0, unit: "ng/L", priority: 1,
    health_effects: "Above the 2024 limit for many years, PFOS may affect the heart, immune system and liver, raise the risk of some cancers, and affect development during pregnancy and childhood." },
  { code: "GENX", name: "GenX (HFPO-DA)", category: "PFAS", mcl: 10, health_goal: 10, unit: "ng/L", priority: 1,
    health_effects: "Above the 2024 limit for many years, GenX chemicals may affect the immune system, liver and kidneys, and development during pregnancy and childhood. EPA also notes a possible cancer concern." },
  { code: "PFHXS", name: "PFHxS", category: "PFAS", mcl: 10, health_goal: 10, unit: "ng/L", priority: 1,
    health_effects: "Above the 2024 limit for many years, PFHxS may affect the immune system, thyroid and liver, and development during pregnancy and childhood." },
  { code: "PFNA", name: "PFNA", category: "PFAS", mcl: 10, health_goal: 10, unit: "ng/L", priority: 1,
    health_effects: "Above the 2024 limit for many years, PFNA may raise cholesterol, and affect the immune system, liver, and development during pregnancy and childhood." },
  { code: "6590", name: "PFBS", category: "PFAS", mcl: null, health_goal: null, unit: "ng/L", priority: 2,
    health_effects: "Thyroid effects; part of the PFAS mixture hazard-index rule." },
  { code: "2950", name: "Total Trihalomethanes", category: "DBP", mcl: 80, health_goal: null, unit: "ug/L", priority: 2,
    health_effects: "Above the limit for many years, trihalomethanes may affect the liver, kidneys or central nervous system, and may raise the risk of cancer." },
  { code: "2456", name: "Haloacetic Acids (HAA5)", category: "DBP", mcl: 60, health_goal: null, unit: "ug/L", priority: 2,
    health_effects: "Above the limit for many years, haloacetic acids may raise the risk of cancer." },
  { code: "2990", name: "Benzene", category: "VOC", mcl: 5, health_goal: 0, unit: "ug/L", priority: 1,
    health_effects: "Above the limit for many years, benzene can cause anemia or fewer blood platelets, and may raise the risk of cancer." },
  { code: "2984", name: "Trichloroethylene", category: "VOC", mcl: 5, health_goal: 0, unit: "ug/L", priority: 2,
    health_effects: "Above the limit for many years, trichloroethylene can cause liver problems and may raise the risk of cancer." },
  { code: "2987", name: "Tetrachloroethylene", category: "VOC", mcl: 5, health_goal: 0, unit: "ug/L", priority: 2,
    health_effects: "Above the limit for many years, tetrachloroethylene can cause liver problems and may raise the risk of cancer." },
  { code: "2050", name: "Atrazine", category: "Pesticide", mcl: 3, health_goal: 3, unit: "ug/L", priority: 2,
    health_effects: "Well above the limit for many years, atrazine can cause heart and circulation problems or reproductive difficulties." },
  { code: "4006", name: "Uranium", category: "Radionuclide", mcl: 30, health_goal: 0, unit: "ug/L", priority: 2,
    health_effects: "Above the limit for many years, uranium may raise the risk of cancer and kidney damage." },
  { code: "4010", name: "Combined Radium 226/228", category: "Radionuclide", mcl: 5, health_goal: 0, unit: "pCi/L", priority: 2,
    health_effects: "Above the limit for many years, radium may raise the risk of cancer." },
  { code: "1925", name: "Fluoride", category: "Inorganic", mcl: 4, health_goal: 4, unit: "mg/L", priority: 3,
    health_effects: "Above the limit for many years, fluoride can cause bone disease. At 2 mg/L or more, it can stain or pit the teeth of children under nine." },
  { code: "3100", name: "Total Coliform", category: "Microbiological", mcl: null, health_goal: null, unit: "Presence or absence", priority: 1,
    health_effects: "An indicator used to check treatment and distribution. A positive result requires follow-up." },
  { code: "3014", name: "E. coli", category: "Microbiological", mcl: null, health_goal: 0, unit: "Presence or absence", priority: 1,
    health_effects: "E. coli in drinking water points to human or animal waste. Germs in that waste can cause diarrhea, cramps, nausea and headaches, with greater risk for infants, young children and people with weak immune systems." },
];

export const CERTIFICATIONS: Record<NsfStandard, { description: string; is_health: boolean; is_obsolete: boolean }> = {
  "42": { description: "Aesthetic effects: chlorine, taste, odor, particulates. No health-contaminant protection.", is_health: false, is_obsolete: false },
  "53": { description: "Health effects: lead, VOCs, cysts, chromium, and (post-P473) PFAS reduction.", is_health: true, is_obsolete: false },
  "58": { description: "Reverse osmosis: dissolved inorganics, arsenic, hexavalent chromium, and total PFAS.", is_health: true, is_obsolete: false },
  "401": { description: "Emerging/incidental compounds: pharmaceuticals and select trace contaminants.", is_health: true, is_obsolete: false },
  "372": { description: "Lead-free materials (manufacturing content only). Not a water-treatment claim.", is_health: false, is_obsolete: false },
  "P473": { description: "Retired 2022 PFOA/PFOS standard; absorbed into NSF/ANSI 53 and 58.", is_health: false, is_obsolete: true },
};

// affiliate_url stays null: no program is confirmed for this site and the former redirect
// host did not resolve in checks on 2026-11-08. maker_url is the manufacturer's own product page where one was verified (HTTP 200,
// same model, 2026-11-08), otherwise the manufacturer's home page. See lib/offers.ts.
export const FILTERS: Filter[] = [
  { id: 1, brand: "ZeroWater", model: "5-Stage Ready-Pour Pitcher", sku: "ZW-ZD010RP", form_factor: "PITCHER", price_usd: 39.99, capacity_gallons: 25, affiliate_url: null, maker_url: "https://zerowater.com/", active: 1 },
  { id: 2, brand: "Frizzlife", model: "M800 Under-Sink Reverse Osmosis", sku: "FZ-M800", form_factor: "UNDERSINK_RO", price_usd: 399, capacity_gallons: 1100, affiliate_url: null, maker_url: "https://www.frizzlife.com/products/m800", active: 1 },
  { id: 3, brand: "AquaTru", model: "Classic Countertop RO", sku: "AT-CLASSIC", form_factor: "COUNTERTOP_RO", price_usd: 449, capacity_gallons: 600, affiliate_url: null, maker_url: "https://aquatru.com/products/countertop-reverse-osmosis-water-purifier", active: 1 },
  { id: 4, brand: "Clearly Filtered", model: "Affinity Filtered Water Pitcher", sku: "CF-AFFINITY", form_factor: "PITCHER", price_usd: 90, capacity_gallons: 100, affiliate_url: null, maker_url: "https://clearlyfiltered.com/", active: 1 },
  { id: 5, brand: "Brita", model: "Standard Everyday Pitcher (OB03)", sku: "BR-OB03", form_factor: "PITCHER", price_usd: 29.99, capacity_gallons: 40, affiliate_url: null, maker_url: "https://www.brita.com/", active: 1 },
  { id: 6, brand: "Brita", model: "Elite Pitcher (OB06)", sku: "BR-OB06", form_factor: "PITCHER", price_usd: 39.99, capacity_gallons: 120, affiliate_url: null, maker_url: "https://www.brita.com/", active: 1 },
  { id: 7, brand: "Pureline", model: "Universal Replacement Cartridge", sku: "PL-UNIV01", form_factor: "REFRIGERATOR", price_usd: 19.99, capacity_gallons: 200, affiliate_url: null, maker_url: "https://purelinefilters.com/", active: 1 },
  { id: 8, brand: "Waterdrop", model: "G3P800 Under-Sink RO", sku: "WD-G3P800", form_factor: "UNDERSINK_RO", price_usd: 549, capacity_gallons: 1000, affiliate_url: null, maker_url: "https://www.waterdropfilter.com/", active: 1 },
  { id: 9, brand: "LifeStraw", model: "Home Water Filter Pitcher", sku: "LS-HOME7", form_factor: "PITCHER", price_usd: 59.99, capacity_gallons: 40, affiliate_url: null, maker_url: "https://lifestraw.com/", active: 1 },
  { id: 10, brand: "Epic Water", model: "Pure Filter Pitcher", sku: "EP-PURE10", form_factor: "PITCHER", price_usd: 69.95, capacity_gallons: 150, affiliate_url: null, maker_url: "https://www.epicwaterfilters.com/", active: 1 },
  { id: 11, brand: "SpringWell", model: "CF1 Whole House Filter", sku: "SW-CF1", form_factor: "WHOLE_HOUSE", price_usd: 1000, capacity_gallons: 1000000, affiliate_url: null, maker_url: "https://www.springwellwater.com/", active: 1 },
];

// Historical mappings are pending review. A standard or a seller's test alone
// cannot establish a current reduction claim for a specific system and cartridge.
const c = (filter_id: number, standard: NsfStandard, contaminant_code: string, certifier = "NSF"): FilterClaim =>
  ({ filter_id, standard, contaminant_code, certifier, verified: 0 });

// Inventory only. A legacy row does not establish a model and cartridge certification.
export const FILTER_CLAIMS: FilterClaim[] = [
  // 1 ZeroWater
  c(1, "42", "2950"), c(1, "53", "PB90"), c(1, "53", "CR6"), c(1, "53", "1020"),
  c(1, "53", "PFOA", "IAPMO"), c(1, "53", "PFOS", "IAPMO"), c(1, "53", "1035"),
  // 2 Frizzlife M800 RO
  c(2, "58", "PB90"), c(2, "58", "CR6"), c(2, "58", "1020"), c(2, "58", "1005"),
  c(2, "58", "PFOA"), c(2, "58", "PFOS"), c(2, "58", "GENX"), c(2, "58", "PFHXS"),
  c(2, "58", "PFNA"), c(2, "58", "1040"), c(2, "58", "4006"), c(2, "58", "4010"),
  c(2, "58", "1925"), c(2, "58", "1041"), c(2, "58", "1010"), c(2, "58", "1015"),
  c(2, "58", "1035"), c(2, "58", "6590"),
  // 3 AquaTru
  c(3, "42", "2950"), c(3, "53", "PB90"), c(3, "53", "CR6"), c(3, "58", "1005"),
  c(3, "58", "PFOA"), c(3, "58", "PFOS"), c(3, "58", "1040"), c(3, "58", "1925"),
  c(3, "401", "2984"), c(3, "53", "2950"), c(3, "58", "1041"), c(3, "58", "1015"),
  c(3, "58", "1035"),
  // 4 Clearly Filtered
  c(4, "53", "PB90", "WQA"), c(4, "53", "CR6", "WQA"), c(4, "53", "1020", "WQA"),
  c(4, "58", "PFOA", "WQA"), c(4, "58", "PFOS", "WQA"), c(4, "58", "1005", "WQA"),
  c(4, "58", "1925", "WQA"), c(4, "401", "2984", "WQA"), c(4, "401", "2050", "WQA"),
  // 5 Brita Standard — NSF 42 only
  c(5, "42", "2950"),
  // 6 Brita Elite
  c(6, "42", "2950"), c(6, "53", "PB90"), c(6, "53", "2990"), c(6, "53", "CU90"),
  c(6, "53", "1015"), c(6, "53", "1035"),
  // 7 Pureline — 42 + 372 only (deceptive archetype)
  c(7, "42", "2950"), c(7, "372", "PB90"),
  // 8 Waterdrop G3P800 RO
  c(8, "58", "PB90"), c(8, "58", "CR6"), c(8, "58", "1005"), c(8, "58", "PFOA"),
  c(8, "58", "PFOS"), c(8, "58", "GENX"), c(8, "58", "1040"), c(8, "58", "4006"),
  c(8, "58", "1925"), c(8, "53", "2950"), c(8, "401", "2984"), c(8, "58", "1041"),
  c(8, "58", "1010"), c(8, "58", "1015"), c(8, "58", "1035"), c(8, "58", "6590"),
  // 9 LifeStraw
  c(9, "53", "PB90"), c(9, "53", "PFOA", "IAPMO"), c(9, "53", "PFOS", "IAPMO"),
  c(9, "401", "2050"),
  // 10 Epic Pure
  c(10, "53", "PB90", "WQA"), c(10, "53", "CR6", "WQA"), c(10, "53", "1020", "WQA"),
  c(10, "401", "2984", "WQA"), c(10, "401", "2987", "WQA"),
  // 11 SpringWell CF1 — NSF 42 only
  c(11, "42", "2950"),
];

// --- Demo systems (§16 marquee municipalities) ------------------------------

// Lookups -------------------------------------------------------------------
export const CONTAMINANT_BY_CODE = new Map(CONTAMINANTS.map((x) => [x.code, x]));
export const FILTER_BY_ID = new Map(FILTERS.map((f) => [f.id, f]));

export function contaminantName(code: string): string {
  return CONTAMINANT_BY_CODE.get(code)?.name ?? code;
}

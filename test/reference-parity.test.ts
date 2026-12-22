import { describe, expect, it } from "vitest";
import m0001 from "../migrations/0001_schema.sql?raw";
import m0002 from "../migrations/0002_reference_data.sql?raw";
import m0003 from "../migrations/0003_enrichment.sql?raw";
import m0004 from "../migrations/0004_unresolved_affiliate_urls.sql?raw";
import m0005 from "../migrations/0005_match_verified_reference_data.sql?raw";
import { CONTAMINANTS, FILTER_CLAIMS } from "../web/lib/data";

// The website and this backend keep separate copies of the reference data. The website's copy is
// checked against EPA and state sources, so the migrated database must agree with it.
function migratedDb(): any {
  const node = globalThis as unknown as { process: { getBuiltinModule(name: string): any } };
  const { DatabaseSync } = node.process.getBuiltinModule("node:sqlite");
  const db = new DatabaseSync(":memory:");
  for (const sql of [m0001, m0002, m0003, m0004, m0005]) db.exec(sql);
  return db;
}

describe("backend reference data matches the website", () => {
  const db = migratedDb();

  it("uses the same limits and goals", () => {
    const backend = db.prepare("SELECT code, mcl, health_goal FROM contaminants ORDER BY code").all()
      .map((row: object) => ({ ...row }));
    const website = CONTAMINANTS
      .map(({ code, mcl, health_goal }) => ({ code, mcl, health_goal }))
      .sort((a, b) => (a.code < b.code ? -1 : 1));
    expect(backend).toEqual(website);
  });

  it("marks no filter claim as verified that the website has not verified", () => {
    const verified = db.prepare("SELECT filter_id, standard, contaminant_code FROM filter_claims WHERE verified = 1").all();
    expect(verified).toHaveLength(FILTER_CLAIMS.filter((claim) => claim.verified).length);
  });
});

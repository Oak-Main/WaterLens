-- =============================================================================
-- Forward migration: bring limits, goals and filter claims in line with the
-- website (web/lib/data.ts), which was checked against EPA and California
-- sources on 2026-12-22. test/reference-parity.test.ts keeps the two in step.
--
-- 0002 and 0003 are not edited: migrations already applied anywhere must stay
-- as they were.
-- =============================================================================

-- Lead and copper have action levels, which are not Maximum Contaminant Levels.
-- https://www.epa.gov/ground-water-and-drinking-water/national-primary-drinking-water-regulations
UPDATE contaminants SET mcl = NULL,
       description = 'Action level 15 ug/L at the 90th percentile, 10 ug/L from November 1, 2027; MCLG is zero.'
 WHERE code = 'PB90';
UPDATE contaminants SET mcl = NULL WHERE code = 'CU90';

-- There is no federal limit or goal for hexavalent chromium on its own. The values
-- in 0002 are California's.
UPDATE contaminants SET mcl = NULL, health_goal = NULL,
       description = 'No separate federal limit; covered by the total chromium MCL. California MCL 10 ug/L, public health goal 0.02 ug/L.'
 WHERE code = 'CR6';

-- EPA sets goals for individual trihalomethanes and haloacetic acids, not for the
-- two groups, and has no individual limit or goal for PFBS.
UPDATE contaminants SET health_goal = NULL WHERE code IN ('2950', '2456', '6590');

-- The coliform rules turn on whether bacteria are present, not on a concentration.
UPDATE contaminants SET mcl = NULL, health_goal = NULL,
       description = 'Indicator of possible contamination. A positive sample leads to follow-up testing or an assessment.'
 WHERE code = '3100';
UPDATE contaminants SET mcl = NULL WHERE code = '3014';

-- No claim here has been matched to a current certification listing for the exact
-- model and cartridge. Set verified = 1 only with that listing in hand.
UPDATE filter_claims SET verified = 0;

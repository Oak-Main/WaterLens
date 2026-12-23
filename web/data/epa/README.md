# EPA drinking water files

These files hold the EPA records shown on `/results`, `/pws/[pwsid]` and in `/api/lookup`.
`scripts/build_epa_dataset.py` writes all of them except this one. Don't edit them by hand.

| File | Contents |
| --- | --- |
| `summary.json` | Dates, national counts, code names, and the URL, size and SHA-256 of each download |
| `zips.json.gz` | `{zip: [[system ID, residents], …]}`, most likely supplier first |
| `directory.json.gz` | One short row per system, most people served first, for search and the state pages |
| `systems/000…255.json.gz` | One record per active community water system, split by a hash of the ID |

`lib/epa-dataset.ts` reads the files and documents each column.

## Sources

| Source | Used for |
| --- | --- |
| [EPA SDWIS quarterly download](https://echo.epa.gov/tools/data-downloads/sdwa-download-summary) | System names, violations, lead and copper |
| [EPA UCMR 5](https://www.epa.gov/dwucmr/fifth-unregulated-contaminant-monitoring-rule) | PFAS and lithium survey, and the ZIP codes systems reported |
| [EPA service areas, version 3](https://www.epa.gov/ground-water-and-drinking-water/public-water-system-service-areas) | Which systems cover each census block |
| [Census 2020 ZCTA to block file](https://www.census.gov/geographies/reference-files/time-series/geo/relationship-files.2020.html) | Which ZIP area each block is in |
| [Census 2020 ZCTA gazetteer](https://www.census.gov/geographies/reference-files/time-series/geo/gazetteer-files.2020.html) | Distances that rule out misreported ZIP codes |

## Rules the pages rely on

- **Systems:** active community water systems only. Contact names, emails, phone numbers and addresses are never copied.
- **ZIP matches:** residents are 2020 census counts for blocks inside a system's service area. `null` means EPA maps no
  area there and the match comes from UCMR 5. ZIP areas only approximate postal ZIP codes, and EPA modeled some
  boundaries, so a match can't confirm service.
- **Oversized areas:** a system is marked `overmapped` when EPA's map gives it more than twice the residents it serves
  in one ZIP area, or more than five times in all. For ranking only, its residents are scaled down to the population it
  serves. Example: the map draws Kay Co RWD #3 (1,000 people) over most of Ponca City, OK.
- **Unmapped systems:** systems that reported a ZIP code for UCMR 5 but aren't mapped there have `null` residents. They
  follow the mapped systems, or come right after the first match where an oversized area tops the map.
- **Misreported ZIP codes:** some UCMR 5 lists hold customers' mailing addresses (a Hawaii system reported Manhattan).
  A report counts only within 30 km of a ZIP area where the system is mapped, or 125 km in its own state where EPA
  maps nothing in the ZIP code. There, a mapped ZIP code with the same first three digits also
  counts. A PO box ZIP code uses the location of the closest number, and a system with no mapped
  area must be in the right state.
- **ZIP codes checked by hand:** `CHECKED_ZIPS` in the build script fixes four ZIP codes those rules get wrong, with a
  source for each. A third item, `true`, marks a system that didn't report the ZIP code to EPA. The build stops if EPA
  starts mapping one of these ZIP codes or a system closes, so recheck the entry then.
- **Lead and copper:** 90th percentiles in mg/L for periods ending in the last five years, up to eight. If a period has
  several results, the highest is kept. Dates are monitoring periods, not sample dates.
- **Copper gap:** every copper result in the window is above 1.3 mg/L. A missing result is not a finding.
- **Flags:** lead above 0.5 mg/L and copper above 13 mg/L are marked as possible entry errors, and still shown.
- **Lead spikes:** a result above 0.1 mg/L that is at least 20 times every other period listed. It still counts as above
  the action level, and pages ask readers to confirm it with the supplier.
- **Search engines:** systems serving more than 10,000 people that have lead and PFAS results are indexed. All other
  system pages are `noindex`. State pages are indexed.
- **Violations:** health-based violations that began in the window, plus older ones still open. The newest 25 are listed;
  the totals count all of them. EPA defines the statuses on the SDWIS page above.
- **PFAS:** ng/L; lithium is in µg/L. Results below the reporting level count as zero in an average, as EPA does.
  Averages are compared with the 2024 limits after rounding half up to the limit's significant digits.
  The counts in `summary.json` match Table 4 of EPA's July 2026 data summary (EPA 815-S-26-007) for all five PFAS.
  Survey results are not compliance findings.

## Refresh

EPA replaces the SDWIS download each quarter. From `web`, with Python 3.12:

```
python -I scripts/build_epa_dataset.py --src <empty folder> --download
```

Then:

1. Compare the printed counts with the previous `summary.json`. Look into any large change before you commit it.
2. Check that no copper result at or below 1.3 mg/L has appeared. If one has, change the copper wording.
3. After November 1, 2027, update the lead action level in `lib/regulatory-reference.ts`.
4. Run `npm run build` and `npm run test:lookup-route`.

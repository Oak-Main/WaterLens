"""Build the water-system dataset in data/epa from EPA and Census bulk files.

The site reads this dataset instead of calling EPA ECHO on every visit: ECHO
limits automated requests, and the live ZIP lookup was returning no results.
Standard library only.

  python3 scripts/build_epa_dataset.py --src DIR --download   # about 2 GB
  python3 scripts/build_epa_dataset.py --src DIR              # reuse DIR
  python3 scripts/build_epa_dataset.py --directory-only       # rebuild only the directory file

Facility contacts, emails, phone numbers and mailing addresses in EPA's files
are never copied. See data/epa/README.md for definitions and limits.
"""
import argparse
import bisect
import collections
from concurrent.futures import ProcessPoolExecutor
import csv
import datetime as dt
from decimal import Decimal, ROUND_HALF_UP
import gzip
import hashlib
import io
import json
import math
from pathlib import Path
import shutil
import urllib.parse
import urllib.request
import zipfile

SHARDS = 256
YEARS = 5                 # violation window, in years
LCR_PERIODS = 8           # lead or copper periods kept per system
MAX_VIOLATIONS = 25       # health-based violations listed per system
LEAD_REVIEW = 0.5         # mg/L; results above this are flagged for checking
LEAD_SPIKE = (0.1, 20)     # mg/L, and times the next highest period; lib/epa-labels.ts has the same rule
OVERMAPPED_ZIP = 2         # mapped residents in one ZIP area, as a multiple of the people a system serves
OVERMAPPED_TOTAL = 5       # the same, for all its ZIP areas together
REPORT_KM = 30             # how far a self-reported ZIP area may be from the system's mapped ZIP areas
REPORT_KM_ONLY = 125       # the same, in the system's state, where EPA maps no system in the ZIP code
COPPER_REVIEW = 13.0      # mg/L; ten times the action level

# ZIP codes with no mapped system that the rules above get wrong, checked by hand. They replace the reported match.
CHECKED_ZIPS = {
    # Norwood, MN is part of Norwood Young America: https://www.cityofnya.com/document-center/page/drinking-water-reports
    "55554": ["MN1100019"],
    # Raleigh, ND is in Grant County: https://swwater.com/wp-content/uploads/ND-Rural-&-Regional-Water-System-Guide.pdf
    "58564": ["ND4501434"],
    # Diaz, AR has its own system, which buys Newport's water: https://health.arkansas.gov/Eng/WS.aspx?ID=269
    "72043": ["AR0000269", "AR0000264"],
    # Hoolehua, HI: https://dhhl.hawaii.gov/po/molokai/hoolehua-water-system-improvements-project/
    "96729": ["HI0000230"],
}

SAB_LAYER = "https://services.arcgis.com/cJ9YHowT8TU7DUyn/arcgis/rest/services/Water_System_Boundaries/FeatureServer/0"
SOURCES = {
    "sdwa": ("sdwa.zip", "https://echo.epa.gov/files/echodownloads/SDWA_latest_downloads.zip",
             "EPA SDWIS Federal, quarterly download"),
    "ucmr5": ("ucmr5.zip", "https://www.epa.gov/system/files/other-files/2023-08/ucmr5-occurrence-data.zip",
              "EPA UCMR 5 occurrence data"),
    "blocks": ("blocks.csv", "https://media.githubusercontent.com/media/USEPA/ORD_SAB_Model/HEAD/Version_History/3_0/Census_Tables/Blocks_V_3_0.csv",
               "EPA community water system service areas, census block table 3.0"),
    "zcta": ("zcta_block.txt", "https://www2.census.gov/geo/docs/maps-data/data/rel2020/zcta520/tab20_zcta520_tabblock20_natl.txt",
             "Census Bureau 2020 ZCTA to block relationship file"),
    "points": ("zcta_points.zip", "https://www2.census.gov/geo/docs/maps-data/data/gazetteer/2020_Gazetteer/2020_Gaz_zcta_national.zip",
               "Census Bureau 2020 ZCTA gazetteer"),
    "boundary": ("boundary.json", SAB_LAYER, "EPA community water system service areas, boundary source labels"),
}
# EPA's April 2024 PFAS limits in ng/L (40 CFR 141.61(c)(2)) and the significant digits EPA compares at.
PFAS_LIMITS = {"PFOA": (4.0, 2), "PFOS": (4.0, 2), "PFHxS": (10.0, 1), "PFNA": (10.0, 1), "HFPO-DA": (10.0, 1)}
ALWAYS_LISTED = ["PFOA", "PFOS", "PFHxS", "PFNA", "HFPO-DA", "PFBS"]
STATUS = {"Resolved": "R", "Archived": "A", "Addressed": "D", "Unaddressed": "U"}


def shard_of(pwsid):
    """FNV-1a, 32 bit. lib/epa-dataset.ts has the same function."""
    value = 2166136261
    for char in pwsid:
        value = ((value ^ ord(char)) * 16777619) & 0xFFFFFFFF
    return value % SHARDS


def iso(text):
    parts = text.split("/")
    return f"{parts[2]}-{parts[0]:0>2}-{parts[1]:0>2}" if len(parts) == 3 else None


def number(text):
    try:
        value = float(text)
    except ValueError:
        return None
    return value if math.isfinite(value) else None


def round_sig(value, digits):
    """Round half up. This reproduces the counts in table 4 of EPA's July 2026 UCMR 5 summary."""
    exact = Decimal(repr(round(value, 6)))
    return float(exact.quantize(Decimal(1).scaleb(exact.adjusted() - digits + 1), ROUND_HALF_UP)) if exact else 0.0


def sha256(path):
    digest = hashlib.sha256()
    with open(path, "rb") as handle:
        for block in iter(lambda: handle.read(1 << 20), b""):
            digest.update(block)
    return digest.hexdigest()


def download(src):
    for key, (name, url, _) in SOURCES.items():
        target = src / name
        if target.exists():
            continue
        print("downloading", url, flush=True)
        if key == "boundary":
            rows, offset = [], 0
            while True:
                query = urllib.parse.urlencode({
                    "where": "1=1", "outFields": "PWSID,Symbology_Field", "returnGeometry": "false",
                    "orderByFields": "OBJECTID", "resultOffset": offset, "resultRecordCount": 2000, "f": "json"})
                with urllib.request.urlopen(url + "/query?" + query, timeout=120) as response:
                    page = [f["attributes"] for f in json.load(response)["features"]]
                rows += page
                offset += len(page)
                if len(page) < 2000:
                    break
            target.write_text(json.dumps(rows), encoding="utf-8")
        else:
            part = target.with_suffix(".part")
            with urllib.request.urlopen(url, timeout=120) as response, open(part, "wb") as handle:
                shutil.copyfileobj(response, handle, 1 << 20)
            part.replace(target)


def zip_rows(archive, name):
    return csv.DictReader(io.TextIOWrapper(archive.open(name), encoding="utf-8", errors="replace"))


def read_systems(archive):
    systems, quarter = {}, None
    for row in zip_rows(archive, "SDWA_PUB_WATER_SYSTEMS.csv"):
        quarter = quarter or row["SUBMISSIONYEARQUARTER"]
        if row["PWS_ACTIVITY_CODE"] != "A" or row["PWS_TYPE_CODE"] != "CWS":
            continue
        systems[row["PWSID"]] = {
            "id": row["PWSID"], "name": " ".join(row["PWS_NAME"].split()),
            "population": int(row["POPULATION_SERVED_COUNT"] or 0),
            "connections": int(row["SERVICE_CONNECTIONS_COUNT"] or 0),
            "source": row["PRIMARY_SOURCE_CODE"], "owner": row["OWNER_TYPE_CODE"]}
    counties, states = collections.defaultdict(set), collections.defaultdict(set)
    for row in zip_rows(archive, "SDWA_GEOGRAPHIC_AREAS.csv"):
        if row["PWSID"] in systems:
            if row["COUNTY_SERVED"]:
                counties[row["PWSID"]].add(row["COUNTY_SERVED"].strip())
            if row["STATE_SERVED"]:
                states[row["PWSID"]].add(row["STATE_SERVED"].strip())
    sellers = collections.defaultdict(dict)
    for row in zip_rows(archive, "SDWA_FACILITIES.csv"):
        if row["PWSID"] in systems and row["SELLER_PWSID"] and row["FACILITY_ACTIVITY_CODE"] == "A" \
                and row["SELLER_PWSID"] != row["PWSID"]:
            sellers[row["PWSID"]][row["SELLER_PWSID"]] = " ".join(row["SELLER_PWS_NAME"].split())
    for pwsid, system in systems.items():
        served = states.get(pwsid, set())
        system["state"] = served.pop() if len(served) == 1 else \
            (pwsid[:2] if pwsid[:2].isalpha() and pwsid[:2] != "NN" else None)
        system["counties"] = sorted(counties.get(pwsid, ()))[:4]
        system["sellers"] = sorted(sellers.get(pwsid, {}).items())[:4]
    return systems, quarter


def read_lead_copper(path, ids, start):
    archive = zipfile.ZipFile(path)
    records = collections.defaultdict(dict)
    results = collections.defaultdict(dict)
    for row in zip_rows(archive, "SDWA_LCR_SAMPLES.csv"):
        value, end = number(row["SAMPLE_MEASURE"]), iso(row["SAMPLING_END_DATE"])
        if row["PWSID"] not in ids or value is None or value < 0 or not end or end < start \
                or row["UNIT_OF_MEASURE"].lower() != "mg/l":
            continue
        period = (end, iso(row["SAMPLING_START_DATE"]))
        kept = results[row["PWSID"], row["CONTAMINANT_CODE"]]
        # More than one result can share a period. Keep the highest one reported.
        if period not in kept or value > kept[period][0]:
            kept[period] = (value, row["RESULT_SIGN_CODE"] == "<")
    counts = {code: collections.Counter() for code in ("PB90", "CU90")}
    limits = {"PB90": ((0.010, "over10ppb"), (0.015, "over15ppb")), "CU90": ((1.3, "over1300ppb"),)}
    review = {"PB90": LEAD_REVIEW, "CU90": COPPER_REVIEW}
    for (pwsid, code), kept in results.items():
        periods = [[begin, end, value, below, value > review[code]]
                   for (end, begin), (value, below) in sorted(kept.items(), key=lambda item: item[0][0], reverse=True)]
        records[pwsid]["lead" if code == "PB90" else "copper"] = periods[:LCR_PERIODS]
        latest = periods[0]
        if latest[4]:
            counts[code]["flagged"] += 1
            continue
        counts[code]["systems"] += 1
        for limit, name in limits[code]:
            counts[code][name] += latest[2] > limit
    return dict(records), {code: dict(value) for code, value in counts.items()}


def read_violations(path, ids, start):
    archive = zipfile.ZipFile(path)
    records = collections.defaultdict(dict)
    seen, health = set(), collections.defaultdict(list)
    other = collections.defaultdict(collections.Counter)
    rows = csv.reader(io.TextIOWrapper(archive.open("SDWA_VIOLATIONS_ENFORCEMENT.csv"), encoding="utf-8", errors="replace"))
    index = {name: position for position, name in enumerate(next(rows))}
    at = [index[name] for name in (
        "PWSID", "VIOLATION_ID", "VIOLATION_STATUS", "NON_COMPL_PER_BEGIN_DATE", "COMPL_PER_BEGIN_DATE", "COMPL_PER_END_DATE",
        "IS_HEALTH_BASED_IND", "VIOLATION_CATEGORY_CODE", "VIOLATION_CODE", "CONTAMINANT_CODE", "VIOL_MEASURE",
        "UNIT_OF_MEASURE", "FEDERAL_MCL", "CALCULATED_RTC_DATE")]
    for row in rows:
        pwsid = row[at[0]]
        if pwsid not in ids:
            continue
        (_, violation, status, begin_a, begin_b, end, is_health, category, code, contaminant,
         measure, unit, limit, returned) = (row[position] for position in at)
        begin = iso(begin_b) or iso(begin_a)
        if not begin or status not in STATUS or (pwsid, violation) in seen:
            continue
        is_open = status in ("Addressed", "Unaddressed")
        if begin < start and not (is_open and is_health == "Y"):
            continue
        seen.add((pwsid, violation))  # rows repeat for every enforcement action
        if is_health == "Y":
            health[pwsid].append([begin, iso(end), category, code, contaminant, number(measure), unit.strip() or None,
                                  limit.strip() or None, STATUS[status], iso(returned)])
        else:
            other[pwsid]["total"] += 1
            other[pwsid]["open"] += is_open
    stats = collections.defaultdict(lambda: {"systems": set(), "violations": 0})
    for pwsid, items in health.items():
        items.sort(key=lambda item: (item[0], item[4], item[3]), reverse=True)
        records[pwsid]["health"] = {
            "total": len(items), "open": sum(item[8] in "DU" for item in items), "items": items[:MAX_VIOLATIONS]}
        for item in items:
            if item[0] < start:
                continue
            key = "ECOLI" if item[4] == "8000" and item[3] == "1A" else item[4] if item[2] == "MCL" else None
            if key:
                stats[key]["systems"].add(pwsid)
                stats[key]["violations"] += 1
    for pwsid, counter in other.items():
        records[pwsid]["other"] = {"total": counter["total"], "open": counter["open"]}
    return dict(records), {key: {"systems": len(v["systems"]), "violations": v["violations"]} for key, v in stats.items()}


def read_ucmr(path, ids):
    archive = zipfile.ZipFile(path)
    records = {}
    data = collections.defaultdict(lambda: collections.defaultdict(list))
    size, water, dates = {}, {}, collections.defaultdict(set)
    reader = csv.DictReader(io.TextIOWrapper(archive.open("UCMR5_All.txt"), encoding="cp1252"), delimiter="\t")
    for row in reader:
        point = (row["FacilityID"], row["SamplePointID"])
        detected = row["AnalyticalResultsSign"] == "="
        scale = 1 if row["Contaminant"] == "lithium" else 1000  # lithium stays in ug/L, PFAS become ng/L
        value = round(float(row["AnalyticalResultValue"]) * scale, 4) if detected else 0.0
        data[row["PWSID"]][row["Contaminant"]].append(
            (point, row["SampleEventCode"], value, round(float(row["MRL"]) * scale, 4)))
        size[row["PWSID"]] = row["Size"]
        water[row["PWSID"], point] = row["FacilityWaterType"]
        dates[row["PWSID"]].add(iso(row["CollectionDate"]))
    national = collections.defaultdict(collections.Counter)
    check = collections.defaultdict(collections.Counter)
    for pwsid, contaminants in data.items():
        rows, averages = [], collections.defaultdict(dict)
        for name, results in contaminants.items():
            points = collections.defaultdict(dict)
            for point, event, value, _ in results:
                points[point].setdefault(event, []).append(value)
            found = sum(value > 0 for _, _, value, _ in results)
            for point, events in points.items():
                # EPA counts a location once it has two (ground water) or four (surface water) events.
                needed = 2 if water[pwsid, point] == "GW" else 4
                if len(events) >= needed:
                    averages[name][point] = sum(sum(v) / len(v) for v in events.values()) / len(events)
            top = max(averages[name].values(), default=None)
            national[name]["systems"] += 1
            national[name]["detected"] += found > 0
            above = None
            if name in PFAS_LIMITS and top is not None:
                limit, digits = PFAS_LIMITS[name]
                above = any(round_sig(v, digits) > limit for v in averages[name].values())
                national[name]["averaged"] += 1
                national[name]["aboveLimit"] += above
                check[name][size[pwsid]] += above
            if found or name in ALWAYS_LISTED or name == "lithium":
                rows.append([name, len(results), found, max(value for _, _, value, _ in results),
                             None if top is None else round(top, 2), results[0][3], above])
        if pwsid in ids:
            order = {name: position for position, name in enumerate(ALWAYS_LISTED)}
            rows.sort(key=lambda r: (order.get(r[0], 50), r[0].lower()))
            when = sorted(d for d in dates[pwsid] if d)
            records[pwsid] = {"pfas": {"from": when[0], "to": when[-1], "rows": rows}}
    zips = collections.defaultdict(set)
    for row in csv.DictReader(io.TextIOWrapper(archive.open("UCMR5_ZIPCodes.txt"), encoding="cp1252"), delimiter="\t"):
        zips[row["ZIPCODE"].strip().zfill(5)].add(row["PWSID"])
    return records, {k: dict(v) for k, v in national.items()}, {k: dict(v) for k, v in check.items()}, dict(zips)


def read_zip_map(blocks, zcta, ids):
    zone = {}
    with open(zcta, encoding="utf-8-sig") as handle:
        header = handle.readline().rstrip("\n").split("|")
        area, block = header.index("GEOID_ZCTA5_20"), header.index("GEOID_TABBLOCK_20")
        for line in handle:
            parts = line.split("|")
            if parts[area]:
                zone[parts[block]] = parts[area]
    pairs = collections.defaultdict(lambda: [0.0, 0, 0.0])
    inactive = set()
    with open(blocks, encoding="utf-8-sig", newline="") as handle:
        for row in csv.DictReader(handle):
            code = zone.get(row["GEOID20"].zfill(15))
            if not code:
                continue
            if row["PWSID"] not in ids:
                inactive.add(row["PWSID"])
                continue
            pair = pairs[code, row["PWSID"]]
            pair[0] += number(row["Pop20_BW"]) or 0
            pair[1] += int(number(row["Block_O_Buildings"]) or 0)
            pair[2] += number(row["Block_I_Km"]) or 0
    by_zip = collections.defaultdict(list)
    for (code, pwsid), (people, buildings, km2) in pairs.items():
        by_zip[code].append((people, buildings, km2, pwsid))
    result = {}
    for code, items in by_zip.items():
        # Boundaries that only graze a ZIP area hold no residents or buildings.
        solid = [i for i in items if i[0] >= 1 or i[1] >= 1] or [i for i in items if i[2] >= 0.05]
        if solid:
            result[code] = [[p, round(n)] for n, b, k, p in sorted(solid, key=lambda i: (-i[0], -i[1], -i[2], i[3]))]
    return result, {"mappedZips": len(result), "zctas": len(set(zone.values())), "inactiveBoundaries": len(inactive)}


def read_points(path):
    """{ZIP area: (latitude, longitude)} in radians."""
    archive = zipfile.ZipFile(path)
    lines = archive.read(archive.namelist()[0]).decode("utf-8").splitlines()[1:]
    return {p[0].strip(): (math.radians(float(p[5])), math.radians(float(p[6]))) for p in (line.split("\t") for line in lines) if len(p) > 6}


def km_between(a, b):
    h = math.sin((a[0] - b[0]) / 2) ** 2 + math.cos(a[0]) * math.cos(b[0]) * math.sin((a[1] - b[1]) / 2) ** 2
    return 12742 * math.asin(math.sqrt(h))


def near_reports(reported, zips, points, systems):
    """Keep the ZIP codes that systems reported for UCMR 5 only where they could be served.

    Some lists hold customers' mailing addresses: a Hawaii system reported Manhattan. A system mapped
    elsewhere must be mapped nearby. Where EPA maps nothing, a mapped ZIP code with the same first three
    digits also counts. A ZIP code without a point, such as a PO box, uses the point of the closest number.
    A system with no map must be in a state mapped in that three-digit ZIP area.
    """
    mapped, states = collections.defaultdict(list), collections.defaultdict(set)
    for code, items in zips.items():
        for pwsid, _ in items:
            mapped[pwsid].append(code)
            if systems[pwsid].get("state"):
                states[code[:3]].add(systems[pwsid]["state"])

    numbered = sorted(points, key=int)
    every = set().union(*states.values())

    def point(code):
        at = bisect.bisect_left(numbered, int(code), key=int)
        return points[min(numbered[max(at - 1, 0):at + 1], key=lambda other: abs(int(other) - int(code)))]

    def near(code, pwsid):
        if len(code) != 5 or not code.isdigit():
            return False
        state, known = systems[pwsid].get("state"), states.get(code[:3])
        # Some territories have no mapped systems, so there is nothing to compare with.
        in_state = not state or not known or state in known or state not in every
        if pwsid not in mapped:
            return in_state
        only = code not in zips and in_state
        if only and any(other[:3] == code[:3] for other in mapped[pwsid]):
            return True  # Census points for PO boxes and very large ZIP areas can be far off
        limit, here = REPORT_KM_ONLY if only else REPORT_KM, points.get(code) or point(code)
        return any(other in points and km_between(here, points[other]) <= limit for other in mapped[pwsid])
    kept = {code: {p for p in found if p in systems and near(code, p)} for code, found in reported.items()}
    dropped = sum(sum(p in systems for p in found) - len(kept[code]) for code, found in reported.items())
    return kept, {"farReports": dropped}


def rank_zips(zips, reported, systems):
    """Rank each ZIP code's systems by likely residents, not by EPA's map alone.

    Some mapped areas hold far more residents than the system serves: a rural district drawn over the
    city it surrounds, or a wholesaler drawn over its customers. Those systems are marked `overmapped`,
    and their residents are scaled down to the population served, for ranking only.

    Systems that reported the ZIP code to EPA but are not mapped there are added after the mapped ones,
    or right after the first match where the map's largest system is `overmapped`.
    """
    total, largest = collections.Counter(), collections.Counter()
    for items in zips.values():
        for pwsid, people in items:
            total[pwsid] += people
            largest[pwsid] = max(largest[pwsid], people)
    over = {p for p in total if largest[p] > OVERMAPPED_ZIP * systems[p]["population"]
            or total[p] > OVERMAPPED_TOTAL * systems[p]["population"]}
    for pwsid in over:
        systems[pwsid]["overmapped"] = True

    def likely(item):
        pwsid, people = item
        return people * systems[pwsid]["population"] / total[pwsid] if pwsid in over else people
    changed = added = 0
    for code, items in zips.items():
        first = items[0][0]
        items.sort(key=likely, reverse=True)  # stable, so ties keep the map's order
        changed += items[0][0] != first
        listed = {p for p, _ in items}
        extra = [p for p in reported.get(code, ()) if p in systems and p not in listed]
        at = 1 if first in over else len(items)
        items[at:at] = [[p, None] for p in sorted(extra, key=lambda p: (-systems[p]["population"], p))]
        added += bool(extra)
    return {"overmapped": len(over), "rerankedZips": changed, "zipsWithUnmapped": added}


def add_reported_zips(zips, reported, systems):
    """ZIP codes with no mapped area (PO boxes, for example) use the ZIP list EPA collected for UCMR 5."""
    added = 0
    for code, found in reported.items():
        active = [p for p in found if p in systems]
        if code not in zips and active and len(code) == 5 and code.isdigit():
            zips[code] = [[p, None] for p in sorted(active, key=lambda p: (-systems[p]["population"], p))]
            added += 1
    return added


def add_checked_zips(zips, reported, systems):
    """Apply CHECKED_ZIPS. A third item, True, marks a system that did not report the ZIP code to EPA itself."""
    for code, found in CHECKED_ZIPS.items():
        if any(people is not None for _, people in zips.get(code, ())):
            raise SystemExit(f"EPA now maps a system in {code}. Remove it from CHECKED_ZIPS.")
        missing = [p for p in found if p not in systems]
        if missing:
            raise SystemExit(f"{missing} in CHECKED_ZIPS for {code} are no longer active. Check the ZIP code again.")
        zips[code] = [[p, None] if p in reported.get(code, ()) else [p, None, True] for p in found]


def write_gz(path, value):
    data = json.dumps(value, separators=(",", ":"), ensure_ascii=False, sort_keys=True).encode("utf-8")
    path.write_bytes(gzip.compress(data, 9, mtime=0))


def lead_note(periods):
    """1: flagged as a possible entry error. 2: far above every other period. 0: neither."""
    latest, others = periods[0], [period[2] for period in periods[1:]]
    if latest[4]:
        return 1
    return 2 if others and latest[2] > LEAD_SPIKE[0] and latest[2] >= LEAD_SPIKE[1] * max(others) else 0


def write_directory(out):
    """One short row per system, for search and the state pages. lib/epa-directory.ts documents the columns."""
    rows = []
    for path in sorted((out / "systems").glob("*.json.gz")):
        for system in json.loads(gzip.decompress(path.read_bytes())).values():
            lead = system.get("lead", [None])[0]
            health = system.get("health")
            pfas = system.get("pfas")
            averages = [row[6] for row in pfas["rows"] if row[6] is not None] if pfas else []
            rows.append([system["id"], system["name"], system.get("state"), ", ".join(system.get("counties", [])) or None,
                         system["population"], lead and lead[2], bool(lead and lead[3]), lead_note(system["lead"]) if lead else 0, health["open"] if health else 0,
                         any(averages) if averages else None])
    rows.sort(key=lambda row: (-row[4], row[0]))
    write_gz(out / "directory.json.gz", rows)
    print("directory", len(rows))


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--src", type=Path)
    parser.add_argument("--out", type=Path, default=Path(__file__).resolve().parents[1] / "data" / "epa")
    parser.add_argument("--download", action="store_true")
    parser.add_argument("--retrieved", default=dt.date.today().isoformat())
    parser.add_argument("--directory-only", action="store_true", help="rebuild directory.json.gz from the files in --out")
    args = parser.parse_args()
    if args.directory_only:
        return write_directory(args.out)
    if not args.src:
        parser.error("--src is required")
    args.src.mkdir(parents=True, exist_ok=True)
    if args.download:
        download(args.src)
    files = {key: args.src / value[0] for key, value in SOURCES.items()}

    archive = zipfile.ZipFile(files["sdwa"])
    systems, quarter = read_systems(archive)
    year, period = int(quarter[:4]), int(quarter[-1])
    quarter_end = dt.date(year + (period == 4), period * 3 % 12 + 1, 1) - dt.timedelta(days=1)
    start = (dt.date(quarter_end.year - YEARS, quarter_end.month, 1) + dt.timedelta(days=31)).replace(day=1).isoformat()
    print("systems", len(systems), quarter, "through", quarter_end, "window from", start, flush=True)
    ids = frozenset(systems)
    with ProcessPoolExecutor(4) as pool:  # four independent files
        jobs = [pool.submit(read_lead_copper, files["sdwa"], ids, start), pool.submit(read_violations, files["sdwa"], ids, start),
                pool.submit(read_ucmr, files["ucmr5"], ids), pool.submit(read_zip_map, files["blocks"], files["zcta"], ids)]
        (lead_records, lead_copper), (violation_records, violations), (pfas_records, pfas, check, reported), (zips, coverage) = \
            (job.result() for job in jobs)
    for records in (lead_records, violation_records, pfas_records):
        for pwsid, fields in records.items():
            systems[pwsid].update(fields)
    all_reported = reported
    reported, far = near_reports(reported, zips, read_points(files["points"]), systems)
    coverage.update(far)
    coverage.update(rank_zips(zips, reported, systems))
    coverage["reportedZips"] = add_reported_zips(zips, reported, systems)
    add_checked_zips(zips, all_reported, systems)
    for row in json.loads(files["boundary"].read_text(encoding="utf-8")):
        if row["PWSID"] in systems:
            systems[row["PWSID"]]["boundary"] = "modeled" if row["Symbology_Field"] == "Modeled" else "sourced"

    names = {"CONTAMINANT_CODE": {}, "VIOLATION_CODE": {}}
    used = {"CONTAMINANT_CODE": 4, "VIOLATION_CODE": 3}
    wanted = {kind: {item[at] for s in systems.values() for item in s.get("health", {}).get("items", [])}
              for kind, at in used.items()}
    for row in zip_rows(archive, "SDWA_REF_CODE_VALUES.csv"):
        if row["VALUE_TYPE"] in names and row["VALUE_CODE"] in wanted[row["VALUE_TYPE"]]:
            names[row["VALUE_TYPE"]][row["VALUE_CODE"]] = " ".join(row["VALUE_DESCRIPTION"].split())

    if (args.out / "systems").exists():
        shutil.rmtree(args.out / "systems")
    (args.out / "systems").mkdir(parents=True)
    shards = collections.defaultdict(dict)
    for pwsid, system in systems.items():
        shards[shard_of(pwsid)][pwsid] = {k: v for k, v in system.items() if v not in (None, [], "")}
    for shard, content in shards.items():
        write_gz(args.out / "systems" / f"{shard:03d}.json.gz", content)
    write_gz(args.out / "zips.json.gz", zips)
    write_directory(args.out)

    def counted(key):
        return sum(key in s for s in systems.values())
    summary = {
        "retrieved": args.retrieved, "sdwisQuarter": quarter, "sdwisThrough": quarter_end.isoformat(), "violationsFrom": start,
        "counts": {"systems": len(systems), "zips": len(zips), **coverage, "withLead": counted("lead"), "withPfas": counted("pfas"),
                   "withHealthViolations": counted("health"), "withBoundary": counted("boundary")},
        "leadCopper": lead_copper, "violations": dict(sorted(violations.items())), "pfas": dict(sorted(pfas.items())),
        "pfasAboveLimitBySize": check,
        "contaminantNames": names["CONTAMINANT_CODE"], "violationNames": names["VIOLATION_CODE"],
        "sources": [{"id": key, "title": title, "url": url, "bytes": files[key].stat().st_size, "sha256": sha256(files[key])}
                    for key, (_, url, title) in SOURCES.items()],
    }
    (args.out / "summary.json").write_text(json.dumps(summary, indent=1, ensure_ascii=False) + "\n", encoding="utf-8", newline="\n")
    print(json.dumps({k: summary[k] for k in ("counts", "leadCopper", "pfasAboveLimitBySize")}, indent=1))


if __name__ == "__main__":
    main()

"""Site pipeline entry point (owner: Kat).

    python run.py --check                         validate the app fixture
    python run.py score inputs/sample_candidates.json
                                                  score candidates and write the fixture
    python run.py build-candidates <parcels.shp> --fips 48441 --substations ../../data/osm_48441.json \\
        --out inputs/taylor_candidates.json
                                                  real parcels -> top candidates for one county
    python run.py enrich-substations inputs/x.json S W N E
                                                  fill substation distance/kV from OSM
    python run.py enrich-queue inputs/taylor_candidates.json --gis ../../data/ercot/GIS_Report_October2026.xlsx
    python run.py enrich-queue inputs/shelby_candidates.json --lbnl ../../data/lbnl/LBNL_Ix_Queue_Data_File_thru2025.xlsx
                                                  fill county_queue_gw (ERCOT for Texas, LBNL elsewhere)
    python run.py enrich-landcover inputs/hood_candidates.json
                                                  fill missing land cover from USGS NLCD 2021
    python run.py enrich-water inputs/taylor_candidates.json
                                                  fill water_stress from WRI Aqueduct 4.0 + HydroBASINS
    python run.py enrich-fiber inputs/taylor_candidates.json --fcc ../../data/fcc/fiber_48441_48221.csv
                                                  fill fiber_km from FCC fiber-served census blocks

Candidates are dicts of raw features (see docs/scoring-engine.md). The engine
filters and scores them; output rows match the `sites` table.
"""
import argparse
import json
from pathlib import Path

from scoring.engine import load_config, run as score_run

ROOT = Path(__file__).resolve().parents[2]
FIXTURE = ROOT / "apps/web/src/data/fixtures/sites.json"
REQUIRED = {
    "id", "fips", "name", "lat", "lng", "acres", "nearest_substation_km",
    "substation_kv", "est_available_mw", "fiber_km", "water_risk", "zoning",
    "score", "score_breakdown", "confidence", "notes", "is_sample",
}


def check(rows):
    for row in rows:
        missing = REQUIRED - row.keys()
        assert not missing, f"{row.get('id')}: missing {sorted(missing)}"
        assert 0 <= row["score"] <= 100, f"{row['id']}: score out of range"
        assert 0 <= row["confidence"] <= 1, f"{row['id']}: confidence out of range"
        assert row["water_risk"] in {"low", "medium", "high"}, f"{row['id']}: bad water_risk"
    print(f"OK: {len(rows)} sites match the contract")


def score(paths):
    config = load_config()
    candidates = [c for path in paths for c in json.loads(Path(path).read_text())]
    sites, excluded = score_run(candidates, config)
    check(sites)
    FIXTURE.write_text(json.dumps(sites, indent=2) + "\n")
    print(f"Scored {len(sites)} sites; excluded {len(excluded)}")
    for e in excluded:
        print(f"  excluded {e['id']}: {', '.join(e['reasons'])}")


def build_candidates(shp, fips, substations_cache, out, min_acres, max_km, min_kv, top, flood=False, landuse=None):
    """Real parcels -> scored candidate features for one county (top N kept).

    `shp` is a TxGIO parcel shapefile, or a Memphis tax-parcel GeoJSON with `landuse`
    (an Overpass land-use response) for Shelby County, TN."""
    from sources.geo import nearest
    from sources.osm_substations import parse_overpass
    if str(shp).endswith(".geojson"):
        from sources.memphis_parcels import load_parcels as memphis_parcels

        parcels = memphis_parcels(shp, min_acres, landuse)
        source = "City of Memphis tax parcel {pid}; land use from OpenStreetMap"
    else:
        from sources.txgio_parcels import load_parcels

        parcels = load_parcels(shp, min_acres)
        source = "TxGIO StratMap 2026 parcel {pid}"

    config = load_config()
    subs = parse_overpass(json.loads(Path(substations_cache).read_text()))
    candidates = []
    for p in parcels:
        hit = nearest(p["lat"], p["lng"], subs, min_kv=min_kv)
        if not hit or hit[0] > max_km:
            continue
        use = p["use"] or {}
        candidates.append({
            "id": f"site-{fips}-{p['prop_id']}",
            "fips": fips,
            "name": p["name"],
            "lat": p["lat"],
            "lng": p["lng"],
            "acres": p["acres"],
            "nearest_substation_km": round(hit[0], 1),
            "substation_kv": hit[1]["kv"],
            "substation_source": f"osm:{hit[1]['osm_id']}",
            "substation_lat": round(hit[1]["lat"], 6),
            "substation_lng": round(hit[1]["lng"], 6),
            "county_queue_gw": None,
            "land_cover": use.get("land_cover"),
            "fiber_km": None,
            "water_stress": None,
            "flood_zone": None,
            "zoning_status": use.get("zoning_status"),
            "zoning_label": use.get("label") or "Unknown land use",
            "protected_land": False,
            "is_sample": False,
            "notes": (f"{source.format(pid=p['prop_id'])}. Substation from OpenStreetMap. "
                      + ("Flood zone from FEMA NFHL. Fiber and water stress not yet sourced, so they count as neutral."
                         if flood else "Fiber, water stress and flood risk not yet sourced, so they count as neutral.")),
        })
    scored, _ = score_run(candidates, config)
    if flood:
        from sources.fema_flood import flood_zone

        shortlist = {s["id"] for s in scored[: top * 3]}
        for c in candidates:
            if c["id"] in shortlist:
                try:
                    c["flood_zone"], c["fema_zone"] = flood_zone(c["lat"], c["lng"])
                except Exception as exc:  # network hiccup: leave as unknown
                    print(f"  FEMA lookup failed for {c['id']}: {exc}")
        scored, excluded = score_run(candidates, config)
        if excluded:
            print(f"  {len(excluded)} shortlisted parcels excluded after FEMA check (floodplain)")
    # One parcel per named tract, so the shortlist covers different areas.
    keep, names = set(), set()
    for site in scored:
        if site["name"] in names:
            continue
        keep.add(site["id"])
        names.add(site["name"])
        if len(keep) == top:
            break
    chosen = [c for c in candidates if c["id"] in keep]
    Path(out).write_text(json.dumps(chosen, indent=2) + "\n")
    print(f"{len(candidates)} parcels passed the screen; kept top {len(chosen)} in {out}")


COUNTY_NAMES = ROOT / "data/census/cb_2023_us_county_20m.dbf"


def enrich_queue(paths, gis=None, lbnl=None):
    """Set county_queue_gw (queued generation, GW) per candidate from ERCOT's GIS Report
    (Texas, monthly) or LBNL Queued Up (nationwide, annual)."""
    from sources.shapefile_lite import read_dbf

    if gis:
        from sources.ercot_queue import queued_mw_by_county

        by_name = queued_mw_by_county(gis)
        names = {r["geoid"]: r["name"] for r in read_dbf(COUNTY_NAMES, ["geoid", "name"]) if r}
        lookup = lambda fips: by_name.get(names.get(fips, "").title(), 0.0)
        note = f"Grid queue from ERCOT {Path(gis).stem.replace('_', ' ')}."
    else:
        from sources.lbnl_queue import queued_mw_by_fips

        by_fips = queued_mw_by_fips(lbnl)
        lookup = lambda fips: by_fips.get(fips, 0.0)
        note = "Grid queue from LBNL Queued Up (active requests through 2025)."
    for path in paths:
        rows = json.loads(Path(path).read_text())
        for c in rows:
            c["county_queue_gw"] = round(lookup(c["fips"]) / 1000, 2)
            _add_note(c, note)
        Path(path).write_text(json.dumps(rows, indent=2) + "\n")
        print(f"{path}: {len(rows)} candidates; queue {rows[0]['county_queue_gw'] if rows else '-'} GW")


AQUEDUCT_CSV = ROOT / "data/aqueduct/Aqueduct40_baseline_annual_y2023m07d05.csv"
HYDROBASINS = ROOT / "data/hydrobasins/hybas_na_lev06_v1c.shp"


def _add_note(c, note):
    if note not in c.get("notes", ""):
        c["notes"] = f"{c.get('notes', '').rstrip()} {note}".strip()


def _refresh_unsourced(c):
    """Rewrite the 'not yet sourced' sentence from the features still missing."""
    import re

    notes = re.sub(r"\s*[^.]*not yet sourced, so (it counts|they count) as neutral\.", "", c.get("notes", ""))
    missing = [label for key, label in (("fiber_km", "Fiber"), ("water_stress", "water stress"),
                                        ("flood_zone", "flood risk")) if c.get(key) is None]
    if missing:
        names = missing[0] if len(missing) == 1 else ", ".join(missing[:-1]) + " and " + missing[-1]
        names = names[0].upper() + names[1:]
        verb = "it counts" if len(missing) == 1 else "they count"
        notes = f"{notes.rstrip()} {names} not yet sourced, so {verb} as neutral."
    c["notes"] = notes.strip()


def enrich_water(paths):
    """Set water_stress (Aqueduct 4.0 baseline water stress, 0-5) per candidate."""
    from sources.aqueduct_water import basins_for, stress_by_basin

    files = {path: json.loads(Path(path).read_text()) for path in paths}
    rows = [c for rs in files.values() for c in rs]
    basins = basins_for([(c["lat"], c["lng"]) for c in rows], HYDROBASINS)
    stress = stress_by_basin(AQUEDUCT_CSV, set(basins.values()))
    for c in rows:
        pid = basins.get((c["lat"], c["lng"]))
        if pid in stress:
            c["water_stress"] = stress[pid][0]
            _refresh_unsourced(c)
            _add_note(c, "Water stress from WRI Aqueduct 4.0 (HydroBASINS level 6).")
    for path, rs in files.items():
        Path(path).write_text(json.dumps(rs, indent=2) + "\n")
        print(f"{path}: water stress {sorted({c.get('water_stress') for c in rs}, key=str)}")


def enrich_fiber(paths, fcc_csv):
    """Set fiber_km: distance to the nearest census block with fiber-to-the-premises service."""
    from sources.fcc_fiber import block_centers, fiber_blocks, nearest_fiber_km

    blocks = fiber_blocks(fcc_csv)
    for path in paths:
        rows = json.loads(Path(path).read_text())
        fips = {c["fips"] for c in rows}
        dbfs = [ROOT / f"data/census/tl_2020_{f}_tabblock20.dbf" for f in sorted(fips)]
        centers = block_centers(dbfs, {b for b in blocks if b[:5] in fips})
        for c in rows:
            if centers:
                c["fiber_km"] = round(nearest_fiber_km(c["lat"], c["lng"], centers), 1)
                _refresh_unsourced(c)
                _add_note(c, "Fiber distance to the nearest FCC fiber-served census block (proxy).")
        Path(path).write_text(json.dumps(rows, indent=2) + "\n")
        print(f"{path}: fiber km {[c.get('fiber_km') for c in rows]}")


NLCD_CACHE = ROOT / "data/nlcd_points.json"


def enrich_landcover(paths):
    """Fill land_cover from USGS NLCD 2021 where parcel records have none; label unmapped land use."""
    from sources.nlcd_landcover import CLASSES, nlcd_class

    for path in paths:
        rows = json.loads(Path(path).read_text())
        filled = 0
        for c in rows:
            if c.get("land_cover"):
                continue
            code = nlcd_class(c["lat"], c["lng"], cache=NLCD_CACHE)
            if code in CLASSES:
                cover, label = CLASSES[code]
                c["land_cover"] = cover
                filled += 1
                if c.get("zoning_label") in (None, "Land use not mapped", "Unknown land use") or str(
                        c.get("zoning_label", "")).startswith("Mostly undeveloped"):
                    c["zoning_label"] = f"{label} (USGS land cover)"
                _add_note(c, "Land cover from USGS NLCD 2021.")
        Path(path).write_text(json.dumps(rows, indent=2) + "\n")
        print(f"{path}: land cover filled for {filled} of {len(rows)}")


def enrich_substations(path, bbox, min_kv, cache=None):
    from sources.geo import nearest
    from sources.osm_substations import fetch_substations

    candidates = json.loads(Path(path).read_text())
    substations = fetch_substations(*bbox, cache=cache)
    print(f"Fetched {len(substations)} substations from OSM")
    for c in candidates:
        hit = nearest(c["lat"], c["lng"], substations, min_kv=min_kv)
        if hit:
            c["nearest_substation_km"] = round(hit[0], 1)
            c["substation_kv"] = hit[1]["kv"]
            c["substation_source"] = f"osm:{hit[1]['osm_id']}"
    Path(path).write_text(json.dumps(candidates, indent=2) + "\n")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    sub = parser.add_subparsers(dest="cmd")
    s = sub.add_parser("score")
    s.add_argument("paths", nargs="+")
    b = sub.add_parser("build-candidates")
    b.add_argument("shp")
    b.add_argument("--fips", required=True)
    b.add_argument("--substations", required=True, help="cached Overpass response")
    b.add_argument("--out", required=True)
    b.add_argument("--min-acres", type=float, default=100)
    b.add_argument("--max-km", type=float, default=10)
    b.add_argument("--min-kv", type=float, default=115)
    b.add_argument("--top", type=int, default=8)
    b.add_argument("--flood", action="store_true", help="look up FEMA flood zones for the shortlist")
    b.add_argument("--landuse", help="Overpass land-use response (for parcel GeoJSON without land-use codes)")
    q = sub.add_parser("enrich-queue")
    q.add_argument("paths", nargs="+")
    q.add_argument("--gis", help="ERCOT GIS Report .xlsx (Texas)")
    q.add_argument("--lbnl", help="LBNL Queued Up data file .xlsx (nationwide)")
    lc = sub.add_parser("enrich-landcover")
    lc.add_argument("paths", nargs="+")
    w = sub.add_parser("enrich-water")
    w.add_argument("paths", nargs="+")
    fb = sub.add_parser("enrich-fiber")
    fb.add_argument("paths", nargs="+")
    fb.add_argument("--fcc", required=True, help="FCC fiber CSV filtered to the counties")
    e = sub.add_parser("enrich-substations")
    e.add_argument("path")
    e.add_argument("bbox", nargs=4, type=float, metavar=("S", "W", "N", "E"))
    e.add_argument("--min-kv", type=float, default=69)
    e.add_argument("--cache", help="path to cache the Overpass response (re-used if present)")
    args = parser.parse_args()
    if args.check:
        check(json.loads(FIXTURE.read_text()))
    elif args.cmd == "score":
        score(args.paths)
    elif args.cmd == "build-candidates":
        build_candidates(args.shp, args.fips, args.substations, args.out, args.min_acres,
                         args.max_km, args.min_kv, args.top, args.flood, args.landuse)
    elif args.cmd == "enrich-queue":
        enrich_queue(args.paths, args.gis, args.lbnl)
    elif args.cmd == "enrich-landcover":
        enrich_landcover(args.paths)
    elif args.cmd == "enrich-water":
        enrich_water(args.paths)
    elif args.cmd == "enrich-fiber":
        enrich_fiber(args.paths, args.fcc)
    elif args.cmd == "enrich-substations":
        enrich_substations(args.path, args.bbox, args.min_kv, args.cache)
    else:
        parser.print_help()

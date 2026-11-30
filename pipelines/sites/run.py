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
                                                  fill county_queue_gw from ERCOT's GIS Report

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


def build_candidates(shp, fips, substations_cache, out, min_acres, max_km, min_kv, top, flood=False):
    """Real parcels -> scored candidate features for one county (top N kept)."""
    from sources.geo import nearest
    from sources.osm_substations import parse_overpass
    from sources.txgio_parcels import load_parcels

    config = load_config()
    subs = parse_overpass(json.loads(Path(substations_cache).read_text()))
    candidates = []
    for p in load_parcels(shp, min_acres):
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
            "notes": (f"TxGIO StratMap 2026 parcel {p['prop_id']}. Substation from OpenStreetMap. "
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


def enrich_queue(paths, gis):
    """Set county_queue_gw (queued generation, GW) on each candidate from ERCOT's GIS Report."""
    from sources.ercot_queue import queued_mw_by_county
    from sources.shapefile_lite import read_dbf

    queued = queued_mw_by_county(gis)
    names = {r["geoid"]: r["name"] for r in read_dbf(COUNTY_NAMES, ["geoid", "name"]) if r}
    label = Path(gis).stem.replace("_", " ")
    for path in paths:
        rows = json.loads(Path(path).read_text())
        for c in rows:
            county = names.get(c["fips"], "").title()
            c["county_queue_gw"] = round(queued.get(county, 0.0) / 1000, 2)
            note = f"Grid queue from ERCOT {label}."
            if note not in c.get("notes", ""):
                c["notes"] = f"{c.get('notes', '').rstrip()} {note}".strip()
        Path(path).write_text(json.dumps(rows, indent=2) + "\n")
        print(f"{path}: {len(rows)} candidates; queue {rows[0]['county_queue_gw'] if rows else '-'} GW")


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
    q = sub.add_parser("enrich-queue")
    q.add_argument("paths", nargs="+")
    q.add_argument("--gis", required=True, help="ERCOT GIS Report .xlsx")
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
                         args.max_km, args.min_kv, args.top, args.flood)
    elif args.cmd == "enrich-queue":
        enrich_queue(args.paths, args.gis)
    elif args.cmd == "enrich-substations":
        enrich_substations(args.path, args.bbox, args.min_kv, args.cache)
    else:
        parser.print_help()

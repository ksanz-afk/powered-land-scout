"""Statewide power screen (owner: Kat).

Scores every county in a state on high-voltage substation presence, from
OpenStreetMap substations and Census county boundaries, and writes a GeoJSON
for the map plus a summary table for the app. A screening index, not a
capacity study: it says where powered land is likely, before parcel work.

    python statewide.py --state 48 --substations ../../data/osm_texas_substations.json \
        --counties ../../data/census/cb_2023_us_county_20m.shp
"""
import argparse
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from sources.osm_substations import parse_overpass  # noqa: E402
from sources.shapefile_lite import point_in_rings, read_dbf, read_shp_polygons  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]


def power_index(n345, n230, n115):
    """0-100: weighted presence of 345 kV+, 230 kV+ and 115 kV+ substations, each capped."""
    return round(100 * (0.5 * min(1, n345 / 3) + 0.3 * min(1, n230 / 6) + 0.2 * min(1, n115 / 15)))


def main(state, substations_path, counties_path):
    shp = Path(counties_path)
    rows = list(read_dbf(shp.with_suffix(".dbf"), ["statefp", "countyfp", "geoid", "name"]))
    polys = list(read_shp_polygons(shp))
    counties = [(r, p) for r, p in zip(rows, polys) if r and p and r["statefp"] == state]
    subs = [s for s in parse_overpass(json.loads(Path(substations_path).read_text())) if s.get("kv")]

    features, table = [], []
    for row, rings in counties:
        xs = [x for ring in rings for x, _ in ring]
        ys = [y for ring in rings for _, y in ring]
        bbox = (min(xs), min(ys), max(xs), max(ys))
        inside = [s for s in subs if bbox[0] <= s["lng"] <= bbox[2] and bbox[1] <= s["lat"] <= bbox[3]
                  and point_in_rings(s["lng"], s["lat"], rings)]
        n345 = sum(1 for s in inside if s["kv"] >= 345)
        n230 = sum(1 for s in inside if s["kv"] >= 230)
        n115 = sum(1 for s in inside if s["kv"] >= 115)
        idx = power_index(n345, n230, n115)
        props = {"fips": row["geoid"], "name": row["name"], "power_index": idx,
                 "substations_345kv": n345, "substations_230kv": n230, "substations_115kv": n115,
                 "max_kv": max((s["kv"] for s in inside), default=0)}
        features.append({"type": "Feature", "properties": props,
                         "geometry": {"type": "Polygon" if len(rings) == 1 else "MultiPolygon",
                                      "coordinates": [[[round(x, 4), round(y, 4)] for x, y in r] for r in rings]
                                      if len(rings) == 1 else
                                      [[[[round(x, 4), round(y, 4)] for x, y in r]] for r in rings]}})
        table.append(props)

    table.sort(key=lambda p: p["power_index"], reverse=True)
    out_geo = ROOT / "apps/web/public/data" / f"state_{state}_power.geojson"
    out_geo.parent.mkdir(parents=True, exist_ok=True)
    out_geo.write_text(json.dumps({"type": "FeatureCollection", "features": features}))
    out_tab = ROOT / "apps/web/src/data/fixtures" / f"state_{state}_power.json"
    out_tab.write_text(json.dumps({"state": state, "substations": len(subs), "counties": table}, indent=1) + "\n")
    print(f"{len(table)} counties scored from {len(subs)} substations; top: "
          + ", ".join(f"{t['name']} {t['power_index']}" for t in table[:5]))
    print(f"wrote {out_geo.relative_to(ROOT)} ({out_geo.stat().st_size // 1024} KB) and {out_tab.relative_to(ROOT)}")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--state", default="48")
    ap.add_argument("--substations", required=True)
    ap.add_argument("--counties", required=True)
    a = ap.parse_args()
    main(a.state, a.substations, a.counties)

"""Baseline water stress (0-5) from WRI Aqueduct 4.0, located with HydroBASINS level 6.

Aqueduct's geometry ships as a file geodatabase, which the stdlib can't read, but its
CSV is keyed by the HydroBASINS level-6 Pfafstetter ID. So: point -> HydroBASINS
polygon (shapefile) -> pfaf_id -> Aqueduct bws_score.

Downloads (browser), saved under data/:
  aqueduct/Aqueduct40_baseline_annual_y2023m07d05.csv  (from aqueduct-4-0-water-risk-data.zip)
  hydrobasins/hybas_na_lev06_v1c.shp/.dbf               (from hybas_na_lev01-12_v1c.zip)
License: Aqueduct CC BY 4.0; HydroBASINS free for non-commercial and commercial use with attribution.
"""
import csv
from pathlib import Path

from sources.shapefile_lite import point_in_rings, read_dbf, read_shp_bboxes, read_shp_polygons


def basins_for(points, shp):
    """{(lat, lng): PFAF_ID} for each point, using the level-6 HydroBASINS polygons."""
    shp = Path(shp)
    ids = [r["pfaf_id"] if r else None for r in read_dbf(shp.with_suffix(".dbf"), ["pfaf_id"])]
    found = {}
    for i, (bbox, rings) in enumerate(zip(read_shp_bboxes(shp), read_shp_polygons(shp))):
        if bbox is None or rings is None:
            continue
        xmin, ymin, xmax, ymax = bbox
        for lat, lng in points:
            if (lat, lng) not in found and xmin <= lng <= xmax and ymin <= lat <= ymax and point_in_rings(lng, lat, rings):
                found[(lat, lng)] = int(ids[i])
    return found


def stress_by_basin(csv_path, pfaf_ids):
    """{pfaf_id: (bws_score, bws_label)}, area-weighted across the basin's Aqueduct sub-units."""
    sums = {}
    with open(csv_path, newline="") as f:
        for row in csv.DictReader(f):
            try:
                pid = int(float(row["pfaf_id"]))
            except ValueError:
                continue
            if pid not in pfaf_ids:
                continue
            try:
                score, area = float(row["bws_score"]), float(row["area_km2"] or 0)
            except ValueError:
                continue
            if score < 0:  # Aqueduct uses -9999 for no data
                continue
            s = sums.setdefault(pid, [0.0, 0.0, {}])
            s[0] += score * area
            s[1] += area
            s[2][row["bws_label"]] = s[2].get(row["bws_label"], 0) + area
    return {
        pid: (round(total / area, 2), max(labels, key=labels.get))
        for pid, (total, area, labels) in sums.items() if area > 0
    }

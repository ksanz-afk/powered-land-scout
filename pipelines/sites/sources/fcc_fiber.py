"""Distance to the nearest fiber-served census block (FCC National Broadband Map).

A proxy for nearby fiber: the FCC lists locations with fiber-to-the-premises
service by 2020 census block, not long-haul routes (which aren't public).

Downloads, saved under data/:
  fcc/bdc_48_FibertothePremises_fixed_broadband_<release>.zip  (browser; filter to counties
      with the awk one-liner in docs/data-sources.md)
  census/tl_2020_<fips>_tabblock20.dbf  (Census TIGER/Line 2020 blocks, for block centers)
"""
import csv

from sources.geo import haversine_km
from sources.shapefile_lite import read_dbf


def fiber_blocks(csv_path):
    """Set of 15-digit block GEOIDs with at least one fiber-served location."""
    with open(csv_path, newline="") as f:
        return {row["block_geoid"] for row in csv.DictReader(f) if row.get("technology") == "50"}


def block_centers(dbf_paths, wanted):
    """{geoid: (lat, lng)} internal points for the wanted blocks."""
    centers = {}
    for path in dbf_paths:
        for r in read_dbf(path, ["geoid20", "intptlat20", "intptlon20"]):
            if r and r["geoid20"] in wanted:
                centers[r["geoid20"]] = (float(r["intptlat20"]), float(r["intptlon20"]))
    return centers


def nearest_fiber_km(lat, lng, centers):
    return min(haversine_km(lat, lng, b_lat, b_lng) for b_lat, b_lng in centers.values())

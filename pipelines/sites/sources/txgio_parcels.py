"""Candidate parcels from TxGIO StratMap land parcels (Texas, free).

Download the county zip from the TxGIO DataHub in a browser
(https://data.geographic.texas.gov/, search "land parcels", pick the county)
and unzip it under data/txgio/. Owner and mailing fields are never read.

Land use comes from the state property-tax category (stat_land_use), used as a
proxy for what the parcel is today. It is not zoning.
"""
from pathlib import Path

from sources.shapefile_lite import is_geographic, read_records

# Shapefile (DBF) column names are capped at 10 characters, so the schema's
# gis_area_unit / stat_land_use arrive as gis_area_u / stat_land_.
FIELDS = ["prop_id", "geo_id", "gis_area", "gis_area_u", "legal_area", "lgl_area_u",
          "stat_land_", "loc_land_u", "legal_desc", "imp_value", "situs_num", "situs_stre", "situs_st_1", "situs_city"]

# When a county supplies no land-use codes at all, use improvement value as a
# proxy: parcels with little built on them are mostly raw or ranch land.
MAX_IMPROVEMENT_USD = 250_000

# State category letter -> (keep?, zoning_status, land_cover, label)
LAND_USE = {
    "D": (True, "agricultural", "agriculture", "Agricultural land"),
    "E": (True, "agricultural", "grassland", "Rural land"),
    "F": (True, None, "developed", "Commercial or industrial"),
    "C": (True, "mixed", "developed", "Vacant lot"),
}
EXCLUDED = {"A": "residential", "B": "residential", "M": "residential", "O": "residential",
            "X": "exempt (public or nonprofit)", "J": "utility", "G": "mineral", "L": "personal property"}


def acres(row):
    for value_key, unit_key in (("gis_area", "gis_area_u"), ("legal_area", "lgl_area_u")):
        value, unit = row.get(value_key), (row.get(unit_key) or "").lower()
        if not value:
            continue
        if "acre" in unit or unit in ("ac", ""):
            return value
        if "sq" in unit and ("ft" in unit or "feet" in unit):
            return value / 43560
        if "sq" in unit and ("m" in unit):
            return value / 4046.86
    return None


def classify(code):
    code = (code or "").strip().upper()
    if not code:
        return None
    letter = code[0]
    if letter in EXCLUDED:
        return False
    keep = LAND_USE.get(letter)
    if not keep:
        return None
    _, zoning, cover, label = keep
    if letter == "F":
        zoning = "industrial" if code.startswith("F2") else "mixed"
        label = "Industrial" if code.startswith("F2") else "Commercial"
    return {"zoning_status": zoning, "land_cover": cover, "label": f"{label} (state land-use {code})"}


def classify_local(code):
    """Fallback for parcels without a state code: appraisal-district ag classes
    such as 1P/2P (pasture) or 1T (tillable cropland)."""
    code = (code or "").upper()
    parts = [x.strip() for x in code.split(",") if x.strip()]
    if parts and all(len(x) >= 2 and x[0].isdigit() and x[-1] in "PTN" for x in parts):
        kind = "Cropland" if all(x.endswith("T") for x in parts) else "Pasture land"
        return {"zoning_status": "agricultural", "land_cover": "agriculture" if kind == "Cropland" else "grassland",
                "label": f"{kind} (local code {code})"}
    return None


def survey_name(legal):
    """'A1771 SUR 228 H & T C RY CO, BLOCK 64, ACRES 320.5' -> 'Survey 228, Block 64'."""
    import re
    if not legal:
        return None
    sur = re.search(r"\bSUR\s+(\w+)", legal)
    blk = re.search(r"\bBLOCK\s+(\w+)", legal)
    if not sur:
        return None
    return f"Survey {sur.group(1)}" + (f", Block {blk.group(1)}" if blk else "")


def parcel_name(row, uid=None, size=None):
    street = " ".join(x for x in (row.get("situs_num"), row.get("situs_stre"), row.get("situs_st_1")) if x)
    if street:
        return street.title()
    fallback = f"{round(size)}-acre tract" if size else f"Parcel {uid or row.get('prop_id') or '?'}"
    return survey_name(row.get("legal_desc")) or fallback


def parcel_id(row, index):
    """Stable ID: property ID, else the county geographic ID, else the row number."""
    pid = (row.get("prop_id") or "").strip()
    if pid and pid != "0":
        return pid
    gid = (row.get("geo_id") or "").strip()
    return gid.replace(".", "-") if gid else f"r{index}"


def load_parcels(shp_path, min_acres):
    shp_path = Path(shp_path)
    if not is_geographic(shp_path.with_suffix(".prj")):
        raise SystemExit(f"{shp_path.name} is not in lat/lng coordinates; reprojection isn't supported yet.")
    for index, (row, (lng, lat)) in enumerate(read_records(shp_path, FIELDS)):
        size = acres(row)
        if size is None or size < min_acres:
            continue
        use = classify(row.get("stat_land_"))
        if use is False:
            continue
        if use is None:
            use = classify_local(row.get("loc_land_u"))
        if use is None and not row.get("stat_land_") and not row.get("loc_land_u"):
            improvement = row.get("imp_value")
            try:
                improvement = float(improvement) if improvement not in (None, "") else None
            except ValueError:
                improvement = None
            if improvement is None or improvement > MAX_IMPROVEMENT_USD:
                continue
            use = {"zoning_status": None, "land_cover": None,
                   "label": f"Mostly undeveloped (no land-use code; improvements under ${MAX_IMPROVEMENT_USD // 1000}K)"}
        uid = parcel_id(row, index)
        yield {
            "prop_id": uid,
            "name": parcel_name(row, uid, size),
            "lat": round(lat, 6),
            "lng": round(lng, 6),
            "acres": round(size),
            "use": use,
        }

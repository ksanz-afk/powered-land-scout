"""Shelby County, TN parcels from the City of Memphis public tax-parcel service,
with land use inferred from OpenStreetMap (the service has no land-use field).

Parcels (acreage and geometry only; owner fields are never requested):
  https://311.memphistn.gov/server/rest/services/311/ParcelCentroids/MapServer/1
  query: where=CALC_ACRE>=100, outFields=PARCELID,CALC_ACRE, outSR=4326, f=geojson
Land use: OpenStreetMap landuse/leisure/protected-area polygons (Overpass, out geom).
"""
import json
from pathlib import Path

from sources.shapefile_lite import point_in_rings

# OSM tag value -> (keep?, zoning_status, land_cover, label)
USE = {
    "industrial": (True, "industrial", "developed", "Industrial land"),
    "railway": (True, "industrial", "developed", "Rail and industrial land"),
    "quarry": (True, "industrial", "barren", "Quarry"),
    "farmland": (True, "agricultural", "agriculture", "Farmland"),
    "farmyard": (True, "agricultural", "agriculture", "Farmland"),
    "meadow": (True, "agricultural", "grassland", "Meadow or pasture"),
    "grass": (True, "agricultural", "grassland", "Open grassland"),
    "forest": (True, None, "forest", "Forest"),
    "commercial": (True, "mixed", "developed", "Commercial land"),
    "retail": (True, "mixed", "developed", "Commercial land"),
    "residential": (False, "residential", "developed", "Residential"),
}
EXCLUDE = {"park", "nature_reserve", "golf_course", "protected_area", "aerodrome", "cemetery", "military", "landfill"}
PRIORITY = ["industrial", "railway", "quarry", "farmland", "farmyard", "meadow", "grass", "forest", "commercial", "retail"]


def _rings(geometry):
    if geometry["type"] == "Polygon":
        return geometry["coordinates"]
    return [ring for poly in geometry["coordinates"] for ring in poly]


def _centroid(rings):
    outer = rings[0]
    xs, ys = [p[0] for p in outer], [p[1] for p in outer]
    return sum(ys) / len(ys), sum(xs) / len(xs)


def load_landuse(path):
    """[(kind, bbox, rings)] from an Overpass `out geom` response."""
    areas = []
    for e in json.loads(Path(path).read_text())["elements"]:
        tags = e.get("tags", {})
        kind = tags.get("landuse") or tags.get("leisure") or tags.get("aeroway") or tags.get("boundary")
        if e["type"] == "way" and e.get("geometry"):
            rings = [[(p["lon"], p["lat"]) for p in e["geometry"]]]
        elif e["type"] == "relation":
            rings = [[(p["lon"], p["lat"]) for p in m["geometry"]]
                     for m in e.get("members", []) if m.get("role") == "outer" and m.get("geometry")]
        else:
            continue
        if not rings:
            continue
        xs = [x for r in rings for x, _ in r]
        ys = [y for r in rings for _, y in r]
        areas.append((kind, (min(xs), min(ys), max(xs), max(ys)), rings))
    return areas


def classify(lat, lng, areas):
    """Land-use dict for a point, or None if it falls in excluded or residential land."""
    hits = {kind for kind, (x0, y0, x1, y1), rings in areas
            if x0 <= lng <= x1 and y0 <= lat <= y1 and point_in_rings(lng, lat, rings)}
    if hits & EXCLUDE or "residential" in hits and not hits & {"industrial", "farmland", "commercial"}:
        return None
    for kind in PRIORITY:
        if kind in hits:
            _, zoning, cover, label = USE[kind]
            return {"zoning_status": zoning, "land_cover": cover, "label": f"{label} (OpenStreetMap)"}
    return {"zoning_status": None, "land_cover": None, "label": "Land use not mapped"}


def load_parcels(geojson_path, min_acres, landuse_path):
    """Yield parcel dicts shaped like txgio_parcels.load_parcels output."""
    areas = load_landuse(landuse_path)
    for f in json.loads(Path(geojson_path).read_text())["features"]:
        props, geom = f["properties"], f["geometry"]
        acres = props.get("CALC_ACRE") or 0
        if not geom or acres < min_acres:
            continue
        lat, lng = _centroid(_rings(geom))
        use = classify(lat, lng, areas)
        if use is None:
            continue
        pid = "".join(str(props["PARCELID"]).split())
        yield {"prop_id": pid, "name": f"{round(acres):,}-acre tract", "lat": lat, "lng": lng,
               "acres": round(acres), "use": use}

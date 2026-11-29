"""Flood zone at a point from FEMA's National Flood Hazard Layer (public).

Maps FEMA zones to the engine's flood_zone values:
  high     -> Special Flood Hazard Area (A*, V* zones; 1% annual chance)
  moderate -> 0.2% annual chance (shaded X)
  minimal  -> X (minimal hazard)
Unmapped areas return None, which the engine scores as neutral.
"""
import json
import urllib.parse
import urllib.request

NFHL = "https://hazards.fema.gov/arcgis/rest/services/public/NFHL/MapServer/28/query"


def flood_zone(lat, lng, timeout=60):
    params = urllib.parse.urlencode({
        "geometry": f"{lng},{lat}", "geometryType": "esriGeometryPoint", "inSR": "4326",
        "spatialRel": "esriSpatialRelIntersects", "outFields": "FLD_ZONE,ZONE_SUBTY,SFHA_TF",
        "returnGeometry": "false", "f": "json",
    })
    req = urllib.request.Request(f"{NFHL}?{params}", headers={"User-Agent": "powered-land-scout/0.1"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        feats = json.load(r).get("features", [])
    if not feats:
        return None, None
    a = feats[0]["attributes"]
    zone, sub = a.get("FLD_ZONE") or "", (a.get("ZONE_SUBTY") or "").upper()
    if a.get("SFHA_TF") == "T" or zone.startswith(("A", "V")):
        return "high", zone
    if "0.2" in sub:
        return "moderate", zone
    if zone.startswith("X"):
        return "minimal", zone
    return None, zone

"""Land cover at a point from the USGS National Land Cover Database (NLCD 2021),
via the MRLC GeoServer WMS GetFeatureInfo endpoint (public, no key).

https://www.mrlc.gov/geoserver/mrlc_display/NLCD_2021_Land_Cover_L48/wms
One request per point; results are cached so reruns don't call the server again.
"""
import json
import time
import urllib.parse
import urllib.request
from pathlib import Path

URL = "https://www.mrlc.gov/geoserver/mrlc_display/NLCD_2021_Land_Cover_L48/wms"

# NLCD class -> (engine land_cover category, label)
CLASSES = {
    11: ("wetland", "Open water"), 12: ("barren", "Ice/snow"),
    21: ("developed", "Developed, open space"), 22: ("developed", "Developed, low intensity"),
    23: ("developed", "Developed, medium intensity"), 24: ("developed", "Developed, high intensity"),
    31: ("barren", "Barren land"), 41: ("forest", "Deciduous forest"), 42: ("forest", "Evergreen forest"),
    43: ("forest", "Mixed forest"), 52: ("shrubland", "Shrub/scrub"), 71: ("grassland", "Grassland"),
    81: ("agriculture", "Pasture/hay"), 82: ("agriculture", "Cultivated crops"),
    90: ("wetland", "Woody wetlands"), 95: ("wetland", "Emergent herbaceous wetlands"),
}


def nlcd_class(lat, lng, cache=None):
    """NLCD class code at a point (int), or None."""
    key = f"{lat:.5f},{lng:.5f}"
    store = json.loads(Path(cache).read_text()) if cache and Path(cache).exists() else {}
    if key in store:
        return store[key]
    d = 0.0005
    params = {
        "SERVICE": "WMS", "VERSION": "1.1.1", "REQUEST": "GetFeatureInfo",
        "LAYERS": "NLCD_2021_Land_Cover_L48", "QUERY_LAYERS": "NLCD_2021_Land_Cover_L48",
        "SRS": "EPSG:4326", "BBOX": f"{lng - d},{lat - d},{lng + d},{lat + d}",
        "WIDTH": 3, "HEIGHT": 3, "X": 1, "Y": 1, "INFO_FORMAT": "application/json",
    }
    req = urllib.request.Request(f"{URL}?{urllib.parse.urlencode(params)}",
                                 headers={"User-Agent": "powered-land-scout/0.1 (research prototype)"})
    with urllib.request.urlopen(req, timeout=60) as r:
        features = json.load(r).get("features") or []
    code = features[0]["properties"].get("PALETTE_INDEX") if features else None
    if cache:
        store[key] = code
        Path(cache).parent.mkdir(parents=True, exist_ok=True)
        Path(cache).write_text(json.dumps(store, indent=1))
    time.sleep(0.3)
    return code

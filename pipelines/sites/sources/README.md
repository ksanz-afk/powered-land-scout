# Site data sources

One module per source. Each returns plain dicts; `run.py` joins them into
candidate features. Log every source in `docs/data-sources.md` first.

| Module | Feature(s) | Status |
|---|---|---|
| `osm_substations.py` | `nearest_substation_km`, `substation_kv` | Working (OSM via Overpass) |
| HIFLD substations / transmission lines | same, cross-check | To add |
| `ercot_queue.py` | `county_queue_gw` | Working (ERCOT GIS Report, Texas) |
| `lbnl_queue.py` | `county_queue_gw` outside ERCOT | Working (LBNL Queued Up) |
| `txgio_parcels.py` | `acres`, candidate parcels | Working (Texas) |
| `memphis_parcels.py` | `acres`, candidate parcels, land use | Working (Shelby County, TN; land use from OpenStreetMap) |
| `fcc_fiber.py` | `fiber_km` (proxy) | Working (FCC fiber-served blocks + Census block points) |
| `aqueduct_water.py` | `water_stress` | Working (Aqueduct 4.0 + HydroBASINS level 6) |
| `fema_flood.py` | `flood_zone` | Working |
| `nlcd_landcover.py` | `land_cover` | Working (USGS NLCD 2021 point lookups) |

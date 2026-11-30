# Data sources

Log a source here before using it. Status: **candidate** (identified, not
used yet), **in use**, or **rejected** (with reason).

**Rules:** official APIs or terms-compliant access only. No Facebook or
Nextdoor scraping. Community data aggregated at county level, short excerpts
only, no personal data.

## Site identifier (Kat)

| Source | Gives | Coverage | Access / license | Status | Notes |
|---|---|---|---|---|---|
| [OpenStreetMap via Overpass](https://wiki.openstreetmap.org/wiki/Power_networks/United_States) | Substations and voltage | US, uneven | Free API; ODbL: attribute OSM, derived databases shared under ODbL | **In use** (`sources/osm_substations.py`) | Taylor County test: 56 substations, all voltage-tagged (2026-11-22). Send a User-Agent; cache responses. |
| [HIFLD electric substations](https://catalog.data.gov/dataset/electric-substations-c633a) / [transmission lines](https://catalog.data.gov/dataset/electric-power-transmission-lines) | Substations, lines by voltage | National | Public via data.gov; some HIFLD data moved to a restricted platform | Candidate | Cross-check OSM gaps. Check currency of each layer. |
| [LBNL Queued Up](https://emp.lbl.gov/queues) | Interconnection queue by project, county | ~98% of US capacity | CC BY 4.0, attribute LBNL and GridTracker | Candidate | 2026 edition: data through end of 2025. For `county_queue_gw`. |
| [EIA-860](https://www.eia.gov/electricity/data/eia860/) | Power plants and generators, by county | National | Public domain | Candidate | Nearby generation as context. |
| [TxGIO StratMap land parcels](https://www.geographic.texas.gov/stratmap/land-parcels.html) | Parcels, acreage, land use (Texas) | Texas, most counties | Free; download the county zip from the TxGIO DataHub in a browser (the CDN blocks scripted downloads). Owner and mailing fields are never read. | **In use** for Taylor (2026 release, `stratmap26-landparcels_48441_lp`) via `sources/txgio_parcels.py` | 72,654 Taylor parcels; 1,343 pass the screen (100+ acres, not residential or exempt, within 10 km of a 115 kV+ substation); top 8, one per survey tract, go to the app. Land use from the state tax category, or the county's ag class (e.g. 1P = pasture) when missing. |
| [City of Memphis tax parcels](https://311.memphistn.gov/server/rest/services/311/ParcelCentroids/MapServer/1) | Parcel geometry and acreage for Shelby County, TN | Shelby County | Public ArcGIS service; queried for parcels of 100+ acres with `PARCELID` and `CALC_ACRE` only (no owner fields requested). Saved to `data/shelby/`. | **In use** for Shelby via `sources/memphis_parcels.py` | 526 parcels of 100+ acres; 438 pass the screen; top 8 to the app. No land-use field, so land use comes from OpenStreetMap. |
| [OpenStreetMap land use](https://wiki.openstreetmap.org/wiki/Key:landuse) | Land use, parks, protected areas | Shelby County | ODbL; Overpass `out geom` saved to `data/osm_47157_landuse.json` | **In use** for Shelby | Excludes residential, parks, protected land, airports, cemeteries, military, landfills. Most rural parcels are unmapped and count as neutral. |
| [r/memphis threads](https://www.reddit.com/r/memphis/comments/1le3bot/) | Resident comments on xAI and data centers | Memphis | Saved from a browser as .json into `data/reddit/` (not committed); no usernames stored | **In use**: 14 reviewed comments in `pipelines/community/inputs/shelby-reviewed.json` | Threads 1le3bot (Jun 2025), 1qb8o0v (Jan 2026), 1y8mnqy (Nov 2026). Quotes checked verbatim with `verify_quotes.py`. |
| [USGS NLCD 2021 land cover](https://www.mrlc.gov/data) | Land cover class at each candidate parcel | Lower 48 | Public domain; MRLC WMS GetFeatureInfo, one request per point, cached in `data/nlcd_points.json` | **In use** via `sources/nlcd_landcover.py` and `run.py enrich-landcover` | Fills land cover only where parcel records have none: all of Hood, 5 of 8 Shelby parcels; Taylor keeps its county land-use codes. One Hood parcel's center falls on open water and scores low. |
| [LBNL Queued Up](https://emp.lbl.gov/queues) (data file through 2025) | Active interconnection requests by county, nationwide | US | CC BY 4.0, attribute LBNL; browser download into `data/lbnl/` | **In use** for Shelby via `sources/lbnl_queue.py` and `run.py enrich-queue --lbnl` | Shelby 1.78 GW active. Texas keeps ERCOT's fresher monthly report; the two disagree for Hood (LBNL 2.0 GW vs ERCOT 0.76 GW), likely from vintage and category differences. |
| [ERCOT GIS Report](https://www.ercot.com/mp/data-products/data-product-details?id=PG7-200-ER) | Generation interconnection queue: project, county, point of interconnection, MW | ERCOT (Texas) | Free monthly xlsx; download in a browser into `data/ercot/`. Reads the "Project Details - Large Gen" sheet (active requests not yet in commercial operation). | **In use** for Taylor and Hood (October 2026 report) via `sources/ercot_queue.py` and `run.py enrich-queue` | Queued generation by county: Taylor 3.34 GW, Hood 0.76 GW. Generation queue, not large-load queue, so it measures how crowded local interconnection is rather than spare capacity. |
| [FCC National Broadband Map](https://broadbandmap.fcc.gov/data-download/nationwide-data) | Fiber-to-the-premises availability by census block | National | Public downloads (browser); attribute FCC | **In use** for Taylor, Hood (Texas file) and Shelby (Tennessee file), J26 release, Nov 24, 2026, via `sources/fcc_fiber.py` and `run.py enrich-fiber` | Proxy for fiber proximity, not long-haul routes (not public). Filter the 1 GB Texas file to the counties first: `unzip -p bdc_48_FibertothePremises_*.zip \| awk -F, 'NR==1 \|\| substr($11,1,5)=="48441"' > fiber.csv`. Taylor parcels 0.6-2.0 km from fiber; Hood 0.3-1.7 km. |
| [Census TIGER/Line 2020 blocks](https://www2.census.gov/geo/tiger/TIGER2020PL/LAYER/TABBLOCK/2020/) | Block internal points (lat/lng) | National, by county | Public domain | **In use** for fiber distance | `tl_2020_<fips>_tabblock20.zip`; only the .dbf is read. |
| [WRI Aqueduct 4.0](https://www.wri.org/data/aqueduct-global-maps-40-data) | Baseline water stress (0-5) | Global | CC BY 4.0, "Source: WRI Aqueduct, accessed on 2026-11-29" | **In use** for Taylor and Hood via `sources/aqueduct_water.py` and `run.py enrich-water` | Basin-level (HydroBASINS level 6), area-weighted across Aqueduct sub-units. Taylor parcels span two basins: 3.09 (High) and 1.77 (Low-medium); Hood 1.05 (Low-medium). Uses the annual baseline CSV; the geodatabase isn't read. |
| [HydroBASINS level 6](https://www.hydrosheds.org/products/hydrobasins) | Basin polygons keyed by Pfafstetter ID | Global | Free with attribution (HydroSHEDS license) | **In use** to locate parcels in Aqueduct basins | `hybas_na_lev06_v1c` from the North America levels 1-12 zip. |
| [FEMA National Flood Hazard Layer](https://hazards.fema.gov/arcgis/rest/services/public/NFHL/MapServer) | Flood zones | National (where mapped) | Public REST service | **In use** (`sources/fema_flood.py`, `build-candidates --flood`) | Looked up for each county's top 24 candidates; parcels in a 1% annual-chance zone are excluded. |
| USGS NLCD | Land cover | National | Public domain | Candidate | Not verified in this pass. |
| [Dominion hosting capacity maps](https://www.dominionenergy.com/HostingCapacity) | Distribution hosting capacity | Dominion territory | Public web tool | Candidate (limited) | Built for solar/EV, not large loads; no public large-load capacity map found for Dominion, ERCOT or TVA. |

| [US Census cartographic boundaries](https://www2.census.gov/geo/tiger/GENZ2023/shp/) | County polygons (1:20M) | National | Public domain | **In use** (`statewide.py`) | Assigns substations to counties for the statewide scan. |
| OpenStreetMap substations, statewide | All Texas substations with a voltage tag | Texas | ODbL | **In use** (`statewide.py`) | 5,517 substations; screening index per county. Overpass may be busy: retry with backoff. |
| [USGS National Map imagery](https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer) | Aerial imagery | National | Public domain | **In use** (proposal aerial view) | Attribution: USGS The National Map. |

## County public record

| Source | Used for |
|---|---|
| [Earthjustice (Oct 2024)](https://earthjustice.org/press/2024/granbury-residents-sue-local-bitcoin-mine-over-health-threatening-noise-pollution) | Hood County: noise lawsuit against a bitcoin mine |
| [Texas Tribune (Feb and Jun 2026)](https://www.texastribune.org/2026/06/02/texas-data-centers-hood-county-local-control-rural-water-power/) | Hood County: moratorium votes, rule changes, eight proposals over 7,600 acres |
| [KERA (Jun 2026)](https://www.keranews.org/government/2026-06-09/hood-county-approves-comanche-circle-data-center-without-conditions-after-contentious-meeting) | Hood County: Comanche Circle approval amid opposition |
| [Texas Public Radio (Oct 2026)](https://www.tpr.org/news/2026-10-13/hood-county-rejects-comanche-circle-data-center-settlement-permit-appeal) | Hood County: settlement rejected, permit appeal denied |

Hood County's community sentiment and issues are provisional, derived from this reporting, until reviewed comments replace them.

## Community scrubber (Dhruv)

| Source | Date and location | Use in Taylor Community |
|---|---|---|
| [Abilene discussion](https://www.reddit.com/r/Abilene/comments/1pf0ac8/datacenters/) | Individual comment links and dates in `pipelines/community/inputs/taylor-reviewed.json`. Reviewed Nov 25, 2026. | Ten selected accounts from one thread. Stance and topic counts describe this selection. County residence is unverified. |
| [Texas House written testimony](https://capitol.texas.gov/tlodocs/89R/handouts/C4502026040910001/f9b7e4d8-0a5a-409d-a0f7-efd9ab44c138.PDF#page=124) | Apr 9, 2026, PDF p. 124, an Abilene resident (name omitted). | One resident’s concerns about drought and work after construction. |
| [City of Abilene lake levels](https://abilenetx.gov/saveabilenewater) | Nov 23, 2026, November lake levels for Lake Fort Phantom Hill and Hubbard Creek Lake. | Combined available capacity was 40.9%, rounded to 41%. The city updates the page. |
| [Texas State Technical College graduation report](https://www.tstc.edu/blog/2026/06/23/first-cohort-of-data-center-operators-graduate-from-tstc/) | Jun 23, 2026, opening two paragraphs. | Twelve regional residents completed the first 15-week operator course in Abilene. The report establishes training completion only. |

## Education hub (Dhruv)

Manually curated from the four supplied documents. No scraping, API keys or live data collection. Original source text was reviewed on 2026-11-19; numerical summaries were checked on 2026-11-23. This records evidence review, not a new license or terms-of-service assessment. Only small document thumbnails and curated records are included; full PDFs stay local.

| Source | Coverage | Access | Status | Use and limits |
|---|---|---|---|---|
| [Virginia JLARC: Data Centers in Virginia](https://jlarc.virginia.gov/landing-2024-data-centers-in-virginia.asp) (December 9, 2024) | Virginia | Supplied PDF; original publisher link | In use, curated Learn example | 2024 modeled scenarios, not a current household forecast. Numerical summaries checked against Table 4-2, printed p. 48 (PDF p. 66), on 2026-11-23. |
| [Nature Energy: Data centres asymmetrically exacerbate energy burdens through wholesale price increases and regressive grid cost shifting](https://doi.org/10.1038/s41560-026-02163-x) (November 9, 2026) | US research | Supplied PDF; original publisher link | In use, curated Learn example | Main paper only; supplementary methods not supplied. Supporting source link in the Other tab. Publication date checked on the supplied PDF. |
| [Virginia SCC: In Biennial Review Ruling, SCC Creates New Class for Large-Scale Energy Users](https://www.scc.virginia.gov/about-the-scc/newsreleases/release/scc-issues-order-on-dev-biennial-review-2025/scc-rules-in-dev-biennial-review-case.html) (November 25, 2025) | Dominion Energy Virginia | Supplied PDF; original publisher link | In use, curated Learn example | Official decision announcement only; full order and tariff not assessed. Saved PDF p. 1. Supporting source link in the Other tab. |
| [Microsoft: Building Community-First AI Infrastructure](https://blogs.microsoft.com/on-the-issues/2026/01/13/community-first-ai-infrastructure/) (January 13, 2026) | US company policy | Supplied PDF; original publisher link | In use, curated Learn example | Company-reported commitments and MISO generation contracts, not verified operating supply or a site agreement. PDF pp. 1–2; numerical summary checked 2026-11-23. |

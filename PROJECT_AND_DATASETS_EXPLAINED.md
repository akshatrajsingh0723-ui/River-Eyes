# River Eyes — Explained in Simple Words

This guide explains **what River Eyes does**, **where every dataset comes from**, **every API it talks to**, and **why each one is used**, in plain, everyday language.

---

## 1. What Is This Application? (The 30-Second Summary)

River Eyes is **an interactive map of the world's rivers combined with real satellite sensors, scientific databases, and an AI assistant**.

It maps nearly **1 million river segments worldwide**, checks live flood risk, soil and earthquake history, measures **how muddy or algae-filled a river or lake is from space**, and finds good places along rivers to generate **hydropower electricity** for nearby cities.

> **The Golden Rule of How This App Works:**
> The AI **never guesses or invents numbers**. Scientific datasets and satellites measure the real numbers first (river flow, rainfall, elevation, soil, water colour). The AI is only used to **look at real satellite photos** and **explain those real numbers in simple words**. If the AI is offline or busy, every feature has a rule-based backup so the app still works.

---

## 2. What Does River Eyes Actually Do? (`frontend/river-eyes/`)

1. **Global River Explorer (~1 Million Rivers)**
   - Draws **998,251 river segments** across the planet, split into switchable layers (*Major*, *Large*, *Medium*, and *Small rivers & streams*), plus 12 quick-jump river basins (Ganga, Yamuna, Brahmaputra, Indus, Yangtze, Mekong, Amazon, Mississippi, Nile, Congo, Danube, Rhine).
   - **Smart River Snapping**: Global river databases are slightly coarse (~450 metres), so when you zoom in close on a satellite map, lines normally cut across river bends. River Eyes detects real water from satellite history and **snaps the river line onto the real water channel**.
   - **Hover & Pick Mode**: Move your mouse over any river and its main path from source to mouth lights up.

2. **Site Conditions (River Flow, Soil & Earthquakes)**
   - Click anywhere on the map to snap to the nearest river and see:
     - **River Flow**: Average historical water volume (`m³/s`), **today's flow** compared to normal for this time of year, and the **14-day flood peak forecast** compared to a typical 2-year flood.
     - **Topsoil (0–30 cm deep)**: Soil texture (e.g., sandy loam, clay), pH, percentage of clay/silt/sand/stones, density, and organic carbon.
     - **Earthquake History**: Count and list of the strongest **Magnitude 5.0+ earthquakes** within 150 km since 1970.

3. **Satellite Water Quality (`Sentinel-2`)**
   - Click a wide river, reservoir, or lake and press **"Analyse water quality here"**.
   - The app searches the last **120 days of Sentinel-2 satellite passes**, picks the clearest cloud-free days, keeps only open-water pixels (ignoring clouds, shadows, and riverbanks), and calculates two water-colour measurements:
     - **Turbidity (FNU)** — *how muddy, silty, or cloudy the water is* (clear water is under 10 FNU; very muddy floodwater is hundreds of FNU).
     - **Chlorophyll Index (NDCI)** — *how green/algae-rich the water is*, flagging possible algal blooms.
   - It shows the **trend across the last 3 clear satellite dates**, displays the **true-colour satellite photo**, and asks **Gemma 4** to inspect the photo (sediment plumes, sandbars, green coves). It also lists what satellites *cannot* measure (like *E. coli*, dissolved oxygen, heavy metals, or pH): lab samples are still needed for drinking safety.

4. **Hydropower / Small Dam Siting Engine (3 Modes)**
   - River Eyes screens for **run-of-river hydropower schemes**: a modest **15-metre weir** across a narrow valley that diverts part of the river along a ~6 km pipe/tunnel to a powerhouse downstream, generating electricity from the natural drop (`Power = efficiency × water density × gravity × flow × height drop`).
   - **Mode 1 — City Power Planner**: Type a city name (e.g., *Dehradun*), pick how much electricity it needs (**50 to 3,000 MW**) and a search radius (**50 to 400 km**). The server scans every major river in range, checks river steepness and valley narrowness using terrain tiles, checks topsoil and nearby M5+ earthquakes, scores each candidate out of 100 across 5 criteria (*Power*, *Narrow gorge*, *Near city*, *Soil/foundation*, *Few earthquakes*), and picks a non-overlapping set of sites. Each proposed site has a **Gemma 4 site review** button that runs a satellite hazard check on that spot (`backend/hazard.js`).
   - **Mode 2 — River Dam Atlas**: Picks one entire river (from the dropdown or clicked on the map), traces it from source to mouth, slices it into 30 km sections, and maps **every feasible hydropower site along the whole river**.
   - **Mode 3 — Single-River Stretch Screening API**: Scans ~120 km of river (60 km upstream and 60 km downstream of a point) at 1 km intervals.

5. **Gemma 4 Site Review (for dam sites)**
   - Grabs a **~6.5 km wide satellite photo** of the site, measures **slope and relief** around it, pulls **rainfall from the past 7 days and the next 3 days**, traces the **nearest river** and its **14-day flood forecast**, and checks the **topsoil**.
   - Feeds **both the photo and the numbers** to **Gemma 4**, which returns a danger level and hazard notes (flood, landslide, debris flow, erosion and sediment, low flow, glacial). Without an AI answer, a rule-based reading is shown instead and labelled as such.

6. **Aqua AI Assistant**
   - A slide-out chat drawer powered by **Gemma 4** that answers questions about hydropower maths, river water quality (like India's CPCB classes), flood risk, seismic safety, and soil foundations for the selected river. It refuses off-topic requests and never writes program code (`backend/ai-guard.js`).

---

## 3. Where Are the Datasets Taken From?

### Master Table of Datasets & Source Organisations

| Dataset | Stored Locally or Live? | Source Organisation(s) | Official Dataset / Portal Link |
| :--- | :---: | :--- | :--- |
| **1. HydroRIVERS v1.0** (Global River Network) | Local (`hydrorivers.bin`, `hydrorivers_geom.bin`) | [WWF](https://www.worldwildlife.org/) & [McGill University](https://www.mcgill.ca/) ([HydroSHEDS](https://www.hydrosheds.org/)) | [HydroRIVERS Product Page](https://www.hydrosheds.org/products/hydrorivers) |
| **2. ISRIC SoilGrids 2.0** (India 2 km Topsoil & Live 250 m Soil) | Local (`soil_india.bin`) + Live API | [ISRIC – World Soil Information](https://www.isric.org/) | [SoilGrids Portal](https://soilgrids.org/) |
| **3. AWS Terrain Tiles (Terrarium DEM)** & **Copernicus DEM** | Live PNG Tiles / API | [Amazon Web Services Open Data](https://opendata.aws/), [NASA SRTM](https://www.earthdata.nasa.gov/), [EU Copernicus](https://www.copernicus.eu/en) | [AWS Terrain Tiles Registry](https://registry.opendata.aws/terrain-tiles/) · [Open-Meteo Elevation](https://open-meteo.com/en/docs/elevation-api) |
| **4. JRC Global Surface Water** (1984–2021 Landsat Water Map) | Live PNG Tiles | [European Commission Joint Research Centre (JRC)](https://joint-research-centre.ec.europa.eu/) | [Global Surface Water Explorer](https://global-surface-water.appspot.com/) |
| **5. Copernicus GloFAS v4** (River Flow & 14-Day Flood Forecast) | Live API + Demo CSV | [EU Copernicus Emergency Management Service](https://emergency.copernicus.eu/) (via [Open-Meteo](https://open-meteo.com/)) | [GloFAS Official Portal](https://global-flood.emergency.copernicus.eu/) · [Open-Meteo Flood Docs](https://open-meteo.com/en/docs/flood-api) |
| **6. Open-Meteo Weather** (rainfall past 7 days + next 3 days) | Live API | [Open-Meteo](https://open-meteo.com/) | [Open-Meteo Forecast API](https://open-meteo.com/en/docs) |
| **7. ESA Copernicus Sentinel-2 L2A** (Multispectral Water Quality) | Live Satellite Data API | [European Space Agency (ESA)](https://www.esa.int/) & [Microsoft Planetary Computer](https://planetarycomputer.microsoft.com/) | [Planetary Computer Sentinel-2 Catalog](https://planetarycomputer.microsoft.com/dataset/sentinel-2-l2a) |
| **8. USGS ComCat Earthquakes** (M5.0+ since 1970) | Live API + Demo CSV | [United States Geological Survey (USGS)](https://www.usgs.gov/) | [USGS Earthquake Hazards Program](https://earthquake.usgs.gov/) |
| **9. Esri World Imagery & OSM Nominatim** | Live Map Tiles & Search API | [Esri](https://www.esri.com/), [OpenStreetMap Foundation](https://osmfoundation.org/) | [Esri World Imagery](https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f6a7f08febac2a9) · [Nominatim Search](https://nominatim.openstreetmap.org/) |

---

### Pre-Saved Offline Datasets (`backend/data/`)

Some datasets are huge or live on slow servers that take 20–30 seconds to answer. To make the app **fast** and **reliable when outside servers fail**, they were downloaded ahead of time with the scripts in `backend/scripts/` and packed into compact files in `backend/data/`.

### 1. HydroRIVERS v1.0 — Global River Network
- **Files in repo**: `backend/data/hydrorivers.bin` & `backend/data/hydrorivers_geom.bin` (built by `backend/scripts/build-rivers.py`)
- **Source Organisation**: **[HydroSHEDS](https://www.hydrosheds.org/)** — a partnership led by the **[World Wildlife Fund (WWF)](https://www.worldwildlife.org/)** and **[McGill University](https://www.mcgill.ca/)** (*Lehner & Grill, 2013*).
- **Dataset Link**: https://www.hydrosheds.org/products/hydrorivers
- **What is inside**: **998,251 river segments** — every river worldwide that drains at least `1,000 km²` of land (905,279 segments), **plus** finer detail across the India region down to streams draining `100 km²` (92,972 extra segments). For each segment: its path, length, upstream drainage area, average flow (`m³/s`), and which segment it flows into next (`NEXT_DOWN`).
- **Why it is used**:
  - Draws the interactive river map without needing an external map server.
  - Lets the app trace any river upstream to its source or downstream to the sea in milliseconds.
  - Provides the long-term average flow (`Q`) needed to calculate how many megawatts a hydropower site can produce.

### 2. ISRIC SoilGrids 2.0 — India Topsoil Grid
- **File in repo**: `backend/data/soil_india.bin` (built by `backend/scripts/build-soil-india.py`)
- **Source Organisation**: **[ISRIC – World Soil Information](https://www.isric.org/)** (Wageningen, Netherlands — *Poggio et al., 2021*, CC BY 4.0).
- **Dataset Links**: [SoilGrids Portal](https://soilgrids.org/) · [ISRIC SoilGrids Overview](https://www.isric.org/explore/soilgrids) · Web Coverage Service used: https://maps.isric.org/
- **What is inside**: A ~2 km (`0.02°`) grid covering the Indian subcontinent (`68°E–97.5°E, 6.5°N–37.5°N`), storing the top **0–30 cm of soil**: clay %, sand %, silt %, stones %, bulk density, organic carbon, and pH.
- **Why it is used**:
  - ISRIC's live SoilGrids API often takes **20 to 30 seconds** per click (or times out). This local file answers in **under 1 millisecond**.
  - SoilGrids masks out towns and open water as "no data". When someone clicks a town or a river in India, this grid searches outward up to **5–8 km** for the nearest real soil instead of failing.

### 3. Demo CSV Snapshots (`backend/datasets/*.csv`, built by `backend/scripts/export-datasets.js`)
- **Sources**: **[HydroSHEDS](https://www.hydrosheds.org/)**, **[EU Copernicus GloFAS](https://global-flood.emergency.copernicus.eu/)** (via **[Open-Meteo](https://open-meteo.com/)**), and the **[USGS Earthquake Hazards Program](https://earthquake.usgs.gov/)**.
- **Why it is used**: Small readable tables (`places.csv`, `hydrorivers_reaches_demo.csv`, `river_discharge_glofas_demo.csv`, `earthquakes_usgs_demo.csv`) with real numbers for 6 test locations (*Joshimath*, *Uttarkashi*, *Manaus*, *Cologne*, *Derna*, *Sindh*), so anyone can open them in Excel and see what the raw data looks like.

---

## 4. Every Live API Used & Why

Almost every scientific API below is **free and needs no API key**. Only the AI host (Google AI Studio or Amazon Bedrock) needs one.

### A. AI & Vision APIs

| API / Service | Source Organisation & Official Link | API Endpoint Used | Needs Key? | Where & Why It Is Used |
| :--- | :--- | :--- | :---: | :--- |
| **1. Amazon Bedrock Converse API** | **[Amazon Web Services (AWS)](https://aws.amazon.com/bedrock/)** | `https://bedrock-runtime.<region>.amazonaws.com/model/<id>/converse` | Optional (`BEDROCK_API_KEY` + `BEDROCK_MODEL_ID`) | **First choice for Gemma 4** (`backend/gemma.js`) when set. Used for Aqua, the water-quality reading and the dam-site review. |
| **2. Google AI Studio (Generative Language API)** | **[Google AI](https://ai.google.dev/)** ([Google AI Studio](https://aistudio.google.com/)) | `https://generativelanguage.googleapis.com/v1beta/models/<model>:generateContent` | Yes (`GEMINI_API_KEY`) | **Default host for [Gemma 4](https://deepmind.google/models/gemma/)** (the models in `GEMMA_MODELS`). If the first Gemma model is slow, the server starts a "hedged" backup call to the second one. If Gemma is unavailable, it falls back to the Gemini model(s) in `GEMINI_FALLBACK_MODEL`; if all AI is unavailable, features fall back to rule-based logic. |

### B. Terrain Elevation & Satellite Water-Alignment Tiles

| API / Service | Source Organisation & Official Link | API Endpoint Used | Needs Key? | Where & Why It Is Used |
| :--- | :--- | :--- | :---: | :--- |
| **3. AWS Open Data Terrain Tiles (Terrarium DEM)** | **[AWS Open Data Registry](https://registry.opendata.aws/terrain-tiles/)** / **[Tilezen (Mapzen)](https://github.com/tilezen/joerd)** (compiled from **[NASA SRTM](https://www.earthdata.nasa.gov/)**, **[USGS GMTED](https://www.usgs.gov/)** & **[NOAA ETOPO1](https://www.ncei.noaa.gov/)**) | `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png` | **No** | Decoded by a zero-dependency PNG reader in `backend/elevation.js` (`Elevation = R×256 + G + B/256 − 32768`). Used at **~38 m detail (zoom 12)** and **~300 m detail (zoom 9)** to (1) measure **riverbed drop and gorge width** for dam siting (`dam.js`) and (2) measure **hillslope steepness** for landslide risk (`hazard.js`). |
| **4. JRC Global Surface Water Occurrence Tiles** | **[European Commission Joint Research Centre (JRC)](https://joint-research-centre.ec.europa.eu/)** ([Global Surface Water Explorer](https://global-surface-water.appspot.com/), *Pekel et al., 2016*) | `https://storage.googleapis.com/global-surface-water/tiles2021/occurrence/{z}/{x}/{y}.png` | **No** | Read by `backend/water-snap.js` when zoomed in (`zoom ≥ 9`). Each pixel says how often Landsat saw water there between 1984 and 2021 (`0–100%`). Used to **move coarse river lines onto the real water channel**. |

### C. Weather, Floods & Elevation APIs

| API / Service | Source Organisation & Official Link | API Endpoint Used | Needs Key? | Where & Why It Is Used |
| :--- | :--- | :--- | :---: | :--- |
| **5. Open-Meteo Weather Forecast API** | **[Open-Meteo](https://open-meteo.com/)** | `https://api.open-meteo.com/v1/forecast` | **No** | **Last 7 days of rain + next 3 days of forecast rain** for the flood/landslide checks in the dam-site review (`hazard.js`). |
| **6. Open-Meteo Flood API (Copernicus GloFAS v4)** | **[EU Copernicus Emergency Management Service (GloFAS)](https://global-flood.emergency.copernicus.eu/)** & **[Open-Meteo](https://open-meteo.com/en/docs/flood-api)** | `https://flood-api.open-meteo.com/v1/flood` | **No** | **3 years of daily river flow (`m³/s`) plus a 14-day flood forecast** (`site.js`, `hazard.js`). Tells whether the river is running low, normal, or heading toward a flood peak compared to a 2-year flood. The server checks neighbouring 5 km grid cells against HydroRIVERS so it doesn't read a side creek instead of the main river. |
| **7. Open-Meteo Elevation API (Copernicus DEM 90 m)** | **[EU Copernicus DEM (GLO-90)](https://spacedata.copernicus.eu/collections/copernicus-digital-elevation-model)** via **[Open-Meteo](https://open-meteo.com/en/docs/elevation-api)** | `https://api.open-meteo.com/v1/elevation` | **No** | **Backup elevation source** (`dam.js`, `hazard.js`) when AWS Terrain Tiles fail to download. |

### D. Satellites, Live Soil, Earthquakes & Map Search APIs

| API / Service | Source Organisation & Official Link | API Endpoint Used | Needs Key? | Where & Why It Is Used |
| :--- | :--- | :--- | :---: | :--- |
| **8. Microsoft Planetary Computer (Sentinel-2 L2A)** | **[Microsoft Planetary Computer](https://planetarycomputer.microsoft.com/)** & **[ESA Copernicus Sentinel-2](https://www.esa.int/Applications/Observing_the_Earth/Copernicus/Sentinel-2)** | `https://planetarycomputer.microsoft.com/api/stac/v1/search` & `/api/data/v1/item/...` | **No** | **Satellite Water Quality** (`backend/water.js`). Searches recent Sentinel-2 passes (`10–20 m`) and downloads reflectance bands (Green `B03`, Red `B04`, Red-Edge `B05`, Near-Infrared `B08`, Scene Classification `SCL`) plus a true-colour photo to calculate **turbidity (Dogliotti 2015)** and **chlorophyll (Mishra & Mishra 2012 NDCI)**. |
| **9. ISRIC SoilGrids v2.0 Live REST API** | **[ISRIC – World Soil Information](https://www.isric.org/)** ([SoilGrids](https://soilgrids.org/)) | `https://rest.isric.org/soilgrids/v2.0/properties/query` & `/classification/query` | **No** | **250 m live topsoil data** and **WRB soil group names** for places **outside India** (`site.js`, and `soilgrids.js` for the dam-site review). |
| **10. USGS Earthquake Catalog API (ComCat)** | **[United States Geological Survey (USGS)](https://www.usgs.gov/programs/earthquake-hazards)** | `https://earthquake.usgs.gov/fdsnws/event/1/query` & `/count` | **No** | Every **M5.0+ earthquake since 1970** within **150 km** of a clicked site (`site.js`) or within **50 km** of each candidate dam (`dam.js`), penalising dam sites in active earthquake zones. |
| **11. Esri ArcGIS World Imagery** | **[Esri](https://www.esri.com/)** ([ArcGIS Living Atlas](https://livingatlas.arcgis.com/)) | `https://server.arcgisonline.com/ArcGIS/rest/services/...` | **No** | Background maps in River Eyes, and the **768×768 satellite snapshot** (~6.5 km wide) that **Gemma 4 inspects** in the dam-site review (`hazard.js`). |
| **12. OpenStreetMap Nominatim Geocoding API** | **[OpenStreetMap Foundation](https://osmfoundation.org/)** ([Nominatim](https://nominatim.org/)) | `https://nominatim.openstreetmap.org/search` | **No** | The **city search** in the City Power Planner: turns names like *"Dehradun"* into coordinates. |

*(UI libraries: the page loads **Leaflet 1.9.4** for maps and **Google Fonts** for typography.)*

---

## 5. How Fallbacks Keep the App Running (At a Glance)

- **AI**: `Amazon Bedrock (Gemma 4)` → `Google AI Studio (Gemma 4, hedged with a second Gemma model)` → `Gemini backup model` → `Rule-based readings`.
- **Soil**: `Local 2 km India grid (<1 ms, searches outward from towns/water)` → `Live ISRIC SoilGrids 250 m REST API`.
- **Elevation**: `AWS Terrarium PNG tiles (~38 m)` → `Open-Meteo Copernicus 90 m Elevation API`.

---

## 6. Quick Folder Map of the Codebase

- **`frontend/index.html`** — Opens River Eyes.
- **`frontend/river-eyes/index.html`** — Everything in the browser: river layers, hover/pick mode, City Power Planner, River Dam Atlas, Site Conditions, Sentinel-2 Water Quality, and the Aqua chat drawer.
- **`backend/server.js`** — Zero-dependency Node.js web server (built-in Node 22 features only — no `npm install` needed) serving the page and every `/api/v1/*` route.
- **`backend/*.js`** — The engines: `gemma.js` (AI), `ai-guard.js` (keeps Aqua on topic), `rivers.js` & `water-snap.js` (rivers), `dam.js` (hydropower siting), `water.js` (Sentinel-2 water quality), `site.js` (flow + soil + earthquakes), `hazard.js` (dam-site review), `elevation.js`, `soil.js`, `soilgrids.js`.
- **`backend/data/` & `backend/scripts/`** — The pre-built `.bin` datasets and the Python scripts that build them from the original sources.

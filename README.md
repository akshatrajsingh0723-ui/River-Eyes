# River Eyes

Rivers, water quality and hydropower siting on a world map, with **Aqua**, an assistant that answers
through Gemma 4.

## Project structure

```
frontend/                 everything the browser loads (served as-is)
  index.html              opens River Eyes
  river-eyes/             River Eyes app (river network, site conditions, water quality, City Power Planner, River Dam Atlas)
backend/                  Node.js server, no npm packages needed (Node 22+)
  server.js               HTTP server: serves frontend/ and every /api route
  gemma.js                shared Gemma 4 client (Amazon Bedrock → Google AI Studio → backup model)
  ai-guard.js             keeps Aqua on topic and code-free
  hazard.js               dam-site review: satellite image + terrain, flood, rain and soil data, read by Gemma 4
  dam.js                  hydropower screening: one river, a whole river (atlas), or a city's demand
  rivers.js               HydroRIVERS network: nearest river, tracing, map layer
  water-snap.js           centres close-up river lines on the real water (JRC Global Surface Water)
  water.js                water quality (turbidity, chlorophyll) from Sentinel-2 images
  site.js                 site conditions: soil, earthquakes, river flow
  soil.js                 instant India soil lookups (SoilGrids grid)
  soilgrids.js            full SoilGrids profile from the ISRIC API (outside India)
  elevation.js            elevation from AWS Terrain Tiles
  data/                   river network (HydroRIVERS) and India soil grid (SoilGrids), prebuilt
  datasets/               real data exports for the demo places (CSV) + sources and licences
  scripts/                rebuild data/ and datasets/ from the original sources
```

## Run locally

```
copy .env.example .env      # then add your keys to .env (never commit it)
npm start                   # or: node backend/server.js
```
Open http://localhost:8080 (it opens River Eyes). `river-eyes/index.html#plan` runs the City Power Planner demo.

## Deploy (Render, free)

`render.yaml` describes the service. Push this folder to GitHub, then on render.com:
**New → Blueprint →** pick the repository, paste the secret keys when asked, **Apply**.

## Keys (`.env`, or the host's environment settings)

| Variable | Needed for |
|---|---|
| `GEMINI_API_KEY` | Gemma 4 via Google AI Studio (Aqua, water quality, dam-site review) |
| `BEDROCK_API_KEY`, `BEDROCK_MODEL_ID`, `BEDROCK_REGION` | optional: Gemma 4 on Amazon Bedrock, tried first |

## Data sources

HydroRIVERS / HydroSHEDS (Lehner & Grill 2013) · GloFAS v4 via Open-Meteo · ISRIC SoilGrids 2.0 ·
ESA Sentinel-2 (Microsoft Planetary Computer) · JRC Global Surface Water (Pekel et al. 2016) ·
USGS earthquake catalogue · AWS Terrain Tiles · Esri World Imagery · Open-Meteo weather.
Details and citations: `backend/datasets/README.md`.

All results are screening estimates, not engineering or official hazard assessments.

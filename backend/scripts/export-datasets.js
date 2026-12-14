/**
 * Exports the REAL data the platform uses, for the demo places, as CSV files in datasets/.
 *
 *   node scripts/export-datasets.js
 *
 * Nothing here is invented: every row comes from a public dataset or API, and
 * datasets/README.md records the source, licence and retrieval time of each file.
 */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'datasets');
const rivers = require(path.join(ROOT, 'rivers.js'));

const PLACES = [
  { id: 'joshimath', name: 'Joshimath, Chamoli (India)', lat: 30.555, lon: 79.565 },
  { id: 'uttarkashi', name: 'Uttarkashi, Bhagirathi (India)', lat: 30.73, lon: 78.44 },
  { id: 'manaus', name: 'Amazon near Manaus (Brazil)', lat: -3.13, lon: -59.95 },
  { id: 'cologne', name: 'Rhine at Cologne (Germany)', lat: 50.94, lon: 6.96 },
  { id: 'derna', name: 'Derna (Libya)', lat: 32.76, lon: 22.64 },
  { id: 'sindh', name: 'Indus, Sindh (Pakistan)', lat: 26.2, lon: 68.37 },
];

const csvCell = v => {
  const s = v === null || v === undefined ? '' : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
function writeCsv(file, header, rows) {
  fs.writeFileSync(path.join(OUT, file), [header, ...rows].map(r => r.map(csvCell).join(',')).join('\n') + '\n');
  console.log(`  ${file}: ${rows.length} rows`);
  return rows.length;
}
async function getJson(url, opts = {}) {
  const res = await fetch(url, { ...opts, signal: AbortSignal.timeout(60000) });
  if (!res.ok) throw new Error(`HTTP ${res.status} ${(await res.text()).slice(0, 200)}`);
  return res.json();
}
const isoDay = t => new Date(t).toISOString().slice(0, 10);

// 1. Daily river discharge, last 3 years + 14-day forecast (GloFAS v4 via Open-Meteo) — no key
async function riverFlow(p) {
  const now = Date.now();
  const j = await getJson('https://flood-api.open-meteo.com/v1/flood' +
    `?latitude=${p.lat}&longitude=${p.lon}&daily=river_discharge` +
    `&start_date=${isoDay(now - 3 * 365 * 864e5)}&end_date=${isoDay(now + 14 * 864e5)}`);
  return { cell: [j.latitude, j.longitude], time: j.daily.time, q: j.daily.river_discharge };
}

// 2. Earthquakes M5+ within 150 km since 1970 (USGS ComCat) — no key
async function earthquakes(p) {
  const j = await getJson('https://earthquake.usgs.gov/fdsnws/event/1/query?format=geojson' +
    `&latitude=${p.lat}&longitude=${p.lon}&maxradiuskm=150&minmagnitude=5&starttime=1970-01-01&orderby=time`);
  return j.features || [];
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const retrieved = new Date().toISOString();
  const counts = {};

  console.log('HydroRIVERS reaches within 50 km of each place…');
  const riverRows = [];
  for (const p of PLACES) {
    for (const i of rivers.within(p.lat, p.lon, 50, rivers.MAJOR_KM2)) {
      const d = rivers.load();
      riverRows.push([p.id, d.id[i], d.next[i], d.main[i], d.order[i], d.lengthKm[i].toFixed(2), d.distDnKm[i].toFixed(1),
        Math.round(d.uplandKm2[i]), d.dischargeCms[i].toFixed(2), (d.y0[i] / 1e5).toFixed(5), (d.x0[i] / 1e5).toFixed(5), (d.y1[i] / 1e5).toFixed(5), (d.x1[i] / 1e5).toFixed(5)]);
    }
  }
  counts.rivers = writeCsv('hydrorivers_reaches_demo.csv',
    ['place', 'hyriv_id', 'next_down', 'main_riv', 'strahler_order', 'length_km', 'dist_to_mouth_km', 'upstream_area_km2', 'mean_discharge_m3s', 'start_lat', 'start_lon', 'end_lat', 'end_lon'], riverRows);

  console.log('River discharge (GloFAS via Open-Meteo)…');
  const flowRows = [];
  for (const p of PLACES) {
    try {
      const f = await riverFlow(p);
      f.time.forEach((t, i) => flowRows.push([p.id, f.cell[0], f.cell[1], t, f.q[i], t > isoDay(Date.now()) ? 'forecast' : 'reanalysis/nowcast']));
    } catch (err) { console.warn(`   ${p.id}: unavailable (${err.message})`); }
  }
  counts.flow = writeCsv('river_discharge_glofas_demo.csv', ['place', 'grid_lat', 'grid_lon', 'date', 'discharge_m3s', 'kind'], flowRows);

  console.log('Earthquakes (USGS)…');
  const eqRows = [];
  for (const p of PLACES) {
    try {
      for (const f of await earthquakes(p)) {
        const [lon, lat, depth] = f.geometry.coordinates;
        eqRows.push([p.id, new Date(f.properties.time).toISOString(), f.properties.mag, f.properties.magType, lat, lon, depth, f.properties.place, f.id]);
      }
    } catch (err) { console.warn(`   ${p.id}: unavailable (${err.message})`); }
  }
  counts.quakes = writeCsv('earthquakes_usgs_demo.csv', ['place', 'time_utc', 'magnitude', 'mag_type', 'lat', 'lon', 'depth_km', 'usgs_place', 'usgs_event_id'], eqRows);

  writeCsv('places.csv', ['place', 'name', 'lat', 'lon'], PLACES.map(p => [p.id, p.name, p.lat, p.lon]));

  fs.writeFileSync(path.join(OUT, 'README.md'), `# Datasets

Real data used by River Eyes, exported for the demo places in \`places.csv\`.
Regenerate with \`node scripts/export-datasets.js\`. Retrieved: ${retrieved}.

The live app queries the same sources on demand for any place on Earth; these files are snapshots.

| File | Rows | Source | Licence / terms |
|---|---|---|---|
| \`hydrorivers_reaches_demo.csv\` | ${counts.rivers} | HydroRIVERS v1.0 (HydroSHEDS): river reaches within 50 km (catchment >= 1000 km2; >= 100 km2 in the India region). The full network (998,251 reaches: 905,279 worldwide + 92,972 extra in the India region) is in \`data/hydrorivers.bin\` + \`data/hydrorivers_geom.bin\`, built by \`scripts/build-rivers.py\`. India soil grid: \`data/soil_india.bin\` (\`scripts/build-soil-india.py\`). | HydroSHEDS licence, attribution required |
| \`river_discharge_glofas_demo.csv\` | ${counts.flow} | GloFAS v4 daily river discharge (Copernicus Emergency Management Service) via Open-Meteo Flood API | CC BY 4.0 |
| \`earthquakes_usgs_demo.csv\` | ${counts.quakes} | USGS ComCat earthquakes M5+ within 150 km since 1970 | Public domain |

Also used live (not exported): ISRIC SoilGrids 2.0 (CC BY 4.0), AWS Terrain Tiles (various open DEMs),
Esri World Imagery (attribution required), Open-Meteo weather (CC BY 4.0).

## Citations
- Lehner, B., Grill, G. (2013). Global river hydrography and network routing: baseline data and new approaches to study the world's large river systems. *Hydrological Processes*, 27(15), 2171-2186.
- Harrigan, S. et al. (2020). GloFAS-ERA5 operational global river discharge reanalysis 1979-present. *Earth System Science Data*, 12, 2043-2060.
- Poggio, L. et al. (2021). SoilGrids 2.0: producing soil information for the globe with quantified spatial uncertainty. *SOIL*, 7, 217-240.
`);
  console.log('  README.md written');
})();

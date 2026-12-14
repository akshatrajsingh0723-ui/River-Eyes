/**
 * River Eyes — global soil profile from ISRIC SoilGrids 2.0 (soilgrids.js)
 * =======================================================================
 * Used by hazard.js outside India (inside India, soil.js answers instantly from a local grid).
 * Cached per ~100 m cell; SoilGrids is a fair-use limited API.
 */
'use strict';

const SOILGRIDS = 'https://rest.isric.org/soilgrids/v2.0';
const SOIL_PROPS = {
  clay: 'Clay', sand: 'Sand', silt: 'Silt', phh2o: 'pH (water)', soc: 'Organic carbon',
  nitrogen: 'Nitrogen', bdod: 'Bulk density', cec: 'Cation exchange capacity', cfvo: 'Coarse fragments',
};
const SOIL_DEPTHS = ['0-5cm', '5-15cm', '15-30cm', '30-60cm', '60-100cm', '100-200cm'];
const soilCache = new Map();

async function getSoil(lat, lng, fetchImpl, timeoutMs = 5000) {
  const key = `${lat.toFixed(3)},${lng.toFixed(3)}`;
  if (soilCache.has(key)) return soilCache.get(key);
  const job = (async () => {
    const q = new URLSearchParams({ lon: String(lng), lat: String(lat), value: 'mean' });
    Object.keys(SOIL_PROPS).forEach(p => q.append('property', p));
    SOIL_DEPTHS.forEach(d => q.append('depth', d));
    const [props, cls] = await Promise.all([
      fetchJson(`${SOILGRIDS}/properties/query?${q}`, timeoutMs, fetchImpl),
      fetchJson(`${SOILGRIDS}/classification/query?lon=${lng}&lat=${lat}&number_classes=3`, timeoutMs, fetchImpl)
        .catch(() => null),
    ]);
    return summariseSoil(props, cls);
  })().catch(err => {
    console.warn('[soilgrids] SoilGrids unavailable:', err.message);
    soilCache.delete(key); // retry next time
    return null;
  });
  soilCache.set(key, job);
  return job;
}

async function fetchJson(url, timeoutMs, fetchImpl) {
  const res = await fetchImpl(url, { signal: AbortSignal.timeout(timeoutMs), headers: { accept: 'application/json' } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

/** SoilGrids JSON → compact text for the prompt (values converted to real units). */
function summariseSoil(props, cls) {
  const layers = props?.properties?.layers;
  if (!Array.isArray(layers) || !layers.length) return null;
  const lines = [];
  let hasValue = false;
  for (const layer of layers) {
    const label = SOIL_PROPS[layer.name] || layer.name;
    const factor = Number(layer.unit_measure?.d_factor) || 1;
    const unit = layer.unit_measure?.target_units || '';
    const cells = (layer.depths || []).map(d => {
      const v = d?.values?.mean;
      if (v === null || v === undefined) return `${d.label}: n/a`;
      hasValue = true;
      return `${d.label}: ${+(v / factor).toFixed(2)}`;
    });
    lines.push(`- ${label} (${unit}): ${cells.join(', ')}`);
  }
  if (!hasValue) return { text: 'SoilGrids has no soil data at this exact point (often water, ice or built-up land).', hasData: false };
  const classes = (cls?.wrb_class_probability || []).slice(0, 3)
    .map(([name, p]) => `${name} (${p}%)`).join(', ');
  const header = cls?.wrb_class_name ? `Most likely WRB soil group: ${cls.wrb_class_name}${classes ? ` — top classes: ${classes}` : ''}` : '';
  return { text: [header, ...lines].filter(Boolean).join('\n'), hasData: true };
}

module.exports = { getSoil, summariseSoil };

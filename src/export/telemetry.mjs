/** Pure SI telemetry serializers (RFC-4180 CSV & structured JSON) + URL hash deep-link helpers. */

export const MODULE_DISCIPLINE_MAP = Object.freeze({
  'bio-dna': 'bio',
  'bio-neuron': 'bio',
  'bio-microscopy': 'bio',
  'bio-cell': 'bio',
  'bio-osmosis': 'bio',
  'bio-mendel': 'bio',
  'chem-vsepr': 'chem',
  'chem-kinetics': 'chem',
  'chem-ph': 'chem',
  'chem-gas': 'chem',
  'chem-stoich': 'chem',
  'chem-atomic': 'chem',
  'phys-waves': 'phys',
  'phys-kepler': 'phys',
  'phys-projectile': 'phys',
  'phys-optics': 'phys',
  'phys-circuits': 'phys',
  'phys-energy': 'phys',
});

function escapeCsvCell(value) {
  if (value === null || value === undefined) return '';
  if (typeof value === 'number') {
    return Number.isNaN(value) ? '' : String(value);
  }
  const raw = String(value);
  if (/[",\r\n]/.test(raw)) {
    return `"${raw.replace(/"/g, '""')}"`;
  }
  return raw;
}

/**
 * Serializes an array of plain SI sample objects into an RFC-4180 compliant CSV string.
 */
export function serializeTelemetryCsv(samples) {
  if (!Array.isArray(samples)) {
    throw new TypeError('samples debe ser un arreglo de objetos de telemetria.');
  }
  if (samples.length === 0) return '';

  const headers = [];
  const seen = new Set();
  for (const row of samples) {
    if (!row || typeof row !== 'object') continue;
    for (const key of Object.keys(row)) {
      if (!seen.has(key)) {
        seen.add(key);
        headers.push(key);
      }
    }
  }
  if (headers.length === 0) return '';

  const lines = [headers.map(escapeCsvCell).join(',')];
  for (const row of samples) {
    const cells = headers.map((h) => escapeCsvCell(row?.[h]));
    lines.push(cells.join(','));
  }
  return lines.join('\n');
}

/**
 * Serializes metadata and SI telemetry samples into a formatted v2.1.0 JSON document.
 */
export function serializeTelemetryJson(metadata = {}, samples = []) {
  if (!Array.isArray(samples)) {
    throw new TypeError('samples debe ser un arreglo de objetos de telemetria.');
  }
  const meta = metadata && typeof metadata === 'object' ? metadata : {};
  const payload = {
    schemaVersion: '2.1.0',
    lab: 'open-science-3d-lab',
    units: 'SI',
    exportedAt: meta.exportedAt ?? new Date().toISOString(),
    module: meta.module ?? 'unknown',
    parameters: meta.parameters ?? {},
    sampleCount: samples.length,
    samples,
  };
  return JSON.stringify(payload, null, 2);
}

/**
 * Formats a reproducible shareable URL query string (`?module=<moduleId>&...`).
 */
export function formatExperimentQuery(moduleId, params = {}) {
  const mod = MODULE_DISCIPLINE_MAP[moduleId] ? moduleId : 'bio-dna';
  const search = new URLSearchParams();
  search.set('module', mod);
  if (params && typeof params === 'object') {
    for (const [k, v] of Object.entries(params)) {
      if (k === 'module' || k === 'mod') continue;
      if (v !== undefined && v !== null && v !== '') {
        search.set(k, String(v));
      }
    }
  }
  return `?${search.toString()}`;
}

/**
 * Parses a query string or full URL (`?module=phys-kepler&gm=45&v0=2.8`) into
 * `{ moduleId, discipline, params }`. Also accepts `mod` as an alias for `module`.
 * Returns `null` if no valid module parameter is present.
 */
export function parseExperimentQuery(searchOrUrl = '') {
  const raw = String(searchOrUrl ?? '').trim();
  if (!raw) return null;

  let queryPart = raw;
  const qIndex = raw.indexOf('?');
  if (qIndex >= 0) {
    queryPart = raw.slice(qIndex + 1);
  }
  const hashIndex = queryPart.indexOf('#');
  if (hashIndex >= 0) {
    queryPart = queryPart.slice(0, hashIndex);
  }
  if (!queryPart) return null;

  const search = new URLSearchParams(queryPart);
  const mod = search.get('module') ?? search.get('mod');
  if (!mod || !MODULE_DISCIPLINE_MAP[mod]) return null;

  const params = {};
  for (const [k, v] of search.entries()) {
    if (k !== 'module' && k !== 'mod') params[k] = v;
  }
  return {
    moduleId: mod,
    discipline: MODULE_DISCIPLINE_MAP[mod],
    params,
  };
}

/**
 * Resolves shareable experiment state from URL search (`?module=...`) with
 * backward-compatible fallback to URL hash (`#mod=...`).
 */
export function resolveShareableState({ search = '', hash = '' } = {}) {
  return parseExperimentQuery(search) ?? parseDeepLinkHash(hash);
}

/**
 * Builds a deterministic, filesystem-safe filename for exported SI telemetry.
 */
export function buildTelemetryFilename(moduleId, ext = 'csv', timestamp = new Date()) {
  const mod = MODULE_DISCIPLINE_MAP[moduleId] ? moduleId : 'bio-dna';
  const cleanExt = String(ext ?? 'csv').replace(/[^a-z0-9]/gi, '').toLowerCase() || 'csv';
  const iso = (timestamp instanceof Date ? timestamp : new Date(timestamp))
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d+Z$/, 'Z');
  return `open-science-3d-lab_${mod}_${iso}.${cleanExt}`;
}

/**
 * Formats a shareable URL hash deep-link (`#mod=<moduleId>&...`).
 */
export function formatDeepLinkHash(moduleId, params = {}) {
  const mod = MODULE_DISCIPLINE_MAP[moduleId] ? moduleId : 'bio-dna';
  const search = new URLSearchParams();
  search.set('mod', mod);
  if (params && typeof params === 'object') {
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== null && v !== '') {
        search.set(k, String(v));
      }
    }
  }
  return `#${search.toString()}`;
}

/**
 * Parses a URL hash (`#mod=bio-neuron&drug=TTX`) into `{ moduleId, discipline, params }`.
 * Returns `null` if no valid `mod` parameter is present.
 */
export function parseDeepLinkHash(hash = '') {
  const clean = String(hash ?? '').replace(/^#/, '').trim();
  if (!clean) return null;

  // Support both `#mod=bio-neuron&...` and shorthand `#bio-neuron`
  if (MODULE_DISCIPLINE_MAP[clean]) {
    return {
      moduleId: clean,
      discipline: MODULE_DISCIPLINE_MAP[clean],
      params: {},
    };
  }

  const search = new URLSearchParams(clean);
  const mod = search.get('mod');
  if (!mod || !MODULE_DISCIPLINE_MAP[mod]) return null;

  const params = {};
  for (const [k, v] of search.entries()) {
    if (k !== 'mod') params[k] = v;
  }
  return {
    moduleId: mod,
    discipline: MODULE_DISCIPLINE_MAP[mod],
    params,
  };
}

/**
 * Browser helper to trigger a 1-click file download from serialized text content.
 */
export function downloadTextFile(content, filename, mimeType = 'text/csv;charset=utf-8') {
  if (typeof Blob === 'undefined' || typeof URL === 'undefined' || typeof document === 'undefined') {
    return false;
  }
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}

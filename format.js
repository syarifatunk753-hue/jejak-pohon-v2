const HTML_ESCAPES = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => HTML_ESCAPES[char]);
}

function toDate(value) {
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatStoryDate(value, { long = false } = {}) {
  const date = toDate(value);
  if (!date) return 'Tanggal tidak tersedia';
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: long ? 'long' : 'short',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  })
    .format(date)
    .replace(/\./g, '');
}

export function formatDateTime(value) {
  const date = toDate(value);
  if (!date) return 'Tanggal tidak tersedia';
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Jakarta',
  }).format(date);
}

export function isValidLat(value) {
  return Number.isFinite(value) && value >= -90 && value <= 90;
}

export function isValidLon(value) {
  return Number.isFinite(value) && value >= -180 && value <= 180;
}

export function hasCoords(story) {
  return Boolean(story) && isValidLat(story.lat) && isValidLon(story.lon);
}

export function formatCoordinate(value) {
  if (!Number.isFinite(value)) return '—';
  const normalized = Math.abs(value) < 0.00005 ? 0 : value;
  return normalized.toFixed(4);
}

export function formatCoordinates(lat, lon) {
  if (!isValidLat(lat) || !isValidLon(lon)) return 'Lokasi belum ditandai';
  return `Lat ${formatCoordinate(lat)} · Lon ${formatCoordinate(lon)}`;
}

export function formatCoordinatesLong(lat, lon) {
  if (!isValidLat(lat) || !isValidLon(lon)) return 'Lokasi belum ditandai';
  return `Lat ${lat.toFixed(6)}, Lon ${lon.toFixed(6)}`;
}

export function truncate(text, maxLength = 140) {
  const clean = String(text ?? '')
    .replace(/\s+/g, ' ')
    .trim();
  if (clean.length <= maxLength) return clean;
  const cut = clean.slice(0, maxLength - 1);
  const lastSpace = cut.lastIndexOf(' ');
  return `${cut.slice(0, lastSpace > maxLength * 0.6 ? lastSpace : cut.length).trimEnd()}…`;
}

export function deriveTitle(text, maxLength = 64) {
  const clean = String(text ?? '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!clean) return 'Cerita tanpa judul';
  const firstSentence = clean.split(/[.!?]/)[0].trim();
  const base = firstSentence.length >= 12 ? firstSentence : clean;
  return truncate(base, maxLength).replace(/…$/, '');
}

export function formatApiDescription(title, description) {
  return `${String(title).trim()}\n\n${String(description).trim()}`;
}

export function parseApiDescription(rawDescription) {
  const raw = String(rawDescription ?? '').trim();
  if (!raw) return { title: 'Cerita tanpa judul', description: '' };

  const lines = raw.split(/\r?\n/);
  const firstLine = lines[0].trim();
  const rest = lines.slice(1).join('\n').trim();

  const looksLikeTitle = firstLine.length >= 4 && firstLine.length <= 90 && rest.length >= 12;
  if (looksLikeTitle) {
    return { title: firstLine.replace(/^judul:\s*/i, ''), description: rest };
  }
  return { title: deriveTitle(raw), description: raw };
}

export function initials(name) {
  const parts = String(name ?? '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'JP';
  return parts
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
}

export function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toLocaleString('id-ID', { maximumFractionDigits: 1 })} MB`;
}

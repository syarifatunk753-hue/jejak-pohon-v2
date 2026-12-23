const env = import.meta.env ?? {};
const DEFAULT_API_BASE_URL = 'https://story-api.dicoding.dev/v1';

function normalizeBaseUrl(value) {
  return String(value ?? '')
    .trim()
    .replace(/\/+$/, '');
}

// undefined = pakai bawaan; string kosong = paksa mode lokal tanpa Story API.
const apiBaseUrl =
  env.VITE_STORY_API_BASE_URL === undefined
    ? DEFAULT_API_BASE_URL
    : normalizeBaseUrl(env.VITE_STORY_API_BASE_URL);

export const APP_CONFIG = Object.freeze({
  name: 'Jejak Pohon',
  apiBaseUrl,
  requestTimeoutMs: 15000,
  mapCenter: [-6.9015, 107.6135],
  mapZoom: 14,
  maxUploadBytes: 5 * 1024 * 1024,
  apiPhotoLimitBytes: 1024 * 1024,
  storageKeys: Object.freeze({
    session: 'jejakpohon:session:v1',
    localStories: 'jejakpohon:local-stories:v1',
    remoteCache: 'jejakpohon:remote-cache:v1',
    flash: 'jejakpohon:flash:v1',
  }),
  fallbackImageUrl: new URL('../public/sample-tree.svg', import.meta.url).href,
});

export const BASE_LAYERS = Object.freeze([
  {
    id: 'osm',
    label: 'Jalan',
    layerName: 'OpenStreetMap',
    type: 'online',
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    options: {
      subdomains: 'abc',
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors',
    },
  },
  {
    id: 'topo',
    label: 'Topografi',
    layerName: 'OpenTopoMap',
    type: 'online',
    url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
    options: {
      subdomains: 'abc',
      maxZoom: 19,
      maxNativeZoom: 17,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors, SRTM | &copy; <a href="https://opentopomap.org" target="_blank" rel="noopener noreferrer">OpenTopoMap</a> (CC-BY-SA)',
    },
  },
  {
    id: 'udara',
    label: 'Udara',
    layerName: 'Citra Udara (Esri)',
    type: 'online',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    options: {
      maxZoom: 19,
      attribution:
        'Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics, and the GIS User Community',
    },
  },
  {
    id: 'ilustrasi',
    label: 'Ilustrasi',
    layerName: 'Ilustrasi lokal (offline)',
    type: 'offline',
  },
]);

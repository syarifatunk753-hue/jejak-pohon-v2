import L from 'leaflet';
import { BASE_LAYERS } from '../config.js';
import { createOfflineIllustrationLayer } from './offline-map-layer.js';

const TILE_ERROR_THRESHOLD = 3;
const FALLBACK_LAYER_ID = 'ilustrasi';

export function getBaseLayerMeta(id) {
  return BASE_LAYERS.find((layer) => layer.id === id) ?? BASE_LAYERS[0];
}

export function createBaseLayers() {
  const layers = {};
  for (const definition of BASE_LAYERS) {
    layers[definition.id] =
      definition.type === 'offline'
        ? createOfflineIllustrationLayer()
        : L.tileLayer(definition.url, { ...definition.options });
  }
  return layers;
}

/**
 * Mengelola pergantian base layer dari kontrol HTML aksesibel (radio/select),
 * menyinkronkan status terpilih, dan beralih otomatis ke ilustrasi lokal
 * ketika tile online gagal dimuat.
 */
export function createLayerManager({
  map,
  layers,
  initialId = 'osm',
  radioContainer = null,
  select = null,
  onStatus = null,
}) {
  const errorCounts = new Map();
  let activeId = layers[initialId] ? initialId : Object.keys(layers)[0];
  let activeLayer = layers[activeId];
  let destroyed = false;

  const setStatus = (message = '') => {
    if (typeof onStatus === 'function') onStatus(message);
  };

  const syncControls = () => {
    if (radioContainer) {
      radioContainer.querySelectorAll('input[data-layer-id]').forEach((input) => {
        input.checked = input.dataset.layerId === activeId;
      });
    }
    if (select) select.value = activeId;
  };

  const handleTileError = (id) => {
    if (destroyed || id !== activeId) return;
    const count = (errorCounts.get(id) ?? 0) + 1;
    errorCounts.set(id, count);
    if (count < TILE_ERROR_THRESHOLD) return;

    errorCounts.set(id, 0);
    map.removeLayer(activeLayer);
    activeId = FALLBACK_LAYER_ID;
    activeLayer = layers[FALLBACK_LAYER_ID];
    activeLayer.addTo(map);
    syncControls();
    setStatus(
      'Tile peta online belum dapat dimuat. Peta beralih ke ilustrasi lokal; kamu bisa mencoba layer online lagi kapan saja.',
    );
  };

  const handleTileLoad = (id) => {
    if (errorCounts.get(id)) errorCounts.set(id, 0);
  };

  Object.entries(layers).forEach(([id, layer]) => {
    if (typeof layer.on === 'function' && id !== FALLBACK_LAYER_ID) {
      layer.on('tileerror', () => handleTileError(id));
      layer.on('tileload', () => handleTileLoad(id));
    }
  });

  const setBaseLayer = (id, { silent = false } = {}) => {
    if (destroyed || !layers[id] || id === activeId) return;
    map.removeLayer(activeLayer);
    activeId = id;
    activeLayer = layers[id];
    errorCounts.set(id, 0);
    activeLayer.addTo(map);
    syncControls();
    if (!silent) setStatus('');
  };

  const handleRadioChange = (event) => {
    const input = event.target.closest('input[data-layer-id]');
    if (!input) return;
    setBaseLayer(input.dataset.layerId);
  };

  const handleSelectChange = (event) => {
    setBaseLayer(event.target.value);
  };

  radioContainer?.addEventListener('change', handleRadioChange);
  select?.addEventListener('change', handleSelectChange);

  activeLayer.addTo(map);
  syncControls();

  if (radioContainer && select) {
    select.hidden = true;
  }

  return {
    getActiveId: () => activeId,
    getActiveLayer: () => activeLayer,
    setBaseLayer,
    destroy() {
      destroyed = true;
      radioContainer?.removeEventListener('change', handleRadioChange);
      select?.removeEventListener('change', handleSelectChange);
      Object.values(layers).forEach((layer) => {
        layer.off?.();
        if (map.hasLayer(layer)) map.removeLayer(layer);
      });
    },
  };
}

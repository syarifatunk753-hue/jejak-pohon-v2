import L from 'leaflet';
import { APP_CONFIG, BASE_LAYERS } from '../config.js';
import { createLocalStory, createRemoteStory } from '../data/story-repository.js';
import { isAbortError } from '../data/story-api.js';
import { getSession } from '../store/session.js';
import {
  escapeHtml,
  formatBytes,
  formatCoordinatesLong,
  isValidLat,
  isValidLon,
} from '../utils/format.js';
import { preparePhotoForSubmit, validateImageFile } from '../utils/image.js';
import { createBaseLayers, createLayerManager } from '../utils/map-layers.js';
import { prefersReducedMotion } from '../utils/view-transition.js';

const ICONS = {
  leaf: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M5 19c0-8 5.5-13 14-14 .5 8.5-4.5 14-13 14"/><path d="M5 19c3-4.5 6.5-7.5 10.5-9.5"/></svg>`,
  upload: `<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 16V5"/><path d="M7.5 9.5 12 5l4.5 4.5"/><path d="M4 15v3.5A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5V15"/></svg>`,
  locate: `<svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="10" cy="10" r="4"/><path d="M10 2v2.6M10 15.4V18M2 10h2.6M15.4 10H18"/><circle cx="10" cy="10" r="1" fill="currentColor" stroke="none"/></svg>`,
  check: `<svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="10" cy="10" r="7.5"/><path d="M6.5 10.2l2.4 2.4 4.6-5"/></svg>`,
  info: `<svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="10" cy="10" r="7.5"/><path d="M10 9v4.5"/><circle cx="10" cy="6.4" r=".8" fill="currentColor" stroke="none"/></svg>`,
  close: `<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M5 5l10 10M15 5 5 15"/></svg>`,
};

function buildLayerOptions() {
  return BASE_LAYERS.map(
    (layer) => `<option value="${layer.id}">${escapeHtml(layer.label)} — ${escapeHtml(layer.layerName)}</option>`,
  ).join('');
}

function buildMarkup({ willPublishRemote, session, apiEnabled }) {
  const displayName = escapeHtml(session?.name ?? '');
  const lockedAuthor = Boolean(session?.name);
  const submitLabel = willPublishRemote ? 'Terbitkan cerita' : 'Simpan cerita';
  const note = willPublishRemote
    ? 'Cerita dikirim ke Story API Jejak Pohon, lalu salinannya disimpan di perangkat ini agar tetap tampil saat offline.'
    : 'Cerita dan fotonya disimpan di perangkat ini. Masuk ke akun agar ceritamu ikut terbit ke komunitas.';

  const modeNote = willPublishRemote
    ? `<div class="mode-note mode-note--account">
        <span class="mode-note__icon" aria-hidden="true">${ICONS.check}</span>
        <p><strong>Masuk sebagai ${displayName}.</strong> Ceritamu akan dikirim ke Story API dan disalin ke perangkat ini.</p>
      </div>`
    : `<div class="mode-note mode-note--guest">
        <span class="mode-note__icon" aria-hidden="true">${ICONS.info}</span>
        <p><strong>Kamu menulis sebagai tamu.</strong> Cerita akan tersimpan di perangkat ini.${
          apiEnabled
            ? ' Ingin dibagikan ke komunitas? <a href="#/login">Masuk ke akunmu</a> terlebih dahulu.'
            : ' Mode lokal sedang aktif karena Story API tidak diatur pada konfigurasi.'
        }</p>
      </div>`;

  return `
    <section class="add-page" data-view aria-labelledby="add-title">
      <div class="page-hero">
        <div class="page-hero__pattern" aria-hidden="true">
          <svg viewBox="0 0 1440 360" preserveAspectRatio="xMidYMid slice" fill="none">
            <g stroke="currentColor" stroke-width="1.2">
              <path d="M-60 300C140 190 300 160 470 200c150 36 240 20 360-40 150-74 330-76 670 20"/>
              <path d="M-60 338C146 230 310 204 474 242c152 36 250 18 372-40 152-72 336-70 680 26"/>
              <path d="M-40 376C160 270 326 246 480 280c156 36 260 14 384-42 152-68 340-62 690 34"/>
            </g>
            <g stroke="currentColor" stroke-width="1" opacity=".5">
              <path d="M1090-10c-18 56-6 98 34 128 36 28 50 62 40 100"/>
              <path d="M1160-10c-14 48-4 84 28 110 34 28 46 58 38 92"/>
            </g>
            <g fill="currentColor" opacity=".45">
              <circle cx="1010" cy="72" r="3.5"/>
              <circle cx="1064" cy="108" r="2.2"/>
              <circle cx="1286" cy="60" r="2.6"/>
            </g>
          </svg>
        </div>
        <div class="container page-hero__inner">
          <nav class="breadcrumb" aria-label="Breadcrumb">
            <ol>
              <li><a href="#/">Jelajah</a></li>
              <li aria-current="page">Tambah cerita</li>
            </ol>
          </nav>
          <p class="eyebrow eyebrow--light"><span class="eyebrow__line" aria-hidden="true"></span>Catatan lapangan baru</p>
          <h1 id="add-title">Tandai satu titik, <em>rawat satu cerita.</em></h1>
          <p class="page-hero__lead">
            Bagikan pohon teduh atau sudut rindang favoritmu. Tandai lokasinya di peta, unggah satu foto,
            dan biarkan warga lain menemukan tempat berteduh berikutnya.
          </p>
        </div>
      </div>

      <div class="container add-form-wrap">
        <form id="add-story-form" class="add-form" method="post" action="#/tambah" novalidate aria-describedby="add-form-note">
          <div class="form-status form-status--error" id="add-form-status" role="alert" tabindex="-1" hidden></div>
          <p class="sr-only" id="add-form-live" role="status" aria-live="polite"></p>
          ${modeNote}

          <div class="add-grid">
            <div class="add-fields">
              <section class="form-section" aria-labelledby="section-story-title">
                <h2 class="form-section__legend" id="section-story-title">
                  <span class="step-number" aria-hidden="true">1</span><span>Cerita di balik pohon</span>
                </h2>

                <div class="field">
                  <label for="story-title">Judul cerita</label>
                  <input
                    id="story-title"
                    name="title"
                    type="text"
                    autocomplete="off"
                    placeholder="Contoh: Beringin tua di sudut Taman Ganesha"
                    minlength="2"
                    maxlength="80"
                    required
                    aria-describedby="story-title-help story-title-error"
                  />
                  <p class="field__hint" id="story-title-help">Satu kalimat singkat yang membuat orang ingin berteduh di sana.</p>
                  <p class="field__error" id="story-title-error"></p>
                </div>

                <div class="field">
                  <label for="story-author">Nama penulis</label>
                  <input
                    id="story-author"
                    name="author"
                    type="text"
                    autocomplete="name"
                    placeholder="Nama atau panggilanmu"
                    minlength="2"
                    maxlength="60"
                    value="${displayName}"
                    ${lockedAuthor ? 'readonly aria-readonly="true"' : 'required'}
                    aria-describedby="story-author-help story-author-error"
                  />
                  <p class="field__hint" id="story-author-help">${
                    lockedAuthor
                      ? 'Terisi otomatis dari akunmu. Nama ini akan tercantum sebagai penulis cerita.'
                      : 'Tulis nama yang ingin kamu tampilkan di samping cerita ini.'
                  }</p>
                  <p class="field__error" id="story-author-error"></p>
                </div>

                <div class="field">
                  <label for="story-description">Cerita tentang pohon ini</label>
                  <textarea
                    id="story-description"
                    name="description"
                    rows="6"
                    minlength="20"
                    maxlength="1000"
                    required
                    placeholder="Ceritakan suasana di bawah pohon ini, bentuk batang atau daunnya, dan kapan waktu terbaik untuk berteduh di sana."
                    aria-describedby="story-description-help story-description-error"
                  ></textarea>
                  <div class="field__foot">
                    <p class="field__hint" id="story-description-help">Minimal 20 karakter. Semakin hidup ceritanya, semakin mudah warga membayangkan tempatnya.</p>
                    <p class="char-count" id="description-count" aria-hidden="true">0 / 1000</p>
                  </div>
                  <p class="field__error" id="story-description-error"></p>
                </div>
              </section>

              <section class="form-section" aria-labelledby="section-photo-title">
                <h2 class="form-section__legend" id="section-photo-title">
                  <span class="step-number" aria-hidden="true">2</span><span>Foto pohon</span>
                </h2>

                <label class="upload-zone" id="upload-zone" for="story-photo">
                  <input
                    class="upload-input"
                    id="story-photo"
                    name="photo"
                    type="file"
                    accept="image/*"
                    required
                    aria-describedby="story-photo-help story-photo-error"
                  />
                  <span class="upload-zone__icon" aria-hidden="true">${ICONS.upload}</span>
                  <span class="upload-zone__title">Pilih atau seret satu foto pohon</span>
                  <span class="upload-zone__hint">JPG, PNG, WEBP, atau GIF &middot; maksimal 5 MB</span>
                </label>
                <p class="field__hint" id="story-photo-help">
                  Foto berukuran besar atau berformat GIF akan dikompres otomatis ke JPEG. Foto disimpan
                  dalam ukuran ringan agar cepat dimuat.
                </p>
                <p class="field__error" id="story-photo-error"></p>

                <div class="photo-preview" id="photo-preview" hidden>
                  <div class="photo-preview__frame">
                    <img id="photo-preview-img" alt="" width="320" height="220" decoding="async" />
                  </div>
                  <div class="photo-preview__meta">
                    <p class="photo-preview__name" id="photo-preview-name"></p>
                    <p class="photo-preview__size" id="photo-preview-size"></p>
                    <button type="button" class="btn btn--quiet btn--sm" id="photo-remove">
                      ${ICONS.close}<span>Hapus foto</span>
                    </button>
                  </div>
                </div>
              </section>
            </div>

            <aside class="add-location" aria-labelledby="section-location-title">
              <section class="form-section form-section--map" aria-labelledby="section-location-title">
                <h2 class="form-section__legend" id="section-location-title">
                  <span class="step-number" aria-hidden="true">3</span><span>Tandai lokasi di peta</span>
                </h2>
                <p class="field__hint field__hint--lead">
                  Klik peta untuk menaruh penanda. Titik bisa dirapikan dengan menggeser penanda, menekan
                  tombol panah saat penanda aktif, atau mengetik koordinat di bawah.
                </p>

                <div class="coordinate-grid">
                  <div class="field">
                    <label for="story-lat">Latitude</label>
                    <input
                      id="story-lat"
                      name="lat"
                      type="number"
                      inputmode="decimal"
                      step="any"
                      min="-90"
                      max="90"
                      placeholder="-6.901500"
                      required
                      aria-describedby="story-lat-help story-lat-error"
                    />
                    <p class="field__hint" id="story-lat-help">Rentang -90 sampai 90. Gunakan titik desimal.</p>
                    <p class="field__error" id="story-lat-error"></p>
                  </div>
                  <div class="field">
                    <label for="story-lon">Longitude</label>
                    <input
                      id="story-lon"
                      name="lon"
                      type="number"
                      inputmode="decimal"
                      step="any"
                      min="-180"
                      max="180"
                      placeholder="107.613500"
                      required
                      aria-describedby="story-lon-help story-lon-error"
                    />
                    <p class="field__hint" id="story-lon-help">Rentang -180 sampai 180. Gunakan titik desimal.</p>
                    <p class="field__error" id="story-lon-error"></p>
                  </div>
                </div>

                <div class="geo-row">
                  <button type="button" class="btn btn--ghost btn--sm" id="use-my-location">
                    ${ICONS.locate}<span>Gunakan lokasi saya</span>
                  </button>
                  <p class="geo-status" id="geo-status" role="status" aria-live="polite"></p>
                </div>

                <div class="map-select-row">
                  <label for="pick-map-layer">Tampilan peta</label>
                  <div class="select-shell">
                    <select id="pick-map-layer" class="map-select" name="mapLayer">
                      ${buildLayerOptions()}
                    </select>
                  </div>
                </div>

                <div class="map-frame map-frame--pick" id="pick-map-frame">
                  <div
                    id="pick-map"
                    class="map pick-map"
                    role="region"
                    aria-label="Peta interaktif untuk memilih lokasi pohon"
                    aria-describedby="pick-map-help"
                  ></div>
                  <span class="map-badge" aria-hidden="true"><span class="map-badge__dot"></span>Klik untuk menandai</span>
                  <div class="map-loading" id="pick-map-loading" role="status">
                    <span class="spinner spinner--dark" aria-hidden="true"></span>
                    <span>Menyiapkan peta&hellip;</span>
                  </div>
                </div>
                <p class="sr-only" id="pick-map-help">
                  Klik pada peta untuk memilih lokasi. Setelah penanda muncul, gunakan tombol panah untuk
                  menggeser titik, atau isi kolom latitude dan longitude secara langsung.
                </p>
                <p class="map-note" id="pick-map-status" role="status" aria-live="polite" hidden></p>

                <p class="pick-readout" id="pick-location-readout">
                  <span class="pick-readout__dot" aria-hidden="true"></span>
                  <span id="pick-location-text" role="status" aria-live="polite">Belum ada titik dipilih</span>
                </p>
              </section>
            </aside>
          </div>

          <div class="add-actions">
            <div class="add-actions__buttons">
              <button class="btn btn--primary btn--lg" type="submit" id="add-submit">
                <span class="btn__label" id="add-submit-label">${submitLabel}</span>
                <span class="spinner" aria-hidden="true" hidden></span>
              </button>
              <a class="btn btn--ghost btn--lg" href="#/">Batal</a>
            </div>
            <p class="add-actions__note" id="add-form-note">${note}</p>
          </div>
        </form>
      </div>
    </section>`;
}

function buildPickIcon() {
  return L.divIcon({
    className: 'pick-marker-wrap',
    html: '<span class="pick-marker" aria-hidden="true"><span class="pick-marker__dot"></span></span>',
    iconSize: [40, 50],
    iconAnchor: [20, 46],
  });
}

function parseCoordinateInput(input) {
  const raw = input.value.trim();
  if (raw === '') return { status: 'empty', value: null };
  const value = Number(raw);
  return Number.isFinite(value) ? { status: 'value', value } : { status: 'invalid', value: null };
}

export function createAddStoryView(app) {
  let map = null;
  let layerManager = null;
  let pickMarker = null;
  let resizeObserver = null;
  let controller = null;
  let previewUrl = null;
  let selectedFile = null;
  let submitting = false;
  let disposed = false;

  const state = { location: null };

  function mount(container) {
    const apiEnabled = Boolean(APP_CONFIG.apiBaseUrl);
    const session = getSession();
    const willPublishRemote = Boolean(session?.token && apiEnabled);

    container.innerHTML = buildMarkup({ willPublishRemote, session, apiEnabled });

    const form = container.querySelector('#add-story-form');
    const statusEl = container.querySelector('#add-form-status');
    const liveEl = container.querySelector('#add-form-live');
    const submitButton = container.querySelector('#add-submit');
    const submitLabel = container.querySelector('#add-submit-label');
    const titleInput = container.querySelector('#story-title');
    const authorInput = container.querySelector('#story-author');
    const descriptionInput = container.querySelector('#story-description');
    const descriptionCount = container.querySelector('#description-count');
    const photoInput = container.querySelector('#story-photo');
    const uploadZone = container.querySelector('#upload-zone');
    const preview = container.querySelector('#photo-preview');
    const previewImg = container.querySelector('#photo-preview-img');
    const previewName = container.querySelector('#photo-preview-name');
    const previewSize = container.querySelector('#photo-preview-size');
    const photoRemove = container.querySelector('#photo-remove');
    const latInput = container.querySelector('#story-lat');
    const lonInput = container.querySelector('#story-lon');
    const locateButton = container.querySelector('#use-my-location');
    const geoStatus = container.querySelector('#geo-status');
    const layerSelect = container.querySelector('#pick-map-layer');
    const pickMapEl = container.querySelector('#pick-map');
    const pickMapFrame = container.querySelector('#pick-map-frame');
    const pickMapLoading = container.querySelector('#pick-map-loading');
    const pickMapStatus = container.querySelector('#pick-map-status');
    const readout = container.querySelector('#pick-location-readout');
    const readoutText = container.querySelector('#pick-location-text');

    const lockedAuthor = Boolean(session?.name);

    const setStatus = (message) => {
      statusEl.textContent = message;
      statusEl.hidden = false;
    };

    const clearStatus = () => {
      statusEl.hidden = true;
      statusEl.textContent = '';
    };

    const setFieldError = (input, message) => {
      const errorEl = container.querySelector(`#${input.id}-error`);
      if (message) {
        input.setAttribute('aria-invalid', 'true');
        if (errorEl) errorEl.textContent = message;
      } else {
        input.removeAttribute('aria-invalid');
        if (errorEl) errorEl.textContent = '';
      }
      if (input === photoInput) uploadZone.classList.toggle('has-error', Boolean(message));
    };

    const updateCounter = () => {
      descriptionCount.textContent = `${descriptionInput.value.length} / 1000`;
    };

    // ---------- Foto ----------
    const revokePreview = () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
        previewUrl = null;
      }
    };

    const resetPhoto = ({ keepError = false } = {}) => {
      revokePreview();
      selectedFile = null;
      photoInput.value = '';
      preview.hidden = true;
      previewImg.removeAttribute('src');
      previewImg.alt = '';
      previewName.textContent = '';
      previewSize.textContent = '';
      uploadZone.classList.remove('has-file');
      if (!keepError) setFieldError(photoInput, '');
    };

    const selectFile = (file) => {
      if (submitting) return;
      if (!file) {
        resetPhoto();
        return;
      }
      const error = validateImageFile(file);
      if (error) {
        resetPhoto({ keepError: true });
        setFieldError(photoInput, error);
        return;
      }
      revokePreview();
      selectedFile = file;
      previewUrl = URL.createObjectURL(file);
      previewImg.src = previewUrl;
      previewImg.alt = `Pratinjau foto ${file.name}`;
      previewName.textContent = file.name;
      const formatLabel = (file.type.split('/')[1] || 'foto').toUpperCase();
      previewSize.textContent = `${formatBytes(file.size)} · ${formatLabel}`;
      preview.hidden = false;
      uploadZone.classList.add('has-file');
      setFieldError(photoInput, '');
      if (!statusEl.hidden) clearStatus();
    };

    // ---------- Lokasi & peta ----------
    function updateMarkerAria() {
      const element = pickMarker?.getElement();
      if (!element || !state.location) return;
      element.setAttribute(
        'aria-label',
        `Penanda lokasi di ${formatCoordinatesLong(state.location.lat, state.location.lon)}. Gunakan tombol panah untuk menggeser titik.`,
      );
    }

    function handleMarkerKeydown(event) {
      if (submitting) return;
      const step = event.shiftKey ? 0.004 : 0.001;
      let dLat = 0;
      let dLon = 0;
      if (event.key === 'ArrowUp') dLat = step;
      else if (event.key === 'ArrowDown') dLat = -step;
      else if (event.key === 'ArrowRight') dLon = step;
      else if (event.key === 'ArrowLeft') dLon = -step;
      else return;

      event.preventDefault();
      event.stopPropagation();
      const current = state.location ?? { lat: APP_CONFIG.mapCenter[0], lon: APP_CONFIG.mapCenter[1] };
      const nextLat = Math.min(90, Math.max(-90, current.lat + dLat));
      const nextLon = Math.min(180, Math.max(-180, current.lon + dLon));
      applyLocation(nextLat, nextLon, { writeInputs: true, pan: true });
    }

    function decoratePickMarker() {
      const element = pickMarker?.getElement();
      if (!element) return;
      element.setAttribute('tabindex', '0');
      element.setAttribute('role', 'group');
      element.setAttribute('aria-roledescription', 'penanda lokasi');
      if (element.dataset.keyBound !== 'true') {
        element.dataset.keyBound = 'true';
        element.addEventListener('keydown', handleMarkerKeydown);
      }
      updateMarkerAria();
    }

    function createPickMarker(lat, lon) {
      pickMarker = L.marker([lat, lon], {
        icon: buildPickIcon(),
        draggable: true,
        autoPan: true,
        keyboard: true,
        title: 'Lokasi yang dipilih',
        zIndexOffset: 500,
      });
      pickMarker.on('add', decoratePickMarker);
      pickMarker.on('dragend', () => {
        const position = pickMarker?.getLatLng();
        if (!position) return;
        applyLocation(position.lat, position.lng, { writeInputs: true });
      });
      // Penanda perlu mendengarkan klik agar klik pada penanda tidak ikut
      // dianggap sebagai klik peta yang memindahkan titik.
      pickMarker.on('click', () => {});
      pickMarker.addTo(map);
    }

    function updateReadout() {
      if (state.location) {
        readoutText.textContent = formatCoordinatesLong(state.location.lat, state.location.lon);
        readout.classList.add('is-set');
      } else {
        readoutText.textContent = 'Belum ada titik dipilih';
        readout.classList.remove('is-set');
      }
    }

    function clearLocation() {
      state.location = null;
      if (pickMarker) {
        pickMarker.remove();
        pickMarker = null;
      }
      updateReadout();
    }

    function applyLocation(lat, lon, { writeInputs = false, pan = false, zoom = null } = {}) {
      const latValue = Number(lat);
      const lonValue = Number(lon);
      if (!isValidLat(latValue) || !isValidLon(lonValue)) return;

      const roundedLat = Number(latValue.toFixed(6));
      const roundedLon = Number(lonValue.toFixed(6));
      state.location = { lat: roundedLat, lon: roundedLon };

      if (writeInputs) {
        latInput.value = roundedLat.toFixed(6);
        lonInput.value = roundedLon.toFixed(6);
      }

      [latInput, lonInput].forEach((input) => {
        if (input.getAttribute('aria-invalid') === 'true') setFieldError(input, '');
      });

      if (map) {
        if (!pickMarker) {
          createPickMarker(roundedLat, roundedLon);
        } else {
          pickMarker.setLatLng([roundedLat, roundedLon]);
          updateMarkerAria();
        }

        if (pan) {
          const target = [roundedLat, roundedLon];
          const reduce = prefersReducedMotion();
          if (zoom) {
            if (reduce) map.setView(target, zoom, { animate: false });
            else map.flyTo(target, zoom, { duration: 0.6 });
          } else if (!map.getBounds().contains(target)) {
            map.panTo(target, { animate: !reduce });
          }
        }
      }

      updateReadout();
    }

    function syncFromCoordinateInputs() {
      const latRead = parseCoordinateInput(latInput);
      const lonRead = parseCoordinateInput(lonInput);

      if (
        latRead.status === 'value' &&
        lonRead.status === 'value' &&
        isValidLat(latRead.value) &&
        isValidLon(lonRead.value)
      ) {
        applyLocation(latRead.value, lonRead.value, { writeInputs: false });
        return;
      }

      clearLocation();

      const latOutOfRange = latRead.status === 'value' && !isValidLat(latRead.value);
      const lonOutOfRange = lonRead.status === 'value' && !isValidLon(lonRead.value);
      if (latOutOfRange || lonOutOfRange) {
        readoutText.textContent = 'Koordinat di luar rentang yang valid.';
      } else if (latRead.status === 'invalid' || lonRead.status === 'invalid') {
        readoutText.textContent = 'Koordinat harus berupa angka.';
      } else if (latRead.status === 'empty' && lonRead.status === 'empty') {
        readoutText.textContent = 'Belum ada titik dipilih';
      } else {
        readoutText.textContent = 'Lengkapi latitude dan longitude untuk menandai titik.';
      }
    }

    function initMap() {
      map = L.map(pickMapEl, {
        center: APP_CONFIG.mapCenter,
        zoom: APP_CONFIG.mapZoom,
        minZoom: 11,
        maxZoom: 19,
        zoomControl: false,
        scrollWheelZoom: false,
      });

      L.control.zoom({ position: 'bottomright' }).addTo(map);

      layerManager = createLayerManager({
        map,
        layers: createBaseLayers(),
        initialId: 'osm',
        select: layerSelect,
        onStatus: (message) => {
          pickMapStatus.textContent = message;
          pickMapStatus.hidden = !message;
        },
      });

      map.on('click', (event) => {
        if (submitting) return;
        applyLocation(event.latlng.lat, event.latlng.lng, { writeInputs: true });
        if (geoStatus.textContent) geoStatus.textContent = '';
      });

      map.whenReady(() => {
        if (disposed) return;
        pickMapFrame.classList.add('is-ready');
        pickMapLoading.hidden = true;
        window.requestAnimationFrame(() => map?.invalidateSize());
      });

      if ('ResizeObserver' in window) {
        resizeObserver = new ResizeObserver(() => map?.invalidateSize());
        resizeObserver.observe(pickMapFrame);
      }
    }

    // ---------- Validasi ----------
    const validateForm = () => {
      const errors = [];

      const title = titleInput.value.trim();
      if (!title) {
        errors.push([titleInput, 'Judul cerita wajib diisi.']);
      } else if (title.length < 2) {
        errors.push([titleInput, 'Judul minimal 2 karakter.']);
      } else if (title.length > 80) {
        errors.push([titleInput, 'Judul maksimal 80 karakter.']);
      }

      const author = authorInput.value.trim();
      if (!author) {
        errors.push([
          authorInput,
          lockedAuthor
            ? 'Nama akun belum terbaca. Keluar lalu masuk kembali untuk menyegarkan sesi.'
            : 'Nama penulis wajib diisi.',
        ]);
      } else if (!lockedAuthor && author.length < 2) {
        errors.push([authorInput, 'Nama penulis minimal 2 karakter.']);
      } else if (author.length > 60) {
        errors.push([authorInput, 'Nama penulis maksimal 60 karakter.']);
      }

      const description = descriptionInput.value.trim();
      if (!description) {
        errors.push([descriptionInput, 'Cerita tentang pohon ini wajib diisi.']);
      } else if (description.length < 20) {
        errors.push([
          descriptionInput,
          `Cerita minimal 20 karakter (sekarang ${description.length} karakter). Tambahkan sedikit detail tentang pohonnya.`,
        ]);
      } else if (description.length > 1000) {
        errors.push([descriptionInput, 'Cerita maksimal 1000 karakter.']);
      }

      if (!selectedFile) {
        errors.push([photoInput, 'Pilih satu foto pohon untuk diceritakan.']);
      } else {
        const photoError = validateImageFile(selectedFile);
        if (photoError) errors.push([photoInput, photoError]);
      }

      const latRead = parseCoordinateInput(latInput);
      if (latRead.status === 'empty') {
        errors.push([latInput, 'Latitude wajib diisi. Klik peta untuk memilih titik, lalu salin koordinatnya.']);
      } else if (latRead.status === 'invalid' || !isValidLat(latRead.value)) {
        errors.push([latInput, 'Latitude harus berupa angka antara -90 dan 90, contoh: -6.901500.']);
      }

      const lonRead = parseCoordinateInput(lonInput);
      if (lonRead.status === 'empty') {
        errors.push([lonInput, 'Longitude wajib diisi. Klik peta untuk memilih titik, lalu salin koordinatnya.']);
      } else if (lonRead.status === 'invalid' || !isValidLon(lonRead.value)) {
        errors.push([lonInput, 'Longitude harus berupa angka antara -180 dan 180, contoh: 107.613500.']);
      }

      [titleInput, authorInput, descriptionInput, photoInput, latInput, lonInput].forEach((input) =>
        setFieldError(input, ''),
      );
      errors.forEach(([input, message]) => setFieldError(input, message));
      return errors;
    };

    const setBusy = (busy) => {
      submitting = busy;
      submitButton.disabled = busy;
      submitButton.classList.toggle('is-loading', busy);
      submitButton.setAttribute('aria-busy', String(busy));
      const spinner = submitButton.querySelector('.spinner');
      if (spinner) spinner.hidden = !busy;
      submitLabel.textContent = busy
        ? willPublishRemote
          ? 'Mengirim cerita…'
          : 'Menyimpan cerita…'
        : willPublishRemote
          ? 'Terbitkan cerita'
          : 'Simpan cerita';
      form.setAttribute('aria-busy', String(busy));

      form.querySelectorAll('input, textarea, select, button').forEach((control) => {
        if (control !== submitButton) control.disabled = busy;
      });
    };

    // ---------- Variabel dan status form ----------
    const handleInput = (event) => {
      const input = event.target;
      if (!(input instanceof HTMLElement) || !container.contains(input)) return;

      if (input === descriptionInput) updateCounter();

      if (input === latInput || input === lonInput) {
        if (input.getAttribute('aria-invalid') === 'true') setFieldError(input, '');
        syncFromCoordinateInputs();
      } else if (input.id && input.getAttribute('aria-invalid') === 'true') {
        setFieldError(input, '');
      }

      if (!statusEl.hidden) clearStatus();
    };

    const handleSubmit = async (event) => {
      event.preventDefault();
      if (submitting) return;

      clearStatus();
      liveEl.textContent = '';

      const errors = validateForm();
      if (errors.length > 0) {
        setStatus(`Periksa kembali ${errors.length} isian yang ditandai, lalu coba lagi.`);
        errors[0][0].focus();
        return;
      }

      const payload = {
        title: titleInput.value.trim(),
        author: authorInput.value.trim(),
        description: descriptionInput.value.trim(),
        lat: Number(latInput.value.trim()),
        lon: Number(lonInput.value.trim()),
      };

      controller = new AbortController();
      setBusy(true);
      liveEl.textContent = 'Menyiapkan foto…';

      try {
        const { uploadFile, localPhotoUrl } = await preparePhotoForSubmit(selectedFile, {
          forUpload: willPublishRemote,
        });
        if (disposed) return;

        if (willPublishRemote && !uploadFile) {
          throw new Error('Foto belum siap diunggah. Coba pilih foto lain.');
        }

        liveEl.textContent = willPublishRemote
          ? 'Mengirim cerita ke Story API…'
          : 'Menyimpan cerita di perangkat ini…';

        let result;
        if (willPublishRemote) {
          result = await createRemoteStory({
            token: session.token,
            title: payload.title,
            description: payload.description,
            author: payload.author,
            photo: uploadFile,
            lat: payload.lat,
            lon: payload.lon,
            localPhotoUrl,
            signal: controller.signal,
          });
        } else {
          result = await createLocalStory({
            title: payload.title,
            description: payload.description,
            author: payload.author,
            lat: payload.lat,
            lon: payload.lon,
            localPhotoUrl,
          });
        }

        if (disposed) return;

        app.setPendingStoryId?.(result.story.id);
        const successMessage = willPublishRemote
          ? result.persisted
            ? 'Cerita berhasil diterbitkan dan tersimpan di perangkat.'
            : 'Cerita berhasil diterbitkan ke Story API.'
          : result.persisted
            ? 'Cerita berhasil disimpan di perangkat ini.'
            : 'Cerita tersimpan, tetapi ruang penyimpanan perangkat penuh sehingga salinannya tidak bisa disimpan permanen.';
        app.showToast?.(successMessage);
        app.navigate?.('/', { replace: true });
      } catch (error) {
        if (isAbortError(error) || disposed) return;
        setBusy(false);
        liveEl.textContent = '';
        setStatus(
          `${willPublishRemote ? 'Cerita belum terkirim' : 'Cerita belum tersimpan'}: ${
            error?.message || 'terjadi kendala saat menghubungi server. Periksa koneksi lalu coba lagi.'
          } Data isianmu masih aman di formulir.`,
        );
        statusEl.focus();
      }
    };

    const handleGeolocation = () => {
      if (submitting) return;
      if (!('geolocation' in navigator)) {
        geoStatus.textContent = 'Browser ini belum mendukung pencarian lokasi. Tandai titik lewat peta atau isi koordinat.';
        return;
      }
      locateButton.disabled = true;
      geoStatus.textContent = 'Mencari lokasimu…';
      navigator.geolocation.getCurrentPosition(
        (position) => {
          locateButton.disabled = submitting;
          if (disposed) return;
          const { latitude, longitude } = position.coords;
          applyLocation(latitude, longitude, { writeInputs: true, pan: true, zoom: 16 });
          geoStatus.textContent = 'Lokasi perangkat ditemukan. Geser penanda bila titiknya kurang tepat.';
        },
        (error) => {
          locateButton.disabled = submitting;
          if (disposed) return;
          if (error.code === 1) {
            geoStatus.textContent =
              'Izin lokasi ditolak. Kamu tetap bisa menandai titik dengan mengklik peta atau mengisi koordinat.';
          } else if (error.code === 3) {
            geoStatus.textContent = 'Waktu pencarian lokasi habis. Coba lagi atau tandai titik langsung di peta.';
          } else {
            geoStatus.textContent =
              'Lokasi belum bisa ditentukan. Pastikan situs dibuka lewat localhost atau HTTPS, lalu coba lagi.';
          }
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
      );
    };

    const handleZoneDragOver = (event) => {
      event.preventDefault();
      if (!submitting) uploadZone.classList.add('is-dragover');
    };

    const handleZoneDragLeave = (event) => {
      if (event.target === uploadZone || !uploadZone.contains(event.relatedTarget)) {
        uploadZone.classList.remove('is-dragover');
      }
    };

    const handleZoneDrop = (event) => {
      event.preventDefault();
      uploadZone.classList.remove('is-dragover');
      const file = event.dataTransfer?.files?.[0] ?? null;
      if (file) selectFile(file);
    };

    // ---------- Event listener ----------
    form.addEventListener('submit', handleSubmit);
    form.addEventListener('input', handleInput);
    photoInput.addEventListener('change', () => selectFile(photoInput.files?.[0] ?? null));
    photoRemove.addEventListener('click', () => {
      if (submitting) return;
      resetPhoto();
      photoInput.focus();
    });
    uploadZone.addEventListener('dragover', handleZoneDragOver);
    uploadZone.addEventListener('dragleave', handleZoneDragLeave);
    uploadZone.addEventListener('drop', handleZoneDrop);
    locateButton.addEventListener('click', handleGeolocation);

    updateCounter();
    initMap();
  }

  function destroy() {
    disposed = true;
    controller?.abort();
    revokePreviewUrl();
    resizeObserver?.disconnect();
    resizeObserver = null;
    layerManager?.destroy();
    layerManager = null;
    pickMarker = null;
    if (map) {
      map.remove();
      map = null;
    }
  }

  function revokePreviewUrl() {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      previewUrl = null;
    }
  }

  return { mount, destroy };
}

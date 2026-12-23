import L from 'leaflet';
import { APP_CONFIG, BASE_LAYERS } from '../config.js';
import { loadStories } from '../data/story-repository.js';
import { isAbortError } from '../data/story-api.js';
import { clearSession, getSession } from '../store/session.js';
import {
  escapeHtml,
  formatCoordinate,
  formatCoordinates,
  formatStoryDate,
  hasCoords,
  truncate,
} from '../utils/format.js';
import { createBaseLayers, createLayerManager } from '../utils/map-layers.js';
import { prefersReducedMotion } from '../utils/view-transition.js';

const ICONS = {
  arrowDown: `<svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M10 4v12M5.5 11.5 10 16l4.5-4.5"/></svg>`,
  arrowRight: `<svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 10h12M11 5l5 5-5 5"/></svg>`,
  plus: `<svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M10 4v12M4 10h12"/></svg>`,
  leaf: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M5 19c0-8 5.5-13 14-14 .5 8.5-4.5 14-13 14"/><path d="M5 19c3-4.5 6.5-7.5 10.5-9.5"/></svg>`,
  info: `<svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="10" cy="10" r="7.5"/><path d="M10 9v4.5"/><circle cx="10" cy="6.4" r=".8" fill="currentColor" stroke="none"/></svg>`,
  check: `<svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="10" cy="10" r="7.5"/><path d="M6.5 10.2l2.4 2.4 4.6-5"/></svg>`,
  warning: `<svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M10 3.2 17 16H3L10 3.2Z"/><path d="M10 8v3.6"/><circle cx="10" cy="13.9" r=".7" fill="currentColor" stroke="none"/></svg>`,
  tree: `<svg viewBox="0 0 64 64" width="44" height="44" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M32 12c-9 0-16 5.8-16 13.6 0 5 2.8 9.2 7.2 11.5-.2 4 1.6 7.2 4.4 9.4h8.8c2.8-2.2 4.6-5.4 4.4-9.4C45.2 35.8 48 31.6 48 26.6 48 18.8 41 12 32 12Z"/><path d="M32 27v25M32 38l-6-5M32 45l6-5"/></svg>`,
};

function buildLayerChips() {
  return BASE_LAYERS.map(
    (layer) => `
      <label class="map-chip">
        <input
          type="radio"
          name="home-map-layer"
          value="${layer.id}"
          data-layer-id="${layer.id}"
          ${layer.id === 'osm' ? 'checked' : ''}
        />
        <span>${escapeHtml(layer.label)}</span>
      </label>`,
  ).join('');
}

function buildHero() {
  return `
    <div class="hero">
      <div class="hero__pattern" aria-hidden="true">
        <svg viewBox="0 0 1440 680" preserveAspectRatio="xMidYMid slice" fill="none">
          <g stroke="currentColor" stroke-width="1.2">
            <path d="M-80 560C120 380 310 328 486 392c156 56 250 36 372-52 142-102 320-118 578-6"/>
            <path d="M-80 610C126 430 310 384 480 444c160 58 262 36 384-50 142-100 326-112 580-2"/>
            <path d="M-80 664C132 484 314 440 476 496c162 58 270 34 394-50 144-96 330-106 584 4"/>
            <path d="M-50 720C148 546 324 502 474 554c162 56 278 32 404-48 146-92 332-100 590 10"/>
          </g>
          <g stroke="currentColor" stroke-width="1" opacity=".55">
            <path d="M1030-30c-24 84-12 150 42 196 52 44 70 98 52 168"/>
            <path d="M1094-30c-20 76-8 132 38 172 46 40 64 88 52 146"/>
            <path d="M1164-30c-16 64-8 112 32 148 42 38 56 80 46 128"/>
            <path d="M90 760c28-70 84-108 164-116 72-8 126 16 164 64"/>
            <path d="M26 770c30-84 98-128 196-138 86-8 150 20 194 78"/>
          </g>
          <g fill="currentColor" opacity=".5">
            <circle cx="1216" cy="86" r="4"/>
            <circle cx="1268" cy="112" r="2.5"/>
            <circle cx="1330" cy="70" r="3"/>
            <circle cx="170" cy="510" r="3"/>
            <circle cx="118" cy="540" r="2"/>
          </g>
        </svg>
      </div>
      <div class="container hero__inner">
        <div class="hero__copy">
          <p class="eyebrow eyebrow--light"><span class="eyebrow__line" aria-hidden="true"></span>Katalog keteduhan kota</p>
          <h1 id="hero-title">Temukan <em>cerita</em> di bawah pohon yang meneduhkan kota.</h1>
          <p class="hero__lead">
            Jejak Pohon adalah catatan warga tentang pohon-pohon teduh dan sudut rindang di sekitar Bandung.
            Tempat untuk berteduh sejenak, berbagi cerita, dan menjaga kota tetap sejuk.
          </p>
          <div class="hero__actions">
            <button type="button" class="btn btn--primary btn--lg" data-scroll-to="jelajah">
              <span>Jelajahi peta</span>${ICONS.arrowDown}
            </button>
            <a class="btn btn--outline-light btn--lg" href="#/tambah">${ICONS.plus}<span>Tandai pohon</span></a>
          </div>
          <dl class="hero__stats" aria-label="Ringkasan katalog Jejak Pohon">
            <div class="hero__stat">
              <dt>Cerita warga</dt>
              <dd data-stat="stories">6</dd>
            </div>
            <div class="hero__stat">
              <dt>Titik di peta</dt>
              <dd data-stat="spots">6</dd>
            </div>
            <div class="hero__stat hero__stat--word">
              <dt>Kota menjelajah</dt>
              <dd>Bandung</dd>
            </div>
          </dl>
        </div>

        <div class="hero__visual">
          <span class="hero__ring hero__ring--one" aria-hidden="true"></span>
          <span class="hero__ring hero__ring--two" aria-hidden="true"></span>
          <figure class="postcard">
            <span class="postcard__tape" aria-hidden="true"></span>
            <div class="postcard__img">
              <img
                src="${APP_CONFIG.fallbackImageUrl}"
                alt="Ilustrasi pohon rindang berdaun lebat di taman kota saat matahari sore"
                width="1200"
                height="800"
                fetchpriority="high"
              />
            </div>
            <figcaption>
              <span>Catatan lapangan &middot; 01</span>
              <strong>Berteduh bukan sekadar berhenti.</strong>
            </figcaption>
          </figure>
          <div class="hero__badge" aria-hidden="true">
            <span class="hero__badge-icon">${ICONS.leaf}</span>
            <span>
              <strong>Jelajahi <span data-hero-badge-count>6</span> titik</strong>
              <small>ruang teduh di Bandung</small>
            </span>
          </div>
        </div>
      </div>
    </div>`;
}

function buildExplore() {
  return `
    <section class="explore" id="jelajah" aria-labelledby="explore-title">
      <div class="container">
        <div class="section-heading">
          <div class="section-heading__copy">
            <p class="eyebrow">Peta &amp; catatan warga</p>
            <h2 id="explore-title" tabindex="-1">Satu kota, banyak tempat untuk berteduh.</h2>
            <p>
              Pilih cerita di daftar atau klik penanda bernomor di peta. Keduanya saling terhubung:
              cerita yang disorot akan menampilkan lokasi dan detailnya di peta.
            </p>
          </div>
          <p class="section-heading__hint">
            <span class="section-heading__hint-mark" aria-hidden="true">${ICONS.leaf}</span>
            <span><strong>Tips:</strong> gunakan tombol Tab untuk menjelajah penanda, lalu Enter atau Spasi untuk membukanya.</span>
          </p>
        </div>

        <div class="explore-grid">
          <div class="map-panel">
            <div class="map-toolbar">
              <fieldset class="layer-picker" id="home-layer-picker">
                <legend>Tampilan peta</legend>
                <div class="chip-group">${buildLayerChips()}</div>
              </fieldset>
              <label class="switch" for="toggle-markers">
                <input type="checkbox" id="toggle-markers" role="switch" checked />
                <span class="switch__track" aria-hidden="true"><span class="switch__thumb"></span></span>
                <span class="switch__label">Titik cerita</span>
              </label>
            </div>

            <div class="map-frame" id="map-frame">
              <div
                id="home-map"
                class="map"
                role="region"
                aria-label="Peta interaktif lokasi cerita pohon teduh di Bandung"
                aria-describedby="map-help"
              ></div>
              <span class="map-badge" aria-hidden="true"><span class="map-badge__dot"></span>Peta hidup</span>
              <div class="map-loading" id="map-loading" role="status">
                <span class="spinner spinner--dark" aria-hidden="true"></span>
                <span>Menyiapkan peta&hellip;</span>
              </div>
            </div>
            <p class="sr-only" id="map-help">
              Gunakan tombol Tab untuk berpindah ke penanda cerita, lalu tekan Enter atau Spasi untuk membuka detailnya.
              Kamu juga dapat memilih cerita dari daftar di samping.
            </p>
            <p class="map-note" id="map-layer-status" role="status" aria-live="polite" hidden></p>

            <div class="spotlight" id="map-spotlight" aria-live="polite" aria-atomic="true">
              <p class="spotlight__label"><span class="spotlight__dot" aria-hidden="true"></span>Sedang disorot</p>
              <p class="spotlight__empty">Pilih cerita atau penanda di peta untuk melihat detailnya di sini.</p>
            </div>
          </div>

          <div class="stories-panel" aria-labelledby="stories-title">
            <div class="stories-panel__head">
              <div>
                <p class="eyebrow">Catatan lapangan</p>
                <h3 id="stories-title">Cerita dari bawah pohon</h3>
              </div>
              <p class="count-pill" id="stories-count" aria-live="polite">Memuat&hellip;</p>
            </div>

            <div class="data-note" id="home-data-note" role="status" aria-live="polite" hidden></div>

            <div class="stories-list" id="stories-list" aria-busy="true">
              ${Array.from(
                { length: 3 },
                () => `
                <div class="story-skeleton" aria-hidden="true">
                  <div class="story-skeleton__media"></div>
                  <div class="story-skeleton__body">
                    <span class="skeleton-line skeleton-line--short"></span>
                    <span class="skeleton-line skeleton-line--title"></span>
                    <span class="skeleton-line"></span>
                    <span class="skeleton-line skeleton-line--medium"></span>
                    <span class="skeleton-line skeleton-line--short"></span>
                  </div>
                </div>`,
              ).join('')}
            </div>
          </div>
        </div>
      </div>
    </section>`;
}

function buildCta() {
  return `
    <section class="home-cta" aria-labelledby="cta-title">
      <div class="container">
        <div class="cta-card">
          <div class="cta-card__pattern" aria-hidden="true">
            <svg viewBox="0 0 420 260" fill="none">
              <g stroke="currentColor" stroke-width="1.4">
                <path d="M-20 210C70 120 150 96 220 138c64 38 124 20 210-78"/>
                <path d="M-20 246C78 156 160 136 232 176c66 36 130 16 214-82"/>
                <path d="M-20 176C62 90 138 62 204 100c68 40 132 24 222-74"/>
              </g>
              <g fill="currentColor">
                <ellipse cx="312" cy="72" rx="54" ry="20" transform="rotate(-34 312 72)" opacity=".22"/>
                <ellipse cx="352" cy="112" rx="46" ry="17" transform="rotate(-30 352 112)" opacity=".18"/>
                <ellipse cx="260" cy="110" rx="44" ry="16" transform="rotate(24 260 110)" opacity=".16"/>
              </g>
            </svg>
          </div>
          <div class="cta-card__copy">
            <p class="eyebrow eyebrow--light">Punya cerita sendiri?</p>
            <h2 id="cta-title">Pohon favoritmu juga layak dikenang.</h2>
            <p>
              Tandai lokasinya di peta, unggah satu foto, dan bagikan momen yang membuatmu betah
              berteduh di bawahnya.
            </p>
          </div>
          <a class="btn btn--primary btn--lg" href="#/tambah"><span>Tambahkan cerita</span>${ICONS.arrowRight}</a>
        </div>
      </div>
    </section>`;
}

function buildMarkup() {
  return `
    <div class="home-page" data-view>
      ${buildHero()}
      ${buildExplore()}
      ${buildCta()}
    </div>`;
}

function buildStoryCard(story, index) {
  const number = String(index + 1).padStart(2, '0');
  const located = hasCoords(story);
  const coordinates = located
    ? `<span>Lat ${escapeHtml(formatCoordinate(story.lat))}</span><span aria-hidden="true">&middot;</span><span>Lon ${escapeHtml(formatCoordinate(story.lon))}</span>`
    : 'Belum ditandai';
  const title = escapeHtml(story.title);
  const fallbackAlt = `Ilustrasi pengganti untuk cerita ${story.title}`;

  return `
    <article class="story-card" data-story-id="${escapeHtml(story.id)}" data-selected="false">
      <button
        type="button"
        class="story-card__hit"
        data-story-select="${escapeHtml(story.id)}"
        aria-pressed="false"
        aria-label="${located ? `Tampilkan lokasi cerita ${title} di peta` : `Pilih cerita ${title}`}"
      ></button>
      <div class="story-card__media">
        <img
          src="${escapeHtml(story.photoUrl)}"
          alt="${escapeHtml(story.photoAlt || `Foto cerita ${story.title} oleh ${story.author}`)}"
          data-fallback="${escapeHtml(APP_CONFIG.fallbackImageUrl)}"
          data-fallback-alt="${escapeHtml(fallbackAlt)}"
          loading="lazy"
          decoding="async"
          width="600"
          height="400"
        />
        <span class="story-card__number" aria-hidden="true">${number}</span>
      </div>
      <div class="story-card__body">
        <p class="story-card__kicker">
          <span class="story-card__place">${escapeHtml(story.area || 'Titik rindang')}</span>
          <span class="story-card__badge">Disorot</span>
        </p>
        <h3 class="story-card__title">${title}</h3>
        <p class="story-card__desc">${escapeHtml(story.description)}</p>
        <dl class="story-card__meta">
          <div>
            <dt>Penulis</dt>
            <dd>${escapeHtml(story.author)}</dd>
          </div>
          <div>
            <dt>Tanggal</dt>
            <dd><time datetime="${escapeHtml(story.createdAt)}">${escapeHtml(formatStoryDate(story.createdAt))}</time></dd>
          </div>
          <div class="story-card__meta-coord">
            <dt>Koordinat</dt>
            <dd>${coordinates}</dd>
          </div>
        </dl>
      </div>
    </article>`;
}

function buildPopupMarkup(story, index) {
  const fallbackAlt = `Ilustrasi pengganti untuk cerita ${story.title}`;
  return `
    <article class="story-popup" aria-label="Detail cerita ${escapeHtml(story.title)}">
      <div class="story-popup__media">
        <img
          src="${escapeHtml(story.photoUrl)}"
          alt="${escapeHtml(story.photoAlt || `Foto cerita ${story.title} oleh ${story.author}`)}"
          data-fallback="${escapeHtml(APP_CONFIG.fallbackImageUrl)}"
          data-fallback-alt="${escapeHtml(fallbackAlt)}"
          decoding="async"
          width="600"
          height="400"
        />
      </div>
      <div class="story-popup__body">
        <p class="story-popup__eyebrow">
          <span class="story-popup__num">${String(index + 1).padStart(2, '0')}</span>
          <span>Titik disorot</span>
        </p>
        <h3 class="story-popup__title">${escapeHtml(story.title)}</h3>
        <p class="story-popup__desc">${escapeHtml(truncate(story.description, 150))}</p>
        <dl class="story-popup__meta">
          <div><dt>Penulis</dt><dd>${escapeHtml(story.author)}</dd></div>
          <div><dt>Tanggal</dt><dd>${escapeHtml(formatStoryDate(story.createdAt))}</dd></div>
          <div><dt>Koordinat</dt><dd>${escapeHtml(formatCoordinates(story.lat, story.lon))}</dd></div>
        </dl>
      </div>
    </article>`;
}

function buildMarkerIcon(number) {
  return L.divIcon({
    className: 'tree-marker-wrap',
    html: `<span class="tree-marker" aria-hidden="true"><span class="tree-marker__inner">${number}</span></span>`,
    iconSize: [44, 52],
    iconAnchor: [22, 48],
    popupAnchor: [0, -42],
  });
}

export function createHomeView(app) {
  let map = null;
  let layerManager = null;
  let markerLayer = null;
  let resizeObserver = null;
  let loadController = null;
  let flyToken = 0;
  let disposed = false;

  const state = {
    stories: [],
    storyById: new Map(),
    indexById: new Map(),
    markers: new Map(),
    selectedId: null,
  };

  function mount(container) {
    container.innerHTML = buildMarkup();

    const refs = {
      list: container.querySelector('#stories-list'),
      count: container.querySelector('#stories-count'),
      dataNote: container.querySelector('#home-data-note'),
      mapEl: container.querySelector('#home-map'),
      mapFrame: container.querySelector('#map-frame'),
      mapLoading: container.querySelector('#map-loading'),
      mapLayerStatus: container.querySelector('#map-layer-status'),
      layerPicker: container.querySelector('#home-layer-picker'),
      markersToggle: container.querySelector('#toggle-markers'),
      spotlight: container.querySelector('#map-spotlight'),
      explore: container.querySelector('#jelajah'),
      exploreTitle: container.querySelector('#explore-title'),
      statStories: container.querySelector('[data-stat="stories"]'),
      statSpots: container.querySelector('[data-stat="spots"]'),
      heroBadgeCount: container.querySelector('[data-hero-badge-count]'),
    };

    const reduceMotion = () => prefersReducedMotion();

    // Ganti gambar yang gagal dimuat dengan ilustrasi lokal (event error tidak bubble).
    container.addEventListener(
      'error',
      (event) => {
        const image = event.target;
        if (!(image instanceof HTMLImageElement)) return;
        const fallback = image.dataset.fallback;
        if (!fallback || image.dataset.fallbackApplied === 'true') return;
        image.dataset.fallbackApplied = 'true';
        image.src = fallback;
        if (image.dataset.fallbackAlt) image.alt = image.dataset.fallbackAlt;
      },
      true,
    );

    function showMapNote(message) {
      refs.mapLayerStatus.textContent = message;
      refs.mapLayerStatus.hidden = !message;
    }

    function initMap() {
      map = L.map(refs.mapEl, {
        center: APP_CONFIG.mapCenter,
        zoom: APP_CONFIG.mapZoom,
        minZoom: 11,
        maxZoom: 19,
        zoomControl: false,
        scrollWheelZoom: false,
        attributionControl: true,
      });

      L.control.zoom({ position: 'bottomright' }).addTo(map);

      markerLayer = L.layerGroup().addTo(map);

      const tileLayers = createBaseLayers();
      layerManager = createLayerManager({
        map,
        layers: tileLayers,
        initialId: 'osm',
        radioContainer: refs.layerPicker,
        onStatus: showMapNote,
      });

      map.whenReady(() => {
        if (disposed) return;
        refs.mapFrame.classList.add('is-ready');
        refs.mapLoading.hidden = true;
        window.requestAnimationFrame(() => map?.invalidateSize());
      });

      if ('ResizeObserver' in window) {
        resizeObserver = new ResizeObserver(() => {
          map?.invalidateSize();
          const bounds = getPopupWidthBounds();
          state.markers.forEach((marker) => {
            const popup = marker.getPopup();
            if (!popup) return;
            Object.assign(popup.options, bounds);
            if (map?.hasLayer(popup)) popup.update();
          });
        });
        resizeObserver.observe(refs.mapFrame);
      }
    }

    function setDataNote(message, tone = 'info') {
      if (!message) {
        refs.dataNote.hidden = true;
        refs.dataNote.textContent = '';
        return;
      }
      const icon = tone === 'warning' ? ICONS.warning : tone === 'success' ? ICONS.check : ICONS.info;
      refs.dataNote.className = `data-note data-note--${tone}`;
      refs.dataNote.innerHTML = `${icon}<span>${escapeHtml(message)}</span>`;
      refs.dataNote.hidden = false;
    }

    function updateStats() {
      const total = state.stories.length;
      const spots = state.stories.filter(hasCoords).length;
      if (refs.statStories) refs.statStories.textContent = String(total);
      if (refs.statSpots) refs.statSpots.textContent = String(spots);
      if (refs.heroBadgeCount) refs.heroBadgeCount.textContent = String(spots);
      refs.count.textContent = `${total} cerita`;
    }

    function updateSpotlight(story) {
      if (!story) {
        refs.spotlight.innerHTML = `
          <p class="spotlight__label"><span class="spotlight__dot" aria-hidden="true"></span>Sedang disorot</p>
          <p class="spotlight__empty">Pilih cerita atau penanda di peta untuk melihat detailnya di sini.</p>`;
        return;
      }

      refs.spotlight.innerHTML = `
        <p class="spotlight__label"><span class="spotlight__dot" aria-hidden="true"></span>Sedang disorot</p>
        <div class="spotlight__row">
          <span class="spotlight__icon" aria-hidden="true">${ICONS.leaf}</span>
          <div class="spotlight__copy">
            <h3 class="spotlight__title">${escapeHtml(story.title)}</h3>
            <p class="spotlight__meta">
              <span>${escapeHtml(story.author)}</span>
              <span aria-hidden="true">&middot;</span>
              <time datetime="${escapeHtml(story.createdAt)}">${escapeHtml(formatStoryDate(story.createdAt, { long: true }))}</time>
            </p>
            <p class="spotlight__coord">${escapeHtml(formatCoordinates(story.lat, story.lon))}</p>
          </div>
        </div>`;
    }

    function updateSelectionUI() {
      refs.list.querySelectorAll('.story-card').forEach((card) => {
        const selected = card.dataset.storyId === state.selectedId;
        card.dataset.selected = String(selected);
        const hit = card.querySelector('.story-card__hit');
        if (hit) hit.setAttribute('aria-pressed', String(selected));
      });

      state.markers.forEach((marker, id) => {
        const element = marker.getElement();
        if (element) element.classList.toggle('is-selected', id === state.selectedId);
        marker.setZIndexOffset(id === state.selectedId ? 1000 : 0);
      });

      updateSpotlight(state.storyById.get(state.selectedId) ?? null);
    }

    function decorateMarker(marker, story) {
      const element = marker.getElement();
      if (!element) return;
      element.setAttribute('role', 'button');
      element.setAttribute('tabindex', '0');
      element.setAttribute(
        'aria-label',
        `Titik ${state.indexById.get(story.id) + 1}: ${story.title}. Tekan Enter atau Spasi untuk membuka cerita.`,
      );
      element.classList.toggle('is-selected', story.id === state.selectedId);
      if (element.dataset.spaceBound === 'true') return;
      element.dataset.spaceBound = 'true';
      element.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ' || event.key === 'Spacebar') {
          event.preventDefault();
          event.stopPropagation();
          marker.fire('click', { originalEvent: event });
        }
      });
    }

    function getPopupWidthBounds() {
      const maxWidth = Math.max(220, Math.min(288, (refs.mapEl.clientWidth || 320) - 48));
      return { minWidth: Math.min(240, maxWidth), maxWidth };
    }

    function createMarkers() {
      state.markers.clear();
      markerLayer.clearLayers();
      const popupWidth = getPopupWidthBounds();

      state.stories.forEach((story, index) => {
        if (!hasCoords(story)) return;

        const marker = L.marker([story.lat, story.lon], {
          icon: buildMarkerIcon(String(index + 1).padStart(2, '0')),
          keyboard: true,
          title: story.title,
          riseOnHover: true,
          riseOffset: 500,
        });

        marker.bindPopup(buildPopupMarkup(story, index), {
          className: 'story-popup-shell',
          minWidth: popupWidth.minWidth,
          maxWidth: popupWidth.maxWidth,
          maxHeight: 330,
          autoPan: true,
          autoPanPadding: [18, 18],
          closeButton: true,
          keyboard: true,
        });

        marker.on('click', () => {
          selectStory(story.id, { source: 'marker', fly: false });
        });

        marker.on('add', () => decorateMarker(marker, story));

        marker.on('popupopen', (event) => {
          const popupElement = event.popup.getElement();
          const closeButton = popupElement?.querySelector('.leaflet-popup-close-button');
          if (closeButton) {
            closeButton.setAttribute('aria-label', 'Tutup detail cerita');
            closeButton.setAttribute('title', 'Tutup detail cerita');
          }
        });

        markerLayer.addLayer(marker);
        state.markers.set(story.id, marker);
      });
    }

    function fitAllMarkers() {
      const located = state.stories.filter(hasCoords);
      if (!map || located.length === 0) return;

      if (located.length === 1) {
        map.setView([located[0].lat, located[0].lon], 14, { animate: false });
        return;
      }

      const bounds = L.latLngBounds(located.map((story) => [story.lat, story.lon]));
      map.fitBounds(bounds, { padding: [48, 48], maxZoom: 14, animate: false });
    }

    function selectStory(id, { source = 'card', fly = true } = {}) {
      const story = state.storyById.get(id);
      if (!story) return;

      state.selectedId = id;
      updateSelectionUI();

      const marker = state.markers.get(id);
      const located = hasCoords(story);

      if (marker && located && map) {
        const markersVisible = refs.markersToggle.checked && map.hasLayer(markerLayer);

        if (markersVisible) {
          const latlng = [story.lat, story.lon];
          const targetZoom = Math.max(map.getZoom(), 15);
          const reduce = reduceMotion();
          const openPopup = () => {
            if (disposed || !map || state.selectedId !== id) return;
            const currentMarker = state.markers.get(id);
            if (!currentMarker || !refs.markersToggle.checked || !map.hasLayer(markerLayer)) return;
            currentMarker.openPopup();
          };

          if (source === 'card' && fly && !reduce) {
            const token = (flyToken += 1);
            const sameView =
              map.getZoom() === targetZoom && map.getCenter().distanceTo(L.latLng(latlng)) < 1;
            if (sameView) {
              openPopup();
            } else {
              // Buka popup setelah kamera tiba agar autoPan dapat memosisikan popup utuh di dalam peta.
              map.once('moveend', () => {
                if (token === flyToken) openPopup();
              });
              map.flyTo(latlng, targetZoom, { duration: 0.7, easeLinearity: 0.28 });
            }
          } else {
            flyToken += 1;
            if (source === 'card' && fly && reduce) {
              map.setView(latlng, targetZoom, { animate: false });
            }
            openPopup();
          }
        }
      }

      if (source === 'card' && located && window.matchMedia('(max-width: 1023px)').matches) {
        container.querySelector('.map-panel')?.scrollIntoView({
          behavior: reduceMotion() ? 'auto' : 'smooth',
          block: 'start',
        });
      }

      if (source === 'marker' && window.matchMedia('(min-width: 1024px)').matches) {
        const card = Array.from(refs.list.querySelectorAll('.story-card')).find(
          (item) => item.dataset.storyId === id,
        );
        card?.scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'nearest' });
      }
    }

    function renderStories(result) {
      const { stories, source, notice } = result;
      state.stories = stories;
      state.storyById = new Map(stories.map((story) => [story.id, story]));
      state.indexById = new Map(stories.map((story, index) => [story.id, index]));
      state.selectedId = null;

      updateStats();

      if (notice) {
        setDataNote(notice, source === 'api' ? 'success' : source === 'fallback' ? 'warning' : 'info');
      } else if (source === 'api') {
        setDataNote(`Terhubung ke Story API. ${stories.length} cerita berhasil dimuat.`, 'success');
      } else {
        setDataNote('');
      }

      if (stories.length === 0) {
        refs.list.innerHTML = `
          <div class="empty-state">
            <span class="empty-state__icon" aria-hidden="true">${ICONS.tree}</span>
            <h4>Belum ada cerita di sekitar sini</h4>
            <p>Jadilah warga pertama yang menandai pohon teduh di peta.</p>
            <a class="btn btn--primary" href="#/tambah">${ICONS.plus}<span>Tambah cerita</span></a>
          </div>`;
      } else {
        refs.list.innerHTML = stories.map((story, index) => buildStoryCard(story, index)).join('');
      }

      refs.list.setAttribute('aria-busy', 'false');
      createMarkers();
      fitAllMarkers();

      const pendingId = app.takePendingStoryId?.();
      const initialStory =
        (pendingId && state.storyById.get(pendingId)) ||
        stories.find(hasCoords) ||
        stories[0] ||
        null;

      if (initialStory) {
        selectStory(initialStory.id, { source: 'initial', fly: false });
      } else {
        updateSelectionUI();
      }
    }

    function renderLoadFailure(message) {
      state.stories = [];
      state.storyById.clear();
      state.indexById.clear();
      updateStats();
      refs.list.setAttribute('aria-busy', 'false');
      refs.count.textContent = 'Gagal memuat';
      refs.list.innerHTML = `
        <div class="empty-state empty-state--error" role="alert">
          <span class="empty-state__icon" aria-hidden="true">${ICONS.tree}</span>
          <h4>Cerita belum bisa ditampilkan</h4>
          <p>${escapeHtml(message)}</p>
          <button type="button" class="btn btn--primary" data-retry-stories>${ICONS.info}<span>Coba muat ulang</span></button>
        </div>`;
    }

    async function loadData() {
      loadController?.abort();
      loadController = new AbortController();
      refs.list.setAttribute('aria-busy', 'true');
      refs.count.textContent = 'Memuat…';

      const session = getSession();

      try {
        const result = await loadStories({ token: session?.token, signal: loadController.signal });
        if (disposed) return;
        if (result.authExpired) clearSession();
        renderStories(result);
      } catch (error) {
        if (isAbortError(error) || disposed) return;
        renderLoadFailure(
          error?.message || 'Terjadi kendala saat memuat cerita. Periksa koneksi lalu coba lagi.',
        );
      }
    }

    // Interaksi toolbar & daftar
    container.querySelectorAll('[data-scroll-to]').forEach((button) => {
      button.addEventListener('click', () => {
        refs.explore?.scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'start' });
        refs.exploreTitle?.focus({ preventScroll: true });
      });
    });

    refs.list.addEventListener('click', (event) => {
      const retry = event.target.closest('[data-retry-stories]');
      if (retry) {
        loadData();
        return;
      }
      const trigger = event.target.closest('[data-story-select]');
      if (!trigger) return;
      selectStory(trigger.dataset.storySelect, { source: 'card', fly: true });
    });

    refs.markersToggle.addEventListener('change', () => {
      if (!map || !markerLayer) return;
      if (refs.markersToggle.checked) {
        markerLayer.addTo(map);
        const selectedMarker = state.selectedId ? state.markers.get(state.selectedId) : null;
        if (selectedMarker && hasCoords(state.storyById.get(state.selectedId))) {
          selectedMarker.openPopup();
        }
      } else {
        map.removeLayer(markerLayer);
      }
    });

    initMap();
    loadData();
  }

  function destroy() {
    disposed = true;
    flyToken += 1;
    loadController?.abort();
    resizeObserver?.disconnect();
    resizeObserver = null;
    layerManager?.destroy();
    layerManager = null;
    state.markers.clear();
    markerLayer = null;
    if (map) {
      map.remove();
      map = null;
    }
  }

  return { mount, destroy };
}

import { syncPendingStories } from './utils/offline-sync.js';
import { isPushSupported, getCurrentPushSubscription, enablePushSubscription, disablePushSubscription } from './utils/push-notification.js';
import 'leaflet/dist/leaflet.css';
import '../../styles/main.css';
import { initials } from './utils/format.js';
import { prefersReducedMotion, runViewTransition } from './utils/view-transition.js';
import { clearSession, getSession, isLoggedIn } from './store/session.js';
import { createHomeView } from './views/home-view.js';
import { createAddStoryView } from './views/add-story-view.js';
import { createAuthView } from './views/auth-view.js';

const ROUTES = {
  '/': {
    title: 'Jelajah pohon teduh',
    announce: 'Beranda dan peta cerita pohon teduh',
    create: (ctx) => createHomeView(ctx),
  },
  '/tambah': {
    title: 'Tambah cerita',
    announce: 'Halaman tambah cerita',
    create: (ctx) => createAddStoryView(ctx),
  },
  '/login': {
    title: 'Masuk',
    announce: 'Halaman masuk akun',
    create: (ctx) => createAuthView('login', ctx),
    guestOnly: true,
  },
  '/register': {
    title: 'Daftar akun',
    announce: 'Halaman daftar akun',
    create: (ctx) => createAuthView('register', ctx),
    guestOnly: true,
  },
};

const TOAST_ICONS = {
  success: `<svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4.5 10.5l3.6 3.6 7.4-8"/></svg>`,
  info: `<svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="10" cy="10" r="7.5"/><path d="M10 9v4.5"/><circle cx="10" cy="6.4" r=".8" fill="currentColor" stroke="none"/></svg>`,
  warning: `<svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M10 3.2 17 16H3L10 3.2Z"/><path d="M10 8v3.6"/><circle cx="10" cy="13.9" r=".7" fill="currentColor" stroke="none"/></svg>`,
};

let currentView = null;
let currentPath = '/';
let renderCount = 0;
let pendingStoryId = null;

const header = document.getElementById('site-header');
const navToggle = document.getElementById('nav-toggle');
const main = document.getElementById('konten-utama');
const announcer = document.getElementById('route-announcer');

function parseHash() {
  const raw = window.location.hash.replace(/^#/, '');
  if (raw === '') return '/';
  if (!raw.startsWith('/')) return null;
  const pathOnly = raw.split('?')[0];
  const trimmed = pathOnly.length > 1 ? pathOnly.replace(/\/+$/, '') : '/';
  return trimmed === '' ? '/' : trimmed;
}

function replaceHash(path) {
  const base = `${window.location.pathname}${window.location.search}`;
  window.history.replaceState(null, '', `${base}#${path}`);
}

function normalizePath(path) {
  const raw = String(path ?? '/').trim();
  if (!raw || raw === '#') return '/';
  const withSlash = raw.startsWith('/') ? raw : `/${raw}`;
  const trimmed = withSlash.length > 1 ? withSlash.replace(/\/+$/, '') : '/';
  return ROUTES[trimmed] ? trimmed : '/';
}

function resolvePath() {
  let path = parseHash();
  if (path === null) return null;

  if (!ROUTES[path]) {
    replaceHash('/');
    return '/';
  }

  if (ROUTES[path].guestOnly && isLoggedIn()) {
    replaceHash('/');
    return '/';
  }

  return path;
}

function syncHeader(path = currentPath) {
  const session = getSession();
  const loggedIn = Boolean(session);

  document.querySelectorAll('[data-auth="guest"]').forEach((element) => {
    element.hidden = loggedIn;
  });
  document.querySelectorAll('[data-auth="user"]').forEach((element) => {
    element.hidden = !loggedIn;
  });

  if (session) {
    document.querySelectorAll('[data-user-name]').forEach((element) => {
      element.textContent = session.name;
    });
    document.querySelectorAll('[data-user-initials]').forEach((element) => {
      element.textContent = initials(session.name);
    });
  }

  document.querySelectorAll('[data-nav]').forEach((link) => {
    const active = link.dataset.nav === 'home' ? path === '/' : path === '/tambah';
    link.classList.toggle('is-active', active);
    if (active) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
}

function setNavOpen(open, { focusToggle = false } = {}) {
  if (!header || !navToggle) return;
  header.classList.toggle('is-nav-open', open);
  navToggle.setAttribute('aria-expanded', String(open));
  navToggle.setAttribute('aria-label', open ? 'Tutup menu navigasi' : 'Buka menu navigasi');
  if (focusToggle) navToggle.focus();
}

function closeNav(options) {
  if (header?.classList.contains('is-nav-open')) setNavOpen(false, options);
}

function showToast(message, { tone = 'success', duration = 4200 } = {}) {
  const region = document.getElementById('toast-region');
  if (!region || !message) return;

  while (region.children.length >= 3) region.firstElementChild.remove();

  const toast = document.createElement('div');
  toast.className = `toast toast--${tone}`;

  const icon = document.createElement('span');
  icon.className = 'toast__icon';
  icon.setAttribute('aria-hidden', 'true');
  icon.innerHTML = TOAST_ICONS[tone] ?? TOAST_ICONS.info;

  const text = document.createElement('span');
  text.className = 'toast__text';
  text.textContent = message;

  toast.append(icon, text);
  toast.title = 'Klik untuk menutup';
  region.appendChild(toast);

  window.requestAnimationFrame(() => toast.classList.add('is-visible'));

  let removed = false;
  const remove = () => {
    if (removed) return;
    removed = true;
    toast.classList.remove('is-visible');
    window.setTimeout(() => toast.remove(), 280);
  };
  const timer = window.setTimeout(remove, duration);
  toast.addEventListener('click', () => {
    window.clearTimeout(timer);
    remove();
  });
}

function navigate(path, { replace = false, force = false } = {}) {
  const target = normalizePath(path);
  const hash = `#${target}`;

  if (window.location.hash === hash) {
    if (force || target !== currentPath) renderCurrent();
    return;
  }

  if (replace) {
    replaceHash(target);
    if (force || target !== currentPath) renderCurrent();
    else syncHeader(target);
    return;
  }

  window.location.hash = hash;
}

const appContext = {
  navigate,
  showToast,
  setPendingStoryId(id) {
    pendingStoryId = id;
  },
  takePendingStoryId() {
    const id = pendingStoryId;
    pendingStoryId = null;
    return id;
  },
};

function renderCurrent() {
  const path = resolvePath();
  if (path === null || !main) return;

  const route = ROUTES[path];
  const isFirstRender = renderCount === 0;
  currentPath = path;
  closeNav();
  syncHeader(path);

  runViewTransition(
    () => {
      if (currentView?.destroy) {
        try {
          currentView.destroy();
        } catch (error) {
          console.error('Gagal membersihkan tampilan sebelumnya:', error);
        }
      }
      currentView = null;

      main.removeAttribute('aria-busy');
      main.replaceChildren();

      const view = route.create(appContext);
      currentView = view;
      view.mount(main);

      document.title = `${route.title} â€” Jejak Pohon`;
      window.scrollTo(0, 0);
      syncHeader(path);
      if (announcer) announcer.textContent = `${route.announce} ditampilkan.`;

      if (!isFirstRender) {
        const heading = main.querySelector('h1');
        if (heading) {
          heading.setAttribute('tabindex', '-1');
          heading.focus({ preventScroll: true });
        } else {
          main.focus({ preventScroll: true });
        }
      }
    },
    { fallbackTarget: () => main.querySelector('[data-view]') ?? main.querySelector('h1') },
  );

  renderCount += 1;
}

function handleHashChange() {
  const path = resolvePath();
  if (path === null) return;
  if (path === currentPath) {
    syncHeader(path);
    return;
  }
  renderCurrent();
}

function setupNavigation() {
  navToggle?.addEventListener('click', () => {
    const open = !header?.classList.contains('is-nav-open');
    setNavOpen(open);
  });

  document.getElementById('primary-nav')?.addEventListener('click', (event) => {
    if (event.target.closest('a, button')) closeNav();
  });

  document.addEventListener('click', (event) => {
    if (!header?.classList.contains('is-nav-open')) return;
    if (!header.contains(event.target)) closeNav();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeNav({ focusToggle: true });
  });

  const desktopQuery = window.matchMedia?.('(min-width: 768px)');
  desktopQuery?.addEventListener?.('change', (event) => {
    if (event.matches) closeNav();
  });

  document.getElementById('logout-button')?.addEventListener('click', () => {
    clearSession();
    closeNav();
    showToast('Kamu sudah keluar dari akun. Sekarang menjelajah sebagai tamu.', { tone: 'info' });
    if (currentPath === '/login' || currentPath === '/register') {
      navigate('/', { replace: true });
    } else {
      renderCurrent();
    }
  });

  window.addEventListener('jejakpohon:sessionchange', () => syncHeader(currentPath));
}

function setupSkipLink() {
  const skipLink = document.querySelector('[data-skip-link]');
  if (!skipLink || !main) return;

  skipLink.addEventListener('click', (event) => {
    event.preventDefault();
    main.focus({ preventScroll: true });
    main.scrollIntoView({
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
      block: 'start',
    });
  });
}

function init() {
  setupOfflineSync();
  setupPushToggle();
  document.querySelectorAll('[data-year]').forEach((element) => {
    element.textContent = String(new Date().getFullYear());
  });

  setupNavigation();
  setupSkipLink();
  window.addEventListener('hashchange', handleHashChange);

  const initialPath = resolvePath();
  if (initialPath === null) {
    replaceHash('/');
  } else if (window.location.hash !== `#${initialPath}`) {
    replaceHash(initialPath);
  }

  renderCurrent();
}

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./public/sw.js').catch((err) => {
      console.warn('Registrasi Service Worker gagal:', err);
    });
  });
}

async function setupPushToggle() {
  const headerInner = document.querySelector('.site-header__inner');
  if (!headerInner || !isPushSupported()) return;
  if (document.querySelector('[data-push-toggle]')) return;

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'btn btn--ghost';
  btn.setAttribute('data-push-toggle', 'true');

  const syncLabel = async () => {
    try {
      const sub = await getCurrentPushSubscription();
      const active = Boolean(sub) && Notification.permission === 'granted';
      btn.setAttribute('aria-pressed', String(active));
      btn.textContent = active ? 'Notifikasi Aktif' : 'Aktifkan Notifikasi';
    } catch {
      btn.setAttribute('aria-pressed', 'false');
      btn.textContent = 'Aktifkan Notifikasi';
    }
  };

  await syncLabel();

  btn.addEventListener('click', async () => {
    btn.disabled = true;
    try {
      const session = typeof getSession === 'function' ? getSession() : null;
      const token = session?.token || '';
      const current = await getCurrentPushSubscription();
      if (current) {
        await disablePushSubscription({ token });
        showToast('Langganan notifikasi dinonaktifkan.', { tone: 'info' });
      } else {
        await enablePushSubscription({ token });
        showToast('Langganan notifikasi diaktifkan!', { tone: 'success' });
      }
    } catch (error) {
      showToast(error?.message || 'Gagal mengubah status notifikasi.', { tone: 'error' });
    } finally {
      await syncLabel();
      btn.disabled = false;
    }
  });

  headerInner.appendChild(btn);
}

function setupOfflineSync() {
  const runSync = async () => {
    const session = typeof getSession === 'function' ? getSession() : null;
    const token = session?.token || '';
    if (!token) return;
    await syncPendingStories({
      token,
      onSynced: (count) => {
        showToast(` cerita offline berhasil disinkronkan!`, { tone: 'success' });
      },
    });
  };

  window.addEventListener('online', runSync);
  if (navigator.onLine) {
    runSync();
  }
}

init();




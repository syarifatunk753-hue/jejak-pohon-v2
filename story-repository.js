import { APP_CONFIG } from '../config.js';
import {
  createStory as createStoryRemote,
  fetchStories,
  isAbortError,
} from './story-api.js';
import { SEED_STORIES } from './seed-stories.js';
import { isValidLat, isValidLon } from '../utils/format.js';
import { storage } from '../store/session.js';

const MAX_LOCAL_STORIES = 24;
const MAX_REMOTE_CACHE = 30;

function generateId(prefix = 'lokal') {
  if (globalThis.crypto?.randomUUID) return `${prefix}-${globalThis.crypto.randomUUID()}`;
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function readJsonArray(key) {
  const raw = storage.get(key);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeJsonArray(key, list) {
  return storage.set(key, JSON.stringify(list));
}

function sanitizeStoredStory(item) {
  if (!item || typeof item !== 'object') return null;

  const title = String(item.title ?? '').trim();
  const description = String(item.description ?? '').trim();
  const author = String(item.author ?? '').trim();
  if (!title || !description) return null;

  const lat = Number.isFinite(Number(item.lat)) && item.lat !== null && item.lat !== '' ? Number(item.lat) : null;
  const lon = Number.isFinite(Number(item.lon)) && item.lon !== null && item.lon !== '' ? Number(item.lon) : null;

  const createdAt = Number.isNaN(new Date(item.createdAt).getTime())
    ? new Date().toISOString()
    : item.createdAt;

  return {
    id: String(item.id ?? generateId('tersimpan')),
    title,
    description,
    author: author || 'Penjelajah',
    createdAt,
    lat: isValidLat(lat) ? lat : null,
    lon: isValidLon(lon) ? lon : null,
    area: String(item.area ?? '').trim() || 'Dari komunitas',
    photoUrl:
      typeof item.photoUrl === 'string' && item.photoUrl.trim()
        ? item.photoUrl.trim()
        : APP_CONFIG.fallbackImageUrl,
    photoAlt:
      typeof item.photoAlt === 'string' && item.photoAlt.trim()
        ? item.photoAlt.trim()
        : `Foto cerita ${title} oleh ${author || 'Penjelajah'}`,
    origin: String(item.origin ?? 'lokal'),
  };
}

function readLocalStories() {
  return readJsonArray(APP_CONFIG.storageKeys.localStories)
    .map(sanitizeStoredStory)
    .filter(Boolean);
}

function readRemoteCache() {
  return readJsonArray(APP_CONFIG.storageKeys.remoteCache)
    .map(sanitizeStoredStory)
    .filter(Boolean);
}

function storySignature(story) {
  const normalized = (value) => String(value ?? '').toLowerCase().replace(/\s+/g, ' ').trim();
  return `${normalized(story.title)}|${normalized(story.author)}|${normalized(story.description).slice(0, 96)}`;
}

function sortByNewest(stories) {
  return stories
    .map((story, index) => ({ story, index, time: new Date(story.createdAt).getTime() || 0 }))
    .sort((a, b) => b.time - a.time || a.index - b.index)
    .map(({ story }) => story);
}

function mergeStories(...lists) {
  const seenIds = new Set();
  const seenSignatures = new Set();
  const merged = [];

  for (const list of lists) {
    for (const story of list ?? []) {
      if (!story) continue;
      const signature = storySignature(story);
      if (seenIds.has(story.id) || seenSignatures.has(signature)) continue;
      seenIds.add(story.id);
      seenSignatures.add(signature);
      merged.push(story);
    }
  }

  return sortByNewest(merged);
}

function saveLocalStory(story) {
  const current = readLocalStories();
  const signature = storySignature(story);
  let next = [
    story,
    ...current.filter((item) => item.id !== story.id && storySignature(item) !== signature),
  ].slice(0, MAX_LOCAL_STORIES);

  if (writeJsonArray(APP_CONFIG.storageKeys.localStories, next)) return true;

  // Kuota penyimpanan hampir penuh: sisihkan cerita lama sampai cerita baru muat.
  while (next.length > 1) {
    next = next.slice(0, Math.max(1, Math.floor(next.length / 2)));
    if (writeJsonArray(APP_CONFIG.storageKeys.localStories, next)) return true;
  }
  return false;
}

function cacheRemoteStories(stories) {
  const clean = stories.filter((story) => story && story.origin === 'api').slice(0, MAX_REMOTE_CACHE);
  writeJsonArray(APP_CONFIG.storageKeys.remoteCache, clean);
}

/**
 * Memuat cerita dari Story API bila token dan endpoint tersedia.
 * Jika tidak, kembalikan cerita lokal + data contoh tanpa melempar error ke UI.
 */
export async function loadStories({ token, signal } = {}) {
  const localStories = readLocalStories();

  if (token && APP_CONFIG.apiBaseUrl) {
    try {
      const remoteStories = await fetchStories({ token, signal });
      cacheRemoteStories(remoteStories);

      if (remoteStories.length > 0) {
        return {
          stories: mergeStories(localStories, remoteStories),
          source: 'api',
          notice: null,
          authExpired: false,
        };
      }

      return {
        stories: mergeStories(localStories, SEED_STORIES),
        source: 'seed',
        notice:
          'Belum ada cerita berlokasi di Story API. Menampilkan cerita contoh Jejak Pohon terlebih dahulu.',
        authExpired: false,
      };
    } catch (error) {
      if (isAbortError(error)) throw error;

      const authExpired = error?.status === 401;
      const cached = readRemoteCache();
      return {
        stories: mergeStories(localStories, cached, SEED_STORIES),
        source: 'fallback',
        notice: authExpired
          ? 'Sesi Story API sudah berakhir. Menampilkan cerita tersimpan dan data contoh; silakan masuk kembali untuk memuat cerita terbaru.'
          : 'Story API belum dapat dijangkau. Menampilkan cerita tersimpan dan data contoh Jejak Pohon.',
        authExpired,
      };
    }
  }

  if (!APP_CONFIG.apiBaseUrl) {
    return {
      stories: mergeStories(localStories, SEED_STORIES),
      source: 'local-no-api',
      notice:
        'Endpoint Story API belum diatur, jadi cerita baru disimpan di perangkat ini. Lengkapi VITE_STORY_API_BASE_URL untuk mengaktifkan sinkronisasi.',
      authExpired: false,
    };
  }

  return {
    stories: mergeStories(localStories, SEED_STORIES),
    source: 'local',
    notice:
      'Mode jelajah lokal: masuk untuk memuat cerita komunitas dari Story API. Tanpa akun, kamu tetap bisa menjelajah dan menambah cerita yang tersimpan di perangkat ini.',
    authExpired: false,
  };
}

export async function createLocalStory({
  title,
  description,
  author,
  lat,
  lon,
  localPhotoUrl,
  area = 'Dari perangkat ini',
}) {
  const story = {
    id: generateId('lokal'),
    title,
    description,
    author,
    createdAt: new Date().toISOString(),
    lat,
    lon,
    area,
    photoUrl: localPhotoUrl || APP_CONFIG.fallbackImageUrl,
    photoAlt: `Foto cerita ${title} oleh ${author}`,
    origin: 'lokal',
  };
  const persisted = saveLocalStory(story);
  return { story, persisted };
}

export async function createRemoteStory({
  token,
  title,
  description,
  author,
  photo,
  lat,
  lon,
  localPhotoUrl,
  signal,
}) {
  let matched = await createStoryRemote({ token, title, description, photo, lat, lon, signal });

  // Bila server tidak mengembalikan objek story, cocokkan lewat daftar terbaru.
  if (!matched) {
    try {
      const remoteStories = await fetchStories({ token, signal });
      cacheRemoteStories(remoteStories);
      matched =
        remoteStories.find(
          (story) =>
            story.title.toLowerCase() === title.toLowerCase() &&
            story.author.toLowerCase() === author.toLowerCase(),
        ) ?? null;
    } catch (error) {
      if (isAbortError(error)) throw error;
    }
  }

  const authorName = matched?.author || author;
  const story = {
    id: matched?.id || generateId('api'),
    title,
    description,
    author: authorName,
    createdAt: matched?.createdAt || new Date().toISOString(),
    lat,
    lon,
    area: matched?.area || 'Dari komunitas',
    photoUrl: localPhotoUrl || matched?.photoUrl || APP_CONFIG.fallbackImageUrl,
    photoAlt: `Foto cerita ${title} oleh ${authorName}`,
    origin: 'api',
  };

  const persisted = saveLocalStory(story);
  return { story, persisted };
}

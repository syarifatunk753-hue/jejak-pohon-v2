import { APP_CONFIG } from '../config.js';
import {
  deriveTitle,
  formatApiDescription,
  isValidLat,
  isValidLon,
  parseApiDescription,
} from '../utils/format.js';

export class StoryApiError extends Error {
  constructor(message, { status = 0, cause } = {}) {
    super(message);
    this.name = 'StoryApiError';
    this.status = status;
    if (cause) this.cause = cause;
  }
}

export function isAbortError(error) {
  return error?.name === 'AbortError';
}

function translateServerMessage(rawMessage, status) {
  const message = typeof rawMessage === 'string' ? rawMessage.trim() : '';
  const lower = message.toLowerCase();

  if (/already exists|already registered|email.*used/.test(lower)) {
    return 'Email ini sudah terdaftar. Silakan masuk atau gunakan email lain.';
  }
  if (/invalid email or password|wrong password|email or password|credentials/.test(lower)) {
    return 'Email atau kata sandi tidak cocok. Periksa kembali lalu coba lagi.';
  }
  if (/password.*(8|eight|length|minimal|minimum)|min.*8/.test(lower)) {
    return 'Kata sandi minimal 8 karakter.';
  }
  if (/not found|user not found/.test(lower)) {
    return 'Akun tidak ditemukan. Periksa emailmu atau daftar terlebih dahulu.';
  }
  if (/authorization|unauthorized|token|login|access/.test(lower) && status >= 400) {
    return 'Sesi kamu sudah berakhir atau belum masuk. Silakan masuk kembali.';
  }
  if (/too large|max.*size|size.*limit|payload/.test(lower)) {
    return 'Berkas terlalu besar untuk diterima server. Gunakan foto yang lebih kecil.';
  }
  if (/photo|image|multipart|file/.test(lower) && status >= 400) {
    return 'Foto tidak dapat diproses server. Pastikan formatnya JPG, PNG, atau WEBP.';
  }
  if (status === 401) return 'Sesi kamu sudah berakhir. Silakan masuk kembali.';
  if (status === 403) return 'Kamu tidak memiliki izin untuk tindakan ini.';
  if (status === 404) return 'Layanan Story API tidak ditemukan. Periksa alamat endpoint.';
  if (status === 413) return 'Data yang dikirim terlalu besar untuk diterima server.';
  if (status >= 500) return 'Server sedang mengalami gangguan. Coba lagi beberapa saat lagi.';
  if (message) return `Permintaan belum berhasil: ${message}`;
  return 'Permintaan belum berhasil. Periksa kembali data lalu coba lagi.';
}

async function request(path, options = {}, { signal, timeout = APP_CONFIG.requestTimeoutMs } = {}) {
  if (!APP_CONFIG.apiBaseUrl) {
    throw new StoryApiError(
      'Endpoint Story API belum diatur. Isi VITE_STORY_API_BASE_URL untuk terhubung ke server.',
    );
  }

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort('timeout'), timeout);
  const forwardAbort = () => controller.abort('aborted');

  if (signal) {
    if (signal.aborted) {
      window.clearTimeout(timeoutId);
      throw new DOMException('Permintaan dibatalkan.', 'AbortError');
    }
    signal.addEventListener('abort', forwardAbort, { once: true });
  }

  let response;
  try {
    response = await fetch(`${APP_CONFIG.apiBaseUrl}${path}`, {
      ...options,
      signal: controller.signal,
    });
  } catch (error) {
    if (controller.signal.aborted) {
      if (signal?.aborted) throw new DOMException('Permintaan dibatalkan.', 'AbortError');
      if (controller.signal.reason === 'timeout') {
        throw new StoryApiError(
          'Server membutuhkan waktu terlalu lama untuk merespons. Periksa koneksi lalu coba lagi.',
        );
      }
    }
    throw new StoryApiError(
      'Tidak dapat terhubung ke Story API. Periksa koneksi internetmu, lalu coba lagi.',
      { cause: error },
    );
  } finally {
    window.clearTimeout(timeoutId);
    signal?.removeEventListener('abort', forwardAbort);
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok || data?.error) {
    throw new StoryApiError(translateServerMessage(data?.message, response.status), {
      status: response.status,
    });
  }

  return data ?? {};
}

export function normalizeApiStory(item, index = 0) {
  const rawDescription = String(item?.description ?? '').trim();
  const { title, description } = parseApiDescription(rawDescription);
  const author = String(item?.name ?? '').trim() || 'Anonim';

  const latValue = item?.lat === null || item?.lat === undefined || item?.lat === '' ? NaN : Number(item.lat);
  const lonValue = item?.lon === null || item?.lon === undefined || item?.lon === '' ? NaN : Number(item.lon);
  const lat = isValidLat(latValue) ? latValue : null;
  const lon = isValidLon(lonValue) ? lonValue : null;

  const photoUrl =
    typeof item?.photoUrl === 'string' && item.photoUrl.trim()
      ? item.photoUrl.trim()
      : APP_CONFIG.fallbackImageUrl;

  return {
    id: String(item?.id ?? `api-${Date.now()}-${index}`),
    title: title || deriveTitle(rawDescription),
    description: description || rawDescription || 'Belum ada deskripsi untuk cerita ini.',
    author,
    createdAt: item?.createdAt ?? new Date().toISOString(),
    lat,
    lon,
    area: 'Dari komunitas',
    photoUrl,
    photoAlt:
      photoUrl === APP_CONFIG.fallbackImageUrl
        ? `Ilustrasi pohon teduh untuk cerita ${title || 'tanpa judul'}`
        : `Foto cerita ${title || 'tanpa judul'} oleh ${author}`,
    origin: 'api',
  };
}

export async function login({ email, password, signal }) {
  const data = await request(
    '/login',
    {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, password }),
    },
    { signal },
  );

  const result = data?.loginResult;
  if (!result || typeof result.token !== 'string' || !result.token) {
    throw new StoryApiError('Respons login tidak memuat token sesi. Coba lagi beberapa saat lagi.');
  }

  return {
    token: result.token,
    name: result.name || email.split('@')[0] || 'Penjelajah',
    email,
    userId: result.userId ?? '',
  };
}

export async function register({ name, email, password, signal }) {
  const data = await request(
    '/register',
    {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ name, email, password }),
    },
    { signal },
  );
  return data;
}

export async function fetchStories({ token, signal }) {
  if (!token) throw new StoryApiError('Token belum tersedia. Silakan masuk terlebih dahulu.');
  const data = await request(
    '/stories?location=1',
    {
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
      },
    },
    { signal },
  );

  if (!Array.isArray(data?.listStory)) {
    throw new StoryApiError('Format respons cerita dari server tidak dikenali.');
  }

  return data.listStory.map((item, index) => normalizeApiStory(item, index));
}

export async function createStory({ token, title, description, photo, lat, lon, signal }) {
  if (!token) throw new StoryApiError('Kamu perlu masuk terlebih dahulu untuk mengirim cerita.');

  const formData = new FormData();
  formData.append('description', formatApiDescription(title, description));
  formData.append('photo', photo, photo.name || 'foto-pohon.jpg');
  formData.append('lat', String(lat));
  formData.append('lon', String(lon));

  const data = await request(
    '/stories',
    {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    },
    { signal, timeout: 30000 },
  );

  return data?.story ? normalizeApiStory(data.story) : null;
}

export async function fetchVapidPublicKey({ signal } = {}) {
  const data = await request(
    '/notifications/vapid-key',
    {
      headers: { Accept: 'application/json' },
    },
    { signal },
  );
  const key = data?.vapidPublicKey ?? data?.data?.vapidPublicKey ?? '';
  if (!key) {
    throw new StoryApiError('VAPID public key tidak ditemukan pada respons server.');
  }
  return key;
}

export async function subscribePushNotification({ token, subscription, signal }) {
  if (!token) throw new StoryApiError('Token belum tersedia. Silakan masuk terlebih dahulu.');
  const json = typeof subscription?.toJSON === 'function' ? subscription.toJSON() : subscription;
  return request(
    '/notifications/subscribe',
    {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        endpoint: json?.endpoint,
        keys: {
          p256dh: json?.keys?.p256dh,
          auth: json?.keys?.auth,
        },
      }),
    },
    { signal },
  );
}

export async function unsubscribePushNotification({ token, endpoint, signal }) {
  if (!token) throw new StoryApiError('Token belum tersedia. Silakan masuk terlebih dahulu.');
  return request(
    '/notifications/subscribe',
    {
      method: 'DELETE',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ endpoint }),
    },
    { signal },
  );
}


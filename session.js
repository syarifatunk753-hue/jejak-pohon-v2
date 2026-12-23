import { APP_CONFIG } from '../config.js';

function safeStorageGet(storage, key) {
  try {
    return storage.getItem(key);
  } catch {
    return null;
  }
}

function safeStorageSet(storage, key, value) {
  try {
    storage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

function safeStorageRemove(storage, key) {
  try {
    storage.removeItem(key);
  } catch {
    // penyimpanan tidak tersedia; abaikan dengan aman
  }
}

function readSession() {
  const raw = safeStorageGet(window.localStorage, APP_CONFIG.storageKeys.session);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.token !== 'string' || !parsed.token.trim()) return null;
    return {
      token: parsed.token,
      name: typeof parsed.name === 'string' && parsed.name.trim() ? parsed.name : 'Penjelajah',
      email: typeof parsed.email === 'string' ? parsed.email : '',
      userId: typeof parsed.userId === 'string' || typeof parsed.userId === 'number' ? String(parsed.userId) : '',
    };
  } catch {
    return null;
  }
}

let currentSession = readSession();

function emitSessionChange() {
  window.dispatchEvent(new CustomEvent('jejakpohon:sessionchange', { detail: currentSession }));
}

export function getSession() {
  return currentSession;
}

export function isLoggedIn() {
  return Boolean(currentSession?.token);
}

export function setSession(input) {
  currentSession = {
    token: String(input.token ?? '').trim(),
    name: String(input.name ?? '').trim() || 'Penjelajah',
    email: String(input.email ?? '').trim(),
    userId: input.userId === undefined || input.userId === null ? '' : String(input.userId),
  };
  safeStorageSet(window.localStorage, APP_CONFIG.storageKeys.session, JSON.stringify(currentSession));
  emitSessionChange();
  return currentSession;
}

export function clearSession() {
  currentSession = null;
  safeStorageRemove(window.localStorage, APP_CONFIG.storageKeys.session);
  emitSessionChange();
}

export const storage = {
  get(key) {
    return safeStorageGet(window.localStorage, key);
  },
  set(key, value) {
    return safeStorageSet(window.localStorage, key, value);
  },
  remove(key) {
    safeStorageRemove(window.localStorage, key);
  },
};

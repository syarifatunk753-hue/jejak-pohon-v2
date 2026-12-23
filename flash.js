import { APP_CONFIG } from '../config.js';

export function setFlash(flash) {
  try {
    window.sessionStorage.setItem(APP_CONFIG.storageKeys.flash, JSON.stringify(flash));
  } catch {
    // sessionStorage bisa diblokir; flash bersifat opsional
  }
}

export function consumeFlash() {
  try {
    const raw = window.sessionStorage.getItem(APP_CONFIG.storageKeys.flash);
    if (!raw) return null;
    window.sessionStorage.removeItem(APP_CONFIG.storageKeys.flash);
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed.message === 'string' ? parsed : null;
  } catch {
    return null;
  }
}

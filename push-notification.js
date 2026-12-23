import {
  fetchVapidPublicKey,
  subscribePushNotification,
  unsubscribePushNotification,
} from '../data/story-api.js';

export function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function isPushSupported() {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  );
}

export async function getCurrentPushSubscription() {
  if (!isPushSupported()) return null;
  const registration = await navigator.serviceWorker.ready;
  return registration.pushManager.getSubscription();
}

export async function enablePushSubscription({ token, signal } = {}) {
  if (!isPushSupported()) {
    throw new Error('Browser ini tidak mendukung Push Notification.');
  }

  const permission =
    Notification.permission === 'granted'
      ? 'granted'
      : await Notification.requestPermission();

  if (permission !== 'granted') {
    throw new Error('Izin notifikasi tidak diberikan.');
  }

  const registration = await navigator.serviceWorker.ready;
  let subscription = await registration.pushManager.getSubscription();

  if (!subscription) {
    const vapidPublicKey = await fetchVapidPublicKey({ signal });
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
    });
  }

  if (token) {
    await subscribePushNotification({ token, subscription, signal });
  }

  return subscription;
}

export async function disablePushSubscription({ token, signal } = {}) {
  if (!isPushSupported()) return false;
  const subscription = await getCurrentPushSubscription();
  if (!subscription) return false;

  const endpoint = subscription.endpoint;
  if (token && endpoint) {
    await unsubscribePushNotification({ token, endpoint, signal });
  }
  await subscription.unsubscribe();
  return true;
}

const DB_NAME = 'jejak-pohon-db';
const DB_VERSION = 1;
const STORE_STORIES = 'stories';
const STORE_PENDING = 'pending-stories';

function openDatabase() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB tidak didukung di browser ini.'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = event.target.result;

      if (!db.objectStoreNames.contains(STORE_STORIES)) {
        const storyStore = db.createObjectStore(STORE_STORIES, { keyPath: 'id' });
        storyStore.createIndex('createdAt', 'createdAt', { unique: false });
      }

      if (!db.objectStoreNames.contains(STORE_PENDING)) {
        db.createObjectStore(STORE_PENDING, {
          keyPath: 'localId',
          autoIncrement: true,
        });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Gagal membuka IndexedDB.'));
  });
}

function runTransaction(storeName, mode, callback) {
  return openDatabase().then(
    (db) =>
      new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, mode);
        const store = tx.objectStore(storeName);
        let result;

        Promise.resolve()
          .then(() => callback(store))
          .then((res) => {
            result = res;
          })
          .catch(reject);

        tx.oncomplete = () => resolve(result);
        tx.onerror = () => reject(tx.error || new Error('Transaksi IndexedDB gagal.'));
        tx.onabort = () => reject(tx.error || new Error('Transaksi IndexedDB dibatalkan.'));
      }),
  );
}

function reqToPromise(req) {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Permintaan IndexedDB gagal.'));
  });
}

export async function saveStoriesToIdb(stories = []) {
  if (!Array.isArray(stories)) return;
  await runTransaction(STORE_STORIES, 'readwrite', async (store) => {
    for (const story of stories) {
      if (story && story.id) {
        await reqToPromise(store.put(story));
      }
    }
  });
}

export async function putStoryToIdb(story) {
  if (!story || !story.id) return null;
  await runTransaction(STORE_STORIES, 'readwrite', (store) => reqToPromise(store.put(story)));
  return story;
}

export async function getAllStoriesFromIdb() {
  return runTransaction(STORE_STORIES, 'readonly', (store) => reqToPromise(store.getAll()));
}

export async function getStoryByIdFromIdb(id) {
  if (!id) return null;
  return runTransaction(STORE_STORIES, 'readonly', (store) => reqToPromise(store.get(id)));
}

export async function deleteStoryFromIdb(id) {
  if (!id) return false;
  await runTransaction(STORE_STORIES, 'readwrite', (store) => reqToPromise(store.delete(id)));
  return true;
}

export async function queuePendingStory(payload) {
  const item = {
    ...payload,
    queuedAt: new Date().toISOString(),
  };
  const localId = await runTransaction(STORE_PENDING, 'readwrite', (store) =>
    reqToPromise(store.add(item)),
  );
  return { ...item, localId };
}

export async function getPendingStories() {
  return runTransaction(STORE_PENDING, 'readonly', (store) => reqToPromise(store.getAll()));
}

export async function deletePendingStory(localId) {
  if (localId === undefined || localId === null) return false;
  await runTransaction(STORE_PENDING, 'readwrite', (store) => reqToPromise(store.delete(localId)));
  return true;
}

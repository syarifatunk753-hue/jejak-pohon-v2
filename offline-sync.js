import { createStory } from '../data/story-api.js';
import { getPendingStories, deletePendingStory } from '../data/idb.js';

export async function syncPendingStories({ token, onSynced } = {}) {
  if (!token || !navigator.onLine) return 0;

  const pending = await getPendingStories();
  if (!pending.length) return 0;

  let syncedCount = 0;
  for (const item of pending) {
    try {
      await createStory({
        token,
        title: item.title,
        description: item.description,
        photo: item.photo,
        lat: item.lat,
        lon: item.lon,
      });
      await deletePendingStory(item.localId);
      syncedCount += 1;
    } catch (error) {
      console.warn('Gagal menyinkronkan cerita tertunda:', error);
    }
  }

  if (syncedCount > 0 && typeof onSynced === 'function') {
    onSynced(syncedCount);
  }
  return syncedCount;
}

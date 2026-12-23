import { APP_CONFIG } from '../config.js';
import { formatBytes } from './format.js';

export const ALLOWED_IMAGE_TYPES = Object.freeze([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

export function validateImageFile(file) {
  if (!file) return 'Pilih satu foto pohon untuk diceritakan.';
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return 'Format foto tidak didukung. Gunakan JPG, PNG, WEBP, atau GIF.';
  }
  if (file.size > APP_CONFIG.maxUploadBytes) {
    return `Ukuran foto ${formatBytes(file.size)} melebihi batas 5 MB. Pilih foto yang lebih kecil.`;
  }
  return null;
}

function loadImageElement(file) {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const image = new Image();
    image.decoding = 'async';
    image.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Gambar tidak dapat dibaca. Coba pilih berkas foto lain.'));
    };
    image.src = objectUrl;
  });
}

function canvasToBlob(canvas, type, quality) {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), type, quality);
  });
}

function outputName(file, suffix = '') {
  const base = String(file?.name || 'foto-pohon')
    .replace(/\.[^.]+$/, '')
    .replace(/[^\w-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return `${base || 'foto-pohon'}${suffix}.jpg`;
}

/**
 * Mengubah gambar menjadi JPEG dengan ukuran dan kualitas terkendali.
 * Mengembalikan File agar bisa langsung dikirim lewat FormData.
 */
export async function compressImage(
  file,
  { maxDimension = 1600, startQuality = 0.86, maxBytes = APP_CONFIG.apiPhotoLimitBytes, suffix = '' } = {},
) {
  const image = await loadImageElement(file);
  if (!image.naturalWidth || !image.naturalHeight) {
    throw new Error('Ukuran gambar tidak dikenali. Coba pilih foto lain.');
  }

  const scale = Math.min(1, maxDimension / Math.max(image.naturalWidth, image.naturalHeight));
  let width = Math.max(1, Math.round(image.naturalWidth * scale));
  let height = Math.max(1, Math.round(image.naturalHeight * scale));

  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Browser tidak dapat mengolah gambar.');

  let quality = startQuality;
  let lastBlob = null;

  for (let attempt = 0; attempt < 10; attempt += 1) {
    canvas.width = width;
    canvas.height = height;
    context.fillStyle = '#F5EFE2';
    context.fillRect(0, 0, width, height);
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = 'high';
    context.drawImage(image, 0, 0, width, height);

    const blob = await canvasToBlob(canvas, 'image/jpeg', quality);
    if (blob) lastBlob = blob;

    if (blob && blob.size <= maxBytes) {
      return new File([blob], outputName(file, suffix), {
        type: 'image/jpeg',
        lastModified: Date.now(),
      });
    }

    if (quality > 0.58) {
      quality = Math.max(0.55, quality - 0.1);
    } else {
      width = Math.max(240, Math.round(width * 0.82));
      height = Math.max(160, Math.round(height * 0.82));
      quality = 0.72;
    }
  }

  if (lastBlob && lastBlob.size <= maxBytes) {
    return new File([lastBlob], outputName(file, suffix), {
      type: 'image/jpeg',
      lastModified: Date.now(),
    });
  }

  throw new Error(
    'Foto belum bisa dikompres di bawah batas ukuran. Coba pilih foto lain yang lebih sederhana.',
  );
}

export function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Foto tidak dapat disimpan di perangkat ini.'));
    reader.readAsDataURL(blob);
  });
}

/**
 * Menyiapkan dua versi foto: berkas unggahan (≤ 1 MB untuk Story API)
 * dan salinan lokal terkompresi (data URL) agar cerita tetap tampil offline.
 */
export async function preparePhotoForSubmit(file, { forUpload = false } = {}) {
  let uploadFile = null;

  if (forUpload) {
    const needsCompression = file.size > APP_CONFIG.apiPhotoLimitBytes || file.type === 'image/gif';
    uploadFile = needsCompression
      ? await compressImage(file, {
          maxDimension: 1600,
          startQuality: 0.86,
          maxBytes: APP_CONFIG.apiPhotoLimitBytes,
          suffix: '-jejak-pohon',
        })
      : file;
  }

  const localCopy = await compressImage(file, {
    maxDimension: 1000,
    startQuality: 0.8,
    maxBytes: 450 * 1024,
  });
  const localPhotoUrl = await blobToDataUrl(localCopy);

  return { uploadFile, localPhotoUrl };
}

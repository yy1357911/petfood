import { useEffect, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase';

const mediaCache = new Map<string, string>();

export function primeMediaCache(refUrl: string, dataUrl: string): void {
  if (refUrl && dataUrl.startsWith('data:image/')) {
    mediaCache.set(refUrl, dataUrl);
  }
}

export function parseMediaRef(imageUrl: string): string | null {
  if (!imageUrl || !imageUrl.startsWith('media://')) return null;
  const withoutScheme = imageUrl.slice('media://'.length);
  const id = withoutScheme.split('?')[0]?.trim();
  return id || null;
}

export function useResolvedImageUrl(
  imageUrl: string | undefined,
  fallbackUrl: string
): string {
  const target = (imageUrl || '').trim() || fallbackUrl;
  const mediaId = parseMediaRef(target);

  const [resolved, setResolved] = useState<string>(() => {
    if (!mediaId) return target;
    return mediaCache.get(target) || fallbackUrl;
  });

  useEffect(() => {
    if (!mediaId) {
      setResolved(target);
      return;
    }

    const cached = mediaCache.get(target);
    if (cached) {
      setResolved(cached);
      return;
    }

    let cancelled = false;
    getDoc(doc(db, 'storeMedia', mediaId))
      .then((snap) => {
        if (cancelled) return;
        if (snap.exists()) {
          const dataUrl = snap.data()?.dataUrl;
          if (typeof dataUrl === 'string' && dataUrl.startsWith('data:image/')) {
            mediaCache.set(target, dataUrl);
            setResolved(dataUrl);
            return;
          }
        }
        setResolved(fallbackUrl);
      })
      .catch(() => {
        if (!cancelled) setResolved(fallbackUrl);
      });

    return () => {
      cancelled = true;
    };
  }, [target, mediaId, fallbackUrl]);

  return resolved;
}

export async function compressImageToDataUrl(
  file: File,
  maxDimension = 960,
  initialQuality = 0.82
): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () =>
        reject(
          new Error('無法讀取此圖片格式（若為 iPhone HEIC 請先轉存為 JPG 或 PNG）')
        );
      image.src = objectUrl;
    });

    let currentMaxDim = maxDimension;
    let dataUrl = '';

    for (let pass = 0; pass < 5; pass++) {
      const longestSide = Math.max(img.width, img.height);
      const scale = longestSide > currentMaxDim ? currentMaxDim / longestSide : 1;
      const width = Math.max(1, Math.round(img.width * scale));
      const height = Math.max(1, Math.round(img.height * scale));

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error('瀏覽器不支援圖片壓縮');
      }
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);

      let quality = initialQuality;
      dataUrl = canvas.toDataURL('image/jpeg', quality);
      while (dataUrl.length > 320000 && quality > 0.35) {
        quality -= 0.12;
        dataUrl = canvas.toDataURL('image/jpeg', quality);
      }

      if (dataUrl.length <= 340000) {
        break;
      }
      currentMaxDim = Math.round(currentMaxDim * 0.75);
    }

    if (
      !dataUrl ||
      dataUrl.length > 345000 ||
      !/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(dataUrl)
    ) {
      throw new Error('圖片壓縮後仍超過限制，請改用較小的照片或貼上圖片網址');
    }

    return dataUrl;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

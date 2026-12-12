import { useEffect, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase';

const mediaCache = new Map<string, string>();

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
  maxWidth = 900,
  initialQuality = 0.8
): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('無法讀取圖片檔案'));
      image.src = objectUrl;
    });

    const scale = img.width > maxWidth ? maxWidth / img.width : 1;
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('瀏覽器不支援圖片壓縮');
    }
    ctx.drawImage(img, 0, 0, width, height);

    let quality = initialQuality;
    let dataUrl = canvas.toDataURL('image/jpeg', quality);
    while (dataUrl.length > 320000 && quality > 0.35) {
      quality -= 0.12;
      dataUrl = canvas.toDataURL('image/jpeg', quality);
    }

    if (dataUrl.length > 345000) {
      throw new Error('圖片壓縮後仍超過限制，請改用較小的照片或圖片網址');
    }

    return dataUrl;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

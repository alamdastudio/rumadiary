export interface LoadedImageSource {
  dataUrl: string;
  width: number;
  height: number;
}

export interface AvatarCropBounds {
  baseScale: number;
  renderedW: number;
  renderedH: number;
  maxOffsetX: number;
  maxOffsetY: number;
}

export interface AvatarCropParams {
  offsetX: number;
  offsetY: number;
  zoom: number;
  viewportSize: number;
}

const MAX_AVATAR_BYTES = 10 * 1024 * 1024; // 10 MB safety cap before crop & resize

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Gambar tidak dapat dimuat oleh browser.'));
    el.src = src;
  });
}

/**
 * Validates and loads an uploaded image File into a Data URL with exact natural dimensions,
 * ready for interactive pan/zoom cropping before applying as a client avatar.
 */
export async function readImageFileAsDataUrl(file: File): Promise<LoadedImageSource> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Format file harus berupa gambar (JPG, PNG, atau WebP).');
  }
  if (file.size > MAX_AVATAR_BYTES) {
    throw new Error('Ukuran file terlalu besar (maksimal 10 MB).');
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Gagal membaca file gambar.'));
    };
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.readAsDataURL(file);
  });

  const img = await loadHtmlImage(dataUrl);
  return {
    dataUrl,
    width: img.naturalWidth || img.width || 1,
    height: img.naturalHeight || img.height || 1,
  };
}

/**
 * Loads dimensions for an existing image Data URL so users can re-adjust framing anytime.
 */
export async function inspectImageDataUrl(dataUrl: string): Promise<LoadedImageSource> {
  const img = await loadHtmlImage(dataUrl);
  return {
    dataUrl,
    width: img.naturalWidth || img.width || 256,
    height: img.naturalHeight || img.height || 256,
  };
}

/**
 * Computes rendered dimensions and pan limits so the image always covers 100% of the
 * circular crop aperture with zero empty gaps at any zoom level (>= 1).
 */
export function computeAvatarCropBounds(
  imgW: number,
  imgH: number,
  viewportSize: number,
  zoom: number
): AvatarCropBounds {
  const safeW = Math.max(1, imgW);
  const safeH = Math.max(1, imgH);
  const safeZoom = Math.max(1, Math.min(4, zoom));
  const baseScale = Math.max(viewportSize / safeW, viewportSize / safeH);
  const renderedW = safeW * baseScale * safeZoom;
  const renderedH = safeH * baseScale * safeZoom;
  const maxOffsetX = Math.max(0, (renderedW - viewportSize) / 2);
  const maxOffsetY = Math.max(0, (renderedH - viewportSize) / 2);
  return { baseScale, renderedW, renderedH, maxOffsetX, maxOffsetY };
}

export function clampCropOffset(
  offsetX: number,
  offsetY: number,
  bounds: Pick<AvatarCropBounds, 'maxOffsetX' | 'maxOffsetY'>
): { offsetX: number; offsetY: number } {
  return {
    offsetX: Math.max(-bounds.maxOffsetX, Math.min(bounds.maxOffsetX, offsetX)),
    offsetY: Math.max(-bounds.maxOffsetY, Math.min(bounds.maxOffsetY, offsetY)),
  };
}

/**
 * Renders the user's framed circular crop region into a crisp 256x256 WebP/JPEG data URL.
 */
export async function renderCroppedAvatar(
  dataUrl: string,
  crop: AvatarCropParams,
  targetSize = 256
): Promise<string> {
  const img = await loadHtmlImage(dataUrl);
  const imgW = img.naturalWidth || img.width;
  const imgH = img.naturalHeight || img.height;

  const bounds = computeAvatarCropBounds(imgW, imgH, crop.viewportSize, crop.zoom);
  const clamped = clampCropOffset(crop.offsetX, crop.offsetY, bounds);
  const totalScale = bounds.baseScale * Math.max(1, Math.min(4, crop.zoom));

  const sSize = Math.min(imgW, imgH, crop.viewportSize / totalScale);
  const rawSx = imgW / 2 - (crop.viewportSize / 2 + clamped.offsetX) / totalScale;
  const rawSy = imgH / 2 - (crop.viewportSize / 2 + clamped.offsetY) / totalScale;
  const sx = Math.max(0, Math.min(Math.max(0, imgW - sSize), rawSx));
  const sy = Math.max(0, Math.min(Math.max(0, imgH - sSize), rawSy));

  const canvas = document.createElement('canvas');
  canvas.width = targetSize;
  canvas.height = targetSize;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Browser tidak mendukung pemrosesan kanvas gambar.');
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, sx, sy, sSize, sSize, 0, 0, targetSize, targetSize);

  const webp = canvas.toDataURL('image/webp', 0.86);
  if (webp.startsWith('data:image/webp')) {
    return webp;
  }
  return canvas.toDataURL('image/jpeg', 0.86);
}

/**
 * Backward-compatible direct center-square crop helper.
 */
export async function processClientAvatarImage(file: File): Promise<string> {
  const loaded = await readImageFileAsDataUrl(file);
  return renderCroppedAvatar(loaded.dataUrl, {
    offsetX: 0,
    offsetY: 0,
    zoom: 1,
    viewportSize: 224,
  });
}

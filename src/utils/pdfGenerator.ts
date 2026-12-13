import { formatDateID, formatIDR, formatWhatsAppDisplay } from './format';
import {
  calculatePayloadTotals,
  sanitizeShareablePayload,
  type ShareableInvoicePayload,
} from './invoiceShare';
import {
  DEFAULT_ACCENT_COLOR,
  deriveAccentPalette,
  hexToRgb,
  RUMA_CREAM_HEX,
  type RGBTuple,
} from './themeAccent';

/**
 * Pure TypeScript Full A4 Vector PDF 1.4 Generator for Ruma Diary Studio Invoices.
 * Renders the exact official Ruma Diary Studio vector emblem (arch + home + lens)
 * and maintains 1:1 visual parity with InvoiceDocument.tsx at full A4 scale.
 */

const PAGE_W = 595.28; // A4 width in pt (210mm)
const PAGE_H = 841.89; // A4 height in pt (297mm)
const MARGIN_X = 44;
const CONTENT_W = PAGE_W - MARGIN_X * 2;
const CREAM_RGB: RGBTuple = hexToRgb(RUMA_CREAM_HEX); // [251, 237, 214]

const INK_PRIMARY: RGBTuple = [29, 29, 31]; // #1D1D1F
const INK_SECONDARY: RGBTuple = [81, 81, 84]; // #515154 (WCAG AAA on white)
const INK_MUTED: RGBTuple = [99, 99, 102]; // #636366 (WCAG AA+ on white)
const BORDER_LIGHT: RGBTuple = [229, 229, 234]; // #E5E5EA
const SURFACE_WARM: RGBTuple = [250, 248, 246]; // #FAF8F6
const SURFACE_ROW_ALT: RGBTuple = [250, 249, 247]; // #FAF9F7
const EMERALD_INK: RGBTuple = [6, 95, 70]; // #065F46
const EMERALD_BG: RGBTuple = [236, 253, 245]; // #ECFDF5
const EMERALD_BORDER: RGBTuple = [167, 243, 208]; // #A7F3D0

export interface PdfEmbeddedJpeg {
  bytes: Uint8Array;
  width: number;
  height: number;
  colorSpace?: 'DeviceRGB' | 'DeviceGray';
}

function decodeBase64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

/** Parses width, height, and channel count from a standard JPEG SOF header. */
function parseJpegInfo(
  bytes: Uint8Array
): { width: number; height: number; colorSpace: 'DeviceRGB' | 'DeviceGray' } | null {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
  let offset = 2;
  while (offset + 4 < bytes.length) {
    while (offset < bytes.length && bytes[offset] !== 0xff) offset++;
    while (offset < bytes.length && bytes[offset] === 0xff) offset++;
    if (offset >= bytes.length) break;
    const marker = bytes[offset++];
    if (marker === 0xd8 || marker === 0xd9 || (marker >= 0xd0 && marker <= 0xd7)) {
      continue;
    }
    if (offset + 2 > bytes.length) break;
    const segLen = (bytes[offset] << 8) | bytes[offset + 1];
    if (segLen < 2 || offset + segLen > bytes.length) break;
    const isSof =
      (marker >= 0xc0 && marker <= 0xc3) ||
      (marker >= 0xc5 && marker <= 0xc7) ||
      (marker >= 0xc9 && marker <= 0xcb) ||
      (marker >= 0xcd && marker <= 0xcf);
    if (isSof && segLen >= 8) {
      const height = (bytes[offset + 3] << 8) | bytes[offset + 4];
      const width = (bytes[offset + 5] << 8) | bytes[offset + 6];
      const components = bytes[offset + 7];
      if (width > 0 && height > 0 && (components === 3 || components === 1)) {
        return {
          width,
          height,
          colorSpace: components === 1 ? 'DeviceGray' : 'DeviceRGB',
        };
      }
      return null;
    }
    offset += segLen;
  }
  return null;
}

/** Synchronously extracts raw JPEG bytes when photoUrl is already a JPEG data URL. */
function extractSyncJpegFromDataUrl(photoUrl?: string): PdfEmbeddedJpeg | null {
  if (!photoUrl) return null;
  const match = photoUrl.trim().match(/^data:image\/jpe?g;base64,(.+)$/i);
  if (!match) return null;
  try {
    const bytes = decodeBase64ToBytes(match[1]);
    const info = parseJpegInfo(bytes);
    if (!info) return null;
    return {
      bytes,
      width: info.width,
      height: info.height,
      colorSpace: info.colorSpace,
    };
  } catch {
    return null;
  }
}

/**
 * Converts any client photo (WebP, PNG, JPEG, or image URL) into a crisp 256x256
 * square baseline JPEG suitable for direct PDF 1.4 /DCTDecode embedding.
 */
export async function preparePdfClientPhoto(
  photoUrl?: string
): Promise<PdfEmbeddedJpeg | null> {
  const src = photoUrl?.trim();
  if (!src) return null;

  if (typeof document === 'undefined' || typeof Image === 'undefined') {
    return extractSyncJpegFromDataUrl(src);
  }

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      if (!src.startsWith('data:')) {
        el.crossOrigin = 'anonymous';
      }
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Image load failed'));
      el.src = src;
    });

    const natW = img.naturalWidth || img.width;
    const natH = img.naturalHeight || img.height;
    if (!natW || !natH) return extractSyncJpegFromDataUrl(src);

    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return extractSyncJpegFromDataUrl(src);

    // White paper backdrop so transparent PNG/WebP avatars never turn black in JPEG
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, size, size);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    const cropSide = Math.min(natW, natH);
    const sx = (natW - cropSide) / 2;
    const sy = (natH - cropSide) / 2;
    ctx.drawImage(img, sx, sy, cropSide, cropSide, 0, 0, size, size);

    const jpegDataUrl = canvas.toDataURL('image/jpeg', 0.92);
    return extractSyncJpegFromDataUrl(jpegDataUrl);
  } catch {
    return extractSyncJpegFromDataUrl(src);
  }
}

function sanitizePdfText(input: string): string {
  return (input || '')
    .replace(/[\u2013\u2014]/g, '-') // en-dash / em-dash
    .replace(/\u2022/g, '-') // bullet
    .replace(/\u00B7/g, '|') // middle dot
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u00D7/g, 'x')
    .replace(/\u2212/g, '-')
    .replace(/[^\x20-\x7E]/g, '');
}

function escapePdfLiteral(input: string): string {
  return sanitizePdfText(input)
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function blendRgb(base: RGBTuple, over: RGBTuple, alpha: number): RGBTuple {
  return [
    Math.round(base[0] * (1 - alpha) + over[0] * alpha),
    Math.round(base[1] * (1 - alpha) + over[1] * alpha),
    Math.round(base[2] * (1 - alpha) + over[2] * alpha),
  ];
}

/** Calibrated Adobe Helvetica / Helvetica-Bold AFM glyph width estimator */
function estimateTextWidth(text: string, fontSize: number, bold = false): number {
  const clean = sanitizePdfText(text);
  let units = 0;
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (ch === ' ' || ch === '.' || ch === ',' || ch === ':' || ch === ';') {
      units += 0.278;
    } else if ('ilI!|\''.includes(ch)) {
      units += bold ? 0.278 : 0.24;
    } else if ('fjrt()-/'.includes(ch)) {
      units += 0.333;
    } else if (ch >= '0' && ch <= '9') {
      units += 0.556;
    } else if ('MW'.includes(ch)) {
      units += 0.889;
    } else if ('mw'.includes(ch)) {
      units += bold ? 0.833 : 0.778;
    } else if (ch === 'R' || ch === 'D' || ch === 'H' || ch === 'N' || ch === 'U') {
      units += 0.722;
    } else if (ch >= 'A' && ch <= 'Z') {
      units += 0.667;
    } else {
      units += bold ? 0.556 : 0.52;
    }
  }
  return units * fontSize;
}

function wrapText(
  text: string,
  maxWidth: number,
  fontSize: number,
  bold = false
): string[] {
  const clean = sanitizePdfText(text).trim();
  if (!clean) return [];
  const paragraphs = clean.split(/\r?\n/);
  const lines: string[] = [];

  for (const para of paragraphs) {
    const words = para.split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      lines.push('');
      continue;
    }
    let current = words[0];
    for (let i = 1; i < words.length; i++) {
      const candidate = `${current} ${words[i]}`;
      if (estimateTextWidth(candidate, fontSize, bold) <= maxWidth) {
        current = candidate;
      } else {
        lines.push(current);
        current = words[i];
      }
    }
    lines.push(current);
  }
  return lines;
}

class PdfPageBuilder {
  private ops: string[] = [];

  private toPdfY(topY: number): number {
    return PAGE_H - topY;
  }

  private fmt(n: number): string {
    return Number(n.toFixed(2)).toString();
  }

  setFillRGB(r: number, g: number, b: number) {
    this.ops.push(`${this.fmt(r / 255)} ${this.fmt(g / 255)} ${this.fmt(b / 255)} rg`);
  }

  setStrokeRGB(r: number, g: number, b: number) {
    this.ops.push(`${this.fmt(r / 255)} ${this.fmt(g / 255)} ${this.fmt(b / 255)} RG`);
  }

  fillRect(x: number, topY: number, w: number, h: number) {
    const pdfY = this.toPdfY(topY + h);
    this.ops.push(`${this.fmt(x)} ${this.fmt(pdfY)} ${this.fmt(w)} ${this.fmt(h)} re f`);
  }

  roundedRectPath(x: number, topY: number, w: number, h: number, r: number) {
    const rad = Math.min(r, w / 2, h / 2);
    const k = 0.55228475 * rad;
    const x0 = x;
    const x1 = x + w;
    const yBottom = this.toPdfY(topY + h);
    const yTop = this.toPdfY(topY);

    this.ops.push(`${this.fmt(x0 + rad)} ${this.fmt(yTop)} m`);
    this.ops.push(`${this.fmt(x1 - rad)} ${this.fmt(yTop)} l`);
    this.ops.push(
      `${this.fmt(x1 - rad + k)} ${this.fmt(yTop)} ${this.fmt(x1)} ${this.fmt(yTop - rad + k)} ${this.fmt(x1)} ${this.fmt(yTop - rad)} c`
    );
    this.ops.push(`${this.fmt(x1)} ${this.fmt(yBottom + rad)} l`);
    this.ops.push(
      `${this.fmt(x1)} ${this.fmt(yBottom + rad - k)} ${this.fmt(x1 - rad + k)} ${this.fmt(yBottom)} ${this.fmt(x1 - rad)} ${this.fmt(yBottom)} c`
    );
    this.ops.push(`${this.fmt(x0 + rad)} ${this.fmt(yBottom)} l`);
    this.ops.push(
      `${this.fmt(x0 + rad - k)} ${this.fmt(yBottom)} ${this.fmt(x0)} ${this.fmt(yBottom + rad - k)} ${this.fmt(x0)} ${this.fmt(yBottom + rad)} c`
    );
    this.ops.push(`${this.fmt(x0)} ${this.fmt(yTop - rad)} l`);
    this.ops.push(
      `${this.fmt(x0)} ${this.fmt(yTop - rad + k)} ${this.fmt(x0 + rad - k)} ${this.fmt(yTop)} ${this.fmt(x0 + rad)} ${this.fmt(yTop)} c h`
    );
  }

  fillRoundedRect(x: number, topY: number, w: number, h: number, r: number) {
    this.roundedRectPath(x, topY, w, h, r);
    this.ops.push('f');
  }

  strokeRoundedRect(
    x: number,
    topY: number,
    w: number,
    h: number,
    r: number,
    lineWidth = 0.75
  ) {
    this.ops.push(`${this.fmt(lineWidth)} w`);
    this.roundedRectPath(x, topY, w, h, r);
    this.ops.push('S');
  }

  fillAndStrokeRoundedRect(
    x: number,
    topY: number,
    w: number,
    h: number,
    r: number,
    lineWidth = 0.75
  ) {
    this.ops.push(`${this.fmt(lineWidth)} w`);
    this.roundedRectPath(x, topY, w, h, r);
    this.ops.push('B');
  }

  /** Rounded rectangle with only top corners rounded (matches card table headers) */
  fillTopRoundedRect(x: number, topY: number, w: number, h: number, r: number) {
    const rad = Math.min(r, w / 2, h);
    const k = 0.55228475 * rad;
    const x0 = x;
    const x1 = x + w;
    const yBottom = this.toPdfY(topY + h);
    const yTop = this.toPdfY(topY);

    this.ops.push(`${this.fmt(x0 + rad)} ${this.fmt(yTop)} m`);
    this.ops.push(`${this.fmt(x1 - rad)} ${this.fmt(yTop)} l`);
    this.ops.push(
      `${this.fmt(x1 - rad + k)} ${this.fmt(yTop)} ${this.fmt(x1)} ${this.fmt(yTop - rad + k)} ${this.fmt(x1)} ${this.fmt(yTop - rad)} c`
    );
    this.ops.push(`${this.fmt(x1)} ${this.fmt(yBottom)} l`);
    this.ops.push(`${this.fmt(x0)} ${this.fmt(yBottom)} l`);
    this.ops.push(`${this.fmt(x0)} ${this.fmt(yTop - rad)} l`);
    this.ops.push(
      `${this.fmt(x0)} ${this.fmt(yTop - rad + k)} ${this.fmt(x0 + rad - k)} ${this.fmt(yTop)} ${this.fmt(x0 + rad)} ${this.fmt(yTop)} c h f`
    );
  }

  /** Rounded rectangle with only bottom corners rounded (for last tinted table row) */
  fillBottomRoundedRect(x: number, topY: number, w: number, h: number, r: number) {
    const rad = Math.min(r, w / 2, h);
    const k = 0.55228475 * rad;
    const x0 = x;
    const x1 = x + w;
    const yBottom = this.toPdfY(topY + h);
    const yTop = this.toPdfY(topY);

    this.ops.push(`${this.fmt(x0)} ${this.fmt(yTop)} m`);
    this.ops.push(`${this.fmt(x1)} ${this.fmt(yTop)} l`);
    this.ops.push(`${this.fmt(x1)} ${this.fmt(yBottom + rad)} l`);
    this.ops.push(
      `${this.fmt(x1)} ${this.fmt(yBottom + rad - k)} ${this.fmt(x1 - rad + k)} ${this.fmt(yBottom)} ${this.fmt(x1 - rad)} ${this.fmt(yBottom)} c`
    );
    this.ops.push(`${this.fmt(x0 + rad)} ${this.fmt(yBottom)} l`);
    this.ops.push(
      `${this.fmt(x0 + rad - k)} ${this.fmt(yBottom)} ${this.fmt(x0)} ${this.fmt(yBottom + rad - k)} ${this.fmt(x0)} ${this.fmt(yBottom + rad)} c h f`
    );
  }

  drawLine(x1: number, topY1: number, x2: number, topY2: number, lineWidth = 0.75) {
    this.ops.push(`${this.fmt(lineWidth)} w`);
    this.ops.push(
      `${this.fmt(x1)} ${this.fmt(this.toPdfY(topY1))} m ${this.fmt(x2)} ${this.fmt(this.toPdfY(topY2))} l S`
    );
  }

  circlePath(cx: number, topCy: number, r: number) {
    const k = 0.55228475 * r;
    const cy = this.toPdfY(topCy);
    this.ops.push(`${this.fmt(cx + r)} ${this.fmt(cy)} m`);
    this.ops.push(
      `${this.fmt(cx + r)} ${this.fmt(cy + k)} ${this.fmt(cx + k)} ${this.fmt(cy + r)} ${this.fmt(cx)} ${this.fmt(cy + r)} c`
    );
    this.ops.push(
      `${this.fmt(cx - k)} ${this.fmt(cy + r)} ${this.fmt(cx - r)} ${this.fmt(cy + k)} ${this.fmt(cx - r)} ${this.fmt(cy)} c`
    );
    this.ops.push(
      `${this.fmt(cx - r)} ${this.fmt(cy - k)} ${this.fmt(cx - k)} ${this.fmt(cy - r)} ${this.fmt(cx)} ${this.fmt(cy - r)} c`
    );
    this.ops.push(
      `${this.fmt(cx + k)} ${this.fmt(cy - r)} ${this.fmt(cx + r)} ${this.fmt(cy - k)} ${this.fmt(cx + r)} ${this.fmt(cy)} c h`
    );
  }

  drawCircle(cx: number, topCy: number, r: number) {
    this.circlePath(cx, topCy, r);
    this.ops.push('f');
  }

  drawCircularImage(x0: number, topY: number, size: number, imageName = 'Im1') {
    const r = size / 2;
    const cx = x0 + r;
    const topCy = topY + r;
    const pdfBottomY = this.toPdfY(topY + size);

    this.ops.push('q');
    this.circlePath(cx, topCy, r);
    this.ops.push('W n');
    this.ops.push(
      `${this.fmt(size)} 0 0 ${this.fmt(size)} ${this.fmt(x0)} ${this.fmt(pdfBottomY)} cm`
    );
    this.ops.push(`/${imageName} Do`);
    this.ops.push('Q');

    // Crisp hairline circular frame matching preview
    this.setStrokeRGB(BORDER_LIGHT[0], BORDER_LIGHT[1], BORDER_LIGHT[2]);
    this.ops.push('0.9 w');
    this.circlePath(cx, topCy, r);
    this.ops.push('S');
  }

  /**
   * Renders the exact official Ruma Diary Studio vector emblem (arch + hollow house + lens dot)
   * matching BrandLogo.tsx 1:1 in SVG 512x512 coordinate space.
   */
  drawRumaBrandLogo(
    x0: number,
    topY: number,
    size: number,
    brandRgb: RGBTuple
  ) {
    const sx = (vx: number) => x0 + (vx / 512) * size;
    const sy = (vy: number) => this.toPdfY(topY + (vy / 512) * size);
    const pt = (vx: number, vy: number) => `${this.fmt(sx(vx))} ${this.fmt(sy(vy))}`;

    // 1. Background squircle (rx = 116 / 512)
    this.setFillRGB(brandRgb[0], brandRgb[1], brandRgb[2]);
    this.fillRoundedRect(x0, topY, size, size, (116 / 512) * size);

    // 2. Subtle warm cream inner border (18% opacity blended cleanly)
    const rimRgb = blendRgb(brandRgb, CREAM_RGB, 0.18);
    const inset = (8 / 512) * size;
    this.setStrokeRGB(rimRgb[0], rimRgb[1], rimRgb[2]);
    this.strokeRoundedRect(
      x0 + inset,
      topY + inset,
      size - inset * 2,
      size - inset * 2,
      (110 / 512) * size,
      (6 / 512) * size
    );

    // Helper: append circular arc in SVG 512x512 space via sub-45deg cubic Bezier segments
    const appendSvgArc = (
      cx: number,
      cy: number,
      radius: number,
      startAngle: number,
      endAngle: number
    ) => {
      const totalSweep = endAngle - startAngle;
      const segCount = Math.max(1, Math.ceil(Math.abs(totalSweep) / (Math.PI / 4)));
      const step = totalSweep / segCount;
      for (let i = 0; i < segCount; i++) {
        const a1 = startAngle + step * i;
        const a2 = a1 + step;
        const alpha = (4 / 3) * Math.tan((a2 - a1) / 4);
        const p1x = cx + radius * Math.cos(a1);
        const p1y = cy + radius * Math.sin(a1);
        const p2x = cx + radius * Math.cos(a2);
        const p2y = cy + radius * Math.sin(a2);
        const cp1x = p1x - alpha * radius * Math.sin(a1);
        const cp1y = p1y + alpha * radius * Math.cos(a1);
        const cp2x = p2x + alpha * radius * Math.sin(a2);
        const cp2y = p2y - alpha * radius * Math.cos(a2);
        this.ops.push(`${pt(cp1x, cp1y)} ${pt(cp2x, cp2y)} ${pt(p2x, p2y)} c`);
      }
    };

    // 3. Official Arch Path in Warm Cream (#FBEDD6)
    // SVG: M 141 370 L 141 226 A 85 85 0 0 1 301.35 186.65 L 276.87 211.13 A 53 53 0 0 0 173 226 L 173 370 Z
    const outerEndAngle = Math.PI * 2 + Math.atan2(186.65 - 226, 301.35 - 226);
    const innerStartAngle = Math.PI * 2 + Math.atan2(211.13 - 226, 276.87 - 226);

    this.setFillRGB(CREAM_RGB[0], CREAM_RGB[1], CREAM_RGB[2]);
    this.ops.push(`${pt(141, 370)} m`);
    this.ops.push(`${pt(141, 226)} l`);
    appendSvgArc(226, 226, 85, Math.PI, outerEndAngle);
    this.ops.push(`${pt(276.87, 211.13)} l`);
    appendSvgArc(226, 226, 53, innerStartAngle, Math.PI);
    this.ops.push(`${pt(173, 370)} l h f`);

    // 4. Official Hollow House Polygon (even-odd fill f*)
    // Outer: M 308.5 202 L 370.5 253.5 L 370.5 370 L 226 370 L 226 284.5 Z
    // Inner: M 308.5 246.5 L 255 300 L 255 337 L 338.5 337 L 338.5 271.5 Z
    this.ops.push(`${pt(308.5, 202)} m`);
    this.ops.push(`${pt(370.5, 253.5)} l`);
    this.ops.push(`${pt(370.5, 370)} l`);
    this.ops.push(`${pt(226, 370)} l`);
    this.ops.push(`${pt(226, 284.5)} l h`);
    this.ops.push(`${pt(308.5, 246.5)} m`);
    this.ops.push(`${pt(255, 300)} l`);
    this.ops.push(`${pt(255, 337)} l`);
    this.ops.push(`${pt(338.5, 337)} l`);
    this.ops.push(`${pt(338.5, 271.5)} l h f*`);

    // 5. Inner Studio Lens Dot: circle(300, 302.5, r=17)
    this.drawCircle(sx(300), topY + (302.5 / 512) * size, (17 / 512) * size);
  }

  drawText(
    text: string,
    x: number,
    baselineTopY: number,
    fontSize: number,
    options?: {
      bold?: boolean;
      align?: 'left' | 'right' | 'center';
      color?: RGBTuple;
    }
  ) {
    const bold = options?.bold ?? false;
    const align = options?.align ?? 'left';
    const color = options?.color ?? INK_PRIMARY;
    const width = estimateTextWidth(text, fontSize, bold);
    let drawX = x;
    if (align === 'right') drawX = x - width;
    else if (align === 'center') drawX = x - width / 2;

    this.setFillRGB(color[0], color[1], color[2]);
    this.ops.push(
      `BT /${bold ? 'F2' : 'F1'} ${this.fmt(fontSize)} Tf 1 0 0 1 ${this.fmt(drawX)} ${this.fmt(
        this.toPdfY(baselineTopY)
      )} Tm (${escapePdfLiteral(text)}) Tj ET`
    );
  }

  getStream(): string {
    return this.ops.join('\n');
  }
}

function compilePdfDocument(
  pageStreams: string[],
  embeddedPhoto?: PdfEmbeddedJpeg | null
): Uint8Array {
  const encoder = new TextEncoder();
  type PdfObjectBody = string | Uint8Array[];
  const objects: PdfObjectBody[] = [];

  const photoObjId = embeddedPhoto ? 5 : null;
  const startObjId = embeddedPhoto ? 6 : 5;
  const pageObjectIds: number[] = [];
  for (let i = 0; i < pageStreams.length; i++) {
    pageObjectIds.push(startObjId + i * 2);
  }

  objects.push('<< /Type /Catalog /Pages 2 0 R >>');
  objects.push(
    `<< /Type /Pages /Kids [${pageObjectIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageStreams.length} >>`
  );
  objects.push(
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'
  );
  objects.push(
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'
  );

  if (embeddedPhoto) {
    const cs = embeddedPhoto.colorSpace || 'DeviceRGB';
    const header = encoder.encode(
      `<< /Type /XObject /Subtype /Image /Width ${embeddedPhoto.width} /Height ${embeddedPhoto.height} /ColorSpace /${cs} /BitsPerComponent 8 /Filter /DCTDecode /Length ${embeddedPhoto.bytes.length} >>\nstream\n`
    );
    const footer = encoder.encode('\nendstream');
    objects.push([header, embeddedPhoto.bytes, footer]);
  }

  const xObjectRes = photoObjId ? ` /XObject << /Im1 ${photoObjId} 0 R >>` : '';
  for (let i = 0; i < pageStreams.length; i++) {
    const stream = pageStreams[i];
    const contentObjId = startObjId + i * 2 + 1;
    const byteLen = encoder.encode(stream).length;
    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >>${xObjectRes} >> /Contents ${contentObjId} 0 R >>`
    );
    objects.push(`<< /Length ${byteLen} >>\nstream\n${stream}\nendstream`);
  }

  const chunks: Uint8Array[] = [];
  const offsets: number[] = [0];
  let byteOffset = 0;

  const pushBytes = (bytes: Uint8Array) => {
    chunks.push(bytes);
    byteOffset += bytes.length;
  };

  const pushStr = (s: string) => {
    pushBytes(encoder.encode(s));
  };

  pushStr('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');

  for (let i = 0; i < objects.length; i++) {
    offsets.push(byteOffset);
    pushStr(`${i + 1} 0 obj\n`);
    const body = objects[i];
    if (typeof body === 'string') {
      pushStr(body);
    } else {
      for (const part of body) {
        pushBytes(part);
      }
    }
    pushStr('\nendobj\n');
  }

  const xrefOffset = byteOffset;
  pushStr(`xref\n0 ${objects.length + 1}\n`);
  pushStr('0000000000 65535 f \n');
  for (let i = 1; i <= objects.length; i++) {
    pushStr(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }

  pushStr(
    `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`
  );

  const totalLen = chunks.reduce((acc, c) => acc + c.length, 0);
  const out = new Uint8Array(totalLen);
  let pos = 0;
  for (const chunk of chunks) {
    out.set(chunk, pos);
    pos += chunk.length;
  }
  return out;
}

export function generateInvoicePdfBytes(
  rawPayload: ShareableInvoicePayload,
  accentColor = DEFAULT_ACCENT_COLOR,
  embeddedPhoto?: PdfEmbeddedJpeg | null
): Uint8Array {
  const payload = sanitizeShareablePayload(rawPayload);
  const activePhoto =
    embeddedPhoto !== undefined
      ? embeddedPhoto
      : extractSyncJpegFromDataUrl(payload.cp);
  const palette = deriveAccentPalette(accentColor);
  const brandRgb: RGBTuple = hexToRgb(palette.btnLight);
  const logoRgb: RGBTuple = hexToRgb(palette.logoStop1);

  const { subtotal, diskon, total } = calculatePayloadTotals(payload);
  const isPaid = payload.s === 1;
  const rightX = PAGE_W - MARGIN_X;

  const pages: PdfPageBuilder[] = [];
  const createPage = (isContinuation = false): PdfPageBuilder => {
    const p = new PdfPageBuilder();
    // Top & bottom brand accent strips framing every full A4 page
    p.setFillRGB(brandRgb[0], brandRgb[1], brandRgb[2]);
    p.fillRect(0, 0, PAGE_W, isContinuation ? 7 : 10);
    p.fillRect(0, PAGE_H - 6, PAGE_W, 6);
    if (isContinuation) {
      p.drawText(`${payload.sn} | ${payload.n} (Lanjutan)`, MARGIN_X, 34, 10, {
        bold: true,
        color: INK_MUTED,
      });
    }
    pages.push(p);
    return p;
  };

  let page = createPage(false);

  const ensureSpace = (currentY: number, neededHeight: number): number => {
    if (currentY + neededHeight <= PAGE_H - 42) return currentY;
    page = createPage(true);
    return 54;
  };

  // 1. HEADER: Official Ruma Diary Studio Vector Emblem (Left) + INVOICE Wordmark (Right)
  const headerTopY = 38;
  const logoSize = 54;
  page.drawRumaBrandLogo(MARGIN_X, headerTopY, logoSize, logoRgb);

  const brandTextX = MARGIN_X + logoSize + 15;
  page.drawText(payload.sn, brandTextX, headerTopY + 18, 20, {
    bold: true,
    color: INK_PRIMARY,
  });

  const taglineLines = wrapText(payload.st, 235, 10.5, false);
  let brandY = headerTopY + 35;
  for (const line of taglineLines.slice(0, 2)) {
    page.drawText(line, brandTextX, brandY, 10.5, { color: INK_SECONDARY });
    brandY += 14;
  }
  if (payload.sw) {
    page.drawText(
      `WhatsApp: ${formatWhatsAppDisplay(payload.sw)}`,
      brandTextX,
      brandY + 1,
      10,
      { color: INK_SECONDARY }
    );
    brandY += 14;
  }

  // Right Header Meta
  page.drawText('INVOICE', rightX, headerTopY + 20, 24, {
    bold: true,
    align: 'right',
    color: brandRgb,
  });
  page.drawText(payload.n, rightX, headerTopY + 40, 13, {
    bold: true,
    align: 'right',
    color: INK_PRIMARY,
  });
  page.drawText(`Terbit: ${formatDateID(payload.i)}`, rightX, headerTopY + 56, 10.5, {
    align: 'right',
    color: INK_SECONDARY,
  });

  let rightHeaderBottom = headerTopY + 64;
  // Paid badge ONLY when invoice is actually paid (zero "Menunggu Pembayaran" badge!)
  if (isPaid) {
    const paidLabel = 'LUNAS';
    const pillW = Math.max(72, estimateTextWidth(paidLabel, 9.5, true) + 24);
    const pillX = rightX - pillW;
    const pillY = headerTopY + 66;
    page.setFillRGB(EMERALD_BG[0], EMERALD_BG[1], EMERALD_BG[2]);
    page.setStrokeRGB(EMERALD_BORDER[0], EMERALD_BORDER[1], EMERALD_BORDER[2]);
    page.fillAndStrokeRoundedRect(pillX, pillY, pillW, 21, 6, 0.9);
    page.drawText(paidLabel, pillX + pillW / 2, pillY + 14, 9.5, {
      bold: true,
      align: 'center',
      color: EMERALD_INK,
    });
    rightHeaderBottom = pillY + 26;
  }

  // Header Divider
  let y = Math.max(headerTopY + logoSize + 18, brandY + 10, rightHeaderBottom + 10);
  page.setStrokeRGB(BORDER_LIGHT[0], BORDER_LIGHT[1], BORDER_LIGHT[2]);
  page.drawLine(MARGIN_X, y, rightX, y, 0.9);

  // 2. CLIENT & BILLING METADATA (2 Columns)
  y += 26;
  const colRightWidth = CONTENT_W * 0.55;
  const colLeftWidth = CONTENT_W * 0.42;

  page.drawText('DITAGIHKAN KEPADA', MARGIN_X, y, 9.5, {
    bold: true,
    color: INK_MUTED,
  });
  page.drawText('DETAIL TAGIHAN', rightX, y, 9.5, {
    bold: true,
    align: 'right',
    color: INK_MUTED,
  });

  let clientTextX = MARGIN_X;
  let clientTextMaxW = colLeftWidth;
  let photoBottomY = y + 20;

  if (activePhoto) {
    const photoSize = 44;
    const photoTopY = y + 9;
    page.drawCircularImage(MARGIN_X, photoTopY, photoSize, 'Im1');
    clientTextX = MARGIN_X + photoSize + 12;
    clientTextMaxW = Math.max(120, colLeftWidth - (photoSize + 12));
    photoBottomY = photoTopY + photoSize + 6;
  }

  const clientNameLines = wrapText(payload.cn, clientTextMaxW, 16, true);
  const brandLines = payload.cb ? wrapText(payload.cb, clientTextMaxW, 11, false) : [];
  const clientTextHeight =
    clientNameLines.length * 19 + brandLines.length * 15 + (payload.cw ? 15 : 0);
  // Optically center short client blocks next to the 44pt circular portrait
  const verticalNudge =
    activePhoto && clientTextHeight < 42 ? Math.round((44 - clientTextHeight) / 2) : 0;

  let leftY = y + 20 + verticalNudge;
  for (const line of clientNameLines) {
    page.drawText(line, clientTextX, leftY, 16, {
      bold: true,
      color: INK_PRIMARY,
    });
    leftY += 19;
  }
  for (const line of brandLines) {
    page.drawText(line, clientTextX, leftY, 11, { color: INK_SECONDARY });
    leftY += 15;
  }
  if (payload.cw) {
    page.drawText(formatWhatsAppDisplay(payload.cw), clientTextX, leftY, 10.5, {
      color: INK_SECONDARY,
    });
    leftY += 15;
  }
  leftY = Math.max(leftY, photoBottomY);

  let rightY = y + 20;
  const titleLines = wrapText(payload.t, colRightWidth, 12.5, true);
  for (const line of titleLines) {
    page.drawText(line, rightX, rightY, 12.5, {
      bold: true,
      align: 'right',
      color: INK_PRIMARY,
    });
    rightY += 16.5;
  }
  page.drawText(`Jatuh Tempo: ${formatDateID(payload.d)}`, rightX, rightY + 2, 10.5, {
    align: 'right',
    color: INK_SECONDARY,
  });
  rightY += 16;
  if (isPaid && payload.p) {
    page.drawText(`Dibayar pada ${formatDateID(payload.p)}`, rightX, rightY + 2, 10.5, {
      bold: true,
      align: 'right',
      color: EMERALD_INK,
    });
    rightY += 16;
  }

  y = Math.max(leftY, rightY) + 22;

  // 3. ITEMIZED 4-COLUMN TABLE (1:1 parity with InvoiceDocument.tsx)
  const colDescX = MARGIN_X + 14;
  const colQtyX = MARGIN_X + 292;
  const colUnitX = MARGIN_X + 404;
  const colAmtX = rightX - 14;
  const descMaxW = colQtyX - colDescX - 24;

  const drawTableHeader = (topY: number): number => {
    const headerH = 32;
    page.setFillRGB(brandRgb[0], brandRgb[1], brandRgb[2]);
    page.fillTopRoundedRect(MARGIN_X, topY, CONTENT_W, headerH, 8);
    page.drawText('DESKRIPSI LAYANAN', colDescX, topY + 20, 9.5, {
      bold: true,
      color: [255, 255, 255],
    });
    page.drawText('QTY', colQtyX, topY + 20, 9.5, {
      bold: true,
      align: 'center',
      color: [255, 255, 255],
    });
    page.drawText('HARGA', colUnitX, topY + 20, 9.5, {
      bold: true,
      align: 'right',
      color: [255, 255, 255],
    });
    page.drawText('JUMLAH', colAmtX, topY + 20, 9.5, {
      bold: true,
      align: 'right',
      color: [255, 255, 255],
    });
    return topY + headerH;
  };

  let tableTopOnPage = y;
  y = drawTableHeader(y);

  const closeTableFrame = (
    targetPage: PdfPageBuilder,
    topY: number,
    bottomY: number
  ) => {
    targetPage.setStrokeRGB(BORDER_LIGHT[0], BORDER_LIGHT[1], BORDER_LIGHT[2]);
    targetPage.strokeRoundedRect(MARGIN_X, topY, CONTENT_W, bottomY - topY, 8, 0.8);
  };

  for (let i = 0; i < payload.it.length; i++) {
    const [desc, qty, price, subdesc] = payload.it[i];
    const descLines = wrapText(desc, descMaxW, 11.5, true);
    const subLines = subdesc ? wrapText(subdesc, descMaxW, 10, false) : [];
    const rowH = Math.max(
      42,
      14 +
        descLines.length * 15.5 +
        (subLines.length > 0 ? 4 + subLines.length * 13.5 : 0) +
        12
    );

    const prevPage = page;
    const prevY = y;
    y = ensureSpace(y, rowH + 14);
    if (page !== prevPage) {
      closeTableFrame(prevPage, tableTopOnPage, prevY);
      tableTopOnPage = y;
      y = drawTableHeader(y);
    }

    if (i % 2 === 1) {
      page.setFillRGB(SURFACE_ROW_ALT[0], SURFACE_ROW_ALT[1], SURFACE_ROW_ALT[2]);
      if (i === payload.it.length - 1) {
        page.fillBottomRoundedRect(MARGIN_X + 0.5, y, CONTENT_W - 1, rowH, 8);
      } else {
        page.fillRect(MARGIN_X + 0.5, y, CONTENT_W - 1, rowH);
      }
    }

    let textY = y + 21;
    for (const line of descLines) {
      page.drawText(line, colDescX, textY, 11.5, {
        bold: true,
        color: INK_PRIMARY,
      });
      textY += 15.5;
    }
    if (subLines.length > 0) {
      textY += 2;
      for (const line of subLines) {
        page.drawText(line, colDescX, textY, 10, {
          color: INK_SECONDARY,
        });
        textY += 13.5;
      }
    }

    page.drawText(String(qty), colQtyX, y + 21, 11, {
      align: 'center',
      color: INK_SECONDARY,
    });
    page.drawText(formatIDR(price), colUnitX, y + 21, 11, {
      align: 'right',
      color: INK_SECONDARY,
    });
    page.drawText(formatIDR(qty * price), colAmtX, y + 21, 11.5, {
      bold: true,
      align: 'right',
      color: INK_PRIMARY,
    });

    y += rowH;
    if (i < payload.it.length - 1) {
      page.setStrokeRGB(BORDER_LIGHT[0], BORDER_LIGHT[1], BORDER_LIGHT[2]);
      page.drawLine(MARGIN_X, y, rightX, y, 0.7);
    }
  }

  closeTableFrame(page, tableTopOnPage, y);

  // 4. TOTALS SUMMARY (Right-Aligned on exact colAmtX axis)
  const totalsNeed = diskon > 0 ? 112 : 90;
  y = ensureSpace(y + 22, totalsNeed);
  const totalsW = 266;
  const totalsLeftX = rightX - totalsW;

  page.drawText('Subtotal', totalsLeftX + 14, y + 14, 11, {
    color: INK_SECONDARY,
  });
  page.drawText(formatIDR(subtotal), colAmtX, y + 14, 11, {
    bold: true,
    align: 'right',
    color: INK_PRIMARY,
  });
  y += 22;

  if (diskon > 0) {
    page.drawText('Diskon', totalsLeftX + 14, y + 14, 11, {
      color: INK_SECONDARY,
    });
    page.drawText(`-${formatIDR(diskon)}`, colAmtX, y + 14, 11, {
      bold: true,
      align: 'right',
      color: EMERALD_INK,
    });
    y += 22;
  }

  // Highlighted Hero Total Box (No duplicate "Sisa Tagihan" row)
  y += 4;
  const totalBoxH = 42;
  if (isPaid) {
    page.setFillRGB(EMERALD_BG[0], EMERALD_BG[1], EMERALD_BG[2]);
    page.setStrokeRGB(EMERALD_BORDER[0], EMERALD_BORDER[1], EMERALD_BORDER[2]);
  } else {
    page.setFillRGB(250, 247, 245);
    page.setStrokeRGB(229, 221, 216);
  }
  page.fillAndStrokeRoundedRect(totalsLeftX, y, totalsW, totalBoxH, 9, 0.9);
  page.drawText(
    isPaid ? 'TOTAL DIBAYAR' : 'TOTAL TAGIHAN',
    totalsLeftX + 14,
    y + 25.5,
    10.5,
    {
      bold: true,
      color: INK_PRIMARY,
    }
  );
  page.drawText(formatIDR(total), colAmtX, y + 26.5, 15.5, {
    bold: true,
    align: 'right',
    color: isPaid ? EMERALD_INK : brandRgb,
  });
  y += totalBoxH + 18;

  // 5. OPTIONAL NOTES BOX
  if (payload.note && payload.note.trim()) {
    const noteLines = wrapText(payload.note, CONTENT_W - 32, 10.5, false);
    const noteH = 30 + noteLines.length * 14.5 + 8;
    y = ensureSpace(y, noteH + 16);
    page.setFillRGB(SURFACE_ROW_ALT[0], SURFACE_ROW_ALT[1], SURFACE_ROW_ALT[2]);
    page.setStrokeRGB(BORDER_LIGHT[0], BORDER_LIGHT[1], BORDER_LIGHT[2]);
    page.fillAndStrokeRoundedRect(MARGIN_X, y, CONTENT_W, noteH, 9, 0.8);
    page.drawText('CATATAN', MARGIN_X + 16, y + 20, 9.5, {
      bold: true,
      color: INK_MUTED,
    });
    let ny = y + 36;
    for (const line of noteLines) {
      page.drawText(line, MARGIN_X + 16, ny, 10.5, { color: [63, 63, 70] });
      ny += 14.5;
    }
    y += noteH + 16;
  }

  // 6. BOTTOM-ANCHORED FULL A4 PAYMENT & CLOSING ZONE
  const bankH = 84;
  const footerZoneH = bankH + 62;
  y = ensureSpace(y + 8, footerZoneH);

  // Anchor cleanly to bottom of the A4 sheet so the document fills full A4 proportions
  const bottomAnchorY = PAGE_H - footerZoneH - 18;
  const bankY = Math.max(y + 6, bottomAnchorY);

  // Payment Bank Card with Crisp Inset Accent Pill
  page.setFillRGB(SURFACE_WARM[0], SURFACE_WARM[1], SURFACE_WARM[2]);
  page.setStrokeRGB(BORDER_LIGHT[0], BORDER_LIGHT[1], BORDER_LIGHT[2]);
  page.fillAndStrokeRoundedRect(MARGIN_X, bankY, CONTENT_W, bankH, 10, 0.85);

  page.setFillRGB(brandRgb[0], brandRgb[1], brandRgb[2]);
  page.fillRoundedRect(MARGIN_X + 11, bankY + 13, 3.5, bankH - 26, 1.75);

  const bankTextX = MARGIN_X + 26;
  page.drawText('INFORMASI PEMBAYARAN', bankTextX, bankY + 21, 9.5, {
    bold: true,
    color: INK_MUTED,
  });

  const bankFontSize =
    estimateTextWidth(payload.sr, 14, true) > CONTENT_W - 36 ? 12 : 14;
  page.drawText(payload.sr, bankTextX, bankY + 43, bankFontSize, {
    bold: true,
    color: brandRgb,
  });
  page.drawText(
    `Sertakan nomor invoice ${payload.n} saat konfirmasi transfer.`,
    bankTextX,
    bankY + 64,
    10.5,
    { color: INK_SECONDARY }
  );

  // Closing Hairline Divider + Thank-You Line
  const closingDividerY = bankY + bankH + 18;
  page.setStrokeRGB(BORDER_LIGHT[0], BORDER_LIGHT[1], BORDER_LIGHT[2]);
  page.drawLine(MARGIN_X, closingDividerY, rightX, closingDividerY, 0.75);

  page.drawText(
    `Terima kasih atas kepercayaan Anda bekerja sama bersama ${payload.sn}.`,
    PAGE_W / 2,
    closingDividerY + 20,
    10,
    { align: 'center', color: INK_SECONDARY }
  );

  return compilePdfDocument(
    pages.map((p) => p.getStream()),
    activePhoto
  );
}

export function getInvoicePdfFilename(payload: ShareableInvoicePayload): string {
  const safeClient = payload.cn
    .replace(/[^a-zA-Z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 28);
  return `Invoice-${payload.n}${safeClient ? `-${safeClient}` : ''}.pdf`;
}

export async function downloadInvoicePdf(
  payload: ShareableInvoicePayload,
  accentColor = DEFAULT_ACCENT_COLOR
): Promise<string> {
  const embeddedPhoto = payload.cp
    ? await preparePdfClientPhoto(payload.cp)
    : null;
  const bytes = generateInvoicePdfBytes(payload, accentColor, embeddedPhoto);
  const blob = new Blob([bytes.buffer as ArrayBuffer], {
    type: 'application/pdf',
  });
  const filename = getInvoicePdfFilename(payload);
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return filename;
}

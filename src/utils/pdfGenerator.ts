import { formatDateID, formatIDR, formatWhatsAppDisplay } from './format';
import {
  calculatePayloadTotals,
  type ShareableInvoicePayload,
} from './invoiceShare';

/**
 * Pure TypeScript A4 Vector PDF 1.4 Generator for Ruma Diary Studio Invoices.
 * Zero external dependencies — generates crisp, selectable, print-ready .pdf files
 * instantly offline on Desktop, iOS Safari, and Android Chrome.
 */

const PAGE_W = 595.28; // A4 width in pt
const PAGE_H = 841.89; // A4 height in pt
const MARGIN_X = 46;
const CONTENT_W = PAGE_W - MARGIN_X * 2;

function sanitizePdfText(input: string): string {
  return (input || '')
    .replace(/[\u2013\u2014]/g, '-') // en-dash / em-dash
    .replace(/\u2022/g, '-') // bullet
    .replace(/\u00B7/g, '|') // middle dot
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u00D7/g, 'x')
    .replace(/\u2212/g, '-')
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, '');
}

function escapePdfLiteral(input: string): string {
  return sanitizePdfText(input)
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

/** Approximate Helvetica text width in points for clean right-alignment and wrapping */
function estimateTextWidth(text: string, fontSize: number, bold = false): number {
  const clean = sanitizePdfText(text);
  let units = 0;
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if ('ilI.,:;!|\' '.includes(ch)) units += 0.28;
    else if ('fjrt()[]-'.includes(ch)) units += 0.34;
    else if ('mwMW@%'.includes(ch)) units += 0.84;
    else if (ch >= 'A' && ch <= 'Z') units += 0.67;
    else if (ch >= '0' && ch <= '9') units += 0.56;
    else units += 0.54;
  }
  return units * fontSize * (bold ? 1.05 : 1);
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

  drawLine(x1: number, topY1: number, x2: number, topY2: number, lineWidth = 0.75) {
    this.ops.push(`${this.fmt(lineWidth)} w`);
    this.ops.push(
      `${this.fmt(x1)} ${this.fmt(this.toPdfY(topY1))} m ${this.fmt(x2)} ${this.fmt(this.toPdfY(topY2))} l S`
    );
  }

  drawCircle(cx: number, topCy: number, r: number) {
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
      `${this.fmt(cx + k)} ${this.fmt(cy - r)} ${this.fmt(cx + r)} ${this.fmt(cy - k)} ${this.fmt(cx + r)} ${this.fmt(cy)} c f`
    );
  }

  drawText(
    text: string,
    x: number,
    baselineTopY: number,
    fontSize: number,
    options?: {
      bold?: boolean;
      align?: 'left' | 'right' | 'center';
      color?: [number, number, number];
    }
  ) {
    const bold = options?.bold ?? false;
    const align = options?.align ?? 'left';
    const color = options?.color ?? [29, 29, 31];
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

function compilePdfDocument(pageStreams: string[]): Uint8Array {
  const encoder = new TextEncoder();
  const objects: string[] = [];

  // Object 1: Catalog
  // Object 2: Pages
  // Object 3: Font F1 (Helvetica)
  // Object 4: Font F2 (Helvetica-Bold)
  // Object 5..: alternating Page & Content Stream
  const pageObjectIds: number[] = [];
  const startObjId = 5;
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

  for (let i = 0; i < pageStreams.length; i++) {
    const stream = pageStreams[i];
    const contentObjId = startObjId + i * 2 + 1;
    const byteLen = encoder.encode(stream).length;
    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentObjId} 0 R >>`
    );
    objects.push(`<< /Length ${byteLen} >>\nstream\n${stream}\nendstream`);
  }

  const chunks: Uint8Array[] = [];
  const offsets: number[] = [0];
  let byteOffset = 0;

  const pushStr = (s: string) => {
    const bytes = encoder.encode(s);
    chunks.push(bytes);
    byteOffset += bytes.length;
  };

  pushStr('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');

  for (let i = 0; i < objects.length; i++) {
    offsets.push(byteOffset);
    pushStr(`${i + 1} 0 obj\n${objects[i]}\nendobj\n`);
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
  payload: ShareableInvoicePayload
): Uint8Array {
  const { subtotal, diskon, total, sisa } = calculatePayloadTotals(payload);
  const isPaid = payload.s === 1;
  const pages: PdfPageBuilder[] = [];
  let page = new PdfPageBuilder();
  pages.push(page);

  const ensureSpace = (currentY: number, neededHeight: number): number => {
    if (currentY + neededHeight <= PAGE_H - 54) return currentY;
    page = new PdfPageBuilder();
    pages.push(page);
    // Subtle top Burgundy accent bar on continuation pages
    page.setFillRGB(80, 4, 16);
    page.fillRect(0, 0, PAGE_W, 6);
    page.drawText(`${payload.sn} - ${payload.n} (Lanjutan)`, MARGIN_X, 34, 9, {
      bold: true,
      color: [110, 110, 115],
    });
    return 54;
  };

  // Top Ruma Burgundy Brand Accent Bar
  page.setFillRGB(80, 4, 16);
  page.fillRect(0, 0, PAGE_W, 8);

  // Header Brand Block (Left)
  let y = 42;
  // Ruma Diary Studio Burgundy & Cream Squircle Monogram Badge
  page.setFillRGB(80, 4, 16);
  page.fillRoundedRect(MARGIN_X, y, 42, 42, 11);
  page.drawText('R', MARGIN_X + 20, y + 29, 22, {
    bold: true,
    align: 'center',
    color: [251, 237, 214],
  });
  // Cream Studio Lens Dot
  page.setFillRGB(251, 237, 214);
  page.drawCircle(MARGIN_X + 33, y + 12, 2.8);

  page.drawText(payload.sn, MARGIN_X + 54, y + 16, 17, {
    bold: true,
    color: [29, 29, 31],
  });
  page.drawText(payload.st, MARGIN_X + 54, y + 30, 9.5, {
    color: [110, 110, 115],
  });
  if (payload.sw) {
    page.drawText(
      `WhatsApp: ${formatWhatsAppDisplay(payload.sw)}`,
      MARGIN_X + 54,
      y + 42,
      8.5,
      { color: [134, 134, 139] }
    );
  }

  // Header Invoice Meta (Right)
  const rightX = PAGE_W - MARGIN_X;
  page.drawText('INVOICE TAGIHAN', rightX, y + 11, 8.5, {
    bold: true,
    align: 'right',
    color: [134, 134, 139],
  });
  page.drawText(payload.n, rightX, y + 26, 14, {
    bold: true,
    align: 'right',
    color: [29, 29, 31],
  });
  page.drawText(`Terbit: ${formatDateID(payload.i)}`, rightX, y + 39, 8.5, {
    align: 'right',
    color: [110, 110, 115],
  });

  // Status Pill Badge
  const statusLabel = isPaid ? 'LUNAS' : 'MENUNGGU PEMBAYARAN';
  const pillW = Math.max(76, estimateTextWidth(statusLabel, 8, true) + 22);
  const pillX = rightX - pillW;
  const pillY = y + 48;
  if (isPaid) {
    page.setFillRGB(236, 253, 245);
    page.setStrokeRGB(16, 185, 129);
  } else {
    page.setFillRGB(255, 251, 235);
    page.setStrokeRGB(217, 119, 6);
  }
  page.fillAndStrokeRoundedRect(pillX, pillY, pillW, 18, 9, 0.8);
  page.drawText(statusLabel, pillX + pillW / 2, pillY + 12, 8, {
    bold: true,
    align: 'center',
    color: isPaid ? [6, 95, 70] : [180, 83, 9],
  });

  // Header Divider
  y = 122;
  page.setStrokeRGB(229, 229, 234);
  page.drawLine(MARGIN_X, y, rightX, y, 0.8);

  // Client & Billing Info (2 Columns)
  y += 20;
  const colRightStart = MARGIN_X + CONTENT_W * 0.52;

  page.drawText('DITAGIHKAN KEPADA', MARGIN_X, y, 8, {
    bold: true,
    color: [134, 134, 139],
  });
  page.drawText('PERIHAL TAGIHAN', rightX, y, 8, {
    bold: true,
    align: 'right',
    color: [134, 134, 139],
  });

  let leftY = y + 16;
  page.drawText(payload.cn, MARGIN_X, leftY, 12.5, {
    bold: true,
    color: [29, 29, 31],
  });
  leftY += 14;
  if (payload.cb) {
    page.drawText(payload.cb, MARGIN_X, leftY, 9.5, { color: [110, 110, 115] });
    leftY += 13;
  }
  if (payload.cw) {
    page.drawText(formatWhatsAppDisplay(payload.cw), MARGIN_X, leftY, 9, {
      color: [134, 134, 139],
    });
    leftY += 13;
  }

  let rightY = y + 16;
  const titleLines = wrapText(payload.t, rightX - colRightStart, 10.5, true);
  for (const line of titleLines) {
    page.drawText(line, rightX, rightY, 10.5, {
      bold: true,
      align: 'right',
      color: [29, 29, 31],
    });
    rightY += 14;
  }
  page.drawText(`Jatuh Tempo: ${formatDateID(payload.d)}`, rightX, rightY, 9, {
    align: 'right',
    color: [110, 110, 115],
  });
  rightY += 13;
  if (isPaid && payload.p) {
    page.drawText(`Dibayar pada: ${formatDateID(payload.p)}`, rightX, rightY, 9, {
      bold: true,
      align: 'right',
      color: [6, 95, 70],
    });
    rightY += 13;
  }

  y = Math.max(leftY, rightY) + 18;

  // Itemized Table Header
  const colDescX = MARGIN_X + 12;
  const colQtyX = MARGIN_X + CONTENT_W - 185;
  const colUnitX = MARGIN_X + CONTENT_W - 102;
  const colAmtX = rightX - 12;
  const descMaxW = colQtyX - colDescX - 24;

  const drawTableHeader = (topY: number) => {
    page.setFillRGB(245, 245, 247);
    page.setStrokeRGB(229, 229, 234);
    page.fillAndStrokeRoundedRect(MARGIN_X, topY, CONTENT_W, 24, 6, 0.7);
    page.drawText('DESKRIPSI LAYANAN', colDescX, topY + 15, 8, {
      bold: true,
      color: [110, 110, 115],
    });
    page.drawText('QTY', colQtyX, topY + 15, 8, {
      bold: true,
      align: 'center',
      color: [110, 110, 115],
    });
    page.drawText('HARGA', colUnitX, topY + 15, 8, {
      bold: true,
      align: 'right',
      color: [110, 110, 115],
    });
    page.drawText('JUMLAH', colAmtX, topY + 15, 8, {
      bold: true,
      align: 'right',
      color: [110, 110, 115],
    });
    return topY + 28;
  };

  y = drawTableHeader(y);

  // Table Rows
  for (let i = 0; i < payload.it.length; i++) {
    const [desc, qty, price, subdesc] = payload.it[i];
    const descLines = wrapText(desc, descMaxW, 10, true);
    const subLines = subdesc ? wrapText(subdesc, descMaxW, 8.3, false) : [];
    const rowH = Math.max(
      28,
      12 + descLines.length * 13 + subLines.length * 11 + (subLines.length > 0 ? 4 : 0)
    );

    const prevPage = page;
    y = ensureSpace(y, rowH + 10);
    if (page !== prevPage) {
      y = drawTableHeader(y);
    }

    if (i % 2 === 1) {
      page.setFillRGB(251, 251, 253);
      page.fillRect(MARGIN_X, y, CONTENT_W, rowH);
    }

    let textY = y + 15;
    for (const line of descLines) {
      page.drawText(line, colDescX, textY, 10, {
        bold: true,
        color: [29, 29, 31],
      });
      textY += 13;
    }
    for (const line of subLines) {
      page.drawText(line, colDescX, textY, 8.3, {
        color: [134, 134, 139],
      });
      textY += 11;
    }

    page.drawText(String(qty), colQtyX, y + 15, 9.5, {
      align: 'center',
      color: [110, 110, 115],
    });
    page.drawText(formatIDR(price), colUnitX, y + 15, 9.5, {
      align: 'right',
      color: [110, 110, 115],
    });
    page.drawText(formatIDR(qty * price), colAmtX, y + 15, 10, {
      bold: true,
      align: 'right',
      color: [29, 29, 31],
    });

    y += rowH;
    page.setStrokeRGB(235, 235, 240);
    page.drawLine(MARGIN_X, y, rightX, y, 0.6);
  }

  // Totals Section
  y = ensureSpace(y + 16, 110);
  const totalsLeftX = rightX - 230;

  page.drawText('Subtotal', totalsLeftX, y + 12, 9.5, { color: [110, 110, 115] });
  page.drawText(formatIDR(subtotal), rightX, y + 12, 9.5, {
    bold: true,
    align: 'right',
    color: [29, 29, 31],
  });
  y += 18;

  if (diskon > 0) {
    page.drawText('Diskon', totalsLeftX, y + 12, 9.5, { color: [110, 110, 115] });
    page.drawText(`-${formatIDR(diskon)}`, rightX, y + 12, 9.5, {
      bold: true,
      align: 'right',
      color: [6, 95, 70],
    });
    y += 18;
  }

  page.setStrokeRGB(220, 220, 226);
  page.drawLine(totalsLeftX, y + 4, rightX, y + 4, 0.8);
  y += 12;

  page.drawText('Total Tagihan', totalsLeftX, y + 12, 11, {
    bold: true,
    color: [29, 29, 31],
  });
  page.drawText(formatIDR(total), rightX, y + 12, 12, {
    bold: true,
    align: 'right',
    color: [29, 29, 31],
  });
  y += 22;

  page.setFillRGB(isPaid ? 236 : 255, isPaid ? 253 : 251, isPaid ? 245 : 235);
  page.setStrokeRGB(isPaid ? 167 : 252, isPaid ? 243 : 211, isPaid ? 208 : 77);
  page.fillAndStrokeRoundedRect(totalsLeftX - 10, y, 240, 28, 8, 0.75);
  page.drawText('Sisa Tagihan', totalsLeftX, y + 18, 10.5, {
    bold: true,
    color: [29, 29, 31],
  });
  page.drawText(formatIDR(sisa), rightX - 8, y + 18, 12, {
    bold: true,
    align: 'right',
    color: isPaid ? [6, 95, 70] : [180, 83, 9],
  });
  y += 42;

  // Optional Notes Box
  if (payload.note && payload.note.trim()) {
    const noteLines = wrapText(payload.note, CONTENT_W - 28, 9, false);
    const noteH = 26 + noteLines.length * 12;
    y = ensureSpace(y, noteH + 14);
    page.setFillRGB(250, 250, 252);
    page.setStrokeRGB(229, 229, 234);
    page.fillAndStrokeRoundedRect(MARGIN_X, y, CONTENT_W, noteH, 8, 0.7);
    page.drawText('CATATAN:', MARGIN_X + 14, y + 16, 8, {
      bold: true,
      color: [110, 110, 115],
    });
    let ny = y + 29;
    for (const line of noteLines) {
      page.drawText(line, MARGIN_X + 14, ny, 9, { color: [63, 63, 70] });
      ny += 12;
    }
    y += noteH + 14;
  }

  // Payment Bank Box
  const bankH = 66;
  y = ensureSpace(y, bankH + 34);
  page.setFillRGB(245, 245, 247);
  page.setStrokeRGB(226, 226, 232);
  page.fillAndStrokeRoundedRect(MARGIN_X, y, CONTENT_W, bankH, 10, 0.8);

  page.drawText('TRANSFER PEMBAYARAN KE REKENING', MARGIN_X + 16, y + 18, 8, {
    bold: true,
    color: [134, 134, 139],
  });
  page.drawText(payload.sr, MARGIN_X + 16, y + 36, 12, {
    bold: true,
    color: [80, 4, 16],
  });
  page.drawText(
    `Mohon sertakan nomor invoice ${payload.n} saat konfirmasi transfer.`,
    MARGIN_X + 16,
    y + 52,
    8.5,
    { color: [110, 110, 115] }
  );

  // Footer Thank-You Line
  const footerY = Math.min(PAGE_H - 34, y + bankH + 26);
  page.drawText(
    `Terima kasih atas kepercayaan Anda bekerja sama bersama ${payload.sn}.`,
    PAGE_W / 2,
    footerY,
    8.5,
    { align: 'center', color: [142, 142, 147] }
  );

  return compilePdfDocument(pages.map((p) => p.getStream()));
}

export function getInvoicePdfFilename(payload: ShareableInvoicePayload): string {
  const safeClient = payload.cn
    .replace(/[^a-zA-Z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 28);
  return `Invoice-${payload.n}${safeClient ? `-${safeClient}` : ''}.pdf`;
}

export function downloadInvoicePdf(payload: ShareableInvoicePayload): string {
  const bytes = generateInvoicePdfBytes(payload);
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

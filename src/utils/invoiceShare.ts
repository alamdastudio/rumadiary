import type {
  Client,
  InvoiceLineItem,
  InvoiceRecord,
  InvoiceTarget,
  PackageItem,
  Project,
  StudioProfile,
} from '../types';
import { formatDateID, formatIDR } from './format';
import { formatProjectSpecLabel } from './projectSpecs';

/**
 * Compact self-contained invoice payload encoded into public share links (/invoice/view?d=...)
 * so clients can open, view, copy bank account number, and confirm payment on ANY device
 * without needing backend login or shared localStorage.
 */
export interface ShareableInvoicePayload {
  /** Invoice number, e.g. INV-2026-001 */
  n: string;
  /** Studio name */
  sn: string;
  /** Studio tagline */
  st: string;
  /** Studio WhatsApp */
  sw: string;
  /** Studio bank account string */
  sr: string;
  /** Client name */
  cn: string;
  /** Client brand/organization (optional) */
  cb?: string;
  /** Client WhatsApp (optional) */
  cw?: string;
  /** Client profile photo data URL or image URL (optional, omitted from compact share URLs) */
  cp?: string;
  /** Invoice title / service summary */
  t: string;
  /** Issue date YYYY-MM-DD */
  i: string;
  /** Due date YYYY-MM-DD */
  d: string;
  /** Status: 0 = Belum Bayar, 1 = Lunas */
  s: 0 | 1;
  /** Paid date YYYY-MM-DD (optional) */
  p?: string;
  /** Discount IDR */
  disc: number;
  /** Optional notes */
  note?: string;
  /** Line items: [deskripsi, qty, hargaSatuan, subdeskripsi?] */
  it: [string, number, number, string?][];
}

export const PRIVATE_VENDOR_TOKENS = new Set([
  'private',
  'pribadi',
  'personal',
  'individu',
  'individual',
  'perorangan',
  'klien pribadi',
  'klien private',
  'non-travel',
  'non travel',
  'tanpa vendor',
  'tanpa travel',
  'none',
  'n/a',
  '-',
]);

/**
 * Returns true when a client brand / vendor label represents a private/personal client
 * so invoices omit redundant "Private" or "Travel/Vendor" labels cleanly.
 */
export function isPrivateVendorLabel(raw?: string | null): boolean {
  if (!raw) return true;
  const normalized = raw.trim().toLowerCase().replace(/\s+/g, ' ');
  if (!normalized) return true;
  return PRIVATE_VENDOR_TOKENS.has(normalized);
}

/** Returns a clean displayable brand/travel name, or undefined for private/empty clients. */
export function sanitizeClientBrand(raw?: string | null): string | undefined {
  if (isPrivateVendorLabel(raw)) return undefined;
  return raw!.trim();
}

/**
 * Cleans invoice item subdescriptions:
 * - Removes "Travel/Vendor: Private" (and other private/personal variants) completely.
 * - Simplifies "Travel/Vendor: <Nama>" to "<Nama>" for real travel/vendor partners.
 */
export function sanitizeInvoiceSubdeskripsi(raw?: string | null): string | undefined {
  if (!raw) return undefined;
  const segments = raw
    .split(/\s*[·|]\s*/)
    .map((seg) => seg.trim())
    .filter(Boolean);

  const cleaned: string[] = [];
  for (const seg of segments) {
    const labeledMatch = seg.match(
      /^(?:travel\s*\/\s*vendor|vendor|travel)\s*:\s*(.+)$/i
    );
    if (labeledMatch) {
      const value = labeledMatch[1].trim();
      if (!isPrivateVendorLabel(value)) {
        cleaned.push(value);
      }
      continue;
    }
    if (isPrivateVendorLabel(seg)) {
      continue;
    }
    cleaned.push(seg);
  }

  return cleaned.length > 0 ? cleaned.join(' · ') : undefined;
}

export function sanitizeShareablePayload(
  payload: ShareableInvoicePayload
): ShareableInvoicePayload {
  return {
    ...payload,
    cb: sanitizeClientBrand(payload.cb),
    it: payload.it.map(([desc, qty, price, subdesc]) => [
      desc,
      qty,
      price,
      sanitizeInvoiceSubdeskripsi(subdesc),
    ]),
  };
}

export function calculateInvoiceTotals(items: InvoiceLineItem[], diskon = 0) {
  const subtotal = items.reduce(
    (sum, item) => sum + Math.max(0, item.qty) * Math.max(0, item.hargaSatuan),
    0
  );
  const safeDiskon = Math.min(subtotal, Math.max(0, Math.round(diskon)));
  const total = Math.max(0, subtotal - safeDiskon);
  return { subtotal, diskon: safeDiskon, total };
}

export function calculatePayloadTotals(payload: ShareableInvoicePayload) {
  const subtotal = payload.it.reduce(
    (sum, [, qty, price]) => sum + Math.max(0, qty) * Math.max(0, price),
    0
  );
  const diskon = Math.min(subtotal, Math.max(0, Math.round(payload.disc || 0)));
  const total = Math.max(0, subtotal - diskon);
  const sisa = payload.s === 1 ? 0 : total;
  return { subtotal, diskon, total, sisa };
}

/**
 * Extract pure bank account digits from a string like "Bank Jago: 505976989691 (a.n. Firdausi)"
 */
export function extractAccountNumber(detailRekening: string): string {
  const match = detailRekening.match(/\d[\d\s-]{6,}\d/);
  return match ? match[0].replace(/[\s-]/g, '') : detailRekening.trim();
}

export function encodeShareableInvoice(payload: ShareableInvoicePayload): string {
  // Keep public share URLs compact by omitting embedded base64 data URLs from query strings
  const compactPayload: ShareableInvoicePayload =
    payload.cp && payload.cp.startsWith('data:')
      ? { ...payload, cp: undefined }
      : payload;
  const json = JSON.stringify(compactPayload);
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function decodeShareableInvoice(encoded: string): ShareableInvoicePayload | null {
  try {
    const padded = encoded.replace(/-/g, '+').replace(/_/g, '/');
    const padLen = (4 - (padded.length % 4)) % 4;
    const base64 = padded + '='.repeat(padLen);
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json) as Partial<ShareableInvoicePayload>;
    if (!parsed || typeof parsed.n !== 'string' || !Array.isArray(parsed.it)) {
      return null;
    }
    return {
      n: parsed.n,
      sn: parsed.sn || 'Ruma Diary Studio',
      st: parsed.st || 'Photo, Video, dan Graphic Design',
      sw: parsed.sw || '',
      sr: parsed.sr || 'Bank Jago: 505976989691 (a.n. Firdausi)',
      cn: parsed.cn || 'Klien',
      cb: sanitizeClientBrand(parsed.cb),
      cw: parsed.cw || undefined,
      cp: typeof parsed.cp === 'string' && parsed.cp.trim() ? parsed.cp.trim() : undefined,
      t: parsed.t || 'Tagihan Layanan Kreatif',
      i: parsed.i || new Date().toISOString().slice(0, 10),
      d: parsed.d || new Date().toISOString().slice(0, 10),
      s: parsed.s === 1 ? 1 : 0,
      p: parsed.p || undefined,
      disc: typeof parsed.disc === 'number' ? parsed.disc : 0,
      note: parsed.note || undefined,
      it: parsed.it.map((row) => [
        String(row[0] ?? 'Layanan'),
        Number(row[1] ?? 1),
        Number(row[2] ?? 0),
        row[3] ? sanitizeInvoiceSubdeskripsi(String(row[3])) : undefined,
      ]),
    };
  } catch {
    return null;
  }
}

export function buildPublicInvoiceUrl(payload: ShareableInvoicePayload): string {
  const token = encodeShareableInvoice(payload);
  if (typeof window === 'undefined') {
    return `/invoice/view?d=${token}`;
  }
  return `${window.location.origin}/invoice/view?d=${token}`;
}

export function buildPayloadFromInvoiceRecord(
  invoice: InvoiceRecord,
  studio: StudioProfile,
  clientPhotoUrl?: string
): ShareableInvoicePayload {
  return {
    n: invoice.id,
    sn: studio.namaStudio,
    st: studio.tagline,
    sw: studio.whatsappEditor,
    sr: studio.detailRekening,
    cn: invoice.klienNama,
    cb: sanitizeClientBrand(invoice.klienBrand),
    cw: invoice.klienWhatsapp || undefined,
    cp: clientPhotoUrl?.trim() || undefined,
    t: invoice.judul,
    i: invoice.tanggalTerbit,
    d: invoice.jatuhTempo,
    s: invoice.status === 'Lunas' ? 1 : 0,
    p: invoice.tanggalLunas || undefined,
    disc: invoice.diskon || 0,
    note: invoice.catatan || undefined,
    it: invoice.items.map((item) => [
      item.deskripsi,
      item.qty,
      item.hargaSatuan,
      sanitizeInvoiceSubdeskripsi(item.subdeskripsi),
    ]),
  };
}

export function buildPayloadFromProject(
  project: Project,
  client: Client | undefined,
  pkg: PackageItem | undefined,
  studio: StudioProfile,
  target?: InvoiceTarget
): ShareableInvoicePayload {
  const mode: InvoiceTarget['type'] =
    target?.type ||
    (project.skemaPembayaran === 'Bulanan'
      ? 'retainer'
      : project.skemaPembayaran === 'Kontrak'
        ? 'termin'
        : 'one-time');

  const cleanVendor = sanitizeClientBrand(project.namaVendor);
  const vendorPrefix = cleanVendor ? `${cleanVendor} · ` : '';
  const cleanClientBrand = sanitizeClientBrand(client?.namaTravel);
  const clientPhoto = client?.photoUrl?.trim() || undefined;

  if (mode === 'retainer' && project.retainer) {
    const entry =
      project.retainer.riwayatTagihan.find((r) => r.id === target?.itemId) ||
      project.retainer.riwayatTagihan[0];
    if (entry) {
      const slug = entry.periode
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, '')
        .slice(0, 7);
      return {
        n: `INV-${project.id}-${slug || 'BLN'}`,
        sn: studio.namaStudio,
        st: studio.tagline,
        sw: studio.whatsappEditor,
        sr: studio.detailRekening,
        cn: client?.nama || 'Klien',
        cb: cleanClientBrand,
        cw: client?.whatsapp || undefined,
        cp: clientPhoto,
        t: `${project.judulProyek} - Periode ${entry.periode}`,
        i: entry.tanggalBayar || entry.jatuhTempo,
        d: entry.jatuhTempo,
        s: entry.status === 'Lunas' ? 1 : 0,
        p: entry.tanggalBayar || undefined,
        disc: 0,
        it: [
          [
            `Retainer Bulanan - Periode ${entry.periode}`,
            1,
            entry.nominal,
            `${vendorPrefix}${project.kategoriVideo} · Kuota ${project.retainer.kuotaVideoBulanan} / Bulan (${formatProjectSpecLabel(project)})`,
          ],
        ],
      };
    }
  }

  if (mode === 'termin' && project.kontrak) {
    const idx = Math.max(
      0,
      project.kontrak.daftarTermin.findIndex((t) => t.id === target?.itemId)
    );
    const entry = project.kontrak.daftarTermin[idx];
    if (entry) {
      return {
        n: `INV-${project.id}-T${idx + 1}`,
        sn: studio.namaStudio,
        st: studio.tagline,
        sw: studio.whatsappEditor,
        sr: studio.detailRekening,
        cn: client?.nama || 'Klien',
        cb: cleanClientBrand,
        cw: client?.whatsapp || undefined,
        cp: clientPhoto,
        t: `${project.judulProyek} - ${entry.namaTermin}`,
        i: entry.tanggalBayar || entry.jatuhTempo,
        d: entry.jatuhTempo,
        s: entry.status === 'Lunas' ? 1 : 0,
        p: entry.tanggalBayar || undefined,
        disc: 0,
        it: [
          [
            entry.namaTermin,
            1,
            entry.nominal,
            `${vendorPrefix}Termin ${idx + 1} dari ${project.kontrak.daftarTermin.length} · Kontrak ${project.kontrak.durasiKontrakBulan} Bulan (${project.kategoriVideo})`,
          ],
        ],
      };
    }
  }

  // Default: Per-Proyek
  const f = project.keuangan;
  const items: [string, number, number, string?][] = [
    [
      pkg?.nama || project.namaPaketSnapshot || project.judulProyek,
      1,
      f.hargaDasar,
      `${vendorPrefix}${project.kategoriVideo} · ${formatProjectSpecLabel(project)} · Kuota Revisi ${project.kuotaRevisi}x`,
    ],
    ...f.addons.map(
      (addon): [string, number, number, string?] => [
        addon.nama,
        addon.qty,
        addon.qty > 0 ? Math.round(addon.subtotal / addon.qty) : addon.subtotal,
        addon.tipeHarga === 'percentage'
          ? `Tambahan +${addon.nilai}% paket dasar`
          : `${formatIDR(addon.nilai)} / ${addon.satuan}`,
      ]
    ),
  ];

  return {
    n: `INV-${project.id}`,
    sn: studio.namaStudio,
    st: studio.tagline,
    sw: studio.whatsappEditor,
    sr: studio.detailRekening,
    cn: client?.nama || 'Klien',
    cb: cleanClientBrand,
    cw: client?.whatsapp || undefined,
    cp: clientPhoto,
    t: project.judulProyek,
    i: project.tanggalOrder,
    d: project.deadline,
    s: f.statusPembayaran === 'Lunas' ? 1 : 0,
    p: f.tanggalLunas || undefined,
    disc: f.diskon || 0,
    it: items,
  };
}

export function buildWhatsAppBillingMessage(
  payload: ShareableInvoicePayload
): string {
  const { total, diskon } = calculatePayloadTotals(payload);
  const itemLines = payload.it
    .map(
      ([desc, qty, price]) =>
        `• ${desc}${qty > 1 ? ` (${qty}x)` : ''} - ${formatIDR(qty * price)}`
    )
    .join('\n');

  const dueText = formatDateID(payload.d, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  if (payload.s === 1) {
    return [
      `Halo *${payload.cn}*,`,
      '',
      `Terima kasih! Pembayaran invoice berikut dari *${payload.sn}* telah kami terima (*LUNAS*). Terlampir salinan Invoice PDF sebagai bukti pembayaran:`,
      '',
      `*No. Invoice:* ${payload.n}`,
      `*Layanan:* ${payload.t}`,
      `*Total Dibayar:* *${formatIDR(total)}*`,
      '',
      `Terima kasih telah bekerja sama bersama ${payload.sn}!`,
    ].join('\n');
  }

  return [
    `Halo *${payload.cn}*,`,
    '',
    `Berikut kami lampirkan dokumen *Invoice (PDF)* dari *${payload.sn}* (${payload.st}):`,
    '',
    `*No. Invoice:* ${payload.n}`,
    `*Perihal:* ${payload.t}`,
    `*Rincian:*`,
    itemLines,
    ...(diskon > 0 ? [`*Diskon:* -${formatIDR(diskon)}`] : []),
    `*Total Tagihan:* *${formatIDR(total)}*`,
    `*Jatuh Tempo:* ${dueText}`,
    '',
    `*Pembayaran dapat ditransfer ke:*`,
    payload.sr,
    '',
    `Mohon konfirmasi bukti transfer jika pembayaran sudah dilakukan dengan menyertakan nomor invoice *${payload.n}*. Terima kasih banyak atas kepercayaannya!`,
  ].join('\n');
}

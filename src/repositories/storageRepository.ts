import {
  BILLING_SCHEMES,
  CLIENT_CATEGORIES,
  DEFAULT_SETTINGS,
  VIDEO_CATEGORIES,
} from '../constants/defaults';
import { createSeedData } from '../constants/seedData';
import type {
  AppDataSnapshot,
  BillingScheme,
  Client,
  ClientCategory,
  InvoiceRecord,
  Project,
  ThemeMode,
  VideoCategory,
  WhatsAppTemplate,
} from '../types';

// Fresh key & schema v5 for ALAMDA STUDIO clean workspace (0 dummy clients/projects/invoices)
export const CURRENT_SCHEMA_VERSION = 5;
export const STORAGE_KEY = 'alamda_studio_clean_v2';
const LEGACY_STORAGE_KEYS = ['haramain_editflow_data_v1', 'alamda_studio_data_v1'];

export interface DataRepository {
  load(): AppDataSnapshot;
  save(data: AppDataSnapshot): void;
  reset(): AppDataSnapshot;
  exportJSON(data: AppDataSnapshot): string;
  parseImportJSON(rawJson: string): AppDataSnapshot;
}

function migrateClientCategory(raw?: string): ClientCategory {
  if (raw && CLIENT_CATEGORIES.includes(raw as ClientCategory)) {
    return raw as ClientCategory;
  }
  if (raw === 'Travel Umrah/Haji') return 'Travel & Tour';
  if (raw === 'Personal/Jamaah' || raw === 'Muthawwif') return 'Personal';
  return 'Personal';
}

function migrateVideoCategory(raw?: string): VideoCategory {
  if (raw && VIDEO_CATEGORIES.includes(raw as VideoCategory)) {
    return raw as VideoCategory;
  }
  if (raw === 'Event & Travel' || raw === 'Wedding / Dokumentasi') {
    return 'Event, Travel & Dokumentasi';
  }
  return 'Video Editing / Cinematic';
}

function normalizeVendorList(list?: string[], legacyPrimary?: string): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  const push = (val?: string) => {
    const cleaned = (val || '').trim();
    if (!cleaned) return;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    result.push(cleaned);
  };
  if (Array.isArray(list)) {
    for (const item of list) push(item);
  }
  push(legacyPrimary);
  return result;
}

function migrateClient(raw: Client): Client {
  const daftarVendor = normalizeVendorList(raw.daftarVendor, raw.namaTravel);
  return {
    ...raw,
    kategori: migrateClientCategory(raw.kategori),
    daftarVendor,
    namaTravel: raw.namaTravel?.trim() || daftarVendor[0] || '',
  };
}

function migrateProject(raw: Partial<Project> & { id: string }): Project {
  const skema: BillingScheme =
    raw.skemaPembayaran && BILLING_SCHEMES.includes(raw.skemaPembayaran)
      ? raw.skemaPembayaran
      : 'Per-Proyek';

  const kategoriVideo = migrateVideoCategory(raw.kategoriVideo);

  const rawOpsi = raw.opsiBayarSatuan as string | undefined;
  const opsiBayarSatuan =
    skema === 'Per-Proyek'
      ? rawOpsi === 'Bayar Penuh di Awal'
        ? 'Bayar Penuh di Awal'
        : 'Bayar Penuh di Akhir'
      : undefined;

  const rawFinance = raw.keuangan;
  const rawPayStatus = rawFinance?.statusPembayaran as string | undefined;
  const isPaid = rawPayStatus === 'Lunas';
  const totalTagihan = rawFinance?.totalTagihan ?? 0;

  const migratedFinance = rawFinance
    ? {
        hargaDasar: rawFinance.hargaDasar ?? 0,
        addons: Array.isArray(rawFinance.addons) ? rawFinance.addons : [],
        diskon: rawFinance.diskon ?? 0,
        totalTagihan,
        tanggalLunas: isPaid ? rawFinance.tanggalLunas : undefined,
        sisaTagihan:
          skema === 'Per-Proyek'
            ? isPaid
              ? 0
              : totalTagihan
            : rawFinance.sisaTagihan ?? totalTagihan,
        statusPembayaran:
          rawPayStatus === 'DP Masuk'
            ? skema === 'Per-Proyek'
              ? ('Belum Bayar' as const)
              : ('Sebagian' as const)
            : rawPayStatus === 'Lunas'
              ? ('Lunas' as const)
              : rawPayStatus === 'Sebagian'
                ? ('Sebagian' as const)
                : ('Belum Bayar' as const),
        buktiTransfer: rawFinance.buktiTransfer || '',
      }
    : {
        hargaDasar: 0,
        addons: [],
        diskon: 0,
        totalTagihan: 0,
        sisaTagihan: 0,
        statusPembayaran: 'Belum Bayar' as const,
        buktiTransfer: '',
      };

  const migratedKontrak = raw.kontrak
    ? {
        ...raw.kontrak,
        daftarTermin: raw.kontrak.daftarTermin.map((t) => ({
          ...t,
          namaTermin: t.namaTermin.replace(/\s*—\s*DP\s*\d+%/gi, ''),
        })),
      }
    : undefined;

  return {
    ...(raw as Project),
    kategoriVideo,
    skemaPembayaran: skema,
    opsiBayarSatuan,
    keuangan: migratedFinance,
    kontrak: migratedKontrak,
    daftarVideoSelesai: Array.isArray(raw.daftarVideoSelesai)
      ? raw.daftarVideoSelesai
      : [],
  };
}

function mergeWhatsAppTemplates(existing?: WhatsAppTemplate[]): WhatsAppTemplate[] {
  if (!Array.isArray(existing) || existing.length === 0) {
    return structuredClone(DEFAULT_SETTINGS.whatsappTemplates);
  }
  const merged = existing.map((tpl) => {
    if (
      tpl.key === 'konfirmasiOrder' &&
      (tpl.label.includes('DP') || tpl.isi.includes('[Nominal_DP]'))
    ) {
      return structuredClone(DEFAULT_SETTINGS.whatsappTemplates[0]);
    }
    return tpl;
  });
  for (const defTpl of DEFAULT_SETTINGS.whatsappTemplates) {
    if (!merged.some((t) => t.key === defTpl.key)) {
      merged.push(structuredClone(defTpl));
    }
  }
  return merged;
}

export function validateAndMigrateSnapshot(parsed: unknown): AppDataSnapshot {
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Format JSON tidak valid.');
  }
  const obj = parsed as Partial<AppDataSnapshot>;
  if (!Array.isArray(obj.clients) || !Array.isArray(obj.projects)) {
    throw new Error('Data JSON harus memiliki daftar clients dan projects.');
  }

  const rawTheme = obj.settings?.theme;
  const theme: ThemeMode =
    rawTheme === 'light' || rawTheme === 'dark' || rawTheme === 'system'
      ? rawTheme
      : DEFAULT_SETTINGS.theme;

  const rawWallpaper = obj.settings?.wallpaper;
  const wallpaper =
    rawWallpaper === 'tahoe' ||
    rawWallpaper === 'emerald' ||
    rawWallpaper === 'dusk' ||
    rawWallpaper === 'aurora'
      ? rawWallpaper
      : DEFAULT_SETTINGS.wallpaper;

  const rawStudio = obj.settings?.studio;
  const isLegacyBrand = /editflow|haramain|alamda/i.test(rawStudio?.namaStudio || '');
  const isLegacyBank = /8410-2918-45|haramain/i.test(rawStudio?.detailRekening || '');

  const mergedStudio = {
    ...DEFAULT_SETTINGS.studio,
    ...(rawStudio ?? {}),
    ...(isLegacyBrand
      ? {
          namaStudio: DEFAULT_SETTINGS.studio.namaStudio,
          tagline: rawStudio?.tagline || DEFAULT_SETTINGS.studio.tagline,
        }
      : {}),
    ...(isLegacyBank
      ? {
          detailRekening: DEFAULT_SETTINGS.studio.detailRekening,
        }
      : {}),
  };

  const rawAccent = obj.settings?.accentColor;
  const normalizedRawAccent =
    typeof rawAccent === 'string' && /^#?[0-9a-fA-F]{3,6}$/.test(rawAccent.trim())
      ? rawAccent.trim().startsWith('#')
        ? rawAccent.trim().toUpperCase()
        : `#${rawAccent.trim().toUpperCase()}`
      : undefined;
  // One-time auto-transition to Ruma Burgundy when upgrading from legacy ALAMDA STUDIO brand
  const accentColor =
    !normalizedRawAccent || isLegacyBrand
      ? DEFAULT_SETTINGS.accentColor
      : normalizedRawAccent;

  const rawCursor = obj.settings?.cursorStyle as string | undefined;
  const cursorStyle =
    rawCursor === 'studio-buddy' ||
    rawCursor === 'cat-mouse' ||
    rawCursor === 'spark-wand' ||
    rawCursor === 'default'
      ? rawCursor
      : rawCursor === 'camera-wink'
        ? 'cat-mouse'
        : DEFAULT_SETTINGS.cursorStyle;

  const rawPackages = Array.isArray(obj.settings?.packages) ? obj.settings.packages : [];
  const isLegacyDefaultPackages =
    rawPackages.length === 0 ||
    (rawPackages.some((p) => p?.nama === 'Paket Reels / TikTok Highlight') &&
      rawPackages.some(
        (p) =>
          p?.nama === 'Paket Video Cinematic Story' ||
          p?.nama === 'Paket Bundling Kreatif (Photo + Video + Design)'
      ) &&
      !rawPackages.some((p) => /^Tier\s+1\b/i.test(p?.nama || '')));

  const rawAddons = Array.isArray(obj.settings?.addons) ? obj.settings.addons : [];
  const isLegacyDefaultAddons =
    rawAddons.length === 0 ||
    (rawAddons.some(
      (a) => a?.nama === 'Fast-Track / Express 24 Jam' && a?.tipeHarga === 'percentage'
    ) &&
      rawAddons.some((a) => a?.nama === 'Request Subtitle / Teks Khusus') &&
      !rawAddons.some((a) => /Carousel|Instastory/i.test(a?.nama || '')));

  const mergedSettings = {
    theme,
    accentColor,
    cursorStyle,
    wallpaper,
    studio: mergedStudio,
    packages: isLegacyDefaultPackages
      ? structuredClone(DEFAULT_SETTINGS.packages)
      : rawPackages,
    addons: isLegacyDefaultAddons
      ? structuredClone(DEFAULT_SETTINGS.addons)
      : rawAddons,
    whatsappTemplates: mergeWhatsAppTemplates(obj.settings?.whatsappTemplates),
  };

  const invoices: InvoiceRecord[] = Array.isArray(obj.invoices) ? obj.invoices : [];

  return {
    version: CURRENT_SCHEMA_VERSION,
    clients: obj.clients.map(migrateClient),
    projects: obj.projects.map((p) => migrateProject(p)),
    invoices,
    settings: mergedSettings,
  };
}

export function isStaleLegacySnapshot(snapshot: Partial<AppDataSnapshot> | null | undefined): boolean {
  if (!snapshot) return true;
  if ((snapshot.version ?? 0) < CURRENT_SCHEMA_VERSION) return true;
  if (/editflow|haramain/i.test(snapshot.settings?.studio?.namaStudio || '')) return true;
  return false;
}

export class LocalStorageRepository implements DataRepository {
  private readonly key: string;

  constructor(key = STORAGE_KEY) {
    this.key = key;
  }

  private clearLegacyKeys(): void {
    try {
      for (const oldKey of LEGACY_STORAGE_KEYS) {
        window.localStorage.removeItem(oldKey);
      }
    } catch {
      // ignore storage access errors
    }
  }

  load(): AppDataSnapshot {
    this.clearLegacyKeys();
    try {
      const raw = window.localStorage.getItem(this.key);
      if (!raw) {
        const fresh = createSeedData();
        this.save(fresh);
        return fresh;
      }
      const parsed = JSON.parse(raw) as Partial<AppDataSnapshot>;
      if (isStaleLegacySnapshot(parsed)) {
        const fresh = createSeedData();
        this.save(fresh);
        return fresh;
      }
      const migrated = validateAndMigrateSnapshot(parsed);
      this.save(migrated);
      return migrated;
    } catch {
      const fresh = createSeedData();
      this.save(fresh);
      return fresh;
    }
  }

  save(data: AppDataSnapshot): void {
    try {
      window.localStorage.setItem(this.key, JSON.stringify(data));
    } catch (error) {
      console.error('Gagal menyimpan data ke localStorage:', error);
    }
  }

  reset(): AppDataSnapshot {
    this.clearLegacyKeys();
    const fresh = createSeedData();
    this.save(fresh);
    return fresh;
  }

  exportJSON(data: AppDataSnapshot): string {
    const payload: AppDataSnapshot = {
      ...data,
      exportedAt: new Date().toISOString(),
    };
    return JSON.stringify(payload, null, 2);
  }

  parseImportJSON(rawJson: string): AppDataSnapshot {
    const parsed: unknown = JSON.parse(rawJson);
    return validateAndMigrateSnapshot(parsed);
  }
}

export const storageRepository = new LocalStorageRepository();

export type ProductionStatus =
  | 'Antrean'
  | 'Cek & Download Bahan'
  | 'Editing / Rough Cut'
  | 'Finishing & Grading'
  | 'Preview Klien'
  | 'Revisi'
  | 'Menunggu Pelunasan'
  | 'Selesai / Arsip';

export type PaymentStatus = 'Belum Bayar' | 'Sebagian' | 'Lunas';

export type ServiceDiscipline = 'video' | 'photo' | 'design' | 'hybrid';

export type VideoCategory =
  | 'Video Editing / Cinematic'
  | 'Konten Sosmed / Reels'
  | 'YouTube / Vlog'
  | 'Photo & Retouching'
  | 'Desain CV / Dokumen'
  | 'Graphic Design / Branding'
  | 'Event, Travel & Dokumentasi'
  | 'Tanah Suci / Umrah'
  | 'Company Profile / Commercial'
  | 'Lainnya';

export type ClientCategory =
  | 'Personal'
  | 'Brand / UMKM'
  | 'Travel & Tour'
  | 'Agency'
  | 'Content Creator'
  | 'Instansi / Corporate';

export type ClientSource =
  | 'Instagram'
  | 'TikTok'
  | 'Rekomendasi'
  | 'Repeat Order';

export type BillingScheme = 'Per-Proyek' | 'Bulanan' | 'Kontrak';

export type OneTimePaymentOption =
  | 'Bayar Penuh di Akhir'
  | 'Bayar Penuh di Awal';

export type SubscriptionStatus = 'Aktif' | 'Jeda' | 'Berakhir';

export type ThemeMode = 'light' | 'dark' | 'system';

export type CursorStyle = 'studio-buddy' | 'cat-mouse' | 'spark-wand' | 'default';

export type WallpaperPreset = 'tahoe' | 'emerald' | 'dusk' | 'aurora';

export type AspectRatio = '9:16' | '16:9' | 'Mix';
export type VideoResolution = '1080p' | '4K';

export interface Client {
  id: string; // CLN-001
  nama: string;
  kategori: ClientCategory;
  namaTravel?: string; // Travel / Vendor utama atau catatan (opsional)
  daftarVendor?: string[]; // Daftar multi-travel / multi-vendor yang biasa ditangani klien ini
  whatsapp: string; // 628xxx
  sumber: ClientSource;
  photoUrl?: string; // Compressed square Data URL foto profil klien
  createdAt: string;
}

export interface PackageItem {
  id: string;
  nama: string;
  rasioDefault: AspectRatio;
  deskripsiRasioDurasi: string;
  estimasiHari: string;
  kuotaRevisi: number;
  harga: number;
}

export type AddonPriceType = 'fixed' | 'percentage';

export interface AddonItem {
  id: string;
  nama: string;
  tipeHarga: AddonPriceType;
  nilai: number;
  satuan: string;
  supportsQty?: boolean;
}

export interface SelectedAddon {
  addonId: string;
  nama: string;
  tipeHarga: AddonPriceType;
  nilai: number;
  satuan: string;
  qty: number;
  subtotal: number;
}

export interface RevisionLog {
  id: string;
  tanggal: string; // YYYY-MM-DD
  catatan: string;
  selesai?: boolean;
}

export interface CompletedVideoItem {
  id: string;
  judul: string;
  url: string;
  tanggal: string; // YYYY-MM-DD
  periode?: string;
}

export interface MonthlyBillingEntry {
  id: string;
  periode: string; // e.g. "Nov 2026"
  jatuhTempo: string; // YYYY-MM-DD
  nominal: number;
  status: 'Belum Bayar' | 'Lunas';
  tanggalBayar?: string;
  buktiTransfer?: string;
}

export interface RetainerBilling {
  biayaPerBulan: number;
  tanggalTagihan: number; // 1..31
  kuotaVideoBulanan: number;
  videoSelesaiBulanIni: number;
  statusLangganan: SubscriptionStatus;
  riwayatTagihan: MonthlyBillingEntry[];
}

export interface ContractInstallment {
  id: string;
  namaTermin: string; // e.g. "Termin 1 (Bulan 1)"
  jatuhTempo: string; // YYYY-MM-DD
  nominal: number;
  status: 'Belum Bayar' | 'Lunas';
  tanggalBayar?: string;
  buktiTransfer?: string;
}

export interface ContractBilling {
  durasiKontrakBulan: number;
  totalNilaiKontrak: number;
  daftarTermin: ContractInstallment[];
}

export interface ProjectFinance {
  hargaDasar: number;
  addons: SelectedAddon[];
  diskon: number;
  totalTagihan: number;
  tanggalLunas?: string;
  sisaTagihan: number;
  statusPembayaran: PaymentStatus;
  buktiTransfer: string;
}

export interface Project {
  id: string; // ORD-2026-001
  clientId: string;
  namaVendor?: string; // Travel / Vendor / Brand spesifik untuk proyek ini (klien bisa ambil job dari berbagai travel)
  judulProyek: string;
  jenisLayanan?: ServiceDiscipline;
  kategoriVideo: VideoCategory;
  skemaPembayaran: BillingScheme;
  opsiBayarSatuan?: OneTimePaymentOption;
  paketId: string;
  namaPaketSnapshot?: string;
  rasio: AspectRatio;
  resolusi: VideoResolution;
  formatMedia?: string; // Ukuran / orientasi untuk desain atau foto (cth. A4 / CV, Feed 4:5, Portrait 4:5)
  formatOutput?: string; // Output file untuk desain atau foto (cth. PDF Siap Cetak, PNG / JPG HD, JPG Full-Res HD)
  linkRawFootage: string;
  briefCatatan: string;
  requestMusik: string;
  tanggalOrder: string; // YYYY-MM-DD
  deadline: string; // YYYY-MM-DD
  status: ProductionStatus;
  revisiTerpakai: number;
  kuotaRevisi: number;
  logRevisi: RevisionLog[];
  linkPreview: string;
  linkFinal: string;
  daftarVideoSelesai?: CompletedVideoItem[];
  keuangan: ProjectFinance;
  retainer?: RetainerBilling;
  kontrak?: ContractBilling;
  updatedAt?: string;
}

export interface StudioProfile {
  namaStudio: string;
  tagline: string;
  whatsappEditor: string; // 628xxx
  detailRekening: string;
  kota?: string;
}

export type WhatsAppTemplateKey =
  | 'konfirmasiOrder'
  | 'kirimPreview'
  | 'pengingatPelunasan'
  | 'kirimFinal'
  | 'pengingatTagihan';

export interface WhatsAppTemplate {
  key: WhatsAppTemplateKey;
  label: string;
  deskripsi: string;
  isi: string;
}

export interface AppSettings {
  theme: ThemeMode;
  accentColor?: string; // Hex #RRGGBB theme accent (preset or custom)
  cursorStyle?: CursorStyle; // Gaya kursor interaktif studio
  wallpaper?: WallpaperPreset;
  studio: StudioProfile;
  packages: PackageItem[];
  addons: AddonItem[];
  whatsappTemplates: WhatsAppTemplate[];
}

export type InvoiceStatus = 'Belum Bayar' | 'Lunas';

export interface InvoiceLineItem {
  id: string;
  deskripsi: string;
  subdeskripsi?: string;
  qty: number;
  hargaSatuan: number;
}

export interface InvoiceBillingLink {
  projectId: string;
  type: 'one-time' | 'retainer' | 'termin';
  itemId?: string;
}

export interface InvoiceRecord {
  id: string; // INV-2026-001
  autoSynced?: boolean;
  projectId?: string;
  projectIds?: string[];
  billingLinks?: InvoiceBillingLink[];
  clientId?: string;
  klienNama: string;
  klienBrand?: string;
  klienWhatsapp: string;
  judul: string;
  tanggalTerbit: string; // YYYY-MM-DD
  jatuhTempo: string; // YYYY-MM-DD
  items: InvoiceLineItem[];
  diskon: number;
  catatan?: string;
  status: InvoiceStatus;
  tanggalLunas?: string;
  createdAt: string;
}

export interface AppDataSnapshot {
  version: number;
  exportedAt?: string;
  clients: Client[];
  projects: Project[];
  invoices?: InvoiceRecord[];
  settings: AppSettings;
}

export interface InvoiceTarget {
  type: 'one-time' | 'retainer' | 'termin';
  itemId?: string;
}

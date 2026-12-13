import type {
  AddonItem,
  AppSettings,
  BillingScheme,
  ClientCategory,
  ClientSource,
  OneTimePaymentOption,
  PackageItem,
  PaymentStatus,
  ProductionStatus,
  StudioProfile,
  SubscriptionStatus,
  VideoCategory,
  WhatsAppTemplate,
} from '../types';

export const PRODUCTION_STATUSES: ProductionStatus[] = [
  'Antrean',
  'Cek & Download Bahan',
  'Editing / Rough Cut',
  'Finishing & Grading',
  'Preview Klien',
  'Revisi',
  'Menunggu Pelunasan',
  'Selesai / Arsip',
];

export const PAYMENT_STATUSES: PaymentStatus[] = [
  'Belum Bayar',
  'Sebagian',
  'Lunas',
];

export const VIDEO_CATEGORIES: VideoCategory[] = [
  'Video Editing / Cinematic',
  'Konten Sosmed / Reels',
  'YouTube / Vlog',
  'Photo & Retouching',
  'Graphic Design / Branding',
  'Event, Travel & Dokumentasi',
  'Tanah Suci / Umrah',
  'Company Profile / Commercial',
  'Lainnya',
];

export const CLIENT_CATEGORIES: ClientCategory[] = [
  'Personal',
  'Brand / UMKM',
  'Travel & Tour',
  'Agency',
  'Content Creator',
  'Instansi / Corporate',
];

export const CLIENT_SOURCES: ClientSource[] = [
  'Instagram',
  'TikTok',
  'Rekomendasi',
  'Repeat Order',
];

export const BILLING_SCHEMES: BillingScheme[] = [
  'Per-Proyek',
  'Bulanan',
  'Kontrak',
];

export const ONE_TIME_OPTIONS: OneTimePaymentOption[] = [
  'Bayar Penuh di Akhir',
  'Bayar Penuh di Awal',
];

export const SUBSCRIPTION_STATUSES: SubscriptionStatus[] = [
  'Aktif',
  'Jeda',
  'Berakhir',
];

export interface StatusStyleMeta {
  bg: string;
  text: string;
  dot: string;
  bar: string;
  border: string;
  shortLabel: string;
  description: string;
}

export const PRODUCTION_STATUS_META: Record<ProductionStatus, StatusStyleMeta> = {
  Antrean: {
    bg: 'bg-slate-100 dark:bg-slate-500/15',
    text: 'text-slate-700 dark:text-slate-300',
    dot: 'bg-slate-500 dark:bg-slate-400',
    bar: 'bg-slate-400 dark:bg-slate-500',
    border: 'border-slate-200/80 dark:border-slate-500/25',
    shortLabel: 'Antrean',
    description: 'Proyek tercatat & masuk jadwal antrean pengerjaan.',
  },
  'Cek & Download Bahan': {
    bg: 'bg-sky-50 dark:bg-sky-500/15',
    text: 'text-sky-700 dark:text-sky-300',
    dot: 'bg-sky-500 dark:bg-sky-400',
    bar: 'bg-sky-500',
    border: 'border-sky-200/70 dark:border-sky-500/25',
    shortLabel: 'Cek Bahan',
    description: 'Mengunduh raw footage dan memilah momen terbaik.',
  },
  'Editing / Rough Cut': {
    bg: 'bg-amber-50 dark:bg-amber-500/15',
    text: 'text-amber-700 dark:text-amber-300',
    dot: 'bg-amber-500 dark:bg-amber-400',
    bar: 'bg-amber-500',
    border: 'border-amber-200/70 dark:border-amber-500/25',
    shortLabel: 'Editing',
    description: 'Menyusun alur cerita, potongan klip, dan sinkronisasi audio.',
  },
  'Finishing & Grading': {
    bg: 'bg-orange-50 dark:bg-orange-500/15',
    text: 'text-orange-700 dark:text-orange-300',
    dot: 'bg-orange-500 dark:bg-orange-400',
    bar: 'bg-orange-500',
    border: 'border-orange-200/70 dark:border-orange-500/25',
    shortLabel: 'Finishing',
    description: 'Color grading, sound design, teks/subtitle, dan export draft.',
  },
  'Preview Klien': {
    bg: 'bg-purple-50 dark:bg-purple-500/15',
    text: 'text-purple-700 dark:text-purple-300',
    dot: 'bg-purple-500 dark:bg-purple-400',
    bar: 'bg-purple-500',
    border: 'border-purple-200/70 dark:border-purple-500/25',
    shortLabel: 'Preview',
    description: 'Draft preview dikirim untuk ditinjau oleh klien.',
  },
  Revisi: {
    bg: 'bg-rose-50 dark:bg-rose-500/15',
    text: 'text-rose-700 dark:text-rose-300',
    dot: 'bg-rose-500 dark:bg-rose-400',
    bar: 'bg-rose-500',
    border: 'border-rose-200/70 dark:border-rose-500/25',
    shortLabel: 'Revisi',
    description: 'Sedang mengerjakan catatan penyempurnaan dari klien.',
  },
  'Menunggu Pelunasan': {
    bg: 'bg-indigo-50 dark:bg-indigo-500/15',
    text: 'text-indigo-700 dark:text-indigo-300',
    dot: 'bg-indigo-500 dark:bg-indigo-400',
    bar: 'bg-indigo-500',
    border: 'border-indigo-200/70 dark:border-indigo-500/25',
    shortLabel: 'Pelunasan',
    description: 'Video telah ACC dan menunggu penyelesaian sisa tagihan.',
  },
  'Selesai / Arsip': {
    bg: 'bg-emerald-50 dark:bg-emerald-500/15',
    text: 'text-emerald-800 dark:text-emerald-300',
    dot: 'bg-emerald-600 dark:bg-emerald-400',
    bar: 'bg-emerald-600 dark:bg-emerald-500',
    border: 'border-emerald-200/70 dark:border-emerald-500/25',
    shortLabel: 'Selesai',
    description: 'Pelunasan selesai dan file master final telah diserahkan.',
  },
};

export const PAYMENT_STATUS_META: Record<
  PaymentStatus,
  { bg: string; text: string; dot: string; border: string }
> = {
  'Belum Bayar': {
    bg: 'bg-rose-50 dark:bg-rose-500/15',
    text: 'text-rose-700 dark:text-rose-300',
    dot: 'bg-rose-500 dark:bg-rose-400',
    border: 'border-rose-200/70 dark:border-rose-500/25',
  },
  Sebagian: {
    bg: 'bg-amber-50 dark:bg-amber-500/15',
    text: 'text-amber-800 dark:text-amber-300',
    dot: 'bg-amber-500 dark:bg-amber-400',
    border: 'border-amber-200/70 dark:border-amber-500/25',
  },
  Lunas: {
    bg: 'bg-emerald-50 dark:bg-emerald-500/15',
    text: 'text-emerald-800 dark:text-emerald-300',
    dot: 'bg-emerald-600 dark:bg-emerald-400',
    border: 'border-emerald-200/70 dark:border-emerald-500/25',
  },
};

export const BILLING_SCHEME_META: Record<
  BillingScheme,
  { bg: string; text: string; border: string; label: string }
> = {
  'Per-Proyek': {
    bg: 'bg-zinc-100 dark:bg-white/[0.08]',
    text: 'text-zinc-700 dark:text-zinc-300',
    border: 'border-zinc-200/80 dark:border-white/[0.1]',
    label: 'Per-Proyek',
  },
  Bulanan: {
    bg: 'bg-teal-50 dark:bg-teal-500/15',
    text: 'text-teal-800 dark:text-teal-300',
    border: 'border-teal-200/75 dark:border-teal-500/25',
    label: 'Bulanan',
  },
  Kontrak: {
    bg: 'bg-amber-50 dark:bg-amber-500/15',
    text: 'text-[#B45309] dark:text-amber-300',
    border: 'border-amber-200/75 dark:border-amber-500/25',
    label: 'Kontrak',
  },
};

export const DEFAULT_PACKAGES: PackageItem[] = [
  {
    id: 'PKG-001',
    nama: 'Paket Reels / TikTok Highlight',
    rasioDefault: '9:16',
    deskripsiRasioDurasi: '9:16 (30–60 dtk)',
    estimasiHari: '2–3 Hari',
    kuotaRevisi: 2,
    harga: 150000,
  },
  {
    id: 'PKG-002',
    nama: 'Paket Video Cinematic Story',
    rasioDefault: '9:16',
    deskripsiRasioDurasi: '9:16 atau 16:9 (1–3 mnt)',
    estimasiHari: '3–5 Hari',
    kuotaRevisi: 2,
    harga: 350000,
  },
  {
    id: 'PKG-003',
    nama: 'Paket Dokumentasi / Vlog',
    rasioDefault: '16:9',
    deskripsiRasioDurasi: '16:9 (5–10 mnt)',
    estimasiHari: '5–7 Hari',
    kuotaRevisi: 3,
    harga: 650000,
  },
  {
    id: 'PKG-004',
    nama: 'Paket Photo & Retouching',
    rasioDefault: 'Mix',
    deskripsiRasioDurasi: 'High-Res Photo Editing / Retouch',
    estimasiHari: '2–4 Hari',
    kuotaRevisi: 2,
    harga: 250000,
  },
  {
    id: 'PKG-005',
    nama: 'Paket Graphic Design / Konten Feed',
    rasioDefault: 'Mix',
    deskripsiRasioDurasi: 'Desain Feed, Poster, atau Branding Kit',
    estimasiHari: '2–4 Hari',
    kuotaRevisi: 2,
    harga: 200000,
  },
  {
    id: 'PKG-006',
    nama: 'Paket Bundling Kreatif (Photo + Video + Design)',
    rasioDefault: 'Mix',
    deskripsiRasioDurasi: 'Mix (9:16 & 16:9 + Aset Visual)',
    estimasiHari: '7–10 Hari',
    kuotaRevisi: 3,
    harga: 950000,
  },
];

export const DEFAULT_ADDONS: AddonItem[] = [
  {
    id: 'ADD-001',
    nama: 'Fast-Track / Express 24 Jam',
    tipeHarga: 'percentage',
    nilai: 50,
    satuan: 'paket',
    supportsQty: false,
  },
  {
    id: 'ADD-002',
    nama: 'Ekstra Revisi',
    tipeHarga: 'fixed',
    nilai: 50000,
    satuan: 'revisi',
    supportsQty: true,
  },
  {
    id: 'ADD-003',
    nama: 'Ekstra Durasi',
    tipeHarga: 'fixed',
    nilai: 50000,
    satuan: 'menit',
    supportsQty: true,
  },
  {
    id: 'ADD-004',
    nama: 'Request Subtitle / Teks Khusus',
    tipeHarga: 'fixed',
    nilai: 50000,
    satuan: 'proyek',
    supportsQty: false,
  },
];

export const DEFAULT_STUDIO_PROFILE: StudioProfile = {
  namaStudio: 'Ruma Diary Studio',
  tagline: 'Photo, Video, dan Graphic Design',
  whatsappEditor: '6281234567890',
  detailRekening: 'Bank Jago: 505976989691 (a.n. Firdausi)',
  kota: 'Indonesia',
};

export const DEFAULT_WHATSAPP_TEMPLATES: WhatsAppTemplate[] = [
  {
    key: 'konfirmasiOrder',
    label: 'Konfirmasi Proyek Dimulai',
    deskripsi: 'Kirim setelah proyek dicatat beserta estimasi selesai & link tracking.',
    isi: `Halo Kak/Bapak/Ibu [Nama_Klien], terima kasih telah mempercayakan pengerjaan kreatif kepada *[Nama_Studio]*. Proyek *[Judul_Proyek]* ([Nama_Paket]) dengan total biaya *[Total_Tagihan]* telah kami catat dan masuk jadwal pengerjaan dengan estimasi selesai pada *[Tanggal_Deadline]*. Progres pengerjaan dapat dipantau kapan saja di: [Link_Tracking]. Jika ada tambahan bahan atau catatan khusus, silakan kabari kami ya. Terima kasih!`,
  },
  {
    key: 'kirimPreview',
    label: 'Pengiriman Link Preview',
    deskripsi: 'Kirim saat draft hasil foto/video/desain siap ditinjau oleh klien.',
    isi: `Halo Kak/Bapak/Ibu [Nama_Klien], izin menginformasikan bahwa draft preview untuk proyek *[Judul_Proyek]* sudah selesai dan siap ditinjau melalui tautan berikut: [Link_Preview]. Mohon dicek kesesuaian alur, visual, warna, serta ejaan teksnya. Jika ada perbaikan, silakan sampaikan poin revisinya (kuota revisi tersisa: [Sisa_Revisi]). Terima kasih!`,
  },
  {
    key: 'pengingatPelunasan',
    label: 'Konfirmasi ACC & Pembayaran',
    deskripsi: 'Kirim setelah hasil disetujui sebelum pelepasan file master final.',
    isi: `Halo Kak/Bapak/Ibu [Nama_Klien], terima kasih atas konfirmasi ACC untuk proyek *[Judul_Proyek]*. Sebelum kami kirimkan file master final (resolusi penuh tanpa watermark), mohon kesediaannya menyelesaikan pembayaran sebesar *[Sisa_Tagihan]* ke rekening: *[Detail_Rekening]*. Apabila sudah transfer, silakan kirimkan bukti transfernya di sini ya. Terima kasih!`,
  },
  {
    key: 'kirimFinal',
    label: 'Pengiriman File Final & Penutup',
    deskripsi: 'Kirim tautan unduh file master final setelah pembayaran lunas.',
    isi: `Halo Kak/Bapak/Ibu [Nama_Klien], terima kasih, pembayaran sudah kami terima. Berikut tautan unduh file master final untuk *[Judul_Proyek]*: [Link_Final]. Catatan: Mohon segera diunduh karena tautan penyimpanan aktif selama 14 hari. Semoga hasilnya memuaskan dan sukses untuk publikasinya!`,
  },
  {
    key: 'pengingatTagihan',
    label: 'Pengingat Tagihan Bulanan / Termin',
    deskripsi: 'Khusus klien langganan bulanan (retainer) atau termin kontrak multi-bulan.',
    isi: `Halo Kak/Bapak/Ibu [Nama_Klien], izin mengingatkan jadwal tagihan untuk proyek *[Judul_Proyek]* periode *[Periode_Tagihan]* sebesar *[Nominal_Tagihan]* dengan jatuh tempo pada *[Tanggal_Jatuh_Tempo]*. Pembayaran dapat ditransfer ke rekening: *[Detail_Rekening]*. Mohon kirimkan bukti transfer setelah pembayaran ya agar kami catat sebagai lunas. Terima kasih atas kerja samanya!`,
  },
];

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'system',
  accentColor: '#500410',
  cursorStyle: 'studio-buddy',
  wallpaper: 'tahoe',
  studio: DEFAULT_STUDIO_PROFILE,
  packages: DEFAULT_PACKAGES,
  addons: DEFAULT_ADDONS,
  whatsappTemplates: DEFAULT_WHATSAPP_TEMPLATES,
};

import type {
  AspectRatio,
  Project,
  ServiceDiscipline,
  VideoCategory,
  VideoResolution,
} from '../types';

export interface DisciplineConfig {
  id: ServiceDiscipline;
  label: string;
  shortLabel: string;
  defaultCategory: VideoCategory;
  recommendedCategories: VideoCategory[];
  showVideoSpecs: boolean;
  showMusicField: boolean;
  titlePlaceholder: string;
  rawLinkLabel: string;
  rawLinkPlaceholder: string;
  briefPlaceholder: string;
  mediaLabel: string;
  mediaPresets: string[];
  outputLabel: string;
  outputPresets: string[];
  quotaUnitLabel: string;
}

export const SERVICE_DISCIPLINES: DisciplineConfig[] = [
  {
    id: 'video',
    label: 'Video',
    shortLabel: 'Video',
    defaultCategory: 'Konten Sosmed / Reels',
    recommendedCategories: [
      'Konten Sosmed / Reels',
      'Video Editing / Cinematic',
      'YouTube / Vlog',
      'Event, Travel & Dokumentasi',
      'Tanah Suci / Umrah',
      'Company Profile / Commercial',
      'Lainnya',
    ],
    showVideoSpecs: true,
    showMusicField: true,
    titlePlaceholder: 'cth. Reels Promosi Kafe / Video Umrah / YouTube Vlog',
    rawLinkLabel: 'Link Raw Footage (Google Drive / Dropbox / Frame.io)',
    rawLinkPlaceholder: 'https://drive.google.com/drive/folders/...',
    briefPlaceholder:
      'Highlight momen penting, tone warna, subtitle, CTA, atau guideline brand...',
    mediaLabel: 'Rasio Video',
    mediaPresets: ['9:16', '16:9', 'Mix'],
    outputLabel: 'Resolusi Video',
    outputPresets: ['1080p', '4K'],
    quotaUnitLabel: 'Video',
  },
  {
    id: 'photo',
    label: 'Foto',
    shortLabel: 'Foto',
    defaultCategory: 'Photo & Retouching',
    recommendedCategories: [
      'Photo & Retouching',
      'Tanah Suci / Umrah',
      'Event, Travel & Dokumentasi',
      'Company Profile / Commercial',
      'Lainnya',
    ],
    showVideoSpecs: false,
    showMusicField: false,
    titlePlaceholder: 'cth. Batch Grading Foto Madinah / Retouch Katalog Produk',
    rawLinkLabel: 'Link Foto Mentah (Google Drive / Dropbox)',
    rawLinkPlaceholder: 'https://drive.google.com/drive/folders/...',
    briefPlaceholder:
      'Tone warna, retouch kulit/pencahayaan, jumlah foto target, atau preset referensi...',
    mediaLabel: 'Orientasi / Format Foto',
    mediaPresets: ['Mix Portrait & Landscape', 'Portrait 4:5', 'Landscape 9:16', 'Square 1:1', 'Custom'],
    outputLabel: 'Format File Foto',
    outputPresets: ['JPG Full-Res HD', 'JPG + RAW', 'Web + HD'],
    quotaUnitLabel: 'Batch Foto',
  },
  {
    id: 'design',
    label: 'Desain',
    shortLabel: 'Desain Grafis',
    defaultCategory: 'Desain CV / Dokumen',
    recommendedCategories: [
      'Desain CV / Dokumen',
      'Graphic Design / Branding',
      'Company Profile / Commercial',
      'Lainnya',
    ],
    showVideoSpecs: false,
    showMusicField: false,
    titlePlaceholder: 'cth. Desain CV ATS Profesional / Feed Carousel / Poster Promo',
    rawLinkLabel: 'Link Bahan / Data / Referensi (Google Drive / Canva / Docs)',
    rawLinkPlaceholder: 'https://drive.google.com/... atau tautan dokumen bahan',
    briefPlaceholder:
      'Data konten utama, gaya desain, palet warna, ukuran cetak/digital, atau catatan khusus...',
    mediaLabel: 'Ukuran / Format Media',
    mediaPresets: ['A4 / CV', 'Feed 4:5', 'Story 9:16', 'Square 1:1', 'Custom'],
    outputLabel: 'Format File Output',
    outputPresets: ['PDF Siap Cetak', 'PNG / JPG HD', 'PDF + Editable'],
    quotaUnitLabel: 'Desain',
  },
  {
    id: 'hybrid',
    label: 'Video + Foto',
    shortLabel: 'Video + Foto',
    defaultCategory: 'Event, Travel & Dokumentasi',
    recommendedCategories: [
      'Event, Travel & Dokumentasi',
      'Tanah Suci / Umrah',
      'Konten Sosmed / Reels',
      'Company Profile / Commercial',
      'Video Editing / Cinematic',
      'Photo & Retouching',
      'Lainnya',
    ],
    showVideoSpecs: true,
    showMusicField: true,
    titlePlaceholder: 'cth. Full Package Editorial Feed / Dokumentasi Travel Umrah',
    rawLinkLabel: 'Link Bahan Video & Foto (Google Drive / Dropbox)',
    rawLinkPlaceholder: 'https://drive.google.com/drive/folders/...',
    briefPlaceholder:
      'Alur video, tone grading foto & carousel, subtitle, serta arahan visual brand...',
    mediaLabel: 'Rasio Video',
    mediaPresets: ['9:16', '16:9', 'Mix'],
    outputLabel: 'Resolusi Video',
    outputPresets: ['1080p', '4K'],
    quotaUnitLabel: 'Paket',
  },
];

export function getDisciplineConfig(discipline: ServiceDiscipline): DisciplineConfig {
  return (
    SERVICE_DISCIPLINES.find((item) => item.id === discipline) ?? SERVICE_DISCIPLINES[0]
  );
}

export function inferDisciplineFromCategory(category?: VideoCategory): ServiceDiscipline | null {
  if (!category) return null;
  if (category === 'Desain CV / Dokumen' || category === 'Graphic Design / Branding') {
    return 'design';
  }
  if (category === 'Photo & Retouching') {
    return 'photo';
  }
  if (
    category === 'Video Editing / Cinematic' ||
    category === 'Konten Sosmed / Reels' ||
    category === 'YouTube / Vlog'
  ) {
    return 'video';
  }
  return null;
}

export function inferDisciplineFromPackageName(pkgName?: string): ServiceDiscipline | null {
  if (!pkgName) return null;
  const lower = pkgName.toLowerCase();
  if (lower.includes('photo only') || (lower.includes('foto') && !lower.includes('video'))) {
    return 'photo';
  }
  if (
    lower.includes('video + photo') ||
    lower.includes('editorial feed') ||
    lower.includes('full package')
  ) {
    return 'hybrid';
  }
  if (lower.includes('video only') || lower.includes('reels') || lower.includes('video')) {
    return 'video';
  }
  if (lower.includes('desain') || lower.includes('design') || lower.includes('cv')) {
    return 'design';
  }
  return null;
}

export function inferProjectDiscipline(
  project: Pick<Project, 'jenisLayanan' | 'kategoriVideo' | 'namaPaketSnapshot'>
): ServiceDiscipline {
  if (project.jenisLayanan) return project.jenisLayanan;
  const byCategory = inferDisciplineFromCategory(project.kategoriVideo);
  if (byCategory) return byCategory;
  const byPkg = inferDisciplineFromPackageName(project.namaPaketSnapshot);
  if (byPkg) return byPkg;
  return 'video';
}

export function formatProjectSpecLabel(
  project: Pick<
    Project,
    | 'jenisLayanan'
    | 'kategoriVideo'
    | 'namaPaketSnapshot'
    | 'rasio'
    | 'resolusi'
    | 'formatMedia'
    | 'formatOutput'
  >
): string {
  const discipline = inferProjectDiscipline(project);
  if (discipline === 'design' || discipline === 'photo') {
    const parts = [project.formatMedia?.trim(), project.formatOutput?.trim()].filter(
      Boolean
    ) as string[];
    if (parts.length > 0) {
      return parts.join(' · ');
    }
    return discipline === 'design' ? 'Desain Grafis' : 'Foto HD';
  }

  const parts = [project.rasio, project.resolusi].filter(Boolean);
  return parts.join(' · ');
}

export function getDefaultMediaSpec(discipline: ServiceDiscipline): {
  formatMedia: string;
  formatOutput: string;
  rasio: AspectRatio;
  resolusi: VideoResolution;
} {
  if (discipline === 'design') {
    return {
      formatMedia: 'A4 / CV',
      formatOutput: 'PDF Siap Cetak',
      rasio: 'Mix',
      resolusi: '1080p',
    };
  }
  if (discipline === 'photo') {
    return {
      formatMedia: 'Mix Portrait & Landscape',
      formatOutput: 'JPG Full-Res HD',
      rasio: 'Mix',
      resolusi: '4K',
    };
  }
  if (discipline === 'hybrid') {
    return {
      formatMedia: '',
      formatOutput: '',
      rasio: 'Mix',
      resolusi: '4K',
    };
  }
  return {
    formatMedia: '',
    formatOutput: '',
    rasio: '9:16',
    resolusi: '4K',
  };
}

import React, { useEffect, useMemo, useState } from 'react';
import { Minus, Plus, Trash2, UserPlus } from 'lucide-react';
import {
  BILLING_SCHEMES,
  CLIENT_CATEGORIES,
  CLIENT_SOURCES,
  ONE_TIME_OPTIONS,
  PRODUCTION_STATUSES,
  SUBSCRIPTION_STATUSES,
  VIDEO_CATEGORIES,
} from '../../constants/defaults';
import { useApp } from '../../context/AppContext';
import type {
  AspectRatio,
  BillingScheme,
  ClientCategory,
  ClientSource,
  ContractInstallment,
  OneTimePaymentOption,
  ProductionStatus,
  Project,
  SelectedAddon,
  ServiceDiscipline,
  SubscriptionStatus,
  VideoCategory,
  VideoResolution,
} from '../../types';
import { computeAddonSubtotal, recalculateFinance } from '../../utils/finance';
import { formatIDR, getTodayISO, normalizeWhatsAppNumber } from '../../utils/format';
import {
  getDefaultMediaSpec,
  getDisciplineConfig,
  inferDisciplineFromCategory,
  inferDisciplineFromPackageName,
  inferProjectDiscipline,
  SERVICE_DISCIPLINES,
} from '../../utils/projectSpecs';
import { SegmentedControl } from '../ui/SegmentedControl';
import { SheetModal } from '../ui/SheetModal';
import { PaymentStatusBadge } from '../ui/StatusBadge';

interface ProjectFormSheetProps {
  open: boolean;
  onClose: () => void;
  initialProject?: Project | null;
  onSaved?: (project: Project, isNew: boolean) => void;
}

function addDaysISO(baseISO: string, days: number): string {
  const [y, m, d] = baseISO.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  dt.setDate(dt.getDate() + days);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
    dt.getDate()
  ).padStart(2, '0')}`;
}

function addMonthsISO(baseISO: string, months: number): string {
  const [y, m, d] = baseISO.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1 + months, Math.min(28, d || 1));
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
    dt.getDate()
  ).padStart(2, '0')}`;
}

export function ProjectFormSheet({
  open,
  onClose,
  initialProject,
  onSaved,
}: ProjectFormSheetProps) {
  const { clients, projects, settings, addClient, addProject, updateProject, showToast } = useApp();
  const isEditing = Boolean(initialProject);

  // Client selection vs inline create
  const [clientMode, setClientMode] = useState<'existing' | 'new'>('existing');
  const [clientId, setClientId] = useState('');
  const [namaVendor, setNamaVendor] = useState('');
  const [newClientNama, setNewClientNama] = useState('');
  const [newClientKategori, setNewClientKategori] =
    useState<ClientCategory>('Personal');
  const [newClientTravel, setNewClientTravel] = useState('');
  const [newClientWa, setNewClientWa] = useState('');
  const [newClientSumber, setNewClientSumber] = useState<ClientSource>('Instagram');

  // Project fields
  const [judulProyek, setJudulProyek] = useState('');
  const [jenisLayanan, setJenisLayanan] = useState<ServiceDiscipline>('video');
  const [kategoriVideo, setKategoriVideo] =
    useState<VideoCategory>('Konten Sosmed / Reels');
  const [skemaPembayaran, setSkemaPembayaran] =
    useState<BillingScheme>('Per-Proyek');
  const [opsiBayarSatuan, setOpsiBayarSatuan] =
    useState<OneTimePaymentOption>('Bayar Penuh di Akhir');
  const [sudahLunas, setSudahLunas] = useState(false);
  const [tanggalBayar, setTanggalBayar] = useState('');

  const [paketId, setPaketId] = useState('');
  const [rasio, setRasio] = useState<AspectRatio>('9:16');
  const [resolusi, setResolusi] = useState<VideoResolution>('4K');
  const [formatMedia, setFormatMedia] = useState('A4 / CV');
  const [customFormatMedia, setCustomFormatMedia] = useState('');
  const [formatOutput, setFormatOutput] = useState('PDF Siap Cetak');
  const [tanggalOrder, setTanggalOrder] = useState(getTodayISO());
  const [deadline, setDeadline] = useState(addDaysISO(getTodayISO(), 4));
  const [status, setStatus] = useState<ProductionStatus>('Antrean');
  const [kuotaRevisi, setKuotaRevisi] = useState(2);
  const [linkRawFootage, setLinkRawFootage] = useState('');
  const [requestMusik, setRequestMusik] = useState('');
  const [briefCatatan, setBriefCatatan] = useState('');
  const [linkPreview, setLinkPreview] = useState('');
  const [linkFinal, setLinkFinal] = useState('');

  // One-Time Finance fields (no DP)
  const [hargaDasar, setHargaDasar] = useState(0);
  const [addonSelection, setAddonSelection] = useState<Record<string, number>>({});
  const [diskon, setDiskon] = useState(0);

  // Retainer (Bulanan) fields
  const [biayaPerBulan, setBiayaPerBulan] = useState(2000000);
  const [tanggalTagihan, setTanggalTagihan] = useState(1);
  const [kuotaVideoBulanan, setKuotaVideoBulanan] = useState(12);
  const [videoSelesaiBulanIni, setVideoSelesaiBulanIni] = useState(0);
  const [statusLangganan, setStatusLangganan] = useState<SubscriptionStatus>('Aktif');
  const [buatTagihanBulanPertama, setBuatTagihanBulanPertama] = useState(true);

  // Contract (Kontrak / Termin) fields
  const [durasiKontrakBulan, setDurasiKontrakBulan] = useState(3);
  const [totalNilaiKontrak, setTotalNilaiKontrak] = useState(4500000);
  const [daftarTermin, setDaftarTermin] = useState<ContractInstallment[]>([]);

  useEffect(() => {
    if (!open) return;
    const today = getTodayISO();

    if (initialProject) {
      const inferredDiscipline = inferProjectDiscipline(initialProject);
      const discCfg = getDisciplineConfig(inferredDiscipline);
      const defaults = getDefaultMediaSpec(inferredDiscipline);

      setClientMode('existing');
      setClientId(initialProject.clientId);
      setNamaVendor(initialProject.namaVendor || '');
      setJudulProyek(initialProject.judulProyek);
      setJenisLayanan(inferredDiscipline);
      setKategoriVideo(initialProject.kategoriVideo || 'Lainnya');
      setSkemaPembayaran(initialProject.skemaPembayaran || 'Per-Proyek');
      setOpsiBayarSatuan(initialProject.opsiBayarSatuan || 'Bayar Penuh di Akhir');
      setSudahLunas(initialProject.keuangan.statusPembayaran === 'Lunas');
      setTanggalBayar(initialProject.keuangan.tanggalLunas || '');

      setPaketId(initialProject.paketId);
      setRasio(initialProject.rasio);
      setResolusi(initialProject.resolusi);
      const savedMedia = initialProject.formatMedia?.trim() || defaults.formatMedia;
      if (
        inferredDiscipline === 'design' &&
        savedMedia &&
        !discCfg.mediaPresets.includes(savedMedia)
      ) {
        setFormatMedia('Custom');
        setCustomFormatMedia(savedMedia);
      } else {
        setFormatMedia(savedMedia);
        setCustomFormatMedia('');
      }
      setFormatOutput(initialProject.formatOutput?.trim() || defaults.formatOutput);
      setTanggalOrder(initialProject.tanggalOrder);
      setDeadline(initialProject.deadline);
      setStatus(initialProject.status);
      setKuotaRevisi(initialProject.kuotaRevisi);
      setLinkRawFootage(initialProject.linkRawFootage);
      setRequestMusik(initialProject.requestMusik);
      setBriefCatatan(initialProject.briefCatatan);
      setLinkPreview(initialProject.linkPreview);
      setLinkFinal(initialProject.linkFinal);

      setHargaDasar(initialProject.keuangan.hargaDasar);
      const map: Record<string, number> = {};
      for (const a of initialProject.keuangan.addons) {
        map[a.addonId] = a.qty || 1;
      }
      setAddonSelection(map);
      setDiskon(initialProject.keuangan.diskon);

      setBiayaPerBulan(initialProject.retainer?.biayaPerBulan ?? 2000000);
      setTanggalTagihan(initialProject.retainer?.tanggalTagihan ?? 1);
      setKuotaVideoBulanan(initialProject.retainer?.kuotaVideoBulanan ?? 12);
      setVideoSelesaiBulanIni(initialProject.retainer?.videoSelesaiBulanIni ?? 0);
      setStatusLangganan(initialProject.retainer?.statusLangganan ?? 'Aktif');
      setBuatTagihanBulanPertama(false);

      setDurasiKontrakBulan(initialProject.kontrak?.durasiKontrakBulan ?? 3);
      setTotalNilaiKontrak(initialProject.kontrak?.totalNilaiKontrak ?? 4500000);
      setDaftarTermin(
        initialProject.kontrak?.daftarTermin.length
          ? structuredClone(initialProject.kontrak.daftarTermin)
          : [
              {
                id: `TRM-${Date.now()}-1`,
                namaTermin: 'Termin 1 (Bulan 1)',
                jatuhTempo: today,
                nominal: 2250000,
                status: 'Belum Bayar',
              },
              {
                id: `TRM-${Date.now()}-2`,
                namaTermin: 'Termin 2 (Pelunasan)',
                jatuhTempo: addMonthsISO(today, 2),
                nominal: 2250000,
                status: 'Belum Bayar',
              },
            ]
      );
    } else {
      const defaultPkg = settings.packages[0];
      setClientMode(clients.length > 0 ? 'existing' : 'new');
      setClientId(clients[0]?.id || '');
      setNamaVendor('');
      setNewClientNama('');
      setNewClientKategori('Personal');
      setNewClientTravel('');
      setNewClientWa('');
      setNewClientSumber('Instagram');

      setJudulProyek('');
      setJenisLayanan('video');
      setKategoriVideo('Konten Sosmed / Reels');
      setSkemaPembayaran('Per-Proyek');
      setOpsiBayarSatuan('Bayar Penuh di Akhir');
      setSudahLunas(false);
      setTanggalBayar(today);
      setPaketId(defaultPkg?.id || '');
      setRasio(defaultPkg?.rasioDefault || '9:16');
      setResolusi('4K');
      setFormatMedia('A4 / CV');
      setCustomFormatMedia('');
      setFormatOutput('PDF Siap Cetak');
      setTanggalOrder(today);
      setDeadline(addDaysISO(today, 4));
      setStatus('Antrean');
      setKuotaRevisi(defaultPkg?.kuotaRevisi ?? 2);
      setLinkRawFootage('');
      setRequestMusik('');
      setBriefCatatan('');
      setLinkPreview('');
      setLinkFinal('');

      setHargaDasar(defaultPkg?.harga ?? 0);
      setAddonSelection({});
      setDiskon(0);

      setBiayaPerBulan(2000000);
      setTanggalTagihan(new Date().getDate());
      setKuotaVideoBulanan(12);
      setVideoSelesaiBulanIni(0);
      setStatusLangganan('Aktif');
      setBuatTagihanBulanPertama(true);

      setDurasiKontrakBulan(3);
      setTotalNilaiKontrak(4500000);
      setDaftarTermin([
        {
          id: `TRM-${Date.now()}-1`,
          namaTermin: 'Termin 1 (Bulan 1)',
          jatuhTempo: today,
          nominal: 1500000,
          status: 'Belum Bayar',
        },
        {
          id: `TRM-${Date.now()}-2`,
          namaTermin: 'Termin 2 (Bulan 2)',
          jatuhTempo: addMonthsISO(today, 1),
          nominal: 1500000,
          status: 'Belum Bayar',
        },
        {
          id: `TRM-${Date.now()}-3`,
          namaTermin: 'Termin 3 (Bulan 3)',
          jatuhTempo: addMonthsISO(today, 2),
          nominal: 1500000,
          status: 'Belum Bayar',
        },
      ]);
    }
  }, [open, initialProject, clients, settings.packages]);

  const activeDisciplineCfg = useMemo(
    () => getDisciplineConfig(jenisLayanan),
    [jenisLayanan]
  );

  const handleSelectDiscipline = (next: ServiceDiscipline) => {
    setJenisLayanan(next);
    const nextCfg = getDisciplineConfig(next);
    const defaults = getDefaultMediaSpec(next);

    if (!nextCfg.recommendedCategories.includes(kategoriVideo)) {
      setKategoriVideo(nextCfg.defaultCategory);
    }

    if (next === 'design' || next === 'photo') {
      setFormatMedia(defaults.formatMedia);
      setCustomFormatMedia('');
      setFormatOutput(defaults.formatOutput);
    } else {
      setRasio(defaults.rasio);
      setResolusi(defaults.resolusi);
    }

    if (!isEditing) {
      if (next === 'design') {
        setPaketId('');
      } else {
        const matchedPkg = settings.packages.find(
          (p) => inferDisciplineFromPackageName(p.nama) === next
        );
        if (matchedPkg) {
          setPaketId(matchedPkg.id);
          setHargaDasar(matchedPkg.harga);
          setRasio(matchedPkg.rasioDefault);
          setKuotaRevisi(matchedPkg.kuotaRevisi);
        }
      }
    }
  };

  const handleCategoryChange = (nextCategory: VideoCategory) => {
    setKategoriVideo(nextCategory);
    const inferred = inferDisciplineFromCategory(nextCategory);
    if (inferred && inferred !== jenisLayanan) {
      setJenisLayanan(inferred);
      const defaults = getDefaultMediaSpec(inferred);
      if (inferred === 'design' || inferred === 'photo') {
        setFormatMedia(defaults.formatMedia);
        setCustomFormatMedia('');
        setFormatOutput(defaults.formatOutput);
        if (!isEditing && inferred === 'design') {
          setPaketId('');
        }
      }
    }
  };

  const handleSelectPackage = (newPkgId: string) => {
    setPaketId(newPkgId);
    if (!newPkgId) return;
    const pkg = settings.packages.find((p) => p.id === newPkgId);
    if (pkg) {
      setHargaDasar(pkg.harga);
      setRasio(pkg.rasioDefault);
      setKuotaRevisi(pkg.kuotaRevisi);
      const inferred = inferDisciplineFromPackageName(pkg.nama);
      if (inferred && !isEditing && jenisLayanan !== 'design') {
        setJenisLayanan(inferred);
        if (inferred === 'photo') {
          const defaults = getDefaultMediaSpec('photo');
          setFormatMedia(defaults.formatMedia);
          setFormatOutput(defaults.formatOutput);
        }
      }
    }
  };

  const toggleAddon = (addonId: string) => {
    setAddonSelection((prev) => {
      const next = { ...prev };
      if (next[addonId]) delete next[addonId];
      else next[addonId] = 1;
      return next;
    });
  };

  const changeAddonQty = (addonId: string, delta: number) => {
    setAddonSelection((prev) => {
      const current = prev[addonId] || 1;
      return { ...prev, [addonId]: Math.max(1, current + delta) };
    });
  };

  const selectedAddons = useMemo<SelectedAddon[]>(() => {
    return settings.addons
      .filter((addon) => Boolean(addonSelection[addon.id]))
      .map((addon) => {
        const qty = addon.supportsQty ? addonSelection[addon.id] || 1 : 1;
        return {
          addonId: addon.id,
          nama: addon.nama,
          tipeHarga: addon.tipeHarga,
          nilai: addon.nilai,
          satuan: addon.satuan,
          qty,
          subtotal: computeAddonSubtotal(addon, hargaDasar, qty),
        };
      });
  }, [settings.addons, addonSelection, hargaDasar]);

  const liveOneTimeFinance = useMemo(() => {
    return recalculateFinance({
      hargaDasar,
      addons: selectedAddons,
      diskon,
      buktiTransfer: initialProject?.keuangan.buktiTransfer || '',
      isPaid: sudahLunas,
      tanggalLunas: sudahLunas ? tanggalBayar || getTodayISO() : undefined,
    });
  }, [
    hargaDasar,
    selectedAddons,
    diskon,
    sudahLunas,
    tanggalBayar,
    initialProject,
  ]);

  const terminSum = useMemo(
    () => daftarTermin.reduce((s, t) => s + Math.max(0, Number(t.nominal) || 0), 0),
    [daftarTermin]
  );

  const handleAutoSplitTermins = () => {
    const count = Math.max(1, Math.min(24, durasiKontrakBulan || 3));
    const perTermin = Math.floor(totalNilaiKontrak / count);
    const remainder = totalNilaiKontrak - perTermin * count;
    const baseDate = tanggalOrder || getTodayISO();

    const next: ContractInstallment[] = Array.from({ length: count }, (_, idx) => ({
      id: `TRM-${Date.now()}-${idx + 1}`,
      namaTermin: `Termin ${idx + 1} (Bulan ${idx + 1})`,
      jatuhTempo: addMonthsISO(baseDate, idx),
      nominal: idx === count - 1 ? perTermin + remainder : perTermin,
      status: 'Belum Bayar',
    }));
    setDaftarTermin(next);
  };

  const handleAddTerminRow = () => {
    const idx = daftarTermin.length + 1;
    setDaftarTermin((prev) => [
      ...prev,
      {
        id: `TRM-${Date.now()}-${idx}`,
        namaTermin: `Termin ${idx}`,
        jatuhTempo: addMonthsISO(tanggalOrder || getTodayISO(), idx - 1),
        nominal: 0,
        status: 'Belum Bayar',
      },
    ]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!judulProyek.trim()) {
      showToast('Judul proyek wajib diisi.', 'error');
      return;
    }

    let resolvedClientId = clientId;
    if (clientMode === 'new') {
      if (!newClientNama.trim() || !newClientWa.trim()) {
        showToast('Nama klien dan nomor WhatsApp wajib diisi.', 'error');
        return;
      }
      const firstVendor = newClientTravel.trim();
      const created = addClient({
        nama: newClientNama.trim(),
        kategori: newClientKategori,
        namaTravel: firstVendor,
        daftarVendor: firstVendor ? [firstVendor] : [],
        whatsapp: normalizeWhatsAppNumber(newClientWa),
        sumber: newClientSumber,
      });
      resolvedClientId = created.id;
    } else if (!resolvedClientId) {
      showToast('Pilih klien terlebih dahulu.', 'error');
      return;
    }

    const pkg = settings.packages.find((p) => p.id === paketId);

    const now = new Date();
    const currentPeriodLabel = new Intl.DateTimeFormat('id-ID', {
      month: 'short',
      year: 'numeric',
    }).format(now);
    const clampedBillDay = Math.max(1, Math.min(31, tanggalTagihan || 1));
    const maxDayThisMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const dueThisMonthISO = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
      2,
      '0'
    )}-${String(Math.min(clampedBillDay, maxDayThisMonth)).padStart(2, '0')}`;

    const retainerPayload =
      skemaPembayaran === 'Bulanan'
        ? {
            biayaPerBulan: Math.max(0, Math.round(biayaPerBulan)),
            tanggalTagihan: clampedBillDay,
            kuotaVideoBulanan: Math.max(1, Math.round(kuotaVideoBulanan)),
            videoSelesaiBulanIni: Math.max(0, Math.round(videoSelesaiBulanIni)),
            statusLangganan,
            riwayatTagihan:
              initialProject?.retainer?.riwayatTagihan && isEditing
                ? initialProject.retainer.riwayatTagihan
                : buatTagihanBulanPertama
                  ? [
                      {
                        id: `RET-${Date.now()}`,
                        periode: currentPeriodLabel,
                        jatuhTempo: dueThisMonthISO,
                        nominal: Math.max(0, Math.round(biayaPerBulan)),
                        status: 'Belum Bayar' as const,
                      },
                    ]
                  : [],
          }
        : undefined;

    const kontrakPayload =
      skemaPembayaran === 'Kontrak'
        ? {
            durasiKontrakBulan: Math.max(1, Math.round(durasiKontrakBulan)),
            totalNilaiKontrak: Math.max(0, Math.round(totalNilaiKontrak)),
            daftarTermin: daftarTermin.map((t) => ({
              ...t,
              namaTermin: t.namaTermin.trim() || 'Termin',
              nominal: Math.max(0, Math.round(t.nominal)),
            })),
          }
        : undefined;

    const effectiveFinance =
      skemaPembayaran === 'Per-Proyek'
        ? liveOneTimeFinance
        : recalculateFinance({
            hargaDasar:
              skemaPembayaran === 'Bulanan' ? biayaPerBulan : totalNilaiKontrak,
            addons: [],
            diskon: 0,
            buktiTransfer: initialProject?.keuangan.buktiTransfer || '',
            isPaid: false,
          });

    const resolvedVendor =
      namaVendor.trim() || (clientMode === 'new' ? newClientTravel.trim() : '');
    const resolvedFormatMedia = activeDisciplineCfg.showVideoSpecs
      ? undefined
      : formatMedia === 'Custom'
        ? customFormatMedia.trim() || 'Custom'
        : formatMedia.trim() || undefined;
    const resolvedFormatOutput = activeDisciplineCfg.showVideoSpecs
      ? undefined
      : formatOutput.trim() || undefined;
    const resolvedMusic = activeDisciplineCfg.showMusicField ? requestMusik.trim() : '';

    if (initialProject) {
      const patch: Partial<Omit<Project, 'id'>> = {
        clientId: resolvedClientId,
        namaVendor: resolvedVendor || undefined,
        judulProyek: judulProyek.trim(),
        jenisLayanan,
        kategoriVideo,
        skemaPembayaran,
        opsiBayarSatuan: skemaPembayaran === 'Per-Proyek' ? opsiBayarSatuan : undefined,
        paketId,
        namaPaketSnapshot: pkg?.nama || (paketId ? initialProject.namaPaketSnapshot : kategoriVideo),
        rasio,
        resolusi,
        formatMedia: resolvedFormatMedia,
        formatOutput: resolvedFormatOutput,
        tanggalOrder,
        deadline,
        status,
        kuotaRevisi,
        linkRawFootage: linkRawFootage.trim(),
        requestMusik: resolvedMusic,
        briefCatatan: briefCatatan.trim(),
        linkPreview: linkPreview.trim(),
        linkFinal: linkFinal.trim(),
        keuangan: effectiveFinance,
        retainer: retainerPayload,
        kontrak: kontrakPayload,
      };
      updateProject(initialProject.id, patch);
      showToast('Perubahan proyek disimpan.', 'success');
      onSaved?.({ ...initialProject, ...patch }, false);
    } else {
      const created = addProject({
        clientId: resolvedClientId,
        namaVendor: resolvedVendor || undefined,
        judulProyek: judulProyek.trim(),
        jenisLayanan,
        kategoriVideo,
        skemaPembayaran,
        opsiBayarSatuan: skemaPembayaran === 'Per-Proyek' ? opsiBayarSatuan : undefined,
        paketId,
        namaPaketSnapshot: pkg?.nama || kategoriVideo,
        rasio,
        resolusi,
        formatMedia: resolvedFormatMedia,
        formatOutput: resolvedFormatOutput,
        tanggalOrder,
        deadline,
        status,
        revisiTerpakai: 0,
        kuotaRevisi,
        logRevisi: [],
        linkRawFootage: linkRawFootage.trim(),
        requestMusik: resolvedMusic,
        briefCatatan: briefCatatan.trim(),
        linkPreview: linkPreview.trim(),
        linkFinal: linkFinal.trim(),
        daftarVideoSelesai: [],
        keuangan: effectiveFinance,
        retainer: retainerPayload,
        kontrak: kontrakPayload,
      });
      onSaved?.(created, true);
    }
  };

  const vendorSuggestions = useMemo(() => {
    const selectedClient = clients.find((c) => c.id === clientId);
    const seen = new Set<string>();
    const clientSpecific: string[] = [];
    const studioWide: string[] = [];

    const addUnique = (target: string[], raw?: string) => {
      const clean = (raw || '').trim();
      if (!clean) return;
      const key = clean.toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      target.push(clean);
    };

    if (selectedClient) {
      for (const v of selectedClient.daftarVendor ?? []) addUnique(clientSpecific, v);
      addUnique(clientSpecific, selectedClient.namaTravel);
      for (const p of projects) {
        if (p.clientId === selectedClient.id) addUnique(clientSpecific, p.namaVendor);
      }
    }

    for (const c of clients) {
      for (const v of c.daftarVendor ?? []) addUnique(studioWide, v);
      addUnique(studioWide, c.namaTravel);
    }
    for (const p of projects) {
      addUnique(studioWide, p.namaVendor);
    }

    return { clientSpecific, studioWide: studioWide.slice(0, 8) };
  }, [clients, projects, clientId]);

  const footerPrimaryAmount =
    skemaPembayaran === 'Bulanan'
      ? `${formatIDR(biayaPerBulan)} / bln`
      : skemaPembayaran === 'Kontrak'
        ? formatIDR(totalNilaiKontrak)
        : formatIDR(liveOneTimeFinance.totalTagihan);

  const footerLabel =
    skemaPembayaran === 'Bulanan'
      ? 'Biaya Retainer Bulanan'
      : skemaPembayaran === 'Kontrak'
        ? `Total Kontrak (${durasiKontrakBulan} Bln)`
        : 'Total Tagihan';

  const inputClass =
    'w-full rounded-xl liquid-input px-3.5 py-2.5 text-[16px] sm:text-[14px] placeholder:text-[var(--label-tertiary)]';

  return (
    <SheetModal
      open={open}
      onClose={onClose}
      variant="modal"
      maxWidthClass="max-w-2xl"
      title={isEditing ? `Edit ${initialProject?.id}` : 'Tambah Proyek Baru'}
      subtitle={
        isEditing
          ? 'Perbarui detail proyek, kategori layanan, dan skema tagihan.'
          : 'Catat proyek Photo, Video, atau Graphic Design dengan skema billing fleksibel.'
      }
      footer={
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-xs font-medium text-[var(--label-secondary)]">
              {footerLabel}
            </div>
            <div className="text-[17px] font-semibold tracking-tight text-[var(--label-primary)] tabular-nums">
              {footerPrimaryAmount}
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] px-4 rounded-[10px] liquid-btn-glass text-[13px] font-medium"
            >
              Batal
            </button>
            <button
              type="submit"
              form="project-form"
              className="min-h-[42px] px-5 rounded-[10px] liquid-btn-primary text-[13px] font-semibold"
            >
              {isEditing ? 'Simpan Perubahan' : 'Simpan Proyek'}
            </button>
          </div>
        </div>
      }
    >
      <form id="project-form" onSubmit={handleSubmit} className="space-y-6">
        {/* Section 1: Klien */}
        <section>
          <div className="flex items-center justify-between mb-2 px-1">
            <h3 className="text-xs font-semibold uppercase tracking-[0.05em] text-[var(--label-secondary)]">
              Informasi Klien
            </h3>
            {!isEditing && (
              <button
                type="button"
                onClick={() =>
                  setClientMode((m) => (m === 'existing' ? 'new' : 'existing'))
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" strokeWidth={1.75} />
                {clientMode === 'existing' ? 'Klien Baru' : 'Pilih Klien Terdaftar'}
              </button>
            )}
          </div>

          <div className="liquid-glass rounded-[22px] p-4 sm:p-5 space-y-3.5">
            {clientMode === 'existing' ? (
              <div>
                <label className="block text-xs font-medium text-[var(--label-secondary)] mb-1.5">
                  Pilih Klien
                </label>
                <select
                  value={clientId}
                  onChange={(e) => setClientId(e.target.value)}
                  className={inputClass}
                  required
                >
                  <option value="">-- Pilih Klien --</option>
                  {clients.map((c) => {
                    const vendors = c.daftarVendor?.length
                      ? c.daftarVendor.slice(0, 2).join(', ')
                      : c.namaTravel || '';
                    return (
                      <option key={c.id} value={c.id}>
                        {c.nama}
                        {vendors ? ` - ${vendors}` : ''} ({c.kategori})
                      </option>
                    );
                  })}
                </select>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[var(--label-secondary)] mb-1.5">
                    Nama Lengkap / PIC *
                  </label>
                  <input
                    type="text"
                    value={newClientNama}
                    onChange={(e) => setNewClientNama(e.target.value)}
                    placeholder="cth. Budi Santoso"
                    className={inputClass}
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--label-secondary)] mb-1.5">
                    Kategori Klien
                  </label>
                  <select
                    value={newClientKategori}
                    onChange={(e) =>
                      setNewClientKategori(e.target.value as ClientCategory)
                    }
                    className={inputClass}
                  >
                    {CLIENT_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--label-secondary)] mb-1.5">
                    Brand / Travel / Perusahaan (Opsional)
                  </label>
                  <input
                    type="text"
                    value={newClientTravel}
                    onChange={(e) => setNewClientTravel(e.target.value)}
                    placeholder="cth. Nama Brand / Usaha"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--label-secondary)] mb-1.5">
                    No. WhatsApp (628xxx) *
                  </label>
                  <input
                    type="tel"
                    value={newClientWa}
                    onChange={(e) => setNewClientWa(e.target.value)}
                    placeholder="628123456789"
                    className={`${inputClass} tabular-nums`}
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--label-secondary)] mb-1.5">
                    Asal Klien
                  </label>
                  <select
                    value={newClientSumber}
                    onChange={(e) => setNewClientSumber(e.target.value as ClientSource)}
                    className={inputClass}
                  >
                    {CLIENT_SOURCES.map((src) => (
                      <option key={src} value={src}>
                        {src}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            {/* Per-Project Travel / Vendor Selector (clients can work across multiple travels/vendors!) */}
            <div className="pt-2 border-t border-[var(--border-subtle)] space-y-2">
              <label className="block text-xs font-medium text-[var(--label-secondary)]">
                Travel / Vendor / Brand untuk Proyek Ini (Opsional)
              </label>
              <input
                type="text"
                value={namaVendor}
                onChange={(e) => setNamaVendor(e.target.value)}
                placeholder="cth. Makkah Dreams, Safar Tour, Al-Haramain..."
                className={inputClass}
              />
              {(vendorSuggestions.clientSpecific.length > 0 ||
                vendorSuggestions.studioWide.length > 0) && (
                <div className="space-y-1.5">
                  <div className="text-xs text-[var(--label-tertiary)]">
                    Pilih cepat dari riwayat travel / vendor:
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {vendorSuggestions.clientSpecific.map((v) => {
                      const active =
                        namaVendor.trim().toLowerCase() === v.toLowerCase();
                      return (
                        <button
                          key={`client-${v}`}
                          type="button"
                          onClick={() => setNamaVendor(active ? '' : v)}
                          className={`px-2.5 py-1 rounded-full text-xs font-semibold transition ${
                            active
                              ? 'bg-accent-solid text-white'
                              : 'bg-accent-soft text-accent hover:opacity-85'
                          }`}
                        >
                          {v}
                        </button>
                      );
                    })}
                    {vendorSuggestions.studioWide.map((v) => {
                      const active =
                        namaVendor.trim().toLowerCase() === v.toLowerCase();
                      return (
                        <button
                          key={`studio-${v}`}
                          type="button"
                          onClick={() => setNamaVendor(active ? '' : v)}
                          className={`px-2.5 py-1 rounded-full text-xs font-medium transition ${
                            active
                              ? 'bg-accent-solid text-white'
                              : 'liquid-btn-glass text-[var(--label-secondary)] hover:text-[var(--label-primary)]'
                          }`}
                        >
                          {v}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Section 2: Detail Proyek & Spesifikasi Adaptif */}
        <section>
          <h3 className="text-xs font-semibold uppercase tracking-[0.05em] text-[var(--label-secondary)] mb-2 px-1">
            Detail Proyek & Spesifikasi
          </h3>
          <div className="liquid-glass rounded-[22px] p-4 sm:p-5 space-y-4">
            {/* Service Discipline Selector (adapts entire form for Video, Photo, Desain CV/Grafis, or Video+Foto) */}
            <div>
              <div className="block text-xs font-medium text-[var(--label-secondary)] mb-2">
                Jenis Layanan
              </div>
              <div
                role="tablist"
                aria-label="Pilih jenis layanan proyek"
                className="grid grid-cols-2 sm:grid-cols-4 gap-1.5"
              >
                {SERVICE_DISCIPLINES.map((disc) => {
                  const active = jenisLayanan === disc.id;
                  return (
                    <button
                      key={disc.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => handleSelectDiscipline(disc.id)}
                      className={`min-h-[44px] sm:min-h-[40px] px-3 rounded-[10px] text-xs font-semibold transition-colors ${
                        active
                          ? 'bg-accent-solid text-white shadow-sm'
                          : 'liquid-btn-glass text-[var(--label-secondary)] hover:text-[var(--label-primary)]'
                      }`}
                    >
                      {disc.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label
                htmlFor="proj-title"
                className="block text-xs font-medium text-[var(--label-secondary)] mb-1.5"
              >
                Judul Proyek *
              </label>
              <input
                id="proj-title"
                type="text"
                value={judulProyek}
                onChange={(e) => setJudulProyek(e.target.value)}
                placeholder={activeDisciplineCfg.titlePlaceholder}
                className={inputClass}
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label
                  htmlFor="proj-category"
                  className="block text-xs font-medium text-[var(--label-secondary)] mb-1.5"
                >
                  Kategori
                </label>
                <select
                  id="proj-category"
                  value={kategoriVideo}
                  onChange={(e) => handleCategoryChange(e.target.value as VideoCategory)}
                  className={inputClass}
                >
                  {VIDEO_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="proj-package"
                  className="block text-xs font-medium text-[var(--label-secondary)] mb-1.5"
                >
                  Paket Referensi
                </label>
                <select
                  id="proj-package"
                  value={paketId}
                  onChange={(e) => handleSelectPackage(e.target.value)}
                  className={inputClass}
                >
                  <option value="">Harga Custom (Tanpa Paket Tier)</option>
                  {settings.packages.map((pkg) => (
                    <option key={pkg.id} value={pkg.id}>
                      {pkg.nama} - {formatIDR(pkg.harga)}
                    </option>
                  ))}
                </select>
                {(() => {
                  const activePkg = settings.packages.find((p) => p.id === paketId);
                  return activePkg?.deskripsiRasioDurasi ? (
                    <p className="mt-1.5 text-xs text-[var(--label-secondary)] leading-snug">
                      {activePkg.deskripsiRasioDurasi}
                    </p>
                  ) : null;
                })()}
              </div>
            </div>

            {/* Adaptive Format & Output Specs: Video/Hybrid vs Desain Grafis/CV vs Foto */}
            {activeDisciplineCfg.showVideoSpecs ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="block text-xs font-medium text-[var(--label-secondary)] mb-1.5">
                    {activeDisciplineCfg.mediaLabel}
                  </div>
                  <SegmentedControl
                    layoutId="form-rasio"
                    size="sm"
                    fullWidth
                    value={rasio}
                    onChange={setRasio}
                    options={[
                      { value: '9:16', label: '9:16' },
                      { value: '16:9', label: '16:9' },
                      { value: 'Mix', label: 'Mix' },
                    ]}
                  />
                </div>
                <div>
                  <div className="block text-xs font-medium text-[var(--label-secondary)] mb-1.5">
                    {activeDisciplineCfg.outputLabel}
                  </div>
                  <SegmentedControl
                    layoutId="form-resolusi"
                    size="sm"
                    fullWidth
                    value={resolusi}
                    onChange={setResolusi}
                    options={[
                      { value: '1080p', label: 'Full HD 1080p' },
                      { value: '4K', label: 'Ultra HD 4K' },
                    ]}
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-3.5 rounded-2xl bg-[var(--surface-secondary)] border border-[var(--border-hairline)] p-3.5">
                <div>
                  <div className="block text-xs font-medium text-[var(--label-secondary)] mb-2">
                    {activeDisciplineCfg.mediaLabel}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {activeDisciplineCfg.mediaPresets.map((preset) => {
                      const active = formatMedia === preset;
                      return (
                        <button
                          key={preset}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setFormatMedia(preset)}
                          className={`min-h-[40px] sm:min-h-[36px] px-3 rounded-[10px] text-xs font-semibold transition-colors ${
                            active
                              ? 'bg-accent-solid text-white shadow-sm'
                              : 'liquid-btn-glass text-[var(--label-secondary)] hover:text-[var(--label-primary)]'
                          }`}
                        >
                          {preset}
                        </button>
                      );
                    })}
                  </div>
                  {formatMedia === 'Custom' && (
                    <input
                      type="text"
                      aria-label="Ukuran atau format media custom"
                      value={customFormatMedia}
                      onChange={(e) => setCustomFormatMedia(e.target.value)}
                      placeholder="cth. A3 Poster, Banner 3x1m, Slide 16:9..."
                      className={`${inputClass} mt-2`}
                    />
                  )}
                </div>

                <div>
                  <div className="block text-xs font-medium text-[var(--label-secondary)] mb-2">
                    {activeDisciplineCfg.outputLabel}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {activeDisciplineCfg.outputPresets.map((preset) => {
                      const active = formatOutput === preset;
                      return (
                        <button
                          key={preset}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setFormatOutput(preset)}
                          className={`min-h-[40px] sm:min-h-[36px] px-3 rounded-[10px] text-xs font-semibold transition-colors ${
                            active
                              ? 'bg-accent-solid text-white shadow-sm'
                              : 'liquid-btn-glass text-[var(--label-secondary)] hover:text-[var(--label-primary)]'
                          }`}
                        >
                          {preset}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div>
                <label
                  htmlFor="proj-start-date"
                  className="block text-xs font-medium text-[var(--label-secondary)] mb-1.5"
                >
                  Tanggal Mulai
                </label>
                <input
                  id="proj-start-date"
                  type="date"
                  value={tanggalOrder}
                  onChange={(e) => setTanggalOrder(e.target.value)}
                  className={`${inputClass} tabular-nums`}
                  required
                />
              </div>
              <div>
                <label
                  htmlFor="proj-deadline"
                  className="block text-xs font-medium text-[var(--label-secondary)] mb-1.5"
                >
                  {skemaPembayaran === 'Per-Proyek'
                    ? 'Estimasi Deadline'
                    : 'Target / Akhir Periode'}
                </label>
                <input
                  id="proj-deadline"
                  type="date"
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  className={`${inputClass} tabular-nums`}
                  required
                />
              </div>
              <div>
                <label
                  htmlFor="proj-revision-quota"
                  className="block text-xs font-medium text-[var(--label-secondary)] mb-1.5"
                >
                  Kuota Revisi
                </label>
                <input
                  id="proj-revision-quota"
                  type="number"
                  min={0}
                  max={20}
                  value={kuotaRevisi}
                  onChange={(e) => setKuotaRevisi(Math.max(0, Number(e.target.value)))}
                  className={`${inputClass} tabular-nums`}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--label-secondary)] mb-1.5">
                Tahapan Status Produksi
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ProductionStatus)}
                className={inputClass}
              >
                {PRODUCTION_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--label-secondary)] mb-1.5">
                {activeDisciplineCfg.rawLinkLabel}
              </label>
              <input
                type="url"
                value={linkRawFootage}
                onChange={(e) => setLinkRawFootage(e.target.value)}
                placeholder={activeDisciplineCfg.rawLinkPlaceholder}
                className={inputClass}
              />
            </div>

            {activeDisciplineCfg.showMusicField && (
              <div>
                <label className="block text-xs font-medium text-[var(--label-secondary)] mb-1.5">
                  Request Musik / Audio / Referensi Gaya
                </label>
                <input
                  type="text"
                  value={requestMusik}
                  onChange={(e) => setRequestMusik(e.target.value)}
                  placeholder="cth. Lo-fi chill, cinematic orchestral, atau audio bebas copyright"
                  className={inputClass}
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[var(--label-secondary)] mb-1.5">
                Brief & Catatan Khusus
              </label>
              <textarea
                rows={3}
                value={briefCatatan}
                onChange={(e) => setBriefCatatan(e.target.value)}
                placeholder={activeDisciplineCfg.briefPlaceholder}
                className={inputClass}
              />
            </div>

            {isEditing && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2 border-t border-[var(--border-hairline)]">
                <div>
                  <label className="block text-xs font-medium text-[var(--label-secondary)] mb-1.5">
                    Link Preview Klien
                  </label>
                  <input
                    type="url"
                    value={linkPreview}
                    onChange={(e) => setLinkPreview(e.target.value)}
                    placeholder="https://frame.io/..."
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--label-secondary)] mb-1.5">
                    Link Master Final
                  </label>
                  <input
                    type="url"
                    value={linkFinal}
                    onChange={(e) => setLinkFinal(e.target.value)}
                    placeholder="https://drive.google.com/..."
                    className={inputClass}
                  />
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Section 3: Skema Pembayaran Fleksibel */}
        <section>
          <div className="flex items-center justify-between mb-2 px-1">
            <h3 className="text-xs font-semibold uppercase tracking-[0.05em] text-[var(--label-secondary)]">
              Skema Pembayaran & Keuangan
            </h3>
          </div>

          <div className="liquid-glass rounded-[22px] overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-[var(--border-hairline)]">
              <div className="block text-xs font-medium text-[var(--label-secondary)] mb-2">
                Pilih Skema Billing
              </div>
              <SegmentedControl
                layoutId="form-billing-scheme"
                fullWidth
                value={skemaPembayaran}
                onChange={setSkemaPembayaran}
                options={BILLING_SCHEMES.map((s) => ({
                  value: s,
                  label:
                    s === 'Per-Proyek'
                      ? 'Per-Proyek'
                      : s === 'Bulanan'
                        ? 'Bulanan / Retainer'
                        : 'Kontrak / Termin',
                }))}
              />
            </div>

            {/* MODE A: PER-PROYEK */}
            {skemaPembayaran === 'Per-Proyek' && (
              <>
                <div className="p-4 sm:p-5 space-y-4">
                  <div>
                    <div className="block text-xs font-medium text-[var(--label-secondary)] mb-2">
                      Waktu Pembayaran Proyek Satuan
                    </div>
                    <SegmentedControl
                      layoutId="form-onetime-option"
                      size="sm"
                      fullWidth
                      value={opsiBayarSatuan}
                      onChange={(val) => {
                        setOpsiBayarSatuan(val);
                        if (val === 'Bayar Penuh di Awal') setSudahLunas(true);
                        else if (!isEditing) setSudahLunas(false);
                      }}
                      options={ONE_TIME_OPTIONS.map((opt) => ({
                        value: opt,
                        label:
                          opt === 'Bayar Penuh di Akhir'
                            ? 'Bayar di Akhir (Setelah Selesai)'
                            : 'Bayar di Awal',
                      }))}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[var(--label-secondary)] mb-1.5">
                      Harga Paket Dasar (IDR)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={5000}
                      value={hargaDasar}
                      onChange={(e) => setHargaDasar(Math.max(0, Number(e.target.value)))}
                      className={`${inputClass} tabular-nums font-medium`}
                    />
                  </div>

                  {/* Add-ons */}
                  <div>
                    <div className="text-xs font-medium text-[var(--label-secondary)] mb-2">
                      Add-on Tambahan
                    </div>
                    <div className="rounded-2xl liquid-glass-subtle divide-y divide-[var(--border-hairline)] overflow-hidden">
                      {settings.addons.map((addon) => {
                        const isChecked = Boolean(addonSelection[addon.id]);
                        const qty = addonSelection[addon.id] || 1;
                        const pricePreview = computeAddonSubtotal(addon, hargaDasar, qty);

                        return (
                          <div
                            key={addon.id}
                            className={`flex items-center justify-between gap-3 px-3.5 py-3 transition-colors ${
                              isChecked
                                ? 'bg-accent-soft'
                                : ''
                            }`}
                          >
                            <label className="flex items-start gap-3 min-w-0 flex-1 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => toggleAddon(addon.id)}
                                className="mt-0.5 h-4 w-4 rounded accent-[var(--accent-emerald)] cursor-pointer"
                              />
                              <div className="min-w-0">
                                <div className="text-[13px] font-medium text-[var(--label-primary)]">
                                  {addon.nama}
                                </div>
                                <div className="text-xs text-[var(--label-secondary)] tabular-nums">
                                  {addon.tipeHarga === 'percentage'
                                    ? `+${addon.nilai}% dari paket dasar (${formatIDR(pricePreview)})`
                                    : `${formatIDR(addon.nilai)} / ${addon.satuan}`}
                                </div>
                              </div>
                            </label>

                            {isChecked && addon.supportsQty ? (
                              <div className="flex items-center gap-2 shrink-0">
                                <div className="inline-flex items-center rounded-[10px] liquid-btn-glass">
                                  <button
                                    type="button"
                                    aria-label={`Kurangi jumlah ${addon.nama}`}
                                    onClick={() => changeAddonQty(addon.id, -1)}
                                    className="h-9 w-9 flex items-center justify-center text-[var(--label-secondary)] hover:text-[var(--label-primary)]"
                                  >
                                    <Minus className="w-3.5 h-3.5" aria-hidden="true" strokeWidth={2} />
                                  </button>
                                  <span className="px-2 text-xs font-semibold tabular-nums">
                                    {qty}
                                  </span>
                                  <button
                                    type="button"
                                    aria-label={`Tambah jumlah ${addon.nama}`}
                                    onClick={() => changeAddonQty(addon.id, 1)}
                                    className="h-9 w-9 flex items-center justify-center text-[var(--label-secondary)] hover:text-[var(--label-primary)]"
                                  >
                                    <Plus className="w-3.5 h-3.5" aria-hidden="true" strokeWidth={2} />
                                  </button>
                                </div>
                                <span className="text-xs font-semibold text-accent tabular-nums min-w-[78px] text-right">
                                  +{formatIDR(pricePreview)}
                                </span>
                              </div>
                            ) : (
                              <span
                                className={`text-xs font-semibold tabular-nums shrink-0 ${
                                  isChecked
                                    ? 'text-accent'
                                    : 'text-[var(--label-tertiary)]'
                                }`}
                              >
                                +{formatIDR(pricePreview)}
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 items-end">
                    <div>
                      <label className="block text-xs font-medium text-[var(--label-secondary)] mb-1.5">
                        Diskon (IDR)
                      </label>
                      <input
                        type="number"
                        min={0}
                        step={5000}
                        value={diskon}
                        onChange={(e) => setDiskon(Math.max(0, Number(e.target.value)))}
                        className={`${inputClass} tabular-nums`}
                      />
                    </div>

                    <div>
                      <div className="block text-xs font-medium text-[var(--label-secondary)] mb-1.5">
                        Status Pembayaran
                      </div>
                      <SegmentedControl
                        layoutId="form-paid-status"
                        size="sm"
                        fullWidth
                        value={sudahLunas ? 'lunas' : 'belum'}
                        onChange={(v) => setSudahLunas(v === 'lunas')}
                        options={[
                          { value: 'belum', label: 'Belum Bayar' },
                          { value: 'lunas', label: 'Lunas' },
                        ]}
                      />
                    </div>

                    {sudahLunas && (
                      <div>
                        <label className="block text-xs font-medium text-[var(--label-secondary)] mb-1.5">
                          Tanggal Bayar
                        </label>
                        <input
                          type="date"
                          value={tanggalBayar}
                          onChange={(e) => setTanggalBayar(e.target.value)}
                          className={`${inputClass} tabular-nums`}
                        />
                      </div>
                    )}
                  </div>
                </div>

                <div className="bg-white/35 dark:bg-white/[0.04] border-t border-[var(--border-hairline)] px-4 sm:px-5 py-4 space-y-2">
                  <div className="flex items-center justify-between text-[13px]">
                    <span className="text-[var(--label-secondary)]">Total Tagihan</span>
                    <span className="font-semibold text-[var(--label-primary)] tabular-nums">
                      {formatIDR(liveOneTimeFinance.totalTagihan)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[14px] pt-2 border-t border-[var(--border-hairline)]">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-[var(--label-primary)]">
                        Sisa Tagihan
                      </span>
                      <PaymentStatusBadge
                        status={liveOneTimeFinance.statusPembayaran}
                        compact
                      />
                    </div>
                    <span className="font-semibold text-[#B45309] dark:text-amber-300 tabular-nums">
                      {formatIDR(liveOneTimeFinance.sisaTagihan)}
                    </span>
                  </div>
                </div>
              </>
            )}

            {/* MODE B: BULANAN */}
            {skemaPembayaran === 'Bulanan' && (
              <div className="p-4 sm:p-5 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-medium text-[var(--label-secondary)] mb-1.5">
                      Biaya Retainer per Bulan (IDR)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={50000}
                      value={biayaPerBulan}
                      onChange={(e) =>
                        setBiayaPerBulan(Math.max(0, Number(e.target.value)))
                      }
                      className={`${inputClass} tabular-nums font-medium`}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[var(--label-secondary)] mb-1.5">
                      Tanggal Tagihan Tiap Bulan (1–31)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={31}
                      value={tanggalTagihan}
                      onChange={(e) =>
                        setTanggalTagihan(
                          Math.max(1, Math.min(31, Number(e.target.value)))
                        )
                      }
                      className={`${inputClass} tabular-nums`}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <div>
                    <label className="block text-xs font-medium text-[var(--label-secondary)] mb-1.5">
                      Kuota {activeDisciplineCfg.quotaUnitLabel} / Bulan
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={kuotaVideoBulanan}
                      onChange={(e) =>
                        setKuotaVideoBulanan(Math.max(1, Number(e.target.value)))
                      }
                      className={`${inputClass} tabular-nums`}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[var(--label-secondary)] mb-1.5">
                      Selesai Bulan Ini
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={videoSelesaiBulanIni}
                      onChange={(e) =>
                        setVideoSelesaiBulanIni(Math.max(0, Number(e.target.value)))
                      }
                      className={`${inputClass} tabular-nums`}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[var(--label-secondary)] mb-1.5">
                      Status Langganan
                    </label>
                    <select
                      value={statusLangganan}
                      onChange={(e) =>
                        setStatusLangganan(e.target.value as SubscriptionStatus)
                      }
                      className={inputClass}
                    >
                      {SUBSCRIPTION_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {!isEditing && (
                  <label className="flex items-center gap-2.5 text-[13px] text-[var(--label-primary)] cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={buatTagihanBulanPertama}
                      onChange={(e) => setBuatTagihanBulanPertama(e.target.checked)}
                      className="h-4 w-4 accent-[var(--accent-emerald)]"
                    />
                    <span>
                      Buat tagihan bulan berjalan di riwayat pembayaran
                    </span>
                  </label>
                )}

                <div className="rounded-2xl liquid-glass-subtle px-4 py-3 text-xs text-[var(--label-secondary)] leading-relaxed">
                  Riwayat tagihan bulanan, tombol <strong>+1 Video Selesai</strong>, dan
                  pencatatan bulan baru dapat dikelola langsung di halaman Detail Proyek.
                </div>
              </div>
            )}

            {/* MODE C: KONTRAK */}
            {skemaPembayaran === 'Kontrak' && (
              <div className="p-4 sm:p-5 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label
                      htmlFor="proj-contract-duration"
                      className="block text-xs font-medium text-[var(--label-secondary)] mb-1.5"
                    >
                      Durasi Kontrak (Bulan)
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        id="proj-contract-duration"
                        type="number"
                        min={1}
                        max={36}
                        value={durasiKontrakBulan}
                        onChange={(e) =>
                          setDurasiKontrakBulan(Math.max(1, Number(e.target.value)))
                        }
                        className={`${inputClass} tabular-nums`}
                      />
                      <div className="flex gap-1 shrink-0">
                        {[3, 6, 12].map((m) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => setDurasiKontrakBulan(m)}
                            className={`min-h-[40px] px-2.5 rounded-[10px] text-xs font-semibold tabular-nums transition ${
                              durasiKontrakBulan === m
                                ? 'liquid-btn-primary'
                                : 'liquid-btn-glass text-[var(--label-secondary)]'
                            }`}
                          >
                            {m}b
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[var(--label-secondary)] mb-1.5">
                      Total Nilai Kontrak (IDR)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={50000}
                      value={totalNilaiKontrak}
                      onChange={(e) =>
                        setTotalNilaiKontrak(Math.max(0, Number(e.target.value)))
                      }
                      className={`${inputClass} tabular-nums font-medium`}
                    />
                  </div>
                </div>

                {/* Daftar Termin Builder */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[var(--label-secondary)]">
                      Jadwal Termin Pembayaran ({daftarTermin.length})
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleAutoSplitTermins}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-[9px] bg-accent-soft text-xs font-semibold text-accent hover:opacity-90"
                      >
                        <span>Bagi Rata ({durasiKontrakBulan}x)</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleAddTerminRow}
                        className="min-h-[36px] inline-flex items-center gap-1 px-3 rounded-[10px] liquid-btn-glass text-xs font-semibold"
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" strokeWidth={2} />
                        <span>Termin</span>
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    {daftarTermin.map((termin, idx) => (
                      <div
                        key={termin.id}
                        className="rounded-2xl liquid-glass-subtle p-3 grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"
                      >
                        <div className="sm:col-span-5">
                          <input
                            type="text"
                            value={termin.namaTermin}
                            onChange={(e) => {
                              const val = e.target.value;
                              setDaftarTermin((prev) =>
                                prev.map((t, i) =>
                                  i === idx ? { ...t, namaTermin: val } : t
                                )
                              );
                            }}
                            placeholder="Nama termin (cth. Termin 1 / Bulan 1)"
                            className="w-full rounded-xl liquid-input px-2.5 py-1.5 text-xs"
                          />
                        </div>
                        <div className="sm:col-span-3">
                          <input
                            type="date"
                            value={termin.jatuhTempo}
                            onChange={(e) => {
                              const val = e.target.value;
                              setDaftarTermin((prev) =>
                                prev.map((t, i) =>
                                  i === idx ? { ...t, jatuhTempo: val } : t
                                )
                              );
                            }}
                            className="w-full rounded-xl liquid-input px-2.5 py-1.5 text-xs tabular-nums"
                          />
                        </div>
                        <div className="sm:col-span-3">
                          <input
                            type="number"
                            min={0}
                            step={50000}
                            value={termin.nominal}
                            onChange={(e) => {
                              const val = Math.max(0, Number(e.target.value));
                              setDaftarTermin((prev) =>
                                prev.map((t, i) =>
                                  i === idx ? { ...t, nominal: val } : t
                                )
                              );
                            }}
                            className="w-full rounded-xl liquid-input px-2.5 py-1.5 text-xs tabular-nums"
                          />
                        </div>
                        <div className="sm:col-span-1 flex justify-end">
                          <button
                            type="button"
                            onClick={() =>
                              setDaftarTermin((prev) => prev.filter((_, i) => i !== idx))
                            }
                            aria-label="Hapus termin"
                            className="p-1.5 rounded-lg text-[var(--label-tertiary)] hover:text-rose-500 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center justify-between text-xs pt-1 px-1">
                    <span className="text-[var(--label-secondary)]">
                      Akumulasi Daftar Termin:
                    </span>
                    <span
                      className={`font-semibold tabular-nums ${
                        terminSum === totalNilaiKontrak
                          ? 'text-emerald-700 dark:text-emerald-300'
                          : 'text-[#B45309] dark:text-amber-300'
                      }`}
                    >
                      {formatIDR(terminSum)}
                      {terminSum !== totalNilaiKontrak &&
                        ` (selisih ${formatIDR(totalNilaiKontrak - terminSum)})`}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>
      </form>
    </SheetModal>
  );
}

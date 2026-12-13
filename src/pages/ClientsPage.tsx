import React, { useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Camera,
  Crop,
  MessageCircle,
  Pencil,
  Plus,
  Search,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { AvatarCropModal } from '../components/ui/AvatarCropModal';
import { ClientAvatar } from '../components/ui/ClientAvatar';
import { EmptyState } from '../components/ui/EmptyState';
import { LiquidCard } from '../components/ui/LiquidCard';
import { SheetModal } from '../components/ui/SheetModal';
import { CLIENT_CATEGORIES, CLIENT_SOURCES } from '../constants/defaults';
import { useApp } from '../context/AppContext';
import type { Client, ClientCategory, ClientSource } from '../types';
import { getProjectBillingOverview } from '../utils/finance';
import {
  formatIDR,
  formatWhatsAppDisplay,
  normalizeWhatsAppNumber,
} from '../utils/format';
import {
  inspectImageDataUrl,
  readImageFileAsDataUrl,
  type LoadedImageSource,
} from '../utils/imageProcessor';
import { buildWhatsAppUrl } from '../utils/whatsapp';

export function ClientsPage() {
  const {
    clients,
    projects,
    addClient,
    updateClient,
    deleteClient,
    showToast,
  } = useApp();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<ClientCategory | 'ALL'>(
    'ALL'
  );
  const [modalOpen, setModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);

  const [nama, setNama] = useState('');
  const [kategori, setKategori] = useState<ClientCategory>('Personal');
  const [daftarVendor, setDaftarVendor] = useState<string[]>([]);
  const [vendorDraft, setVendorDraft] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [sumber, setSumber] = useState<ClientSource>('Instagram');
  const [photoUrl, setPhotoUrl] = useState<string>('');
  const [rawPhotoSource, setRawPhotoSource] = useState<LoadedImageSource | null>(null);
  const [cropSource, setCropSource] = useState<LoadedImageSource | null>(null);
  const [cropModalOpen, setCropModalOpen] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  const openCreate = () => {
    setEditingClient(null);
    setNama('');
    setKategori('Personal');
    setDaftarVendor([]);
    setVendorDraft('');
    setWhatsapp('');
    setSumber('Instagram');
    setPhotoUrl('');
    setRawPhotoSource(null);
    setCropSource(null);
    setCropModalOpen(false);
    setModalOpen(true);
  };

  const openEdit = (client: Client) => {
    setEditingClient(client);
    setNama(client.nama);
    setKategori(client.kategori);
    const seedVendors =
      client.daftarVendor && client.daftarVendor.length > 0
        ? client.daftarVendor
        : client.namaTravel
          ? [client.namaTravel]
          : [];
    setDaftarVendor(seedVendors);
    setVendorDraft('');
    setWhatsapp(client.whatsapp);
    setSumber(client.sumber);
    setPhotoUrl(client.photoUrl || '');
    setRawPhotoSource(null);
    setCropSource(null);
    setCropModalOpen(false);
    setModalOpen(true);
  };

  const addVendorTag = () => {
    const cleaned = vendorDraft.trim();
    if (!cleaned) return;
    setDaftarVendor((prev) =>
      prev.some((v) => v.toLowerCase() === cleaned.toLowerCase())
        ? prev
        : [...prev, cleaned]
    );
    setVendorDraft('');
  };

  const removeVendorTag = (vendor: string) => {
    setDaftarVendor((prev) => prev.filter((v) => v !== vendor));
  };

  const handlePhotoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingPhoto(true);
    try {
      const loaded = await readImageFileAsDataUrl(file);
      setCropSource(loaded);
      setCropModalOpen(true);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Gagal membaca file foto profil.',
        'error'
      );
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleOpenAdjustCurrentPhoto = async () => {
    if (rawPhotoSource) {
      setCropSource(rawPhotoSource);
      setCropModalOpen(true);
      return;
    }
    if (!photoUrl) return;
    setUploadingPhoto(true);
    try {
      const inspected = await inspectImageDataUrl(photoUrl);
      setCropSource(inspected);
      setCropModalOpen(true);
    } catch {
      showToast('Foto saat ini tidak dapat dibuka untuk penyesuaian.', 'error');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleApplyCroppedPhoto = (croppedDataUrl: string) => {
    if (cropSource) {
      setRawPhotoSource(cropSource);
    }
    setPhotoUrl(croppedDataUrl);
    setCropModalOpen(false);
    showToast('Foto profil disesuaikan dan siap disimpan.', 'success');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nama.trim() || !whatsapp.trim()) {
      showToast('Nama dan nomor WhatsApp wajib diisi.', 'error');
      return;
    }
    const pendingVendor = vendorDraft.trim();
    const finalVendors =
      pendingVendor &&
      !daftarVendor.some((v) => v.toLowerCase() === pendingVendor.toLowerCase())
        ? [...daftarVendor, pendingVendor]
        : daftarVendor;

    const payload = {
      nama: nama.trim(),
      kategori,
      daftarVendor: finalVendors,
      namaTravel: finalVendors[0] || '',
      whatsapp: normalizeWhatsAppNumber(whatsapp),
      sumber,
      photoUrl: photoUrl || undefined,
    };

    if (editingClient) {
      updateClient(editingClient.id, payload);
      showToast('Data klien diperbarui.', 'success');
    } else {
      addClient(payload);
      showToast('Klien baru ditambahkan.', 'success');
    }
    setModalOpen(false);
  };

  const enrichedClients = useMemo(() => {
    const q = search.trim().toLowerCase();
    return clients
      .map((client) => {
        const clientProjects = projects.filter((p) => p.clientId === client.id);
        const totalValue = clientProjects.reduce((sum, p) => {
          if (p.skemaPembayaran === 'Bulanan' && p.retainer) {
            const historySum = p.retainer.riwayatTagihan.reduce(
              (s, r) => s + r.nominal,
              0
            );
            return sum + (historySum > 0 ? historySum : p.retainer.biayaPerBulan);
          }
          return sum + getProjectBillingOverview(p).primaryAmount;
        }, 0);
        // Merge saved vendor tags + distinct vendors used across this client's projects
        const vendorMap = new Map<string, string>();
        for (const v of client.daftarVendor ?? []) {
          const clean = v.trim();
          if (clean) vendorMap.set(clean.toLowerCase(), clean);
        }
        if (client.namaTravel?.trim()) {
          vendorMap.set(client.namaTravel.trim().toLowerCase(), client.namaTravel.trim());
        }
        for (const p of clientProjects) {
          if (p.namaVendor?.trim()) {
            vendorMap.set(p.namaVendor.trim().toLowerCase(), p.namaVendor.trim());
          }
        }
        const allVendors = Array.from(vendorMap.values());

        return {
          ...client,
          allVendors,
          orderCount: clientProjects.length,
          totalValue,
        };
      })
      .filter((c) => {
        if (categoryFilter !== 'ALL' && c.kategori !== categoryFilter) {
          return false;
        }
        if (!q) return true;
        return (
          c.nama.toLowerCase().includes(q) ||
          (c.namaTravel?.toLowerCase().includes(q) ?? false) ||
          c.allVendors.some((v) => v.toLowerCase().includes(q)) ||
          c.whatsapp.includes(q) ||
          c.id.toLowerCase().includes(q)
        );
      });
  }, [clients, projects, search, categoryFilter]);

  const inputClass =
    'w-full rounded-xl liquid-input px-3.5 py-2.5 text-[16px] sm:text-[14px] placeholder:text-[var(--label-tertiary)]';

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-5 sm:space-y-6"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-[13px] font-medium text-[var(--label-secondary)] tabular-nums">
            {clients.length} klien terdaftar
          </p>
          <h1 className="text-[26px] sm:text-[36px] font-semibold tracking-tight text-[var(--label-primary)] leading-tight mt-0.5">
            Klien
          </h1>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="w-full sm:w-auto min-h-[44px] sm:min-h-[40px] inline-flex items-center justify-center gap-2 px-4 rounded-[10px] liquid-btn-primary text-[13px] font-semibold"
        >
          <Plus className="w-4 h-4" aria-hidden="true" strokeWidth={2.2} />
          <span>Tambah Klien</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="liquid-glass rounded-2xl p-3 sm:p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search
            aria-hidden="true"
            className="w-4 h-4 text-[var(--label-tertiary)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            strokeWidth={1.75}
          />
          <input
            type="search"
            aria-label="Cari klien"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama klien, brand/perusahaan, atau nomor WA..."
            className="w-full min-h-[42px] rounded-[10px] liquid-input pl-10 pr-4 py-2 text-[16px] sm:text-[13px]"
          />
        </div>
        <select
          aria-label="Filter kategori klien"
          value={categoryFilter}
          onChange={(e) =>
            setCategoryFilter(e.target.value as ClientCategory | 'ALL')
          }
          className="min-h-[42px] sm:min-h-[38px] rounded-[10px] liquid-btn-glass px-3.5 text-xs font-medium text-[var(--label-primary)]"
        >
          <option value="ALL">Semua Kategori</option>
          {CLIENT_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      {enrichedClients.length === 0 ? (
        <EmptyState
          icon={<Users className="w-5 h-5" aria-hidden="true" strokeWidth={1.75} />}
          title={
            clients.length === 0
              ? 'Belum ada klien tersimpan'
              : 'Tidak ada klien yang cocok'
          }
          description="Tambahkan kontak klien personal, brand/UMKM, kreator, atau perusahaan untuk mempermudah pengelolaan proyek."
          action={
            clients.length === 0 ? (
              <button
                type="button"
                onClick={openCreate}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-5 rounded-[10px] liquid-btn-primary text-xs font-semibold"
              >
                <Plus className="w-4 h-4" aria-hidden="true" strokeWidth={2.2} />
                <span>Tambah Klien Pertama</span>
              </button>
            ) : undefined
          }
        />
      ) : (
        <>
          {/* MOBILE TOUCH CARD LIST */}
          <div className="md:hidden space-y-3">
            {enrichedClients.map((client) => (
              <LiquidCard key={client.id} className="rounded-2xl p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <ClientAvatar
                      name={client.nama}
                      seed={client.id}
                      photoUrl={client.photoUrl}
                      size="md"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-[15px] font-semibold text-[var(--label-primary)] leading-snug break-words">
                        {client.nama}
                      </div>
                      {client.allVendors.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1">
                          {client.allVendors.slice(0, 3).map((vendor) => (
                            <span
                              key={vendor}
                              className="inline-flex items-center px-2 py-0.5 rounded-full bg-accent-soft text-accent text-xs font-medium"
                            >
                              {vendor}
                            </span>
                          ))}
                          {client.allVendors.length > 3 && (
                            <span className="text-xs text-[var(--label-tertiary)] font-medium self-center">
                              +{client.allVendors.length - 3} lainnya
                            </span>
                          )}
                        </div>
                      )}
                      <div className="text-xs text-[var(--label-tertiary)] mt-1 tabular-nums leading-relaxed break-words">
                        {client.kategori} · {formatWhatsAppDisplay(client.whatsapp)}
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-[14px] font-bold text-accent tabular-nums">
                      {formatIDR(client.totalValue)}
                    </div>
                    <div className="text-xs text-[var(--label-tertiary)] tabular-nums">
                      {client.orderCount} proyek
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2.5 border-t border-[var(--border-hairline)]">
                  <a
                    href={buildWhatsAppUrl(
                      client.whatsapp,
                      `Halo Kak/Bapak/Ibu ${client.nama}, `
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-[10px] bg-accent-soft text-xs font-semibold text-accent"
                  >
                    <MessageCircle className="w-4 h-4" aria-hidden="true" strokeWidth={1.75} />
                    <span>WhatsApp</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => openEdit(client)}
                    className="min-h-[44px] px-4 rounded-[10px] liquid-btn-glass text-xs font-semibold"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteClient(client.id)}
                    aria-label={`Hapus ${client.nama}`}
                    className="h-11 w-11 rounded-[10px] liquid-btn-glass flex items-center justify-center text-[var(--label-secondary)] hover:text-rose-600 dark:hover:text-rose-400"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" strokeWidth={1.75} />
                  </button>
                </div>
              </LiquidCard>
            ))}
          </div>

          {/* DESKTOP TABLE */}
          <div className="hidden md:block liquid-glass rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[740px]">
                <thead>
                  <tr className="border-b border-[var(--border-hairline)] bg-[var(--surface-secondary)] text-xs font-semibold text-[var(--label-secondary)]">
                    <th className="py-3.5 pl-5 pr-3">Nama & Brand / Instansi</th>
                    <th className="py-3.5 px-3">Kategori & Asal</th>
                    <th className="py-3.5 px-3">WhatsApp</th>
                    <th className="py-3.5 px-3 text-right">Proyek</th>
                    <th className="py-3.5 px-3 text-right">Total Nilai</th>
                    <th className="py-3.5 pl-3 pr-5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-hairline)]">
                  {enrichedClients.map((client) => (
                    <tr
                      key={client.id}
                      className="hover:bg-white/45 dark:hover:bg-white/[0.05] transition-colors"
                    >
                      <td className="py-3.5 pl-5 pr-3">
                        <div className="flex items-center gap-3">
                          <ClientAvatar
                            name={client.nama}
                            seed={client.id}
                            photoUrl={client.photoUrl}
                            size="md"
                          />
                          <div className="min-w-0">
                            <div className="text-xs text-[var(--label-tertiary)] tabular-nums">
                              {client.id}
                            </div>
                            <div className="text-[14px] font-semibold text-[var(--label-primary)] truncate">
                              {client.nama}
                            </div>
                            {client.allVendors.length > 0 && (
                              <div className="flex flex-wrap gap-1 mt-1">
                                {client.allVendors.slice(0, 3).map((vendor) => (
                                  <span
                                    key={vendor}
                                    className="inline-flex items-center px-2 py-0.5 rounded-full bg-accent-soft text-accent text-xs font-medium"
                                  >
                                    {vendor}
                                  </span>
                                ))}
                                {client.allVendors.length > 3 && (
                                  <span className="text-xs text-[var(--label-tertiary)] self-center">
                                    +{client.allVendors.length - 3}
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-3">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full liquid-glass-subtle text-xs font-medium text-[var(--label-primary)]">
                          {client.kategori}
                        </span>
                        <div className="text-xs text-[var(--label-tertiary)] mt-1">
                          Asal: {client.sumber}
                        </div>
                      </td>

                      <td className="py-3.5 px-3 text-[13px] text-[var(--label-primary)] tabular-nums">
                        {formatWhatsAppDisplay(client.whatsapp)}
                      </td>

                      <td className="py-3.5 px-3 text-right text-[13px] font-semibold text-[var(--label-primary)] tabular-nums">
                        {client.orderCount}
                      </td>

                      <td className="py-3.5 px-3 text-right text-[13px] font-semibold text-accent tabular-nums">
                        {formatIDR(client.totalValue)}
                      </td>

                      <td className="py-3.5 pl-3 pr-5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <a
                            href={buildWhatsAppUrl(
                              client.whatsapp,
                              `Halo Kak/Bapak/Ibu ${client.nama}, `
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Chat WhatsApp"
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-[9px] bg-accent-soft hover:opacity-85 text-xs font-semibold text-accent transition"
                          >
                            <MessageCircle className="w-3.5 h-3.5" strokeWidth={1.75} />
                            <span>WA</span>
                          </a>
                          <button
                            type="button"
                            onClick={() => openEdit(client)}
                            aria-label={`Edit ${client.nama}`}
                            className="h-9 w-9 rounded-[9px] liquid-btn-glass inline-flex items-center justify-center text-[var(--label-secondary)] hover:text-[var(--label-primary)]"
                          >
                            <Pencil className="w-3.5 h-3.5" strokeWidth={1.75} />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteClient(client.id)}
                            aria-label={`Hapus ${client.nama}`}
                            className="h-9 w-9 rounded-[9px] liquid-btn-glass inline-flex items-center justify-center text-[var(--label-secondary)] hover:text-rose-600 dark:hover:text-rose-400"
                          >
                            <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Client Add/Edit Modal */}
      <SheetModal
        open={modalOpen}
        onClose={() => {
          if (!cropModalOpen) setModalOpen(false);
        }}
        variant="modal"
        maxWidthClass="max-w-lg"
        title={editingClient ? `Edit ${editingClient.nama}` : 'Tambah Klien Baru'}
        subtitle="Simpan kontak klien personal, brand, kreator, travel, atau perusahaan."
        footer={
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="min-h-[42px] px-4 rounded-[10px] liquid-btn-glass text-[13px] font-medium"
            >
              Batal
            </button>
            <button
              type="submit"
              form="client-form"
              className="min-h-[42px] px-5 rounded-[10px] liquid-btn-primary text-[13px] font-semibold"
            >
              Simpan
            </button>
          </div>
        }
      >
        <form id="client-form" onSubmit={handleSubmit} className="space-y-4">
          {/* Client Profile Photo Uploader */}
          <div className="rounded-2xl bg-[var(--surface-secondary)] border border-[var(--border-hairline)] p-4 flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="flex items-center gap-3.5 min-w-0 flex-1">
              <ClientAvatar
                name={nama || editingClient?.nama || 'Klien'}
                seed={editingClient?.id || nama || 'new-client'}
                photoUrl={photoUrl || undefined}
                size="xl"
              />
              <div className="min-w-0">
                <div className="text-[14px] font-semibold text-[var(--label-primary)]">
                  Foto Profil Klien
                </div>
                <p className="text-xs text-[var(--label-secondary)] mt-0.5 leading-relaxed">
                  Pilih JPG, PNG, atau WebP lalu geser & zoom untuk crop sebelum diterapkan.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <input
                ref={photoInputRef}
                type="file"
                accept="image/*"
                onChange={handlePhotoFileChange}
                className="sr-only"
                aria-label="Unggah foto profil klien"
              />
              <button
                type="button"
                disabled={uploadingPhoto}
                onClick={() => photoInputRef.current?.click()}
                className="min-h-[44px] sm:min-h-[40px] inline-flex items-center gap-1.5 px-3.5 rounded-[10px] liquid-btn-glass text-xs font-semibold text-[var(--label-primary)]"
              >
                <Camera className="w-3.5 h-3.5 text-accent" aria-hidden="true" strokeWidth={1.9} />
                <span>
                  {uploadingPhoto
                    ? 'Memuat...'
                    : photoUrl
                      ? 'Ganti Foto'
                      : 'Pilih Foto'}
                </span>
              </button>
              {photoUrl && (
                <button
                  type="button"
                  disabled={uploadingPhoto}
                  onClick={handleOpenAdjustCurrentPhoto}
                  className="min-h-[44px] sm:min-h-[40px] inline-flex items-center gap-1.5 px-3 rounded-[10px] liquid-btn-glass text-xs font-semibold text-[var(--label-secondary)] hover:text-[var(--label-primary)]"
                >
                  <Crop className="w-3.5 h-3.5" aria-hidden="true" strokeWidth={1.9} />
                  <span>Atur Crop</span>
                </button>
              )}
              {photoUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setPhotoUrl('');
                    setRawPhotoSource(null);
                  }}
                  aria-label="Hapus foto profil klien"
                  title="Hapus foto"
                  className="h-11 w-11 sm:h-10 sm:w-10 rounded-[10px] liquid-btn-glass inline-flex items-center justify-center text-[var(--label-secondary)] hover:text-rose-600 dark:hover:text-rose-400"
                >
                  <X className="w-4 h-4" aria-hidden="true" strokeWidth={2} />
                </button>
              )}
            </div>
          </div>

          <div>
            <label
              htmlFor="client-name"
              className="block text-xs font-medium text-[var(--label-secondary)] mb-1.5"
            >
              Nama Klien / PIC *
            </label>
            <input
              id="client-name"
              type="text"
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              placeholder="cth. Budi Santoso"
              className={inputClass}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="client-category"
                className="block text-xs font-medium text-[var(--label-secondary)] mb-1.5"
              >
                Kategori Klien
              </label>
              <select
                id="client-category"
                value={kategori}
                onChange={(e) => setKategori(e.target.value as ClientCategory)}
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
              <label
                htmlFor="client-source"
                className="block text-xs font-medium text-[var(--label-secondary)] mb-1.5"
              >
                Asal Klien
              </label>
              <select
                id="client-source"
                value={sumber}
                onChange={(e) => setSumber(e.target.value as ClientSource)}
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

          <div className="space-y-2">
            <label
              htmlFor="client-vendor-input"
              className="block text-xs font-medium text-[var(--label-secondary)]"
            >
              Daftar Travel / Vendor Rekanan (Opsional)
            </label>
            <div className="flex items-center gap-2">
              <input
                id="client-vendor-input"
                type="text"
                value={vendorDraft}
                onChange={(e) => setVendorDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addVendorTag();
                  }
                }}
                placeholder="cth. Makkah Dreams, Safar Tour, Al-Haramain..."
                className={inputClass}
              />
              <button
                type="button"
                onClick={addVendorTag}
                className="min-h-[44px] sm:min-h-[42px] px-3.5 rounded-[10px] liquid-btn-glass text-xs font-semibold shrink-0"
              >
                Tambah
              </button>
            </div>
            {daftarVendor.length > 0 ? (
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {daftarVendor.map((vendor) => (
                  <span
                    key={vendor}
                    className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-full bg-accent-soft text-accent text-xs font-semibold"
                  >
                    <span>{vendor}</span>
                    <button
                      type="button"
                      onClick={() => removeVendorTag(vendor)}
                      aria-label={`Hapus travel ${vendor}`}
                      className="h-6 w-6 rounded-full hover:bg-black/10 dark:hover:bg-white/15 inline-flex items-center justify-center"
                    >
                      <X className="w-3 h-3" aria-hidden="true" strokeWidth={2.3} />
                    </button>
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[var(--label-tertiary)]">
                Kosongkan jika belum ada. Travel atau vendor baru dari proyek ikut tercatat di profil klien.
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="client-whatsapp"
              className="block text-xs font-medium text-[var(--label-secondary)] mb-1.5"
            >
              Nomor WhatsApp (628xxx) *
            </label>
            <input
              id="client-whatsapp"
              type="tel"
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              placeholder="6281234567890"
              className={`${inputClass} tabular-nums`}
              required
            />
          </div>
        </form>
      </SheetModal>

      {/* Interactive Circular Avatar Cropper Modal */}
      <AvatarCropModal
        open={cropModalOpen}
        source={cropSource}
        onClose={() => setCropModalOpen(false)}
        onApply={handleApplyCroppedPhoto}
        onPickAnother={() => photoInputRef.current?.click()}
      />
    </motion.div>
  );
}

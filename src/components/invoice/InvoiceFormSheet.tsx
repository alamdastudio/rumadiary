import React, { useEffect, useState } from 'react';
import { FileText, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { InvoiceLineItem, InvoiceRecord, InvoiceStatus } from '../../types';
import { formatIDR, getTodayISO } from '../../utils/format';
import { calculateInvoiceTotals } from '../../utils/invoiceShare';
import { SheetModal } from '../ui/SheetModal';

interface InvoiceFormSheetProps {
  open: boolean;
  onClose: () => void;
  initialInvoice?: InvoiceRecord | null;
  onSaved?: (invoice: InvoiceRecord, openDraftModal: boolean) => void;
}

function addDaysISO(baseIso: string, days: number): string {
  const date = new Date(`${baseIso}T00:00:00`);
  date.setDate(date.getDate() + days);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function makeEmptyItem(): InvoiceLineItem {
  return {
    id: `ITEM-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    deskripsi: '',
    subdeskripsi: '',
    qty: 1,
    hargaSatuan: 0,
  };
}

export function InvoiceFormSheet({
  open,
  onClose,
  initialInvoice,
  onSaved,
}: InvoiceFormSheetProps) {
  const {
    clients,
    settings,
    addClient,
    addInvoice,
    updateInvoice,
    showToast,
  } = useApp();

  const isEditing = Boolean(initialInvoice);
  const isEditingAutoSynced = Boolean(
    initialInvoice?.autoSynced && initialInvoice?.status !== 'Lunas'
  );

  const [selectedClientId, setSelectedClientId] = useState('');
  const [saveNewClient, setSaveNewClient] = useState(true);
  const [klienNama, setKlienNama] = useState('');
  const [klienBrand, setKlienBrand] = useState('');
  const [klienWhatsapp, setKlienWhatsapp] = useState('');
  const [judul, setJudul] = useState('');
  const [tanggalTerbit, setTanggalTerbit] = useState(getTodayISO());
  const [jatuhTempo, setJatuhTempo] = useState(addDaysISO(getTodayISO(), 7));
  const [items, setItems] = useState<InvoiceLineItem[]>([makeEmptyItem()]);
  const [diskon, setDiskon] = useState(0);
  const [catatan, setCatatan] = useState('');
  const [status, setStatus] = useState<InvoiceStatus>('Belum Bayar');

  useEffect(() => {
    if (!open) return;
    if (initialInvoice) {
      setSelectedClientId(initialInvoice.clientId || '');
      setSaveNewClient(false);
      setKlienNama(initialInvoice.klienNama);
      setKlienBrand(initialInvoice.klienBrand || '');
      setKlienWhatsapp(initialInvoice.klienWhatsapp);
      setJudul(initialInvoice.judul);
      setTanggalTerbit(initialInvoice.tanggalTerbit);
      setJatuhTempo(initialInvoice.jatuhTempo);
      setItems(
        initialInvoice.items.length > 0
          ? initialInvoice.items.map((it) => ({ ...it }))
          : [makeEmptyItem()]
      );
      setDiskon(initialInvoice.diskon || 0);
      setCatatan(initialInvoice.catatan || '');
      setStatus(initialInvoice.status);
    } else {
      const today = getTodayISO();
      setSelectedClientId('');
      setSaveNewClient(true);
      setKlienNama('');
      setKlienBrand('');
      setKlienWhatsapp('');
      setJudul('');
      setTanggalTerbit(today);
      setJatuhTempo(addDaysISO(today, 7));
      setItems([makeEmptyItem()]);
      setDiskon(0);
      setCatatan('');
      setStatus('Belum Bayar');
    }
  }, [open, initialInvoice]);

  const handleSelectExistingClient = (clientId: string) => {
    setSelectedClientId(clientId);
    if (!clientId) return;
    const found = clients.find((c) => c.id === clientId);
    if (found) {
      setKlienNama(found.nama);
      setKlienBrand(found.namaTravel || '');
      setKlienWhatsapp(found.whatsapp);
      setSaveNewClient(false);
    }
  };

  const handleAddPackageAsItem = (pkgId: string) => {
    const pkg = settings.packages.find((p) => p.id === pkgId);
    if (!pkg) return;
    const newItem: InvoiceLineItem = {
      id: `ITEM-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      deskripsi: pkg.nama,
      subdeskripsi: `${pkg.deskripsiRasioDurasi} · Revisi ${pkg.kuotaRevisi}x`,
      qty: 1,
      hargaSatuan: pkg.harga,
    };
    setItems((prev) => {
      if (prev.length === 1 && !prev[0].deskripsi.trim() && prev[0].hargaSatuan === 0) {
        return [newItem];
      }
      return [...prev, newItem];
    });
    if (!judul.trim()) {
      setJudul(pkg.nama);
    }
  };

  const updateLineItem = (
    itemId: string,
    patch: Partial<Omit<InvoiceLineItem, 'id'>>
  ) => {
    setItems((prev) =>
      prev.map((item) => (item.id === itemId ? { ...item, ...patch } : item))
    );
  };

  const removeLineItem = (itemId: string) => {
    setItems((prev) => (prev.length > 1 ? prev.filter((i) => i.id !== itemId) : prev));
  };

  const { subtotal, total } = calculateInvoiceTotals(items, diskon);

  const saveInvoice = (openDraftAfter: boolean) => {
    if (!klienNama.trim()) {
      showToast('Nama klien wajib diisi.', 'error');
      return;
    }
    if (!judul.trim()) {
      showToast('Judul / perihal tagihan wajib diisi.', 'error');
      return;
    }
    const cleanedItems = items
      .filter((i) => i.deskripsi.trim())
      .map((i) => ({
        ...i,
        deskripsi: i.deskripsi.trim(),
        subdeskripsi: i.subdeskripsi?.trim() || undefined,
        qty: Math.max(1, Math.round(i.qty || 1)),
        hargaSatuan: Math.max(0, Math.round(i.hargaSatuan || 0)),
      }));

    if (cleanedItems.length === 0) {
      showToast('Minimal masukkan 1 rincian item layanan.', 'error');
      return;
    }

    let resolvedClientId = selectedClientId || undefined;
    if (!isEditing && !resolvedClientId && saveNewClient && klienWhatsapp.trim()) {
      const createdClient = addClient({
        nama: klienNama.trim(),
        kategori: klienBrand.trim() ? 'Brand / UMKM' : 'Personal',
        namaTravel: klienBrand.trim() || undefined,
        whatsapp: klienWhatsapp.trim(),
        sumber: 'Rekomendasi',
      });
      resolvedClientId = createdClient.id;
    }

    if (isEditing && initialInvoice) {
      const patch: Partial<Omit<InvoiceRecord, 'id'>> = isEditingAutoSynced
        ? {
            tanggalTerbit,
            jatuhTempo,
            catatan: catatan.trim() || undefined,
          }
        : {
            clientId: resolvedClientId,
            klienNama: klienNama.trim(),
            klienBrand: klienBrand.trim() || undefined,
            klienWhatsapp: klienWhatsapp.trim(),
            judul: judul.trim(),
            tanggalTerbit,
            jatuhTempo,
            items: cleanedItems,
            diskon: Math.max(0, Math.round(diskon || 0)),
            catatan: catatan.trim() || undefined,
            status,
            tanggalLunas:
              status === 'Lunas'
                ? initialInvoice.tanggalLunas || getTodayISO()
                : undefined,
          };
      updateInvoice(initialInvoice.id, patch);
      onSaved?.({ ...initialInvoice, ...patch }, openDraftAfter);
    } else {
      const created = addInvoice({
        autoSynced: false,
        clientId: resolvedClientId,
        klienNama: klienNama.trim(),
        klienBrand: klienBrand.trim() || undefined,
        klienWhatsapp: klienWhatsapp.trim(),
        judul: judul.trim(),
        tanggalTerbit,
        jatuhTempo,
        items: cleanedItems,
        diskon: Math.max(0, Math.round(diskon || 0)),
        catatan: catatan.trim() || undefined,
        status,
        tanggalLunas: status === 'Lunas' ? getTodayISO() : undefined,
      });
      onSaved?.(created, openDraftAfter);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    saveInvoice(false);
  };

  return (
    <SheetModal
      open={open}
      onClose={onClose}
      variant="modal"
      maxWidthClass="max-w-2xl"
      title={
        isEditing ? `Edit Invoice ${initialInvoice?.id}` : 'Buat Invoice Manual'
      }
      subtitle={
        isEditingAutoSynced
          ? 'Atur tanggal terbit, jatuh tempo, dan catatan invoice.'
          : 'Buat tagihan tambahan di luar daftar proyek.'
      }
      footer={
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-[var(--label-secondary)] font-medium">
              Total Tagihan
            </span>
            <span className="text-[19px] font-bold text-accent tabular-nums shrink-0">
              {formatIDR(total)}
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] px-4 rounded-[10px] liquid-btn-glass text-xs font-medium"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={() => saveInvoice(false)}
              className="min-h-[42px] px-4 rounded-[10px] liquid-btn-glass text-xs font-semibold text-[var(--label-primary)]"
            >
              Simpan
            </button>
            <button
              type="button"
              onClick={() => saveInvoice(true)}
              className="min-h-[42px] inline-flex items-center gap-1.5 px-5 rounded-[10px] liquid-btn-primary text-xs font-semibold"
            >
              <FileText className="w-3.5 h-3.5" aria-hidden="true" strokeWidth={2} />
              <span>Simpan & PDF / Draft</span>
            </button>
          </div>
        </div>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {isEditingAutoSynced ? (
          <>
            <div className="rounded-2xl liquid-glass-subtle p-4 space-y-2 text-xs">
              <div className="font-semibold text-[var(--label-primary)]">
                {klienNama}
                {klienBrand ? ` · ${klienBrand}` : ''}
              </div>
              <div className="text-[var(--label-secondary)]">{judul}</div>
              <div className="text-xs text-[var(--label-tertiary)]">
                Untuk mengubah harga atau diskon proyek, edit di halaman Detail Proyek.
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="inv-edit-issue-date"
                  className="block text-xs font-medium text-[var(--label-secondary)] mb-1"
                >
                  Tanggal Terbit
                </label>
                <input
                  id="inv-edit-issue-date"
                  type="date"
                  value={tanggalTerbit}
                  onChange={(e) => setTanggalTerbit(e.target.value)}
                  className="w-full rounded-xl liquid-input px-3 py-2.5 text-[16px] sm:text-[13px] tabular-nums"
                />
              </div>

              <div>
                <label
                  htmlFor="inv-edit-due-date"
                  className="block text-xs font-medium text-[var(--label-secondary)] mb-1"
                >
                  Jatuh Tempo
                </label>
                <input
                  id="inv-edit-due-date"
                  type="date"
                  value={jatuhTempo}
                  onChange={(e) => setJatuhTempo(e.target.value)}
                  className="w-full rounded-xl liquid-input px-3 py-2.5 text-[16px] sm:text-[13px] tabular-nums"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="inv-edit-notes"
                className="block text-xs font-medium text-[var(--label-secondary)] mb-1"
              >
                Catatan Tambahan di Invoice PDF (Opsional)
              </label>
              <textarea
                id="inv-edit-notes"
                rows={3}
                value={catatan}
                onChange={(e) => setCatatan(e.target.value)}
                placeholder="cth. File master resolusi penuh dikirim segera setelah pelunasan."
                className="w-full rounded-xl liquid-input px-3.5 py-2.5 text-[16px] sm:text-[13px]"
              />
            </div>
          </>
        ) : (
          <>
            {/* Data Klien */}
            <section className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-[0.05em] text-[var(--label-secondary)]">
                  Informasi Klien
                </h3>
                {clients.length > 0 && (
                  <select
                    value={selectedClientId}
                    onChange={(e) => handleSelectExistingClient(e.target.value)}
                    aria-label="Pilih dari daftar klien"
                    className="min-h-[38px] rounded-[10px] liquid-btn-glass px-3 py-1 text-xs font-medium max-w-[210px]"
                  >
                    <option value="">Pilih dari Klien...</option>
                    {clients.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nama} {c.namaTravel ? `(${c.namaTravel})` : ''}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[var(--label-secondary)] mb-1">
                    Nama Klien *
                  </label>
                  <input
                    type="text"
                    required
                    value={klienNama}
                    onChange={(e) => {
                      setKlienNama(e.target.value);
                      if (selectedClientId) setSelectedClientId('');
                    }}
                    placeholder="cth. Budi Santoso"
                    className="w-full rounded-xl liquid-input px-3.5 py-2.5 text-[16px] sm:text-[14px]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[var(--label-secondary)] mb-1">
                    No. WhatsApp Klien
                  </label>
                  <input
                    type="tel"
                    value={klienWhatsapp}
                    onChange={(e) => setKlienWhatsapp(e.target.value)}
                    placeholder="0812xxxxxxxx"
                    className="w-full rounded-xl liquid-input px-3.5 py-2.5 text-[16px] sm:text-[14px] tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--label-secondary)] mb-1">
                  Nama Brand / Instansi (Opsional)
                </label>
                <input
                  type="text"
                  value={klienBrand}
                  onChange={(e) => setKlienBrand(e.target.value)}
                  placeholder="cth. Nama Brand / Usaha"
                  className="w-full rounded-xl liquid-input px-3.5 py-2.5 text-[16px] sm:text-[14px]"
                />
              </div>

              {!isEditing && !selectedClientId && klienWhatsapp.trim() && (
                <label className="inline-flex items-center gap-2 text-xs text-[var(--label-secondary)] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={saveNewClient}
                    onChange={(e) => setSaveNewClient(e.target.checked)}
                    className="rounded accent-[var(--accent-emerald)]"
                  />
                  <span>Simpan ke daftar Klien</span>
                </label>
              )}
            </section>

            {/* Perihal & Tanggal */}
            <section className="space-y-3 pt-1">
              <h3 className="text-xs font-semibold uppercase tracking-[0.05em] text-[var(--label-secondary)]">
                Detail Invoice
              </h3>

              <div>
                <label className="block text-xs font-medium text-[var(--label-secondary)] mb-1">
                  Judul / Perihal Tagihan *
                </label>
                <input
                  type="text"
                  required
                  value={judul}
                  onChange={(e) => setJudul(e.target.value)}
                  placeholder="cth. Jasa Foto & Desain Grafis"
                  className="w-full rounded-xl liquid-input px-3.5 py-2.5 text-[16px] sm:text-[14px]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[var(--label-secondary)] mb-1">
                    Tanggal Terbit
                  </label>
                  <input
                    type="date"
                    value={tanggalTerbit}
                    onChange={(e) => setTanggalTerbit(e.target.value)}
                    className="w-full rounded-xl liquid-input px-3 py-2.5 text-[16px] sm:text-[13px] tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[var(--label-secondary)] mb-1">
                    Jatuh Tempo
                  </label>
                  <input
                    type="date"
                    value={jatuhTempo}
                    onChange={(e) => setJatuhTempo(e.target.value)}
                    className="w-full rounded-xl liquid-input px-3 py-2.5 text-[16px] sm:text-[13px] tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[var(--label-secondary)] mb-1">
                    Status
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as InvoiceStatus)}
                    className="w-full rounded-xl liquid-input px-3 py-2.5 text-[16px] sm:text-[13px] cursor-pointer"
                  >
                    <option value="Belum Bayar">Belum Bayar</option>
                    <option value="Lunas">Lunas</option>
                  </select>
                </div>
              </div>
            </section>

            {/* Rincian Item Layanan */}
            <section className="space-y-3 pt-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-[0.05em] text-[var(--label-secondary)]">
                  Rincian Layanan & Harga
                </h3>

                {settings.packages.length > 0 && (
                  <select
                    value=""
                    onChange={(e) => {
                      if (e.target.value) handleAddPackageAsItem(e.target.value);
                    }}
                    aria-label="Tambah dari daftar paket"
                    className="rounded-full liquid-btn-glass px-3 py-1 text-xs font-medium cursor-pointer max-w-[220px]"
                  >
                    <option value="">+ Tambah dari Paket...</option>
                    {settings.packages.map((pkg) => (
                      <option key={pkg.id} value={pkg.id}>
                        {pkg.nama} ({formatIDR(pkg.harga)})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="space-y-2.5">
                {items.map((item, idx) => (
                  <div
                    key={item.id}
                    className="rounded-2xl liquid-glass-subtle p-3.5 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[var(--label-tertiary)] tabular-nums">
                        Item #{idx + 1}
                      </span>
                      {items.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeLineItem(item.id)}
                          aria-label={`Hapus item ${idx + 1}`}
                          className="h-11 w-11 sm:h-9 sm:w-9 rounded-[10px] inline-flex items-center justify-center text-[var(--label-tertiary)] hover:text-rose-500"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" strokeWidth={1.75} />
                        </button>
                      )}
                    </div>

                    <input
                      type="text"
                      aria-label={`Nama layanan item ${idx + 1}`}
                      value={item.deskripsi}
                      onChange={(e) =>
                        updateLineItem(item.id, { deskripsi: e.target.value })
                      }
                      placeholder="Nama layanan (cth. Video Editing Reels / Foto Produk / Desain Feed)"
                      className="w-full rounded-xl liquid-input px-3 py-2 text-[16px] sm:text-[13px]"
                    />

                    <input
                      type="text"
                      aria-label={`Keterangan tambahan item ${idx + 1}`}
                      value={item.subdeskripsi || ''}
                      onChange={(e) =>
                        updateLineItem(item.id, { subdeskripsi: e.target.value })
                      }
                      placeholder="Keterangan tambahan (opsional)"
                      className="w-full rounded-xl liquid-input px-3 py-2 text-[16px] sm:text-[12px]"
                    />

                    <div className="grid grid-cols-12 gap-2 items-center">
                      <div className="col-span-4 sm:col-span-3">
                        <label
                          htmlFor={`inv-item-qty-${item.id}`}
                          className="block text-xs font-medium text-[var(--label-tertiary)] mb-1"
                        >
                          Qty
                        </label>
                        <input
                          id={`inv-item-qty-${item.id}`}
                          type="number"
                          min={1}
                          value={item.qty}
                          onChange={(e) =>
                            updateLineItem(item.id, {
                              qty: Math.max(1, Number(e.target.value) || 1),
                            })
                          }
                          className="w-full rounded-xl liquid-input px-2.5 py-2 text-[16px] sm:text-[13px] tabular-nums"
                        />
                      </div>
                      <div className="col-span-8 sm:col-span-5">
                        <label
                          htmlFor={`inv-item-price-${item.id}`}
                          className="block text-xs font-medium text-[var(--label-tertiary)] mb-1"
                        >
                          Harga Satuan (Rp)
                        </label>
                        <input
                          id={`inv-item-price-${item.id}`}
                          type="number"
                          min={0}
                          step={10000}
                          value={item.hargaSatuan}
                          onChange={(e) =>
                            updateLineItem(item.id, {
                              hargaSatuan: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                          className="w-full rounded-xl liquid-input px-2.5 py-2 text-[16px] sm:text-[13px] tabular-nums"
                        />
                      </div>
                      <div className="col-span-12 sm:col-span-4 text-right pt-1 sm:pt-5">
                        <div className="text-xs text-[var(--label-tertiary)]">
                          Subtotal
                        </div>
                        <div className="text-[14px] font-semibold text-[var(--label-primary)] tabular-nums">
                          {formatIDR(item.qty * item.hargaSatuan)}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setItems((prev) => [...prev, makeEmptyItem()])}
                className="w-full min-h-[44px] sm:min-h-[40px] px-4 rounded-[10px] border border-dashed border-[var(--border-hairline)] hover:border-[var(--accent-ring)] text-xs font-semibold text-accent inline-flex items-center justify-center gap-1.5 transition"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" strokeWidth={2.2} />
                <span>Tambah Baris Layanan</span>
              </button>
            </section>

            {/* Diskon & Rekening */}
            <section className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div>
                <label
                  htmlFor="inv-manual-discount"
                  className="block text-xs font-medium text-[var(--label-secondary)] mb-1"
                >
                  Diskon Total (Rp)
                </label>
                <input
                  id="inv-manual-discount"
                  type="number"
                  min={0}
                  step={10000}
                  value={diskon}
                  onChange={(e) => setDiskon(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full rounded-xl liquid-input px-3.5 py-2.5 text-[16px] sm:text-[14px] tabular-nums"
                />
                {subtotal > 0 && diskon > 0 && (
                  <div className="text-xs text-[var(--label-tertiary)] mt-1 tabular-nums">
                    Subtotal {formatIDR(subtotal)} - {formatIDR(diskon)}
                  </div>
                )}
              </div>

              <div>
                <div className="block text-xs font-medium text-[var(--label-secondary)] mb-1">
                  Rekening Tujuan
                </div>
                <div className="rounded-xl liquid-glass-subtle px-3.5 py-2.5 text-xs font-medium text-[var(--label-primary)] tabular-nums">
                  {settings.studio.detailRekening}
                </div>
              </div>
            </section>

            <div>
              <label
                htmlFor="inv-manual-notes"
                className="block text-xs font-medium text-[var(--label-secondary)] mb-1"
              >
                Catatan Tambahan di Invoice PDF (Opsional)
              </label>
              <textarea
                id="inv-manual-notes"
                rows={2}
                value={catatan}
                onChange={(e) => setCatatan(e.target.value)}
                placeholder="cth. File master resolusi penuh dikirim segera setelah pelunasan."
                className="w-full rounded-xl liquid-input px-3.5 py-2.5 text-[16px] sm:text-[13px]"
              />
            </div>
          </>
        )}
      </form>
    </SheetModal>
  );
}

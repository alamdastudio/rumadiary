import type {
  Client,
  InvoiceBillingLink,
  InvoiceLineItem,
  InvoiceRecord,
  PackageItem,
  ProductionStatus,
  Project,
} from '../types';
import { getProjectBillingOverview } from './finance';
import { formatIDR, generateNextId, getTodayISO } from './format';
import { sanitizeClientBrand } from './invoiceShare';
import { formatProjectSpecLabel } from './projectSpecs';

/**
 * Projects whose creative work is finished and ready to be billed automatically.
 * Both 'Menunggu Pelunasan' (work ACC & waiting payment) and 'Selesai / Arsip'
 * (completed/archived but still unpaid) automatically enter the client's active invoice.
 */
export const BILLABLE_COMPLETED_STATUSES: ProductionStatus[] = [
  'Menunggu Pelunasan',
  'Selesai / Arsip',
];

export function isProjectReadyForInvoice(status: ProductionStatus): boolean {
  return BILLABLE_COMPLETED_STATUSES.includes(status);
}

export interface UnpaidBillableItem {
  key: string;
  projectId: string;
  projectTitle: string;
  projectStatus: ProductionStatus;
  kategoriVideo: string;
  type: 'one-time' | 'retainer' | 'termin';
  itemId?: string;
  label: string;
  jatuhTempo: string;
  diskon: number;
  totalNominal: number;
  lineItems: InvoiceLineItem[];
  existingUnpaidInvoiceId?: string;
}

export interface ClientUnpaidGroup {
  clientId: string;
  client: Client;
  items: UnpaidBillableItem[];
  projectIds: string[];
  projectCount: number;
  totalAmount: number;
  completedUnpaidCount: number;
  earliestDueDate: string;
}

function makeBillableKey(
  projectId: string,
  type: 'one-time' | 'retainer' | 'termin',
  itemId?: string
): string {
  return itemId ? `${projectId}::${type}::${itemId}` : `${projectId}::${type}`;
}

function findExistingUnpaidInvoiceForKey(
  invoices: InvoiceRecord[],
  projectId: string,
  type: 'one-time' | 'retainer' | 'termin',
  itemId?: string
): string | undefined {
  for (const inv of invoices) {
    if (inv.status === 'Lunas') continue;
    if (inv.billingLinks && inv.billingLinks.length > 0) {
      const hit = inv.billingLinks.some(
        (link) =>
          link.projectId === projectId &&
          link.type === type &&
          (itemId ? link.itemId === itemId : true)
      );
      if (hit) return inv.id;
    } else if (
      inv.projectIds?.includes(projectId) ||
      inv.projectId === projectId
    ) {
      return inv.id;
    }
  }
  return undefined;
}

/**
 * Tracks every unpaid project/billing installment and groups them by Client
 * so all unpaid projects belonging to the same client are merged into ONE invoice.
 * Pass `{ onlyCompleted: true }` to include only projects ready to bill
 * ('Menunggu Pelunasan' or 'Selesai / Arsip').
 */
export function getUnpaidProjectsGroupedByClient(
  projects: Project[],
  clients: Client[],
  packages: PackageItem[],
  invoices: InvoiceRecord[],
  options?: { onlyCompleted?: boolean }
): ClientUnpaidGroup[] {
  const onlyCompleted = options?.onlyCompleted ?? false;
  const clientMap = new Map<string, Client>(clients.map((c) => [c.id, c]));
  const pkgMap = new Map<string, PackageItem>(packages.map((p) => [p.id, p]));
  const groupMap = new Map<string, UnpaidBillableItem[]>();

  for (const project of projects) {
    if (onlyCompleted && !isProjectReadyForInvoice(project.status)) continue;
    const client = clientMap.get(project.clientId);
    if (!client) continue;

    const bucket = groupMap.get(project.clientId) ?? [];

    if (project.skemaPembayaran === 'Bulanan' && project.retainer) {
      const unpaidEntries = project.retainer.riwayatTagihan.filter(
        (r) => r.status !== 'Lunas'
      );

      if (unpaidEntries.length > 0) {
        const cleanVendor = sanitizeClientBrand(project.namaVendor);
        const vendorPrefix = cleanVendor ? `${cleanVendor} · ` : '';
        for (const entry of unpaidEntries) {
          bucket.push({
            key: makeBillableKey(project.id, 'retainer', entry.id),
            projectId: project.id,
            projectTitle: project.judulProyek,
            projectStatus: project.status,
            kategoriVideo: project.kategoriVideo,
            type: 'retainer',
            itemId: entry.id,
            label: `${project.judulProyek} - Periode ${entry.periode}`,
            jatuhTempo: entry.jatuhTempo,
            diskon: 0,
            totalNominal: entry.nominal,
            existingUnpaidInvoiceId: findExistingUnpaidInvoiceForKey(
              invoices,
              project.id,
              'retainer',
              entry.id
            ),
            lineItems: [
              {
                id: `${project.id}-${entry.id}`,
                deskripsi: `${project.judulProyek} (Retainer ${entry.periode})`,
                subdeskripsi: `${vendorPrefix}${project.id} · ${project.kategoriVideo} · Kuota ${project.retainer.kuotaVideoBulanan} Konten/Bln`,
                qty: 1,
                hargaSatuan: entry.nominal,
              },
            ],
          });
        }
      } else if (
        project.retainer.riwayatTagihan.length === 0 &&
        project.retainer.statusLangganan === 'Aktif'
      ) {
        const cleanVendor = sanitizeClientBrand(project.namaVendor);
        const vendorPrefix = cleanVendor ? `${cleanVendor} · ` : '';
        bucket.push({
          key: makeBillableKey(project.id, 'retainer'),
          projectId: project.id,
          projectTitle: project.judulProyek,
          projectStatus: project.status,
          kategoriVideo: project.kategoriVideo,
          type: 'retainer',
          label: `${project.judulProyek} - Retainer Bulanan`,
          jatuhTempo: project.deadline,
          diskon: 0,
          totalNominal: project.retainer.biayaPerBulan,
          existingUnpaidInvoiceId: findExistingUnpaidInvoiceForKey(
            invoices,
            project.id,
            'retainer'
          ),
          lineItems: [
            {
              id: `${project.id}-retainer`,
              deskripsi: `${project.judulProyek} (Langganan Bulanan)`,
              subdeskripsi: `${vendorPrefix}${project.id} · ${project.kategoriVideo}`,
              qty: 1,
              hargaSatuan: project.retainer.biayaPerBulan,
            },
          ],
        });
      }
    } else if (project.skemaPembayaran === 'Kontrak' && project.kontrak) {
      const unpaidTermins = project.kontrak.daftarTermin.filter(
        (t) => t.status !== 'Lunas'
      );
      const cleanVendor = sanitizeClientBrand(project.namaVendor);
      const vendorPrefix = cleanVendor ? `${cleanVendor} · ` : '';
      for (const termin of unpaidTermins) {
        bucket.push({
          key: makeBillableKey(project.id, 'termin', termin.id),
          projectId: project.id,
          projectTitle: project.judulProyek,
          projectStatus: project.status,
          kategoriVideo: project.kategoriVideo,
          type: 'termin',
          itemId: termin.id,
          label: `${project.judulProyek} - ${termin.namaTermin}`,
          jatuhTempo: termin.jatuhTempo,
          diskon: 0,
          totalNominal: termin.nominal,
          existingUnpaidInvoiceId: findExistingUnpaidInvoiceForKey(
            invoices,
            project.id,
            'termin',
            termin.id
          ),
          lineItems: [
            {
              id: `${project.id}-${termin.id}`,
              deskripsi: `${project.judulProyek} (${termin.namaTermin})`,
              subdeskripsi: `${vendorPrefix}${project.id} · Kontrak ${project.kontrak.durasiKontrakBulan} Bulan · ${project.kategoriVideo}`,
              qty: 1,
              hargaSatuan: termin.nominal,
            },
          ],
        });
      }
    } else {
      // Per-Proyek
      if (project.keuangan.statusPembayaran !== 'Lunas') {
        const f = project.keuangan;
        const pkg = pkgMap.get(project.paketId);
        const baseName = pkg?.nama || project.namaPaketSnapshot || project.kategoriVideo;
        const cleanVendor = sanitizeClientBrand(project.namaVendor);
        const vendorPrefix = cleanVendor ? `${cleanVendor} · ` : '';
        const lineItems: InvoiceLineItem[] = [
          {
            id: `${project.id}-base`,
            deskripsi: `${project.judulProyek}`,
            subdeskripsi: `${vendorPrefix}${project.id} · ${baseName} (${formatProjectSpecLabel(project)})`,
            qty: 1,
            hargaSatuan: f.hargaDasar,
          },
          ...f.addons.map((addon, idx) => ({
            id: `${project.id}-addon-${idx}`,
            deskripsi: `${addon.nama} (${project.judulProyek})`,
            subdeskripsi:
              addon.tipeHarga === 'percentage'
                ? `${project.id} · Tambahan +${addon.nilai}%`
                : `${project.id} · ${formatIDR(addon.nilai)} / ${addon.satuan}`,
            qty: addon.qty,
            hargaSatuan:
              addon.qty > 0 ? Math.round(addon.subtotal / addon.qty) : addon.subtotal,
          })),
        ];

        bucket.push({
          key: makeBillableKey(project.id, 'one-time'),
          projectId: project.id,
          projectTitle: project.judulProyek,
          projectStatus: project.status,
          kategoriVideo: project.kategoriVideo,
          type: 'one-time',
          label: project.judulProyek,
          jatuhTempo: project.deadline,
          diskon: f.diskon || 0,
          totalNominal: f.sisaTagihan,
          existingUnpaidInvoiceId: findExistingUnpaidInvoiceForKey(
            invoices,
            project.id,
            'one-time'
          ),
          lineItems,
        });
      }
    }

    if (bucket.length > 0) {
      groupMap.set(project.clientId, bucket);
    }
  }

  const groups: ClientUnpaidGroup[] = [];
  for (const [clientId, items] of groupMap.entries()) {
    const client = clientMap.get(clientId);
    if (!client || items.length === 0) continue;

    const projectIds = Array.from(new Set(items.map((it) => it.projectId)));
    const totalAmount = items.reduce((sum, it) => sum + it.totalNominal, 0);
    const completedUnpaidCount = new Set(
      items
        .filter(
          (it) =>
            it.projectStatus === 'Selesai / Arsip' ||
            it.projectStatus === 'Menunggu Pelunasan'
        )
        .map((it) => it.projectId)
    ).size;
    const earliestDueDate = items
      .map((it) => it.jatuhTempo)
      .filter(Boolean)
      .sort()[0] || getTodayISO();

    groups.push({
      clientId,
      client,
      items,
      projectIds,
      projectCount: projectIds.length,
      totalAmount,
      completedUnpaidCount,
      earliestDueDate,
    });
  }

  return groups.sort((a, b) => {
    if (b.completedUnpaidCount !== a.completedUnpaidCount) {
      return b.completedUnpaidCount - a.completedUnpaidCount;
    }
    return b.totalAmount - a.totalAmount;
  });
}

export function getClientUnpaidGroup(
  clientId: string,
  projects: Project[],
  clients: Client[],
  packages: PackageItem[],
  invoices: InvoiceRecord[]
): ClientUnpaidGroup | undefined {
  return getUnpaidProjectsGroupedByClient(
    projects,
    clients,
    packages,
    invoices
  ).find((g) => g.clientId === clientId);
}

export function buildConsolidatedInvoiceDraft(
  group: ClientUnpaidGroup,
  selectedKeys?: string[]
): {
  projectId?: string;
  projectIds: string[];
  billingLinks: InvoiceBillingLink[];
  judul: string;
  items: InvoiceLineItem[];
  diskon: number;
  jatuhTempo: string;
} {
  const chosen =
    selectedKeys && selectedKeys.length > 0
      ? group.items.filter((it) => selectedKeys.includes(it.key))
      : group.items;

  const projectIds = Array.from(new Set(chosen.map((it) => it.projectId)));
  const billingLinks: InvoiceBillingLink[] = chosen.map((it) => ({
    projectId: it.projectId,
    type: it.type,
    itemId: it.itemId,
  }));

  const items: InvoiceLineItem[] = chosen.flatMap((it) =>
    it.lineItems.map((li, idx) => ({
      ...li,
      id: `ITEM-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
    }))
  );

  const diskon = chosen.reduce((sum, it) => sum + (it.diskon || 0), 0);

  const judul =
    projectIds.length === 1 && chosen.length === 1
      ? chosen[0].label
      : `Tagihan Gabungan ${projectIds.length} Proyek - ${group.client.nama}`;

  const today = getTodayISO();
  const futureDue = chosen
    .map((it) => it.jatuhTempo)
    .filter((d) => d && d >= today)
    .sort()[0];

  const fallbackDate = new Date(`${today}T00:00:00`);
  fallbackDate.setDate(fallbackDate.getDate() + 7);
  const fallbackIso = `${fallbackDate.getFullYear()}-${String(
    fallbackDate.getMonth() + 1
  ).padStart(2, '0')}-${String(fallbackDate.getDate()).padStart(2, '0')}`;

  return {
    projectId: projectIds[0],
    projectIds,
    billingLinks,
    judul,
    items,
    diskon,
    jatuhTempo: futureDue || fallbackIso,
  };
}

function isProjectLinkedInvoice(inv: InvoiceRecord): boolean {
  return Boolean(
    inv.autoSynced ||
      inv.projectId ||
      (inv.projectIds && inv.projectIds.length > 0) ||
      (inv.billingLinks && inv.billingLinks.length > 0)
  );
}

/**
 * Automatically creates, updates, and deduplicates per-client unpaid invoices
 * whenever a client has completed ('Selesai / Arsip') & unpaid projects.
 *
 * Rules:
 * - Paid ('Lunas') invoices are NEVER modified (preserved permanently as history).
 * - Manual standalone invoices (not linked to projects) are preserved untouched.
 * - Each client with >= 1 completed unpaid project gets EXACTLY ONE active unpaid invoice.
 * - When the client completes a new unpaid project, it is automatically appended to
 *   that same unpaid invoice instead of creating duplicate invoices.
 */
export function syncAutoInvoices(
  projects: Project[],
  clients: Client[],
  packages: PackageItem[],
  existingInvoices: InvoiceRecord[]
): InvoiceRecord[] {
  const completedUnpaidGroups = getUnpaidProjectsGroupedByClient(
    projects,
    clients,
    packages,
    existingInvoices,
    { onlyCompleted: true }
  );

  // 1. Keep all PAID invoices & manual non-project invoices untouched
  const keptInvoices: InvoiceRecord[] = [];
  const existingAutoUnpaidByClient = new Map<string, InvoiceRecord[]>();

  for (const inv of existingInvoices) {
    if (inv.status === 'Lunas' || !isProjectLinkedInvoice(inv)) {
      keptInvoices.push(inv);
      continue;
    }

    // Resolve client key (prefer clientId, fallback to matching client by name)
    let resolvedClientId = inv.clientId;
    if (!resolvedClientId) {
      const matched = clients.find(
        (c) => c.nama.trim().toLowerCase() === inv.klienNama.trim().toLowerCase()
      );
      resolvedClientId = matched?.id;
    }
    if (resolvedClientId) {
      const arr = existingAutoUnpaidByClient.get(resolvedClientId) ?? [];
      arr.push(inv);
      existingAutoUnpaidByClient.set(resolvedClientId, arr);
    }
  }

  // Track every used ID so newly minted IDs never collide
  const usedIds = new Set<string>(existingInvoices.map((inv) => inv.id));
  const year = new Date().getFullYear();
  const today = getTodayISO();

  const syncedUnpaidInvoices: InvoiceRecord[] = [];

  for (const group of completedUnpaidGroups) {
    const draft = buildConsolidatedInvoiceDraft(group);
    const candidates = existingAutoUnpaidByClient.get(group.clientId) ?? [];

    // Pick earliest existing unpaid invoice for this client (deduplicates any extras!)
    const canonical =
      candidates.length > 0
        ? [...candidates].sort((a, b) => a.id.localeCompare(b.id))[0]
        : undefined;

    let id: string;
    if (canonical) {
      id = canonical.id;
    } else {
      id = generateNextId(`INV-${year}-`, Array.from(usedIds));
      usedIds.add(id);
    }

    // Preserve stable item IDs when reusing canonical invoice
    const stableItems: InvoiceLineItem[] = draft.items.map((item, idx) => ({
      ...item,
      id: `${id}-LI-${idx + 1}`,
    }));

    const syncedRecord: InvoiceRecord = {
      id,
      autoSynced: true,
      projectId: draft.projectId,
      projectIds: draft.projectIds,
      billingLinks: draft.billingLinks,
      clientId: group.clientId,
      klienNama: group.client.nama,
      klienBrand: sanitizeClientBrand(group.client.namaTravel),
      klienWhatsapp: group.client.whatsapp,
      judul: draft.judul,
      tanggalTerbit: canonical?.tanggalTerbit || today,
      jatuhTempo: canonical?.jatuhTempo || draft.jatuhTempo,
      items: stableItems,
      diskon: draft.diskon,
      catatan: canonical?.catatan,
      status: 'Belum Bayar',
      createdAt: canonical?.createdAt || today,
    };

    syncedUnpaidInvoices.push(syncedRecord);
  }

  // Sort active unpaid auto-invoices newest/highest first, followed by kept history/manual
  syncedUnpaidInvoices.sort((a, b) => b.id.localeCompare(a.id));
  keptInvoices.sort((a, b) => b.id.localeCompare(a.id));

  return [...syncedUnpaidInvoices, ...keptInvoices];
}

export interface InProgressClientQueue {
  clientId: string;
  client: Client;
  projects: {
    id: string;
    judulProyek: string;
    status: ProductionStatus;
    nominal: number;
  }[];
  totalNominal: number;
}

/**
 * Returns unpaid projects that are STILL in progress (not yet 'Menunggu Pelunasan' or 'Selesai / Arsip'),
 * grouped by client, so the Invoices page can show exactly which upcoming projects
 * will automatically append to each client's invoice once completed.
 */
export function getInProgressUnpaidByClient(
  projects: Project[],
  clients: Client[]
): InProgressClientQueue[] {
  const clientMap = new Map<string, Client>(clients.map((c) => [c.id, c]));
  const map = new Map<string, InProgressClientQueue['projects']>();

  for (const project of projects) {
    if (isProjectReadyForInvoice(project.status)) continue;
    const overview = getProjectBillingOverview(project);
    if (overview.paymentStatus === 'Lunas') continue;
    if (!clientMap.has(project.clientId)) continue;

    const list = map.get(project.clientId) ?? [];
    list.push({
      id: project.id,
      judulProyek: project.judulProyek,
      status: project.status,
      nominal: overview.remainingAmount || overview.primaryAmount,
    });
    map.set(project.clientId, list);
  }

  const result: InProgressClientQueue[] = [];
  for (const [clientId, list] of map.entries()) {
    const client = clientMap.get(clientId);
    if (!client) continue;
    result.push({
      clientId,
      client,
      projects: list,
      totalNominal: list.reduce((sum, p) => sum + p.nominal, 0),
    });
  }
  return result.sort((a, b) => b.totalNominal - a.totalNominal);
}


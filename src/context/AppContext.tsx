import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { DEFAULT_ADDONS, DEFAULT_PACKAGES } from '../constants/defaults';
import {
  isStaleLegacySnapshot,
  storageRepository,
} from '../repositories/storageRepository';
import {
  decodeSyncCode,
  encodeSyncCode,
  fetchCloudStudioSnapshot,
  getLocalUpdatedAt,
  pushCloudStudioSnapshot,
  resolveSyncDirection,
  setLocalUpdatedAt,
  type CloudSyncStatus,
} from '../utils/cloudSync';
import type {
  AddonItem,
  AppDataSnapshot,
  AppSettings,
  Client,
  CompletedVideoItem,
  ContractInstallment,
  CursorStyle,
  InvoiceRecord,
  MonthlyBillingEntry,
  PackageItem,
  ProductionStatus,
  Project,
  RevisionLog,
  StudioProfile,
  SubscriptionStatus,
  ThemeMode,
  WallpaperPreset,
  WhatsAppTemplate,
} from '../types';
import { getProjectBillingOverview, recalculateFinance } from '../utils/finance';
import { generateNextId, getTodayISO } from '../utils/format';
import {
  applyAccentColorToDocument,
  DEFAULT_ACCENT_COLOR,
  normalizeHex,
} from '../utils/themeAccent';
import {
  isProjectReadyForInvoice,
  syncAutoInvoices,
} from '../utils/unpaidBilling';

function withAutoSyncedInvoices(snapshot: AppDataSnapshot): AppDataSnapshot {
  return {
    ...snapshot,
    invoices: syncAutoInvoices(
      snapshot.projects,
      snapshot.clients,
      snapshot.settings.packages,
      snapshot.invoices ?? []
    ),
  };
}

export interface ToastMessage {
  id: string;
  message: string;
  tone?: 'default' | 'success' | 'error';
}

interface AppContextValue {
  clients: Client[];
  projects: Project[];
  invoices: InvoiceRecord[];
  settings: AppSettings;
  toasts: ToastMessage[];
  showToast: (message: string, tone?: ToastMessage['tone']) => void;
  dismissToast: (id: string) => void;

  // Theme, Accent Color & Cursor
  setTheme: (theme: ThemeMode) => void;
  setAccentColor: (hex: string) => void;
  setCursorStyle: (style: CursorStyle) => void;
  setWallpaper: (wallpaper: WallpaperPreset) => void;

  // Clients
  getClientById: (id: string) => Client | undefined;
  addClient: (input: Omit<Client, 'id' | 'createdAt'>) => Client;
  updateClient: (id: string, patch: Partial<Omit<Client, 'id'>>) => void;
  deleteClient: (id: string) => boolean;

  // Projects
  getProjectById: (id: string) => Project | undefined;
  getPackageById: (id: string) => PackageItem | undefined;
  addProject: (input: Omit<Project, 'id' | 'updatedAt'>) => Project;
  updateProject: (id: string, patch: Partial<Omit<Project, 'id'>>) => void;
  updateProjectStatus: (id: string, status: ProductionStatus) => void;
  markProjectPaidInFull: (id: string) => void;
  addRevisionLog: (projectId: string, catatan: string, incrementCounter?: boolean) => void;
  toggleRevisionDone: (projectId: string, revId: string) => void;
  deleteRevisionLog: (projectId: string, revId: string) => void;
  deleteProject: (id: string) => void;

  // Retainer (Bulanan) actions
  adjustRetainerVideoCount: (projectId: string, delta: number) => void;
  resetRetainerVideoCount: (projectId: string) => void;
  updateRetainerStatus: (projectId: string, status: SubscriptionStatus) => void;
  addMonthlyBillingEntry: (
    projectId: string,
    entry: Omit<MonthlyBillingEntry, 'id'>
  ) => void;
  markMonthlyEntryPaid: (projectId: string, entryId: string) => void;
  updateMonthlyEntryProof: (projectId: string, entryId: string, buktiTransfer: string) => void;
  deleteMonthlyEntry: (projectId: string, entryId: string) => void;

  // Contract (Kontrak / Termin) actions
  addContractInstallment: (
    projectId: string,
    termin: Omit<ContractInstallment, 'id'>
  ) => void;
  markInstallmentPaid: (projectId: string, terminId: string) => void;
  updateInstallmentProof: (projectId: string, terminId: string, buktiTransfer: string) => void;
  deleteContractInstallment: (projectId: string, terminId: string) => void;

  // Completed video deliverables (for Retainer / Kontrak client portal)
  addCompletedVideo: (
    projectId: string,
    video: Omit<CompletedVideoItem, 'id' | 'tanggal'>,
    incrementRetainer?: boolean
  ) => void;
  deleteCompletedVideo: (projectId: string, videoId: string) => void;

  // Invoices
  getInvoiceById: (id: string) => InvoiceRecord | undefined;
  addInvoice: (input: Omit<InvoiceRecord, 'id' | 'createdAt'>) => InvoiceRecord;
  updateInvoice: (id: string, patch: Partial<Omit<InvoiceRecord, 'id'>>) => void;
  toggleInvoicePaid: (id: string) => void;
  deleteInvoice: (id: string) => void;

  // Settings
  updateStudioProfile: (studio: StudioProfile) => void;
  savePackage: (pkg: Omit<PackageItem, 'id'> & { id?: string }) => void;
  deletePackage: (id: string) => void;
  saveAddon: (addon: Omit<AddonItem, 'id'> & { id?: string }) => void;
  deleteAddon: (id: string) => void;
  resetCatalogToDefault: () => void;
  updateWhatsAppTemplates: (templates: WhatsAppTemplate[]) => void;

  // Data Backup, Cloud Sync & Device Transfer
  cloudSyncStatus: CloudSyncStatus;
  lastSyncedAt: string | null;
  detectedCloudEnvKeys: string[];
  syncWithCloudNow: () => Promise<void>;
  createSyncCode: () => string;
  applySyncCode: (rawCode: string) => { ok: boolean; error?: string };
  exportDataJSON: () => string;
  importDataJSON: (rawJson: string) => { ok: boolean; error?: string };
  resetToSeedData: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<AppDataSnapshot>(() =>
    withAutoSyncedInvoices(storageRepository.load())
  );
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [cloudSyncStatus, setCloudSyncStatus] = useState<CloudSyncStatus>('checking');
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [detectedCloudEnvKeys, setDetectedCloudEnvKeys] = useState<string[]>([]);

  const dataRef = useRef<AppDataSnapshot>(data);
  const isFirstPersistRef = useRef(true);
  const applyingCloudRef = useRef(false);
  const cloudConfiguredRef = useRef(false);
  const pushTimerRef = useRef<number | null>(null);

  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  // Persist to localStorage on changes, self-heal invoices, & auto-push to Vercel Cloud when enabled
  useEffect(() => {
    if (isStaleLegacySnapshot(data)) {
      const fresh = storageRepository.reset();
      setData(fresh);
      return;
    }
    const synced = syncAutoInvoices(
      data.projects,
      data.clients,
      data.settings.packages,
      data.invoices ?? []
    );
    if (JSON.stringify(synced) !== JSON.stringify(data.invoices ?? [])) {
      setData((prev) => ({ ...prev, invoices: synced }));
      return;
    }
    storageRepository.save(data);

    if (isFirstPersistRef.current) {
      isFirstPersistRef.current = false;
      return;
    }

    if (applyingCloudRef.current) {
      applyingCloudRef.current = false;
      return;
    }

    const updatedAt = Date.now();
    setLocalUpdatedAt(updatedAt);

    if (cloudConfiguredRef.current) {
      if (pushTimerRef.current) {
        window.clearTimeout(pushTimerRef.current);
      }
      setCloudSyncStatus('syncing');
      pushTimerRef.current = window.setTimeout(async () => {
        const res = await pushCloudStudioSnapshot(dataRef.current, updatedAt);
        if (!res.configured) {
          cloudConfiguredRef.current = false;
          setCloudSyncStatus('local-only');
          return;
        }
        if (res.ok) {
          setLocalUpdatedAt(res.updatedAt);
          setLastSyncedAt(new Date(res.updatedAt).toISOString());
          setCloudSyncStatus('synced');
        } else {
          setCloudSyncStatus('error');
        }
      }, 800);
    }
  }, [data]);

  const reconcileWithCloud = useCallback(async (opts?: { silent?: boolean }) => {
    if (!opts?.silent) {
      setCloudSyncStatus('syncing');
    }
    const fetched = await fetchCloudStudioSnapshot();
    if (!fetched.configured) {
      cloudConfiguredRef.current = false;
      setDetectedCloudEnvKeys(fetched.detectedEnvKeys ?? []);
      setCloudSyncStatus('local-only');
      return { configured: false, changed: false };
    }

    cloudConfiguredRef.current = true;
    setDetectedCloudEnvKeys([]);
    if (fetched.error) {
      setCloudSyncStatus('error');
      return { configured: true, changed: false, error: fetched.error };
    }

    const localData = dataRef.current;
    const localUpdatedAt = getLocalUpdatedAt();
    const direction = resolveSyncDirection({
      localData,
      localUpdatedAt,
      cloudData: fetched.snapshot,
      cloudUpdatedAt: fetched.updatedAt,
    });

    if (direction === 'pull' && fetched.snapshot) {
      const normalized = withAutoSyncedInvoices(fetched.snapshot);
      applyingCloudRef.current = true;
      storageRepository.save(normalized);
      setLocalUpdatedAt(fetched.updatedAt || Date.now());
      setData(normalized);
      setLastSyncedAt(new Date(fetched.updatedAt || Date.now()).toISOString());
      setCloudSyncStatus('synced');
      return { configured: true, changed: true, direction: 'pull' as const };
    }

    if (direction === 'push') {
      const pushTs = localUpdatedAt || Date.now();
      const pushed = await pushCloudStudioSnapshot(localData, pushTs);
      if (pushed.ok) {
        setLocalUpdatedAt(pushed.updatedAt);
        setLastSyncedAt(new Date(pushed.updatedAt).toISOString());
        setCloudSyncStatus('synced');
        return { configured: true, changed: true, direction: 'push' as const };
      }
      setCloudSyncStatus('error');
      return { configured: true, changed: false, error: pushed.error };
    }

    if (fetched.updatedAt > 0) {
      setLastSyncedAt(new Date(fetched.updatedAt).toISOString());
    }
    setCloudSyncStatus('synced');
    return { configured: true, changed: false, direction: 'noop' as const };
  }, []);

  // Reconcile automatically on mount & whenever returning to the app on phone/desktop
  useEffect(() => {
    void reconcileWithCloud({ silent: true });

    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        void reconcileWithCloud({ silent: true });
      }
    };
    const onFocus = () => {
      void reconcileWithCloud({ silent: true });
    };

    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onFocus);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onFocus);
      if (pushTimerRef.current) {
        window.clearTimeout(pushTimerRef.current);
      }
    };
  }, [reconcileWithCloud]);

  // Keep browser tab title synced with studio name & tagline
  useEffect(() => {
    document.title = `${data.settings.studio.namaStudio} | ${data.settings.studio.tagline}`;
  }, [data.settings.studio.namaStudio, data.settings.studio.tagline]);

  // Apply Apple HIG Light / Dark / System theme reactively
  useEffect(() => {
    const mode = data.settings.theme || 'system';
    const media = window.matchMedia('(prefers-color-scheme: dark)');

    const applyTheme = () => {
      const shouldBeDark = mode === 'dark' || (mode === 'system' && media.matches);
      document.documentElement.classList.toggle('dark', shouldBeDark);
    };

    applyTheme();
    if (mode === 'system') {
      media.addEventListener('change', applyTheme);
      return () => media.removeEventListener('change', applyTheme);
    }
  }, [data.settings.theme]);

  // Apply dynamic WCAG AA Theme Accent Color variables reactively
  useEffect(() => {
    applyAccentColorToDocument(data.settings.accentColor || DEFAULT_ACCENT_COLOR);
  }, [data.settings.accentColor]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, tone: ToastMessage['tone'] = 'default') => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3200);
    },
    []
  );

  const setTheme = useCallback((theme: ThemeMode) => {
    setData((prev) => ({
      ...prev,
      settings: { ...prev.settings, theme },
    }));
  }, []);

  const setAccentColor = useCallback((hex: string) => {
    const normalized = normalizeHex(hex);
    setData((prev) => ({
      ...prev,
      settings: { ...prev.settings, accentColor: normalized },
    }));
  }, []);

  const setCursorStyle = useCallback((cursorStyle: CursorStyle) => {
    setData((prev) => ({
      ...prev,
      settings: { ...prev.settings, cursorStyle },
    }));
  }, []);

  const setWallpaper = useCallback((wallpaper: WallpaperPreset) => {
    setData((prev) => ({
      ...prev,
      settings: { ...prev.settings, wallpaper },
    }));
  }, []);

  const getClientById = useCallback(
    (id: string) => data.clients.find((c) => c.id === id),
    [data.clients]
  );

  const getProjectById = useCallback(
    (id: string) => data.projects.find((p) => p.id === id),
    [data.projects]
  );

  const getPackageById = useCallback(
    (id: string) => data.settings.packages.find((p) => p.id === id),
    [data.settings.packages]
  );

  const addClient = useCallback(
    (input: Omit<Client, 'id' | 'createdAt'>): Client => {
      const newClient: Client = {
        ...input,
        id: generateNextId(
          'CLN-',
          data.clients.map((c) => c.id)
        ),
        createdAt: getTodayISO(),
      };
      setData((prev) => ({
        ...prev,
        clients: [newClient, ...prev.clients],
      }));
      return newClient;
    },
    [data.clients]
  );

  const updateClient = useCallback(
    (id: string, patch: Partial<Omit<Client, 'id'>>) => {
      setData((prev) =>
        withAutoSyncedInvoices({
          ...prev,
          clients: prev.clients.map((c) => (c.id === id ? { ...c, ...patch } : c)),
        })
      );
    },
    []
  );

  const deleteClient = useCallback(
    (id: string): boolean => {
      const hasProjects = data.projects.some((p) => p.clientId === id);
      if (hasProjects) {
        showToast('Klien masih terhubung dengan proyek aktif/arsip.', 'error');
        return false;
      }
      setData((prev) => ({
        ...prev,
        clients: prev.clients.filter((c) => c.id !== id),
      }));
      showToast('Klien dihapus.', 'success');
      return true;
    },
    [data.projects, showToast]
  );

  const addProject = useCallback(
    (input: Omit<Project, 'id' | 'updatedAt'>): Project => {
      const year = new Date().getFullYear();
      const prefix = `PRJ-${year}-`;
      const newProject: Project = {
        ...input,
        id: generateNextId(
          prefix,
          data.projects.map((p) => p.id)
        ),
        updatedAt: getTodayISO(),
      };
      setData((prev) => {
        const vendor = newProject.namaVendor?.trim();
        const nextClients = vendor
          ? prev.clients.map((c) => {
              if (c.id !== newProject.clientId) return c;
              const existing = c.daftarVendor ?? (c.namaTravel ? [c.namaTravel] : []);
              const alreadyHas = existing.some(
                (v) => v.toLowerCase() === vendor.toLowerCase()
              );
              if (alreadyHas) return c;
              return {
                ...c,
                daftarVendor: [...existing, vendor],
                namaTravel: c.namaTravel || vendor,
              };
            })
          : prev.clients;
        return withAutoSyncedInvoices({
          ...prev,
          clients: nextClients,
          projects: [newProject, ...prev.projects],
        });
      });
      if (
        isProjectReadyForInvoice(newProject.status) &&
        getProjectBillingOverview(newProject).paymentStatus !== 'Lunas'
      ) {
        const client = data.clients.find((c) => c.id === newProject.clientId);
        showToast(
          `Proyek ${newProject.id} ditambahkan & otomatis masuk invoice ${client?.nama || 'klien'}.`,
          'success'
        );
      } else {
        showToast(`Proyek ${newProject.id} berhasil ditambahkan.`, 'success');
      }
      return newProject;
    },
    [data.projects, data.clients, showToast]
  );

  const updateProject = useCallback(
    (id: string, patch: Partial<Omit<Project, 'id'>>) => {
      const existing = data.projects.find((p) => p.id === id);
      const transitionedToBillable =
        existing &&
        !isProjectReadyForInvoice(existing.status) &&
        Boolean(patch.status && isProjectReadyForInvoice(patch.status));

      setData((prev) => {
        const targetClientId = patch.clientId ?? existing?.clientId;
        const vendor = patch.namaVendor?.trim();
        const nextClients =
          vendor && targetClientId
            ? prev.clients.map((c) => {
                if (c.id !== targetClientId) return c;
                const existingList =
                  c.daftarVendor ?? (c.namaTravel ? [c.namaTravel] : []);
                const alreadyHas = existingList.some(
                  (v) => v.toLowerCase() === vendor.toLowerCase()
                );
                if (alreadyHas) return c;
                return {
                  ...c,
                  daftarVendor: [...existingList, vendor],
                  namaTravel: c.namaTravel || vendor,
                };
              })
            : prev.clients;
        return withAutoSyncedInvoices({
          ...prev,
          clients: nextClients,
          projects: prev.projects.map((p) =>
            p.id === id ? { ...p, ...patch, updatedAt: getTodayISO() } : p
          ),
        });
      });

      if (transitionedToBillable && existing) {
        const merged: Project = { ...existing, ...patch };
        if (getProjectBillingOverview(merged).paymentStatus !== 'Lunas') {
          const client = data.clients.find((c) => c.id === merged.clientId);
          showToast(
            `Proyek selesai dikerjakan! Tagihan otomatis ditambahkan ke invoice ${client?.nama || 'klien'}.`,
            'success'
          );
        }
      }
    },
    [data.projects, data.clients, showToast]
  );

  const updateProjectStatus = useCallback(
    (id: string, status: ProductionStatus) => {
      const existing = data.projects.find((p) => p.id === id);
      const transitionedToBillable =
        existing &&
        !isProjectReadyForInvoice(existing.status) &&
        isProjectReadyForInvoice(status);

      setData((prev) =>
        withAutoSyncedInvoices({
          ...prev,
          projects: prev.projects.map((p) =>
            p.id === id ? { ...p, status, updatedAt: getTodayISO() } : p
          ),
        })
      );

      if (transitionedToBillable && existing) {
        const updatedProject: Project = { ...existing, status };
        if (getProjectBillingOverview(updatedProject).paymentStatus !== 'Lunas') {
          const client = data.clients.find((c) => c.id === existing.clientId);
          showToast(
            `Proyek selesai dikerjakan! Tagihan otomatis masuk ke invoice ${client?.nama || 'klien'}.`,
            'success'
          );
          return;
        }
      }
      showToast(`Status diperbarui ke "${status}".`, 'success');
    },
    [data.projects, data.clients, showToast]
  );

  const markProjectPaidInFull = useCallback(
    (id: string) => {
      setData((prev) =>
        withAutoSyncedInvoices({
          ...prev,
          projects: prev.projects.map((p) => {
            if (p.id !== id) return p;
            const updatedFinance = recalculateFinance({
              hargaDasar: p.keuangan.hargaDasar,
              addons: p.keuangan.addons,
              diskon: p.keuangan.diskon,
              buktiTransfer: p.keuangan.buktiTransfer,
              tanggalLunas: getTodayISO(),
              isPaid: true,
            });
            return {
              ...p,
              keuangan: updatedFinance,
              updatedAt: getTodayISO(),
            };
          }),
        })
      );
      showToast('Pembayaran ditandai Lunas & invoice diperbarui otomatis.', 'success');
    },
    [showToast]
  );

  const addRevisionLog = useCallback(
    (projectId: string, catatan: string, incrementCounter = true) => {
      const trimmed = catatan.trim();
      if (!trimmed) return;
      const newLog: RevisionLog = {
        id: `REV-${Date.now()}`,
        tanggal: getTodayISO(),
        catatan: trimmed,
        selesai: false,
      };
      setData((prev) => ({
        ...prev,
        projects: prev.projects.map((p) =>
          p.id === projectId
            ? {
                ...p,
                revisiTerpakai: incrementCounter
                  ? p.revisiTerpakai + 1
                  : p.revisiTerpakai,
                logRevisi: [newLog, ...p.logRevisi],
                status: p.status === 'Preview Klien' ? 'Revisi' : p.status,
                updatedAt: getTodayISO(),
              }
            : p
        ),
      }));
      showToast('Catatan revisi ditambahkan.', 'success');
    },
    [showToast]
  );

  const toggleRevisionDone = useCallback((projectId: string, revId: string) => {
    setData((prev) => ({
      ...prev,
      projects: prev.projects.map((p) =>
        p.id === projectId
          ? {
              ...p,
              logRevisi: p.logRevisi.map((r) =>
                r.id === revId ? { ...r, selesai: !r.selesai } : r
              ),
              updatedAt: getTodayISO(),
            }
          : p
      ),
    }));
  }, []);

  const deleteRevisionLog = useCallback((projectId: string, revId: string) => {
    setData((prev) => ({
      ...prev,
      projects: prev.projects.map((p) =>
        p.id === projectId
          ? {
              ...p,
              revisiTerpakai: Math.max(0, p.revisiTerpakai - 1),
              logRevisi: p.logRevisi.filter((r) => r.id !== revId),
              updatedAt: getTodayISO(),
            }
          : p
      ),
    }));
  }, []);

  const deleteProject = useCallback(
    (id: string) => {
      setData((prev) => ({
        ...prev,
        projects: prev.projects.filter((p) => p.id !== id),
      }));
      showToast('Proyek dihapus.', 'success');
    },
    [showToast]
  );

  // --- Retainer (Bulanan) Actions ---
  const adjustRetainerVideoCount = useCallback(
    (projectId: string, delta: number) => {
      setData((prev) => ({
        ...prev,
        projects: prev.projects.map((p) => {
          if (p.id !== projectId || !p.retainer) return p;
          const next = Math.max(0, p.retainer.videoSelesaiBulanIni + delta);
          return {
            ...p,
            retainer: { ...p.retainer, videoSelesaiBulanIni: next },
            updatedAt: getTodayISO(),
          };
        }),
      }));
    },
    []
  );

  const resetRetainerVideoCount = useCallback(
    (projectId: string) => {
      setData((prev) => ({
        ...prev,
        projects: prev.projects.map((p) => {
          if (p.id !== projectId || !p.retainer) return p;
          return {
            ...p,
            retainer: { ...p.retainer, videoSelesaiBulanIni: 0 },
            updatedAt: getTodayISO(),
          };
        }),
      }));
      showToast('Penghitung kuota video bulan ini direset ke 0.', 'success');
    },
    [showToast]
  );

  const updateRetainerStatus = useCallback(
    (projectId: string, statusLangganan: SubscriptionStatus) => {
      setData((prev) => ({
        ...prev,
        projects: prev.projects.map((p) => {
          if (p.id !== projectId || !p.retainer) return p;
          return {
            ...p,
            retainer: { ...p.retainer, statusLangganan },
            updatedAt: getTodayISO(),
          };
        }),
      }));
      showToast(`Status langganan diubah ke "${statusLangganan}".`, 'success');
    },
    [showToast]
  );

  const addMonthlyBillingEntry = useCallback(
    (projectId: string, entry: Omit<MonthlyBillingEntry, 'id'>) => {
      const newEntry: MonthlyBillingEntry = {
        ...entry,
        id: `RET-${Date.now()}`,
      };
      setData((prev) => ({
        ...prev,
        projects: prev.projects.map((p) => {
          if (p.id !== projectId || !p.retainer) return p;
          return {
            ...p,
            retainer: {
              ...p.retainer,
              riwayatTagihan: [newEntry, ...p.retainer.riwayatTagihan],
            },
            updatedAt: getTodayISO(),
          };
        }),
      }));
      showToast(`Tagihan periode ${entry.periode} dicatat.`, 'success');
    },
    [showToast]
  );

  const markMonthlyEntryPaid = useCallback(
    (projectId: string, entryId: string) => {
      setData((prev) => ({
        ...prev,
        projects: prev.projects.map((p) => {
          if (p.id !== projectId || !p.retainer) return p;
          return {
            ...p,
            retainer: {
              ...p.retainer,
              riwayatTagihan: p.retainer.riwayatTagihan.map((r) =>
                r.id === entryId
                  ? { ...r, status: 'Lunas', tanggalBayar: getTodayISO() }
                  : r
              ),
            },
            updatedAt: getTodayISO(),
          };
        }),
      }));
      showToast('Tagihan bulanan ditandai Lunas.', 'success');
    },
    [showToast]
  );

  const updateMonthlyEntryProof = useCallback(
    (projectId: string, entryId: string, buktiTransfer: string) => {
      setData((prev) => ({
        ...prev,
        projects: prev.projects.map((p) => {
          if (p.id !== projectId || !p.retainer) return p;
          return {
            ...p,
            retainer: {
              ...p.retainer,
              riwayatTagihan: p.retainer.riwayatTagihan.map((r) =>
                r.id === entryId ? { ...r, buktiTransfer } : r
              ),
            },
            updatedAt: getTodayISO(),
          };
        }),
      }));
      showToast(
        buktiTransfer ? 'Bukti transfer periode disimpan.' : 'Bukti transfer dihapus.',
        'success'
      );
    },
    [showToast]
  );

  const deleteMonthlyEntry = useCallback(
    (projectId: string, entryId: string) => {
      setData((prev) => ({
        ...prev,
        projects: prev.projects.map((p) => {
          if (p.id !== projectId || !p.retainer) return p;
          return {
            ...p,
            retainer: {
              ...p.retainer,
              riwayatTagihan: p.retainer.riwayatTagihan.filter((r) => r.id !== entryId),
            },
            updatedAt: getTodayISO(),
          };
        }),
      }));
      showToast('Entri tagihan dihapus.');
    },
    [showToast]
  );

  // --- Contract (Kontrak / Termin) Actions ---
  const addContractInstallment = useCallback(
    (projectId: string, termin: Omit<ContractInstallment, 'id'>) => {
      const newTermin: ContractInstallment = {
        ...termin,
        id: `TRM-${Date.now()}`,
      };
      setData((prev) => ({
        ...prev,
        projects: prev.projects.map((p) => {
          if (p.id !== projectId || !p.kontrak) return p;
          return {
            ...p,
            kontrak: {
              ...p.kontrak,
              daftarTermin: [...p.kontrak.daftarTermin, newTermin],
            },
            updatedAt: getTodayISO(),
          };
        }),
      }));
      showToast(`Termin "${termin.namaTermin}" ditambahkan.`, 'success');
    },
    [showToast]
  );

  const markInstallmentPaid = useCallback(
    (projectId: string, terminId: string) => {
      setData((prev) => ({
        ...prev,
        projects: prev.projects.map((p) => {
          if (p.id !== projectId || !p.kontrak) return p;
          return {
            ...p,
            kontrak: {
              ...p.kontrak,
              daftarTermin: p.kontrak.daftarTermin.map((t) =>
                t.id === terminId
                  ? { ...t, status: 'Lunas', tanggalBayar: getTodayISO() }
                  : t
              ),
            },
            updatedAt: getTodayISO(),
          };
        }),
      }));
      showToast('Termin ditandai Lunas.', 'success');
    },
    [showToast]
  );

  const updateInstallmentProof = useCallback(
    (projectId: string, terminId: string, buktiTransfer: string) => {
      setData((prev) => ({
        ...prev,
        projects: prev.projects.map((p) => {
          if (p.id !== projectId || !p.kontrak) return p;
          return {
            ...p,
            kontrak: {
              ...p.kontrak,
              daftarTermin: p.kontrak.daftarTermin.map((t) =>
                t.id === terminId ? { ...t, buktiTransfer } : t
              ),
            },
            updatedAt: getTodayISO(),
          };
        }),
      }));
      showToast(
        buktiTransfer ? 'Bukti transfer termin disimpan.' : 'Bukti transfer dihapus.',
        'success'
      );
    },
    [showToast]
  );

  const deleteContractInstallment = useCallback(
    (projectId: string, terminId: string) => {
      setData((prev) => ({
        ...prev,
        projects: prev.projects.map((p) => {
          if (p.id !== projectId || !p.kontrak) return p;
          return {
            ...p,
            kontrak: {
              ...p.kontrak,
              daftarTermin: p.kontrak.daftarTermin.filter((t) => t.id !== terminId),
            },
            updatedAt: getTodayISO(),
          };
        }),
      }));
      showToast('Termin dihapus.');
    },
    [showToast]
  );

  // --- Completed Video Deliverables ---
  const addCompletedVideo = useCallback(
    (
      projectId: string,
      video: Omit<CompletedVideoItem, 'id' | 'tanggal'>,
      incrementRetainer = false
    ) => {
      const item: CompletedVideoItem = {
        ...video,
        id: `VID-${Date.now()}`,
        tanggal: getTodayISO(),
      };
      setData((prev) => ({
        ...prev,
        projects: prev.projects.map((p) => {
          if (p.id !== projectId) return p;
          const nextRetainer =
            incrementRetainer && p.retainer
              ? {
                  ...p.retainer,
                  videoSelesaiBulanIni: p.retainer.videoSelesaiBulanIni + 1,
                }
              : p.retainer;
          return {
            ...p,
            retainer: nextRetainer,
            daftarVideoSelesai: [item, ...(p.daftarVideoSelesai || [])],
            updatedAt: getTodayISO(),
          };
        }),
      }));
      showToast('Tautan video selesai ditambahkan.', 'success');
    },
    [showToast]
  );

  const deleteCompletedVideo = useCallback((projectId: string, videoId: string) => {
    setData((prev) => ({
      ...prev,
      projects: prev.projects.map((p) =>
        p.id === projectId
          ? {
              ...p,
              daftarVideoSelesai: (p.daftarVideoSelesai || []).filter(
                (v) => v.id !== videoId
              ),
              updatedAt: getTodayISO(),
            }
          : p
      ),
    }));
  }, []);

  // --- Settings Actions ---
  const updateStudioProfile = useCallback(
    (studio: StudioProfile) => {
      setData((prev) => ({
        ...prev,
        settings: { ...prev.settings, studio },
      }));
      showToast('Profil studio disimpan.', 'success');
    },
    [showToast]
  );

  const savePackage = useCallback(
    (pkg: Omit<PackageItem, 'id'> & { id?: string }) => {
      setData((prev) => {
        const exists = pkg.id && prev.settings.packages.some((p) => p.id === pkg.id);
        const packages = exists
          ? prev.settings.packages.map((p) =>
              p.id === pkg.id ? ({ ...pkg, id: pkg.id } as PackageItem) : p
            )
          : [
              ...prev.settings.packages,
              {
                ...pkg,
                id: generateNextId(
                  'PKG-',
                  prev.settings.packages.map((p) => p.id)
                ),
              },
            ];
        return { ...prev, settings: { ...prev.settings, packages } };
      });
      showToast('Daftar paket diperbarui.', 'success');
    },
    [showToast]
  );

  const deletePackage = useCallback(
    (id: string) => {
      setData((prev) => ({
        ...prev,
        settings: {
          ...prev.settings,
          packages: prev.settings.packages.filter((p) => p.id !== id),
        },
      }));
      showToast('Paket dihapus.', 'success');
    },
    [showToast]
  );

  const saveAddon = useCallback(
    (addon: Omit<AddonItem, 'id'> & { id?: string }) => {
      setData((prev) => {
        const exists = addon.id && prev.settings.addons.some((a) => a.id === addon.id);
        const addons = exists
          ? prev.settings.addons.map((a) =>
              a.id === addon.id ? ({ ...addon, id: addon.id } as AddonItem) : a
            )
          : [
              ...prev.settings.addons,
              {
                ...addon,
                id: generateNextId(
                  'ADD-',
                  prev.settings.addons.map((a) => a.id)
                ),
              },
            ];
        return { ...prev, settings: { ...prev.settings, addons } };
      });
      showToast('Daftar add-on diperbarui.', 'success');
    },
    [showToast]
  );

  const deleteAddon = useCallback(
    (id: string) => {
      setData((prev) => ({
        ...prev,
        settings: {
          ...prev.settings,
          addons: prev.settings.addons.filter((a) => a.id !== id),
        },
      }));
      showToast('Add-on dihapus.', 'success');
    },
    [showToast]
  );

  const resetCatalogToDefault = useCallback(() => {
    setData((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        packages: structuredClone(DEFAULT_PACKAGES),
        addons: structuredClone(DEFAULT_ADDONS),
      },
    }));
    showToast('Pricelist dikembalikan ke daftar resmi Ruma Diary.', 'success');
  }, [showToast]);

  const updateWhatsAppTemplates = useCallback(
    (whatsappTemplates: WhatsAppTemplate[]) => {
      setData((prev) => ({
        ...prev,
        settings: { ...prev.settings, whatsappTemplates },
      }));
      showToast('Template WhatsApp disimpan.', 'success');
    },
    [showToast]
  );

  const syncWithCloudNow = useCallback(async () => {
    const result = await reconcileWithCloud({ silent: false });
    if (!result.configured) {
      showToast(
        'Cloud Sync belum terhubung di Vercel. Hubungkan Upstash Redis di Vercel Storage atau gunakan Kode Transfer.',
        'default'
      );
      return;
    }
    if (result.error) {
      showToast(result.error, 'error');
      return;
    }
    if (result.direction === 'pull') {
      showToast('Data terbaru dari perangkat lain berhasil ditarik.', 'success');
    } else if (result.direction === 'push') {
      showToast('Data perangkat ini berhasil diunggah ke cloud.', 'success');
    } else {
      showToast('Semua data Desktop & Mobile sudah sinkron.', 'success');
    }
  }, [reconcileWithCloud, showToast]);

  const createSyncCode = useCallback(() => {
    return encodeSyncCode(data);
  }, [data]);

  const applySyncCode = useCallback(
    (rawCode: string) => {
      try {
        const imported = withAutoSyncedInvoices(decodeSyncCode(rawCode));
        setData(imported);
        showToast(
          `Berhasil sinkron ${imported.clients.length} klien & ${imported.projects.length} proyek.`,
          'success'
        );
        return { ok: true };
      } catch (error) {
        const msg =
          error instanceof Error ? error.message : 'Kode sinkronisasi tidak valid.';
        showToast(msg, 'error');
        return { ok: false, error: msg };
      }
    },
    [showToast]
  );

  const exportDataJSON = useCallback(() => {
    return storageRepository.exportJSON(data);
  }, [data]);

  const importDataJSON = useCallback(
    (rawJson: string) => {
      try {
        const imported = storageRepository.parseImportJSON(rawJson);
        setData(imported);
        showToast('Backup JSON berhasil diimpor.', 'success');
        return { ok: true };
      } catch (error) {
        const msg = error instanceof Error ? error.message : 'Gagal membaca file JSON.';
        showToast(msg, 'error');
        return { ok: false, error: msg };
      }
    },
    [showToast]
  );

  // --- Invoices ---
  const invoices = useMemo(() => data.invoices ?? [], [data.invoices]);

  const getInvoiceById = useCallback(
    (id: string) => invoices.find((inv) => inv.id === id),
    [invoices]
  );

  const addInvoice = useCallback(
    (input: Omit<InvoiceRecord, 'id' | 'createdAt'>): InvoiceRecord => {
      const year = new Date().getFullYear();
      const id = generateNextId(
        `INV-${year}-`,
        (data.invoices ?? []).map((inv) => inv.id)
      );
      const created: InvoiceRecord = {
        ...input,
        id,
        createdAt: getTodayISO(),
      };
      setData((prev) => ({
        ...prev,
        invoices: [created, ...(prev.invoices ?? [])],
      }));
      showToast(`Invoice ${id} berhasil dibuat.`, 'success');
      return created;
    },
    [data.invoices, showToast]
  );

  const updateInvoice = useCallback(
    (id: string, patch: Partial<Omit<InvoiceRecord, 'id'>>) => {
      setData((prev) => ({
        ...prev,
        invoices: (prev.invoices ?? []).map((inv) =>
          inv.id === id ? { ...inv, ...patch } : inv
        ),
      }));
      showToast(`Invoice ${id} diperbarui.`, 'success');
    },
    [showToast]
  );

  const toggleInvoicePaid = useCallback(
    (id: string) => {
      const today = getTodayISO();
      let nextPaid = false;
      setData((prev) => {
        const targetInv = (prev.invoices ?? []).find((inv) => inv.id === id);
        if (!targetInv) return prev;
        nextPaid = targetInv.status !== 'Lunas';

        const updatedInvoices = (prev.invoices ?? []).map((inv) =>
          inv.id === id
            ? {
                ...inv,
                status: nextPaid ? ('Lunas' as const) : ('Belum Bayar' as const),
                tanggalLunas: nextPaid ? today : undefined,
              }
            : inv
        );

        // Sync ALL linked projects (supports consolidated multi-project invoices!)
        const links = targetInv.billingLinks ?? [];
        const fallbackProjectIds = Array.from(
          new Set([
            ...(targetInv.projectIds ?? []),
            ...(targetInv.projectId ? [targetInv.projectId] : []),
          ])
        );

        const updatedProjects = prev.projects.map((p) => {
          const projectLinks = links.filter((l) => l.projectId === p.id);

          if (projectLinks.length > 0) {
            let nextProject = p;
            for (const link of projectLinks) {
              if (link.type === 'one-time' && nextProject.skemaPembayaran === 'Per-Proyek') {
                nextProject = {
                  ...nextProject,
                  status:
                    nextPaid && nextProject.status === 'Menunggu Pelunasan'
                      ? 'Selesai / Arsip'
                      : nextProject.status,
                  keuangan: recalculateFinance({
                    ...nextProject.keuangan,
                    isPaid: nextPaid,
                    tanggalLunas: nextPaid ? today : undefined,
                  }),
                  updatedAt: today,
                };
              } else if (
                link.type === 'retainer' &&
                nextProject.retainer &&
                link.itemId
              ) {
                nextProject = {
                  ...nextProject,
                  retainer: {
                    ...nextProject.retainer,
                    riwayatTagihan: nextProject.retainer.riwayatTagihan.map((r) =>
                      r.id === link.itemId
                        ? {
                            ...r,
                            status: nextPaid ? 'Lunas' : 'Belum Bayar',
                            tanggalBayar: nextPaid ? today : undefined,
                          }
                        : r
                    ),
                  },
                  updatedAt: today,
                };
              } else if (
                link.type === 'termin' &&
                nextProject.kontrak &&
                link.itemId
              ) {
                nextProject = {
                  ...nextProject,
                  kontrak: {
                    ...nextProject.kontrak,
                    daftarTermin: nextProject.kontrak.daftarTermin.map((t) =>
                      t.id === link.itemId
                        ? {
                            ...t,
                            status: nextPaid ? 'Lunas' : 'Belum Bayar',
                            tanggalBayar: nextPaid ? today : undefined,
                          }
                        : t
                    ),
                  },
                  updatedAt: today,
                };
              }
            }
            return nextProject;
          }

          if (
            fallbackProjectIds.includes(p.id) &&
            p.skemaPembayaran === 'Per-Proyek'
          ) {
            return {
              ...p,
              status:
                nextPaid && p.status === 'Menunggu Pelunasan'
                  ? 'Selesai / Arsip'
                  : p.status,
              keuangan: recalculateFinance({
                ...p.keuangan,
                isPaid: nextPaid,
                tanggalLunas: nextPaid ? today : undefined,
              }),
              updatedAt: today,
            };
          }

          return p;
        });

        return {
          ...prev,
          invoices: updatedInvoices,
          projects: updatedProjects,
        };
      });
      showToast(
        nextPaid
          ? `Invoice ${id} ditandai LUNAS.`
          : `Status invoice ${id} diubah ke Belum Bayar.`,
        'success'
      );
    },
    [showToast]
  );

  const deleteInvoice = useCallback(
    (id: string) => {
      setData((prev) => ({
        ...prev,
        invoices: (prev.invoices ?? []).filter((inv) => inv.id !== id),
      }));
      showToast(`Invoice ${id} dihapus.`);
    },
    [showToast]
  );

  const resetToSeedData = useCallback(() => {
    const fresh = storageRepository.reset();
    setData(fresh);
    showToast('Seluruh data berhasil direset ke kondisi kosong.', 'success');
  }, [showToast]);

  const value = useMemo<AppContextValue>(
    () => ({
      clients: data.clients,
      projects: data.projects,
      invoices,
      settings: data.settings,
      toasts,
      showToast,
      dismissToast,
      setTheme,
      setAccentColor,
      setCursorStyle,
      setWallpaper,
      getClientById,
      addClient,
      updateClient,
      deleteClient,
      getProjectById,
      getPackageById,
      addProject,
      updateProject,
      updateProjectStatus,
      markProjectPaidInFull,
      addRevisionLog,
      toggleRevisionDone,
      deleteRevisionLog,
      deleteProject,
      adjustRetainerVideoCount,
      resetRetainerVideoCount,
      updateRetainerStatus,
      addMonthlyBillingEntry,
      markMonthlyEntryPaid,
      updateMonthlyEntryProof,
      deleteMonthlyEntry,
      addContractInstallment,
      markInstallmentPaid,
      updateInstallmentProof,
      deleteContractInstallment,
      addCompletedVideo,
      deleteCompletedVideo,
      getInvoiceById,
      addInvoice,
      updateInvoice,
      toggleInvoicePaid,
      deleteInvoice,
      updateStudioProfile,
      savePackage,
      deletePackage,
      saveAddon,
      deleteAddon,
      resetCatalogToDefault,
      updateWhatsAppTemplates,
      cloudSyncStatus,
      lastSyncedAt,
      detectedCloudEnvKeys,
      syncWithCloudNow,
      createSyncCode,
      applySyncCode,
      exportDataJSON,
      importDataJSON,
      resetToSeedData,
    }),
    [
      data.clients,
      data.projects,
      invoices,
      data.settings,
      toasts,
      showToast,
      dismissToast,
      setTheme,
      setAccentColor,
      setCursorStyle,
      setWallpaper,
      getClientById,
      addClient,
      updateClient,
      deleteClient,
      getProjectById,
      getPackageById,
      addProject,
      updateProject,
      updateProjectStatus,
      markProjectPaidInFull,
      addRevisionLog,
      toggleRevisionDone,
      deleteRevisionLog,
      deleteProject,
      adjustRetainerVideoCount,
      resetRetainerVideoCount,
      updateRetainerStatus,
      addMonthlyBillingEntry,
      markMonthlyEntryPaid,
      updateMonthlyEntryProof,
      deleteMonthlyEntry,
      addContractInstallment,
      markInstallmentPaid,
      updateInstallmentProof,
      deleteContractInstallment,
      addCompletedVideo,
      deleteCompletedVideo,
      getInvoiceById,
      addInvoice,
      updateInvoice,
      toggleInvoicePaid,
      deleteInvoice,
      updateStudioProfile,
      savePackage,
      deletePackage,
      saveAddon,
      deleteAddon,
      resetCatalogToDefault,
      updateWhatsAppTemplates,
      cloudSyncStatus,
      lastSyncedAt,
      detectedCloudEnvKeys,
      syncWithCloudNow,
      createSyncCode,
      applySyncCode,
      exportDataJSON,
      importDataJSON,
      resetToSeedData,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp harus digunakan di dalam AppProvider');
  return ctx;
}

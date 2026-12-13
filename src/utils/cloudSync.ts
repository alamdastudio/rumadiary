import type { AppDataSnapshot } from '../types';
import { validateAndMigrateSnapshot } from '../repositories/storageRepository';

export type CloudSyncStatus =
  | 'checking'
  | 'synced'
  | 'syncing'
  | 'local-only'
  | 'error';

const LOCAL_UPDATED_AT_KEY = 'rumadiary_local_updated_at_v1';
const SYNC_CODE_PREFIX = 'RUMA-SYNC-V1:';
const API_ENDPOINT = '/api/studio-data';

export function getLocalUpdatedAt(): number {
  try {
    const raw = window.localStorage.getItem(LOCAL_UPDATED_AT_KEY);
    const num = raw ? Number(raw) : 0;
    return Number.isFinite(num) && num > 0 ? num : 0;
  } catch {
    return 0;
  }
}

export function setLocalUpdatedAt(timestamp: number): void {
  try {
    window.localStorage.setItem(LOCAL_UPDATED_AT_KEY, String(timestamp));
  } catch {
    // ignore storage errors
  }
}

export function hasMeaningfulStudioData(snapshot: AppDataSnapshot | null | undefined): boolean {
  if (!snapshot) return false;
  return (
    snapshot.clients.length > 0 ||
    snapshot.projects.length > 0 ||
    (snapshot.invoices?.length ?? 0) > 0
  );
}

export type SyncDirection = 'pull' | 'push' | 'noop';

/**
 * Safe non-destructive conflict resolution between local device data and cloud snapshot.
 * Guarantees an empty phone will NEVER wipe populated desktop records, and an empty cloud
 * will automatically initialize from whichever device already has client/project data.
 */
export function resolveSyncDirection(params: {
  localData: AppDataSnapshot;
  localUpdatedAt: number;
  cloudData: AppDataSnapshot | null;
  cloudUpdatedAt: number;
}): SyncDirection {
  const localHasData = hasMeaningfulStudioData(params.localData);
  const cloudHasData = hasMeaningfulStudioData(params.cloudData);

  if (!params.cloudData || !cloudHasData) {
    return localHasData ? 'push' : 'noop';
  }

  if (!localHasData && cloudHasData) {
    return 'pull';
  }

  if (params.cloudUpdatedAt > params.localUpdatedAt) {
    return 'pull';
  }

  if (params.localUpdatedAt > params.cloudUpdatedAt) {
    return 'push';
  }

  return 'noop';
}

export interface CloudFetchResult {
  configured: boolean;
  snapshot: AppDataSnapshot | null;
  updatedAt: number;
  detectedEnvKeys?: string[];
  error?: string;
}

export async function fetchCloudStudioSnapshot(): Promise<CloudFetchResult> {
  try {
    const res = await fetch(API_ENDPOINT, {
      method: 'GET',
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    });

    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      // Local Vite dev server without Vercel API functions returns index.html
      return { configured: false, snapshot: null, updatedAt: 0 };
    }

    const payload = (await res.json()) as {
      configured?: boolean;
      snapshot?: unknown;
      updatedAt?: number;
      detectedEnvKeys?: string[];
      error?: string;
    };

    if (!payload.configured) {
      return {
        configured: false,
        snapshot: null,
        updatedAt: 0,
        detectedEnvKeys: Array.isArray(payload.detectedEnvKeys)
          ? payload.detectedEnvKeys
          : [],
      };
    }

    if (!res.ok) {
      return {
        configured: true,
        snapshot: null,
        updatedAt: 0,
        error: payload.error || 'Gagal menghubungi server sinkronisasi.',
      };
    }

    const migrated = payload.snapshot
      ? validateAndMigrateSnapshot(payload.snapshot)
      : null;

    return {
      configured: true,
      snapshot: migrated,
      updatedAt: typeof payload.updatedAt === 'number' ? payload.updatedAt : 0,
    };
  } catch {
    return { configured: false, snapshot: null, updatedAt: 0 };
  }
}

export async function pushCloudStudioSnapshot(
  data: AppDataSnapshot,
  updatedAt: number
): Promise<{ configured: boolean; ok: boolean; updatedAt: number; error?: string }> {
  try {
    const deviceLabel =
      typeof navigator !== 'undefined' && /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent)
        ? 'mobile'
        : 'desktop';

    const res = await fetch(API_ENDPOINT, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ data, updatedAt, deviceLabel }),
    });

    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return { configured: false, ok: false, updatedAt };
    }

    const payload = (await res.json()) as {
      configured?: boolean;
      ok?: boolean;
      updatedAt?: number;
      error?: string;
    };

    if (!payload.configured) {
      return { configured: false, ok: false, updatedAt };
    }

    return {
      configured: true,
      ok: Boolean(res.ok && payload.ok),
      updatedAt: typeof payload.updatedAt === 'number' ? payload.updatedAt : updatedAt,
      error: payload.error,
    };
  } catch {
    return {
      configured: true,
      ok: false,
      updatedAt,
      error: 'Koneksi ke server cloud terputus sementara.',
    };
  }
}

/**
 * Compact UTF-8 Base64 Sync Code for instant 1-tap Desktop <-> Mobile transfer
 * even before Upstash Redis cloud storage is connected on Vercel.
 */
export function encodeSyncCode(snapshot: AppDataSnapshot): string {
  const json = JSON.stringify({
    ...snapshot,
    exportedAt: new Date().toISOString(),
  });
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return `${SYNC_CODE_PREFIX}${btoa(binary)}`;
}

export function decodeSyncCode(rawInput: string): AppDataSnapshot {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    throw new Error('Kode sinkronisasi masih kosong.');
  }

  // Also accept raw exported JSON seamlessly
  if (trimmed.startsWith('{')) {
    const parsed: unknown = JSON.parse(trimmed);
    return validateAndMigrateSnapshot(parsed);
  }

  if (!trimmed.startsWith(SYNC_CODE_PREFIX)) {
    throw new Error(
      'Format kode tidak dikenali. Pastikan menyalin kode utuh yang diawali RUMA-SYNC-V1:'
    );
  }

  const base64 = trimmed.slice(SYNC_CODE_PREFIX.length).replace(/\s+/g, '');
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const json = new TextDecoder().decode(bytes);
  const parsed: unknown = JSON.parse(json);
  return validateAndMigrateSnapshot(parsed);
}

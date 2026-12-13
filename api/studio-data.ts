/**
 * Vercel Serverless Function: /api/studio-data
 * Cross-device cloud persistence for Ruma Diary Studio (Desktop <-> Mobile sync).
 * Auto-detects Upstash Redis / Vercel KV REST credentials under standard OR custom
 * Vercel Marketplace environment prefixes (e.g. UPSTASH_REDIS_REST_*, KV_REST_API_*,
 * <CUSTOM>_KV_REST_API_*, <CUSTOM>_REDIS_REST_*).
 */

const REDIS_DATA_KEY = 'rumadiary:studio:snapshot:v1';
const MAX_PAYLOAD_BYTES = 3_800_000; // safely inside Vercel 4.5 MB body limit

interface RedisEnv {
  url: string;
  token: string;
  sourceKey: string;
}

function getRedisEnv(): RedisEnv | null {
  // 1. Standard well-known env var pairs first
  const standardPairs: [string, string][] = [
    ['UPSTASH_REDIS_REST_URL', 'UPSTASH_REDIS_REST_TOKEN'],
    ['KV_REST_API_URL', 'KV_REST_API_TOKEN'],
    ['REDIS_REST_API_URL', 'REDIS_REST_API_TOKEN'],
    ['REDIS_REST_URL', 'REDIS_REST_TOKEN'],
  ];

  for (const [urlKey, tokenKey] of standardPairs) {
    const url = process.env[urlKey]?.trim();
    const token = process.env[tokenKey]?.trim();
    if (url && token && url.startsWith('https://')) {
      return { url: url.replace(/\/+$/, ''), token, sourceKey: urlKey };
    }
  }

  // 2. Dynamic scan for custom Vercel Storage prefixes (e.g. RUMA_KV_REST_API_URL, STUDIO_REST_URL)
  const keys = Object.keys(process.env);
  for (const key of keys) {
    if (!/(?:REST_API_URL|REST_URL)$/i.test(key)) continue;
    const url = process.env[key]?.trim();
    if (!url || !url.startsWith('https://')) continue;

    const tokenKey = key.replace(/URL$/i, 'TOKEN');
    const token = process.env[tokenKey]?.trim();
    if (token) {
      return { url: url.replace(/\/+$/, ''), token, sourceKey: key };
    }
  }

  return null;
}

/**
 * Returns ONLY non-secret storage-related environment variable NAMES (never values)
 * so the admin can immediately tell whether Vercel Storage is attached & redeployed.
 */
function getDetectedStorageEnvNames(): string[] {
  return Object.keys(process.env)
    .filter(
      (k) =>
        /(?:UPSTASH|REDIS|KV|BLOB|POSTGRES|DATABASE|SUPABASE|NEON)/i.test(k) &&
        Boolean(process.env[k]?.trim())
    )
    .sort()
    .slice(0, 12);
}

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store, no-cache, must-revalidate',
    },
  });
}

function checkOptionalSyncSecret(request: Request): boolean {
  const expected = process.env.STUDIO_SYNC_SECRET;
  if (!expected) return true;
  const provided = request.headers.get('x-rumadiary-sync-secret') || '';
  return provided === expected;
}

async function runRedisCommand(env: RedisEnv, command: unknown[]): Promise<unknown> {
  const res = await fetch(env.url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(command),
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    throw new Error(`Upstash REST error ${res.status}: ${detail.slice(0, 200)}`);
  }

  const body = (await res.json()) as { result?: unknown; error?: string };
  if (body.error) {
    throw new Error(`Upstash command error: ${body.error}`);
  }
  return body.result;
}

export async function GET(request: Request): Promise<Response> {
  try {
    if (!checkOptionalSyncSecret(request)) {
      return jsonResponse({ configured: true, error: 'Unauthorized' }, 401);
    }

    const env = getRedisEnv();
    if (!env) {
      return jsonResponse({
        configured: false,
        snapshot: null,
        updatedAt: 0,
        detectedEnvKeys: getDetectedStorageEnvNames(),
      });
    }

    const raw = await runRedisCommand(env, ['GET', REDIS_DATA_KEY]);
    if (typeof raw !== 'string' || !raw.trim()) {
      return jsonResponse({
        configured: true,
        provider: env.sourceKey,
        snapshot: null,
        updatedAt: 0,
      });
    }

    const parsed = JSON.parse(raw) as {
      data?: unknown;
      updatedAt?: number;
      deviceLabel?: string;
    };

    return jsonResponse({
      configured: true,
      provider: env.sourceKey,
      snapshot: parsed.data ?? null,
      updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : 0,
      deviceLabel: parsed.deviceLabel || null,
    });
  } catch (error) {
    console.error('[api/studio-data GET] Failed to load cloud snapshot:', error);
    return jsonResponse(
      {
        configured: true,
        error: 'Gagal membaca data cloud studio.',
      },
      500
    );
  }
}

export async function PUT(request: Request): Promise<Response> {
  try {
    if (!checkOptionalSyncSecret(request)) {
      return jsonResponse({ configured: true, error: 'Unauthorized' }, 401);
    }

    const env = getRedisEnv();
    if (!env) {
      return jsonResponse(
        {
          configured: false,
          ok: false,
          detectedEnvKeys: getDetectedStorageEnvNames(),
        },
        200
      );
    }

    const rawText = await request.text();
    if (rawText.length > MAX_PAYLOAD_BYTES) {
      return jsonResponse(
        {
          configured: true,
          ok: false,
          error: 'Ukuran data melebihi batas sinkronisasi cloud (3,8 MB).',
        },
        413
      );
    }

    const body = JSON.parse(rawText) as {
      data?: { clients?: unknown; projects?: unknown };
      updatedAt?: number;
      deviceLabel?: string;
    };

    if (
      !body ||
      !body.data ||
      !Array.isArray(body.data.clients) ||
      !Array.isArray(body.data.projects)
    ) {
      return jsonResponse(
        { configured: true, ok: false, error: 'Format snapshot studio tidak valid.' },
        400
      );
    }

    const updatedAt =
      typeof body.updatedAt === 'number' && Number.isFinite(body.updatedAt)
        ? body.updatedAt
        : Date.now();

    const envelope = {
      data: body.data,
      updatedAt,
      deviceLabel: typeof body.deviceLabel === 'string' ? body.deviceLabel.slice(0, 60) : 'web',
    };

    await runRedisCommand(env, ['SET', REDIS_DATA_KEY, JSON.stringify(envelope)]);

    return jsonResponse({
      configured: true,
      ok: true,
      provider: env.sourceKey,
      updatedAt,
    });
  } catch (error) {
    console.error('[api/studio-data PUT] Failed to save cloud snapshot:', error);
    return jsonResponse(
      {
        configured: true,
        ok: false,
        error: 'Gagal menyimpan data ke cloud studio.',
      },
      500
    );
  }
}

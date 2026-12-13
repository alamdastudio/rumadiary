/**
 * Personal Studio Administrator Authentication Helper
 * Uses isolated storage keys so client, project, and invoice records in
 * `alamda_studio_clean_v2` are NEVER touched or reset.
 */

export const ADMIN_AUTH_CONFIG_KEY = 'rumadiary_admin_auth_v1';
export const ADMIN_SESSION_KEY = 'rumadiary_admin_session_v1';

export const DEFAULT_ADMIN_USERNAME = 'admin';
const DEFAULT_ADMIN_SALT = 'rumadiary-studio-admin-v1';

export interface AdminAuthConfig {
  username: string;
  passwordHash: string;
  updatedAt: string;
}

export interface AdminSessionRecord {
  username: string;
  tokenHash: string;
  signedInAt: string;
  remember: boolean;
}

// Pure-JS SHA-256 fallback for environments where Web Crypto subtle is unavailable (e.g. non-HTTPS LAN)
function sha256Fallback(message: string): string {
  const bytes = new TextEncoder().encode(message);
  const K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ]);
  const H = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ]);

  const bitLen = bytes.length * 8;
  const totalLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const padded = new Uint8Array(totalLen);
  padded.set(bytes);
  padded[bytes.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(totalLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(totalLen - 4, bitLen >>> 0, false);

  const W = new Uint32Array(64);
  for (let offset = 0; offset < totalLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      W[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const s0 = ((W[i - 15] >>> 7) | (W[i - 15] << 25)) ^ ((W[i - 15] >>> 18) | (W[i - 15] << 14)) ^ (W[i - 15] >>> 3);
      const s1 = ((W[i - 2] >>> 17) | (W[i - 2] << 15)) ^ ((W[i - 2] >>> 19) | (W[i - 2] << 13)) ^ (W[i - 2] >>> 10);
      W[i] = (W[i - 16] + s0 + W[i - 7] + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K[i] + W[i]) >>> 0;
      const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;
      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }
    H[0] = (H[0] + a) >>> 0;
    H[1] = (H[1] + b) >>> 0;
    H[2] = (H[2] + c) >>> 0;
    H[3] = (H[3] + d) >>> 0;
    H[4] = (H[4] + e) >>> 0;
    H[5] = (H[5] + f) >>> 0;
    H[6] = (H[6] + g) >>> 0;
    H[7] = (H[7] + h) >>> 0;
  }

  return Array.from(H)
    .map((n) => n.toString(16).padStart(8, '0'))
    .join('');
}

export async function hashAdminCredentials(
  username: string,
  password: string
): Promise<string> {
  const normalizedUser = username.trim().toLowerCase();
  const payload = `${DEFAULT_ADMIN_SALT}:${normalizedUser}:${password}`;

  try {
    if (typeof crypto !== 'undefined' && crypto.subtle) {
      const data = new TextEncoder().encode(payload);
      const digest = await crypto.subtle.digest('SHA-256', data);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
  } catch {
    // fall back to pure-JS SHA-256
  }

  return sha256Fallback(payload);
}

// Precomputed SHA-256 for default initial admin credentials (`admin` / `rumadiary2026`)
const DEFAULT_PASSWORD_HASH = sha256Fallback(
  `${DEFAULT_ADMIN_SALT}:${DEFAULT_ADMIN_USERNAME}:rumadiary2026`
);

export function getAdminAuthConfig(): AdminAuthConfig {
  try {
    const raw = window.localStorage.getItem(ADMIN_AUTH_CONFIG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AdminAuthConfig>;
      if (
        typeof parsed.username === 'string' &&
        parsed.username.trim().length > 0 &&
        typeof parsed.passwordHash === 'string' &&
        parsed.passwordHash.length === 64
      ) {
        return {
          username: parsed.username.trim(),
          passwordHash: parsed.passwordHash,
          updatedAt: parsed.updatedAt || new Date().toISOString(),
        };
      }
    }
  } catch {
    // ignore storage read error
  }

  return {
    username: DEFAULT_ADMIN_USERNAME,
    passwordHash: DEFAULT_PASSWORD_HASH,
    updatedAt: 'default',
  };
}

export function isUsingDefaultAdminPassword(): boolean {
  const cfg = getAdminAuthConfig();
  return (
    cfg.username.toLowerCase() === DEFAULT_ADMIN_USERNAME &&
    cfg.passwordHash === DEFAULT_PASSWORD_HASH
  );
}

export function getActiveAdminSession(): AdminSessionRecord | null {
  const cfg = getAdminAuthConfig();
  const parseSession = (raw: string | null): AdminSessionRecord | null => {
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw) as Partial<AdminSessionRecord>;
      if (
        typeof parsed.username === 'string' &&
        typeof parsed.tokenHash === 'string' &&
        parsed.username.trim().toLowerCase() === cfg.username.trim().toLowerCase() &&
        parsed.tokenHash === cfg.passwordHash
      ) {
        return {
          username: parsed.username,
          tokenHash: parsed.tokenHash,
          signedInAt: parsed.signedInAt || new Date().toISOString(),
          remember: Boolean(parsed.remember),
        };
      }
    } catch {
      return null;
    }
    return null;
  };

  try {
    const fromSession = parseSession(window.sessionStorage.getItem(ADMIN_SESSION_KEY));
    if (fromSession) return fromSession;
    const fromLocal = parseSession(window.localStorage.getItem(ADMIN_SESSION_KEY));
    if (fromLocal) return fromLocal;
  } catch {
    // ignore storage access errors
  }

  return null;
}

export async function verifyAndSignInAdmin(
  username: string,
  password: string,
  remember: boolean
): Promise<{ ok: boolean; error?: string; session?: AdminSessionRecord }> {
  const cleanUser = username.trim();
  if (!cleanUser || !password) {
    return { ok: false, error: 'Masukkan username dan kata sandi administrator.' };
  }

  const cfg = getAdminAuthConfig();
  const candidateHash = await hashAdminCredentials(cleanUser, password);

  if (
    cleanUser.toLowerCase() !== cfg.username.trim().toLowerCase() ||
    candidateHash !== cfg.passwordHash
  ) {
    return {
      ok: false,
      error: 'Username atau kata sandi administrator tidak sesuai.',
    };
  }

  const session: AdminSessionRecord = {
    username: cfg.username,
    tokenHash: cfg.passwordHash,
    signedInAt: new Date().toISOString(),
    remember,
  };

  try {
    window.sessionStorage.removeItem(ADMIN_SESSION_KEY);
    window.localStorage.removeItem(ADMIN_SESSION_KEY);
    const target = remember ? window.localStorage : window.sessionStorage;
    target.setItem(ADMIN_SESSION_KEY, JSON.stringify(session));
  } catch {
    // allow in-memory session even if browser restricts storage
  }

  return { ok: true, session };
}

export function signOutAdmin(): void {
  try {
    window.sessionStorage.removeItem(ADMIN_SESSION_KEY);
    window.localStorage.removeItem(ADMIN_SESSION_KEY);
  } catch {
    // ignore
  }
  window.dispatchEvent(new CustomEvent('rumadiary-admin-lock'));
}

export async function updateAdminCredentials(params: {
  currentPassword: string;
  newUsername: string;
  newPassword: string;
}): Promise<{ ok: boolean; error?: string }> {
  const cfg = getAdminAuthConfig();
  const currentHash = await hashAdminCredentials(cfg.username, params.currentPassword);

  if (currentHash !== cfg.passwordHash) {
    return { ok: false, error: 'Kata sandi saat ini tidak cocok.' };
  }

  const cleanNewUser = params.newUsername.trim();
  if (cleanNewUser.length < 3) {
    return { ok: false, error: 'Username minimal 3 karakter.' };
  }
  if (params.newPassword.length < 6) {
    return { ok: false, error: 'Kata sandi baru minimal 6 karakter.' };
  }

  const nextHash = await hashAdminCredentials(cleanNewUser, params.newPassword);
  const nextConfig: AdminAuthConfig = {
    username: cleanNewUser,
    passwordHash: nextHash,
    updatedAt: new Date().toISOString(),
  };

  try {
    window.localStorage.setItem(ADMIN_AUTH_CONFIG_KEY, JSON.stringify(nextConfig));
    const wasRemembered = Boolean(window.localStorage.getItem(ADMIN_SESSION_KEY));
    const refreshedSession: AdminSessionRecord = {
      username: cleanNewUser,
      tokenHash: nextHash,
      signedInAt: new Date().toISOString(),
      remember: wasRemembered,
    };
    window.sessionStorage.removeItem(ADMIN_SESSION_KEY);
    window.localStorage.removeItem(ADMIN_SESSION_KEY);
    (wasRemembered ? window.localStorage : window.sessionStorage).setItem(
      ADMIN_SESSION_KEY,
      JSON.stringify(refreshedSession)
    );
  } catch {
    return { ok: false, error: 'Gagal menyimpan pengaturan keamanan di perangkat ini.' };
  }

  return { ok: true };
}

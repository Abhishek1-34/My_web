import {
  DownloadTokenRecord,
  FileItem,
  ShortenerMode,
  TokenValidationResult,
} from '../types/file';

const TOKEN_STORAGE_KEY = 'abhixfflive_download_tokens_v1';
const MAX_STORED_TOKENS = 120;

/**
 * Modular One-Time Token & 30-Second Anti-Bypass Engine.
 *
 * Backend migration path (PHP / Node.js):
 * Replace localStorage read/write calls with Redis / SQL table `download_tokens(token, file_id, created_at, used, invalidated_reason)`.
 */

function generateSecureToken(length = 28): string {
  const alphabet = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(length);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('');
  }
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return out;
}

function readTokenStore(): DownloadTokenRecord[] {
  try {
    const raw = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeTokenStore(records: DownloadTokenRecord[]): void {
  try {
    const trimmed = records.slice(0, MAX_STORED_TOKENS);
    localStorage.setItem(TOKEN_STORAGE_KEY, JSON.stringify(trimmed));
  } catch {
    // Ignore storage quota errors
  }
}

export const tokenService = {
  createToken(file: FileItem, effectiveMode: ShortenerMode): DownloadTokenRecord {
    const record: DownloadTokenRecord = {
      token: generateSecureToken(32),
      fileId: file.id,
      fileTitle: file.title,
      createdAt: Date.now(),
      used: false,
      effectiveMode,
    };

    const existing = readTokenStore();
    writeTokenStore([record, ...existing]);
    return record;
  },

  /**
   * Validates a one-time token on `/unlock?token=<TOKEN>&file=<FILE_ID>`.
   * - Must exist and belong to the requested file (if fileId passed).
   * - Must NOT already be used.
   * - Elapsed time since `createdAt` MUST be >= `requiredSeconds` (default 30s).
   *   If < 30s, marks token invalid/expired (`bypass_detected`) and blocks download.
   * - On valid unlock (>= 30s), immediately marks token consumed (`used: true`) so it cannot be reused.
   */
  validateAndConsume(
    tokenStr: string | null,
    fileId: string | null,
    requiredSeconds = 30
  ): TokenValidationResult {
    const cleanToken = tokenStr?.trim() ?? '';
    if (!cleanToken) {
      return {
        valid: false,
        reason: 'missing',
        requiredSeconds,
      };
    }

    const store = readTokenStore();
    const index = store.findIndex(
      (item) => item.token === cleanToken && (!fileId || item.fileId === fileId)
    );

    if (index === -1) {
      return {
        valid: false,
        reason: 'not_found',
        requiredSeconds,
      };
    }

    const record = store[index];

    if (record.used) {
      return {
        valid: false,
        reason:
          record.invalidatedReason === 'bypass_detected' ? 'bypass_detected' : 'already_used',
        elapsedSeconds: record.usedAt
          ? Math.max(0, Math.floor((record.usedAt - record.createdAt) / 1000))
          : undefined,
        requiredSeconds,
        record,
      };
    }

    const now = Date.now();
    const elapsedSeconds = Math.max(0, Math.floor((now - record.createdAt) / 1000));

    if (elapsedSeconds < requiredSeconds) {
      const invalidated: DownloadTokenRecord = {
        ...record,
        used: true,
        usedAt: now,
        invalidatedReason: 'bypass_detected',
      };
      store[index] = invalidated;
      writeTokenStore(store);

      return {
        valid: false,
        reason: 'bypass_detected',
        elapsedSeconds,
        requiredSeconds,
        record: invalidated,
      };
    }

    const consumed: DownloadTokenRecord = {
      ...record,
      used: true,
      usedAt: now,
      invalidatedReason: 'consumed',
    };
    store[index] = consumed;
    writeTokenStore(store);

    return {
      valid: true,
      reason: 'valid',
      elapsedSeconds,
      requiredSeconds,
      record: consumed,
    };
  },

  listTokens(): DownloadTokenRecord[] {
    return readTokenStore();
  },

  clearTokens(): void {
    writeTokenStore([]);
  },
};

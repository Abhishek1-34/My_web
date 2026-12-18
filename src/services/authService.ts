import {
  AdminLoginEventStatus,
  AdminLoginLogEntry,
  AdminResetTokenRecord,
} from '../types/file';

/**
 * Modular Admin Authentication, Locked Gmail Reset & Login Audit Service.
 *
 * Production deployment hook:
 * - Replace `deliverResetEmailHook` with a backend SMTP / Resend / Gmail API endpoint.
 * - Populate `ipLocation` from server headers (`X-Forwarded-For` + GeoIP lookup).
 * - Move password hash verification (`bcrypt` / `argon2`) to the server.
 */

export const AUTHORIZED_ADMIN_GMAIL = 'abhishek.ffyt0o@gmail.com';
const DEFAULT_ADMIN_PASSWORD = 'sainiabhi15';

const AUTH_STORAGE_KEYS = {
  PASSWORD: 'abhixfflive_admin_password_v2',
  RESET_TOKENS: 'abhixfflive_admin_reset_tokens_v1',
  LOGIN_LOGS: 'abhixfflive_admin_login_logs_v1',
};

const MAX_LOGIN_LOGS = 60;
const RESET_TOKEN_TTL_MS = 15 * 60 * 1000; // 15 minutes

function generateOneTimeToken(length = 26): string {
  const chars = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(length);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => chars[b % chars.length]).join('');
  }
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

function detectBrowserAndDevice(): string {
  if (typeof navigator === 'undefined') return 'Unknown Browser';
  const ua = navigator.userAgent;

  let browser = 'Browser';
  if (/Edg\//i.test(ua)) browser = 'Edge';
  else if (/OPR\//i.test(ua)) browser = 'Opera';
  else if (/Chrome\//i.test(ua) && !/Chromium/i.test(ua)) browser = 'Chrome';
  else if (/Firefox\//i.test(ua)) browser = 'Firefox';
  else if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) browser = 'Safari';

  let os = 'Desktop';
  if (/Android/i.test(ua)) os = 'Android Mobile';
  else if (/iPhone|iPad|iPod/i.test(ua)) os = 'iOS Device';
  else if (/Windows/i.test(ua)) os = 'Windows Desktop';
  else if (/Mac OS X|Macintosh/i.test(ua)) os = 'macOS Desktop';
  else if (/Linux/i.test(ua)) os = 'Linux Desktop';

  return `${browser} · ${os}`;
}

function detectPreviewLocation(): string {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return tz ? `Browser Preview (${tz})` : 'Browser Preview (Local Session)';
  } catch {
    return 'Browser Preview (Local Session)';
  }
}

function formatReadableTimestamp(date = new Date()): string {
  try {
    return date.toLocaleString(undefined, {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return date.toISOString();
  }
}

function readPassword(): string {
  try {
    const saved = localStorage.getItem(AUTH_STORAGE_KEYS.PASSWORD);
    if (saved && saved.trim()) {
      return saved;
    }
    localStorage.setItem(AUTH_STORAGE_KEYS.PASSWORD, DEFAULT_ADMIN_PASSWORD);
    return DEFAULT_ADMIN_PASSWORD;
  } catch {
    return DEFAULT_ADMIN_PASSWORD;
  }
}

function writePassword(nextPassword: string): void {
  try {
    localStorage.setItem(AUTH_STORAGE_KEYS.PASSWORD, nextPassword);
  } catch {
    // Ignore storage error
  }
}

function readResetTokens(): AdminResetTokenRecord[] {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEYS.RESET_TOKENS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeResetTokens(tokens: AdminResetTokenRecord[]): void {
  try {
    localStorage.setItem(AUTH_STORAGE_KEYS.RESET_TOKENS, JSON.stringify(tokens.slice(0, 20)));
  } catch {
    // Ignore storage error
  }
}

function readLoginLogs(): AdminLoginLogEntry[] {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEYS.LOGIN_LOGS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLoginLogs(logs: AdminLoginLogEntry[]): void {
  try {
    localStorage.setItem(
      AUTH_STORAGE_KEYS.LOGIN_LOGS,
      JSON.stringify(logs.slice(0, MAX_LOGIN_LOGS))
    );
  } catch {
    // Ignore storage error
  }
}

/**
 * Production Email Delivery Hook (swap for server-side SMTP / Gmail API call).
 */
async function deliverResetEmailHook(payload: {
  to: string;
  resetUrl: string;
  token: string;
}): Promise<{ delivered: boolean; mode: 'preview-simulation' }> {
  // Always enforce locked Admin Gmail recipient
  if (payload.to !== AUTHORIZED_ADMIN_GMAIL) {
    throw new Error('Unauthorized reset email recipient.');
  }
  await new Promise((resolve) => setTimeout(resolve, 300));
  return { delivered: true, mode: 'preview-simulation' };
}

export const authService = {
  getAuthorizedGmail(): string {
    return AUTHORIZED_ADMIN_GMAIL;
  },

  isUsingDefaultPassword(): boolean {
    return readPassword() === DEFAULT_ADMIN_PASSWORD;
  },

  recordLoginEvent(
    status: AdminLoginEventStatus,
    method: string,
    emailOverride?: string
  ): AdminLoginLogEntry {
    const entry: AdminLoginLogEntry = {
      id: `log-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      status,
      email: emailOverride ?? AUTHORIZED_ADMIN_GMAIL,
      method,
      timestamp: formatReadableTimestamp(),
      deviceInfo: detectBrowserAndDevice(),
      ipLocation: detectPreviewLocation(),
    };
    const existing = readLoginLogs();
    writeLoginLogs([entry, ...existing]);
    return entry;
  },

  verifyAdminGmail(inputGmail: string): boolean {
    const normalized = inputGmail.trim().toLowerCase();
    const matched = normalized === AUTHORIZED_ADMIN_GMAIL.toLowerCase();
    if (!matched) {
      this.recordLoginEvent(
        'failed',
        'Invalid Gmail Attempt',
        normalized || '(empty email)'
      );
    }
    return matched;
  },

  verifyAdminPassword(inputPassword: string): boolean {
    const matched = inputPassword.trim() === readPassword();
    this.recordLoginEvent(
      matched ? 'success' : 'failed',
      matched ? '2-Step Gmail + Password Login' : 'Invalid Password Attempt'
    );
    return matched;
  },

  changeAdminPassword(
    currentPassword: string,
    newPassword: string
  ): { ok: boolean; message: string } {
    const current = readPassword();
    if (currentPassword.trim() !== current) {
      return { ok: false, message: 'Current password is incorrect.' };
    }
    const trimmedNew = newPassword.trim();
    if (trimmedNew.length < 6) {
      return { ok: false, message: 'New password must be at least 6 characters long.' };
    }
    if (trimmedNew === current) {
      return { ok: false, message: 'New password must be different from your current password.' };
    }
    writePassword(trimmedNew);
    this.recordLoginEvent('password_changed', 'Admin Panel Password Change');
    return { ok: true, message: 'Admin password updated successfully.' };
  },

  async sendResetLinkToAuthorizedGmail(): Promise<{
    record: AdminResetTokenRecord;
    resetUrl: string;
    mode: 'preview-simulation';
  }> {
    const now = Date.now();
    const record: AdminResetTokenRecord = {
      token: generateOneTimeToken(28),
      email: AUTHORIZED_ADMIN_GMAIL,
      createdAt: now,
      expiresAt: now + RESET_TOKEN_TTL_MS,
      used: false,
    };

    const existing = readResetTokens();
    writeResetTokens([record, ...existing]);

    const origin =
      typeof window !== 'undefined' && window.location.origin
        ? window.location.origin
        : 'https://abhixfflive.app';
    const resetUrl = `${origin}/admin?reset_token=${encodeURIComponent(record.token)}`;

    const delivery = await deliverResetEmailHook({
      to: AUTHORIZED_ADMIN_GMAIL,
      resetUrl,
      token: record.token,
    });

    this.recordLoginEvent('reset_sent', 'Gmail One-Time Reset Link');

    return {
      record,
      resetUrl,
      mode: delivery.mode,
    };
  },

  completePasswordResetWithToken(
    tokenStr: string,
    newPassword: string
  ): { ok: boolean; message: string } {
    const trimmedToken = tokenStr.trim();
    const trimmedNew = newPassword.trim();

    if (!trimmedToken) {
      return { ok: false, message: 'Reset token is missing.' };
    }
    if (trimmedNew.length < 6) {
      return { ok: false, message: 'New password must be at least 6 characters long.' };
    }

    const tokens = readResetTokens();
    const idx = tokens.findIndex(
      (t) => t.token === trimmedToken && t.email === AUTHORIZED_ADMIN_GMAIL
    );
    if (idx === -1) {
      return { ok: false, message: 'Invalid or unrecognized one-time reset token.' };
    }

    const found = tokens[idx];
    if (found.used) {
      return { ok: false, message: 'This one-time reset link has already been used.' };
    }
    if (Date.now() > found.expiresAt) {
      return { ok: false, message: 'This reset link has expired. Request a new link.' };
    }

    tokens[idx] = { ...found, used: true };
    writeResetTokens(tokens);
    writePassword(trimmedNew);
    this.recordLoginEvent('password_changed', 'One-Time Gmail Reset Link');

    return {
      ok: true,
      message: 'Password reset complete. You can now unlock Admin Panel with your new password.',
    };
  },

  listLoginLogs(): AdminLoginLogEntry[] {
    return readLoginLogs();
  },

  clearLoginLogs(): void {
    writeLoginLogs([]);
  },
};

import {
  AdminSettings,
  ChainOrder,
  FileFormat,
  FileItem,
  FileMonetizationOverride,
  FileSourceType,
  LogoSourceType,
  ShortenerMode,
  ShortenerProvider,
  VirusScanStatus,
} from '../types/file';
import { DEFAULT_ADMIN_SETTINGS, DEFAULT_BRAND_LOGO, formatBytes } from './storageService';

export interface NonSecretAdminSettings {
  brandLogoUrl: string;
  globalShortenerMode: ShortenerMode;
  globalSingleProvider: ShortenerProvider;
  globalChainOrder: ChainOrder;
  countdownSeconds: number;
  antiBypassMinSeconds: number;
}

export interface AdminBackupPayload {
  schemaVersion: 1;
  brand: 'ABHIXFFLIVE';
  exportedAt: string;
  files: FileItem[];
  categories: string[];
  settings: NonSecretAdminSettings;
}

export type BackupParseResult =
  | {
      ok: true;
      backup: AdminBackupPayload;
    }
  | {
      ok: false;
      error: string;
    };

const VALID_FORMATS: FileFormat[] = ['APK', 'ZIP', 'PDF', 'EXE', 'DMG', 'TAR.GZ', '7Z', 'MP4'];
const VALID_LOGO_SOURCES: LogoSourceType[] = ['upload', 'url', 'youtube'];
const VALID_FILE_SOURCES: FileSourceType[] = ['direct', 'external'];
const VALID_SHORTENER_MODES: ShortenerMode[] = ['none', 'single', 'chained'];
const VALID_OVERRIDES: FileMonetizationOverride[] = ['global', 'none', 'single', 'chained'];
const VALID_PROVIDERS: ShortenerProvider[] = ['earnlinks', 'vplink'];
const VALID_CHAIN_ORDERS: ChainOrder[] = ['earnlinks-first', 'vplink-first'];
const VALID_SCAN_STATUSES: VirusScanStatus[] = ['clean', 'pending', 'flagged'];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Picks ONLY non-secret settings fields.
 * Never includes earnLinksApiKey, vpLinkApiKey, passwords, or tokens.
 */
export function extractNonSecretSettings(settings: AdminSettings): NonSecretAdminSettings {
  return {
    brandLogoUrl: settings.brandLogoUrl || DEFAULT_BRAND_LOGO,
    globalShortenerMode: settings.globalShortenerMode ?? DEFAULT_ADMIN_SETTINGS.globalShortenerMode,
    globalSingleProvider:
      settings.globalSingleProvider ?? DEFAULT_ADMIN_SETTINGS.globalSingleProvider,
    globalChainOrder: settings.globalChainOrder ?? DEFAULT_ADMIN_SETTINGS.globalChainOrder,
    countdownSeconds: Number.isFinite(settings.countdownSeconds)
      ? Math.min(10, Math.max(1, Math.round(settings.countdownSeconds)))
      : DEFAULT_ADMIN_SETTINGS.countdownSeconds,
    antiBypassMinSeconds: Number.isFinite(settings.antiBypassMinSeconds)
      ? Math.min(180, Math.max(5, Math.round(settings.antiBypassMinSeconds)))
      : DEFAULT_ADMIN_SETTINGS.antiBypassMinSeconds,
  };
}

export function createBackupPayload(
  files: FileItem[],
  categories: string[],
  settings: AdminSettings
): AdminBackupPayload {
  return {
    schemaVersion: 1,
    brand: 'ABHIXFFLIVE',
    exportedAt: new Date().toISOString(),
    files,
    categories,
    settings: extractNonSecretSettings(settings),
  };
}

export function downloadBackupJson(payload: AdminBackupPayload): string {
  const dateStamp = payload.exportedAt.slice(0, 10);
  const fileName = `abhixfflive-backup-${dateStamp}.json`;
  const jsonString = JSON.stringify(payload, null, 2);

  const blob = new Blob([jsonString], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  return fileName;
}

function sanitizeFileItem(raw: unknown, index: number, fallbackCategory: string): FileItem | null {
  if (!isRecord(raw)) return null;

  const title = typeof raw.title === 'string' ? raw.title.trim() : '';
  if (!title) return null;

  const id =
    typeof raw.id === 'string' && raw.id.trim().length > 0
      ? raw.id.trim()
      : `ax-restored-${Date.now().toString(36)}-${index}`;

  const category =
    typeof raw.category === 'string' &&
    raw.category.trim().length > 0 &&
    raw.category.trim().toLowerCase() !== 'all'
      ? raw.category.trim()
      : fallbackCategory;

  const format: FileFormat = VALID_FORMATS.includes(raw.format as FileFormat)
    ? (raw.format as FileFormat)
    : 'ZIP';

  const sizeBytes =
    typeof raw.sizeBytes === 'number' && Number.isFinite(raw.sizeBytes) && raw.sizeBytes >= 0
      ? raw.sizeBytes
      : 0;

  const sizeLabel =
    typeof raw.sizeLabel === 'string' && raw.sizeLabel.trim().length > 0
      ? raw.sizeLabel.trim()
      : formatBytes(sizeBytes);

  const shortDescription =
    typeof raw.shortDescription === 'string' ? raw.shortDescription.trim() : '';
  const fullDescription =
    typeof raw.fullDescription === 'string' && raw.fullDescription.trim().length > 0
      ? raw.fullDescription.trim()
      : shortDescription;

  const rawLogo = isRecord(raw.logo) ? raw.logo : {};
  const logoSourceType: LogoSourceType = VALID_LOGO_SOURCES.includes(
    rawLogo.sourceType as LogoSourceType
  )
    ? (rawLogo.sourceType as LogoSourceType)
    : 'url';

  const rawFileSource = isRecord(raw.fileSource) ? raw.fileSource : {};
  const fileSourceType: FileSourceType = VALID_FILE_SOURCES.includes(
    rawFileSource.type as FileSourceType
  )
    ? (rawFileSource.type as FileSourceType)
    : 'direct';

  const rawMonetization = isRecord(raw.monetization) ? raw.monetization : {};
  const monetizationMode: FileMonetizationOverride = VALID_OVERRIDES.includes(
    rawMonetization.mode as FileMonetizationOverride
  )
    ? (rawMonetization.mode as FileMonetizationOverride)
    : 'global';

  const rawScan = isRecord(raw.virusScan) ? raw.virusScan : {};
  const scanStatus: VirusScanStatus = VALID_SCAN_STATUSES.includes(
    rawScan.status as VirusScanStatus
  )
    ? (rawScan.status as VirusScanStatus)
    : 'clean';

  const today = new Date().toISOString().split('T')[0];

  return {
    id,
    title,
    version:
      typeof raw.version === 'string' && raw.version.trim().length > 0
        ? raw.version.trim()
        : '1.0',
    category,
    shortDescription,
    fullDescription,
    format,
    sizeBytes,
    sizeLabel,
    uploadDate:
      typeof raw.uploadDate === 'string' && raw.uploadDate.trim().length > 0
        ? raw.uploadDate.trim()
        : today,
    downloadsCount:
      typeof raw.downloadsCount === 'number' &&
      Number.isFinite(raw.downloadsCount) &&
      raw.downloadsCount >= 0
        ? Math.floor(raw.downloadsCount)
        : 0,
    logo: {
      sourceType: logoSourceType,
      rawInput: typeof rawLogo.rawInput === 'string' ? rawLogo.rawInput : '',
      resolvedUrl: typeof rawLogo.resolvedUrl === 'string' ? rawLogo.resolvedUrl : '',
      youtubeVideoId:
        typeof rawLogo.youtubeVideoId === 'string' && rawLogo.youtubeVideoId.trim().length > 0
          ? rawLogo.youtubeVideoId.trim()
          : undefined,
    },
    fileSource:
      fileSourceType === 'direct'
        ? {
            type: 'direct',
            fileName:
              typeof rawFileSource.fileName === 'string' && rawFileSource.fileName.trim().length > 0
                ? rawFileSource.fileName.trim()
                : `${title.replace(/\s+/g, '-')}.${format.toLowerCase()}`,
            simulatedPayloadNote:
              typeof rawFileSource.simulatedPayloadNote === 'string'
                ? rawFileSource.simulatedPayloadNote
                : undefined,
          }
        : {
            type: 'external',
            externalUrl:
              typeof rawFileSource.externalUrl === 'string' ? rawFileSource.externalUrl.trim() : '',
            hostLabel:
              typeof rawFileSource.hostLabel === 'string' && rawFileSource.hostLabel.trim().length > 0
                ? rawFileSource.hostLabel.trim()
                : 'External Host',
          },
    monetization: {
      mode: monetizationMode,
      singleProvider:
        monetizationMode === 'single' &&
        VALID_PROVIDERS.includes(rawMonetization.singleProvider as ShortenerProvider)
          ? (rawMonetization.singleProvider as ShortenerProvider)
          : undefined,
      chainOrder:
        monetizationMode === 'chained' &&
        VALID_CHAIN_ORDERS.includes(rawMonetization.chainOrder as ChainOrder)
          ? (rawMonetization.chainOrder as ChainOrder)
          : undefined,
    },
    virusScan: {
      status: scanStatus,
      scannedAt:
        typeof rawScan.scannedAt === 'string' && rawScan.scannedAt.trim().length > 0
          ? rawScan.scannedAt.trim()
          : today,
      sha256:
        typeof rawScan.sha256 === 'string' && rawScan.sha256.trim().length > 0
          ? rawScan.sha256.trim()
          : '0000000000000000000000000000000000000000000000000000000000000000',
      engineLabel:
        typeof rawScan.engineLabel === 'string' && rawScan.engineLabel.trim().length > 0
          ? rawScan.engineLabel.trim()
          : 'ABHIXFFLIVE Multi-Engine Guard',
    },
  };
}

export function parseAndValidateBackupJson(jsonText: string): BackupParseResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    return {
      ok: false,
      error: 'Invalid JSON file. Please select a valid ABHIXFFLIVE backup .json file.',
    };
  }

  if (!isRecord(parsed)) {
    return { ok: false, error: 'Backup file must contain a JSON object.' };
  }

  if (!Array.isArray(parsed.files)) {
    return { ok: false, error: 'Backup is missing a valid "files" array.' };
  }

  if (!Array.isArray(parsed.categories)) {
    return { ok: false, error: 'Backup is missing a valid "categories" array.' };
  }

  if (!isRecord(parsed.settings)) {
    return { ok: false, error: 'Backup is missing a valid "settings" object.' };
  }

  // Deduplicate & sanitize categories
  const seenCategories = new Set<string>();
  const categories: string[] = [];
  for (const entry of parsed.categories) {
    if (typeof entry !== 'string') continue;
    const trimmed = entry.trim();
    if (!trimmed || trimmed.toLowerCase() === 'all') continue;
    const key = trimmed.toLowerCase();
    if (!seenCategories.has(key)) {
      seenCategories.add(key);
      categories.push(trimmed);
    }
  }

  if (categories.length === 0) {
    return { ok: false, error: 'Backup must include at least one valid category.' };
  }

  const fallbackCategory = categories[0];
  const files: FileItem[] = [];
  for (let i = 0; i < parsed.files.length; i += 1) {
    const sanitized = sanitizeFileItem(parsed.files[i], i, fallbackCategory);
    if (!sanitized) {
      return {
        ok: false,
        error: `Backup contains an invalid file entry at index ${i}. Restore aborted.`,
      };
    }
    files.push(sanitized);

    // Ensure every file's category exists in the category list
    const catKey = sanitized.category.toLowerCase();
    if (!seenCategories.has(catKey)) {
      seenCategories.add(catKey);
      categories.push(sanitized.category);
    }
  }

  // Extract ONLY non-secret settings; ignore any raw API keys if manually added
  const rawSettings = parsed.settings;
  const countdownRaw =
    typeof rawSettings.countdownSeconds === 'number' &&
    Number.isFinite(rawSettings.countdownSeconds)
      ? Math.min(10, Math.max(1, Math.round(rawSettings.countdownSeconds)))
      : DEFAULT_ADMIN_SETTINGS.countdownSeconds;

  const antiBypassRaw =
    typeof rawSettings.antiBypassMinSeconds === 'number' &&
    Number.isFinite(rawSettings.antiBypassMinSeconds)
      ? Math.min(180, Math.max(5, Math.round(rawSettings.antiBypassMinSeconds)))
      : DEFAULT_ADMIN_SETTINGS.antiBypassMinSeconds;

  const nonSecretSettings: NonSecretAdminSettings = {
    brandLogoUrl:
      typeof rawSettings.brandLogoUrl === 'string' && rawSettings.brandLogoUrl.trim().length > 0
        ? rawSettings.brandLogoUrl.trim()
        : DEFAULT_BRAND_LOGO,
    globalShortenerMode: VALID_SHORTENER_MODES.includes(
      rawSettings.globalShortenerMode as ShortenerMode
    )
      ? (rawSettings.globalShortenerMode as ShortenerMode)
      : DEFAULT_ADMIN_SETTINGS.globalShortenerMode,
    globalSingleProvider: VALID_PROVIDERS.includes(
      rawSettings.globalSingleProvider as ShortenerProvider
    )
      ? (rawSettings.globalSingleProvider as ShortenerProvider)
      : DEFAULT_ADMIN_SETTINGS.globalSingleProvider,
    globalChainOrder: VALID_CHAIN_ORDERS.includes(rawSettings.globalChainOrder as ChainOrder)
      ? (rawSettings.globalChainOrder as ChainOrder)
      : DEFAULT_ADMIN_SETTINGS.globalChainOrder,
    countdownSeconds: countdownRaw,
    antiBypassMinSeconds: antiBypassRaw,
  };

  return {
    ok: true,
    backup: {
      schemaVersion: 1,
      brand: 'ABHIXFFLIVE',
      exportedAt:
        typeof parsed.exportedAt === 'string' && parsed.exportedAt.trim().length > 0
          ? parsed.exportedAt
          : new Date().toISOString(),
      files,
      categories,
      settings: nonSecretSettings,
    },
  };
}

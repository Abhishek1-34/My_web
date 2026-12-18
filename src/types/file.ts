export type FileCategory = string;

export type CategoryFilter = string;

export type FileFormat = 'APK' | 'ZIP' | 'PDF' | 'EXE' | 'DMG' | 'TAR.GZ' | '7Z' | 'MP4';

export type LogoSourceType = 'upload' | 'url' | 'youtube';

export type FileSourceType = 'direct' | 'external';

export type VirusScanStatus = 'clean' | 'pending' | 'flagged';

export type SortOption = 'newest' | 'name' | 'size';

export type AdminLoginEventStatus = 'success' | 'failed' | 'password_changed' | 'reset_sent';

export interface AdminLoginLogEntry {
  id: string;
  status: AdminLoginEventStatus;
  email: string;
  method: string;
  timestamp: string;
  deviceInfo: string;
  ipLocation: string;
}

export interface AdminResetTokenRecord {
  token: string;
  email: string;
  createdAt: number;
  expiresAt: number;
  used: boolean;
}

export type ShortenerProvider = 'earnlinks' | 'vplink';

export type ShortenerMode = 'none' | 'single' | 'chained';

export type ChainOrder = 'earnlinks-first' | 'vplink-first';

export type FileMonetizationOverride = 'global' | ShortenerMode;

export interface FileLogoConfig {
  sourceType: LogoSourceType;
  rawInput: string;
  resolvedUrl: string;
  youtubeVideoId?: string;
}

export interface FileSourceConfig {
  type: FileSourceType;
  fileName?: string;
  externalUrl?: string;
  hostLabel?: string;
  simulatedPayloadNote?: string;
}

export interface FileMonetizationConfig {
  /** 'global' inherits Admin Settings; or override per file */
  mode: FileMonetizationOverride;
  singleProvider?: ShortenerProvider;
  chainOrder?: ChainOrder;
}

export interface VirusScanInfo {
  status: VirusScanStatus;
  scannedAt: string;
  sha256: string;
  engineLabel: string;
}

export interface FileItem {
  id: string;
  title: string;
  version: string;
  category: FileCategory;
  shortDescription: string;
  fullDescription: string;
  format: FileFormat;
  sizeBytes: number;
  sizeLabel: string;
  uploadDate: string; // YYYY-MM-DD
  downloadsCount: number;
  logo: FileLogoConfig;
  fileSource: FileSourceConfig;
  monetization: FileMonetizationConfig;
  virusScan: VirusScanInfo;
}

export interface DownloadTokenRecord {
  token: string;
  fileId: string;
  fileTitle: string;
  createdAt: number; // Unix ms
  used: boolean;
  usedAt?: number;
  invalidatedReason?: 'consumed' | 'bypass_detected';
  effectiveMode: ShortenerMode;
}

export type TokenValidationReason =
  | 'valid'
  | 'missing'
  | 'not_found'
  | 'already_used'
  | 'bypass_detected';

export interface TokenValidationResult {
  valid: boolean;
  reason: TokenValidationReason;
  elapsedSeconds?: number;
  requiredSeconds: number;
  record?: DownloadTokenRecord;
}

/**
 * Visitor-safe preparation result returned by the shortener orchestrator.
 * Strictly NEVER exposes shortener brand names or raw source URLs while gated.
 */
export interface PreparedDownloadSession {
  kind: 'gated' | 'direct-blob' | 'external-direct';
  fileId: string;
  fileTitle: string;
  fileFormat: FileFormat;
  sizeLabel: string;
  version: string;
  virusStatus: VirusScanStatus;
  /** For gated downloads: external shortener target OR local /unlock preview route */
  redirectUrl?: string;
  isExternalRedirect?: boolean;
  /** Internal token created for /unlock anti-bypass verification */
  token?: string;
  /** Only populated when kind === 'direct-blob' */
  directFileName?: string;
  directBlobText?: string;
  hostLabel?: string;
}

export interface AdminSettings {
  brandLogoUrl: string;
  earnLinksApiKey: string;
  vpLinkApiKey: string;
  globalShortenerMode: ShortenerMode;
  globalSingleProvider: ShortenerProvider;
  globalChainOrder: ChainOrder;
  countdownSeconds: number;
  antiBypassMinSeconds: number;
}

export type SupportRequestType = 'file-request' | 'broken-link' | 'general';

export interface SupportRequest {
  id: string;
  name: string;
  email: string;
  type: SupportRequestType;
  subject: string;
  message: string;
  createdAt: string;
  status: 'open' | 'resolved';
}

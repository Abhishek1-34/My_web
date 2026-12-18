import { AdminSettings, FileItem, SupportRequest } from '../types/file';

export const DEFAULT_BRAND_LOGO = '/src/assets/images/abhixfflive_logo_1797586259715.jpg';

export const DEFAULT_CATEGORIES: string[] = [
  'FF Max APKs',
  'Configs',
  'Scripts',
  'Tools',
  'Media',
];

export const STORAGE_KEYS = {
  FILES: 'abhixfflve_files_v1',
  CATEGORIES: 'abhixfflve_categories_v1',
  SETTINGS: 'abhixfflve_settings_v1',
  REQUESTS: 'abhixfflive_support_requests_v1',
} as const;

/** Previous key names checked once only when a versioned key is completely absent. */
const LEGACY_KEYS = {
  FILES: 'abhixfflive_catalog_files_v2',
  CATEGORIES: 'abhixfflive_categories_v2',
  SETTINGS: 'abhixfflive_admin_settings_v1',
} as const;

/**
 * Backend-ready sync adapter contract.
 * Attach a PHP / Node + database API client via `storageService.registerRemoteSyncAdapter(...)`
 * to mirror reads/writes to a real server without modifying any UI component.
 */
export interface RemoteSyncSnapshot {
  files?: FileItem[];
  categories?: string[];
  settings?: Partial<AdminSettings>;
}

export interface RemoteSyncAdapter {
  fetchSnapshot?: () => Promise<RemoteSyncSnapshot | null>;
  pushFiles?: (files: FileItem[]) => Promise<void>;
  pushCategories?: (categories: string[]) => Promise<void>;
  pushSettings?: (settings: AdminSettings) => Promise<void>;
  pushSupportRequests?: (requests: SupportRequest[]) => Promise<void>;
}

export const DEFAULT_ADMIN_SETTINGS: AdminSettings = {
  brandLogoUrl: DEFAULT_BRAND_LOGO,
  earnLinksApiKey: '',
  vpLinkApiKey: '',
  globalShortenerMode: 'chained',
  globalSingleProvider: 'earnlinks',
  globalChainOrder: 'earnlinks-first',
  countdownSeconds: 3,
  antiBypassMinSeconds: 30,
};

export const SEED_FILES: FileItem[] = [
  {
    id: 'ax-ffmax-hud-01',
    title: 'FF Max OB47 Custom HUD & Ultra Smooth APK',
    version: '2.108.1',
    category: 'FF Max APKs',
    shortDescription: 'Optimized Free Fire Max build with low-latency touch response, clean HUD presets, and lag-free frame pacing.',
    fullDescription:
      'Built for smooth 60–90 FPS gameplay on 3GB–12GB RAM Android devices. Includes pre-tuned 3-finger & 4-finger custom HUD templates, shader cache optimization, and verified SHA-256 package integrity for fast installation.',
    format: 'APK',
    sizeBytes: 36_490_444,
    sizeLabel: '34.8 MB',
    uploadDate: '2026-12-17',
    downloadsCount: 4820,
    logo: {
      sourceType: 'url',
      rawInput: '/src/assets/images/banner_ffmax_hud_1797590070546.jpg',
      resolvedUrl: '/src/assets/images/banner_ffmax_hud_1797590070546.jpg',
    },
    fileSource: {
      type: 'direct',
      fileName: 'ABHIXFFLIVE-FFMax-OB47-Smooth.apk',
      simulatedPayloadNote: 'Signed ARM64 Free Fire Max companion package.',
    },
    monetization: {
      mode: 'global',
    },
    virusScan: {
      status: 'clean',
      scannedAt: '2026-12-17',
      sha256: '8f4c12a9e3b5d67019f8c2a4b7e6d1029384a5c6d7e8f90123456789abcdef12',
      engineLabel: 'ABHIXFFLIVE Guard',
    },
  },
  {
    id: 'ax-sensi-config-02',
    title: 'Zero-Lag One-Tap Sensitivity & DPI Config Pack',
    version: '4.6',
    category: 'Configs',
    shortDescription: 'Device-tuned sensitivity presets for Poco, Realme, iQOO, Redmi, and Samsung with crisp drag control.',
    fullDescription:
      'Includes tested general, red-dot, 2x, and 4x drag sensitivity profiles alongside recommended pointer speed and DPI values for both 60Hz and 120Hz displays. Ready-to-import config files with step-by-step setup guide.',
    format: 'ZIP',
    sizeBytes: 12_897_484,
    sizeLabel: '12.3 MB',
    uploadDate: '2026-12-16',
    downloadsCount: 6290,
    logo: {
      sourceType: 'url',
      rawInput: '/src/assets/images/banner_sensi_config_1797590071752.jpg',
      resolvedUrl: '/src/assets/images/banner_sensi_config_1797590071752.jpg',
    },
    fileSource: {
      type: 'external',
      externalUrl: 'https://drive.google.com/file/d/1ABHIXFFLIVESensiConfigV46/view',
      hostLabel: 'Google Drive',
    },
    monetization: {
      mode: 'single',
      singleProvider: 'earnlinks',
    },
    virusScan: {
      status: 'clean',
      scannedAt: '2026-12-16',
      sha256: '4b92e71c0a3d5f8821c4e9b6a3f0d2187c6e5a4b3f2d1c0e9a8b7c6d5e4f3a21',
      engineLabel: 'ABHIXFFLIVE Guard',
    },
  },
  {
    id: 'ax-gfx-booster-03',
    title: 'HyperFPS 90Hz GFX Optimizer & RAM Booster',
    version: '3.2.0',
    category: 'Tools',
    shortDescription: 'Unlock stable frame pacing, clear background memory spikes, and reduce thermal throttling during Ranked matches.',
    fullDescription:
      'Lightweight Android utility built for competitive Clash Squad and Battle Royale lobbies. Features one-tap background cache cleanup, Vulkan/OpenGL renderer profiles, and live thermal-safe graphics presets without root.',
    format: 'APK',
    sizeBytes: 19_293_798,
    sizeLabel: '18.4 MB',
    uploadDate: '2026-12-14',
    downloadsCount: 3745,
    logo: {
      sourceType: 'url',
      rawInput: '/src/assets/images/banner_gfx_booster_1797590074275.jpg',
      resolvedUrl: '/src/assets/images/banner_gfx_booster_1797590074275.jpg',
    },
    fileSource: {
      type: 'direct',
      fileName: 'HyperFPS-90Hz-Optimizer-v3.2.0.apk',
      simulatedPayloadNote: 'No-root Android 10–15 performance toolkit.',
    },
    monetization: {
      mode: 'none',
    },
    virusScan: {
      status: 'clean',
      scannedAt: '2026-12-14',
      sha256: 'c71d8a3f9e2b4056a1d2c3e4f5061728394a5b6c7d8e9f0a1b2c3d4e5f6a7b8c',
      engineLabel: 'ABHIXFFLIVE Guard',
    },
  },
  {
    id: 'ax-macro-script-04',
    title: 'Gloo Wall Fast-Switch & HUD Layout Scripts',
    version: '2.4',
    category: 'Scripts',
    shortDescription: 'Clean practice HUD layout presets and emulator keymapping profiles for BlueStacks 5 & MSI App Player.',
    fullDescription:
      'Exported BlueStacks 5 / MSI App Player `.cfg` keymapping bundles and Android custom HUD coordinate presets for fast sit-up gloo wall drills, quick weapon swap bindings, and smooth mouse X/Y sensitivity scaling.',
    format: 'ZIP',
    sizeBytes: 4_823_449,
    sizeLabel: '4.6 MB',
    uploadDate: '2026-12-12',
    downloadsCount: 2910,
    logo: {
      sourceType: 'url',
      rawInput: '/src/assets/images/banner_macro_script_1797590074034.jpg',
      resolvedUrl: '/src/assets/images/banner_macro_script_1797590074034.jpg',
    },
    fileSource: {
      type: 'external',
      externalUrl: 'https://www.mediafire.com/file/abhixfflive_hud_keymaps_v24.zip',
      hostLabel: 'MediaFire',
    },
    monetization: {
      mode: 'chained',
      chainOrder: 'earnlinks-first',
    },
    virusScan: {
      status: 'clean',
      scannedAt: '2026-12-12',
      sha256: 'a23e91f0c8d7b6543210fedcba9876543210abcdef1234567890abcdef456789',
      engineLabel: 'ABHIXFFLIVE Guard',
    },
  },
  {
    id: 'ax-montage-pack-05',
    title: 'ABHIXFFLIVE Velocity Montage LUTs & Kill SFX',
    version: '5.0',
    category: 'Media',
    shortDescription: '40 neon violet/crimson color grades, Alight Motion XML presets, and crisp headshot kill-sync SFX.',
    fullDescription:
      'Everything needed to edit high-retention Free Fire Shorts and YouTube highlight montages. Includes CapCut & Alight Motion XML shake/glow presets, .CUBE LUTs, beat-sync whooshes, and clean 60fps overlay flares.',
    format: 'ZIP',
    sizeBytes: 148_897_792,
    sizeLabel: '142.0 MB',
    uploadDate: '2026-12-10',
    downloadsCount: 5180,
    logo: {
      sourceType: 'url',
      rawInput: '/src/assets/images/banner_montage_pack_1797590075411.jpg',
      resolvedUrl: '/src/assets/images/banner_montage_pack_1797590075411.jpg',
    },
    fileSource: {
      type: 'external',
      externalUrl: 'https://mega.nz/file/ABHIXFFLIVEMontagePackV5',
      hostLabel: 'MEGA',
    },
    monetization: {
      mode: 'global',
    },
    virusScan: {
      status: 'clean',
      scannedAt: '2026-12-10',
      sha256: '5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e6f',
      engineLabel: 'ABHIXFFLIVE Guard',
    },
  },
  {
    id: 'ax-yt-setup-pack-06',
    title: 'Custom Room & Tournament Overlay Bundle',
    version: '1.9',
    category: 'Media',
    shortDescription: 'OBS livestream scoreboards, kill-feed frames, and thumbnail PSDs featured on the ABHIXFFLIVE YouTube channel.',
    fullDescription:
      'Full tournament stream kit for Free Fire custom rooms and scrims. Uses automatic YouTube thumbnail-to-card extraction with clean fallback so creators can link directly from their latest YouTube showcase video.',
    format: 'ZIP',
    sizeBytes: 88_080_384,
    sizeLabel: '84.0 MB',
    uploadDate: '2026-12-08',
    downloadsCount: 2145,
    logo: {
      sourceType: 'youtube',
      rawInput: 'https://youtu.be/dQw4w9WgXcQ',
      resolvedUrl: 'https://img.youtube.com/vi/dQw4w9WgXcQ/hqdefault.jpg',
      youtubeVideoId: 'dQw4w9WgXcQ',
    },
    fileSource: {
      type: 'external',
      externalUrl: 'https://mega.nz/file/ABHIXFFLIVETournamentOverlaysV19',
      hostLabel: 'MEGA',
    },
    monetization: {
      mode: 'global',
    },
    virusScan: {
      status: 'clean',
      scannedAt: '2026-12-08',
      sha256: '9d8c7b6a5f4e3d2c1b0a9f8e7d6c5b4a3f2e1d0c9b8a7f6e5d4c3b2a1f0e9d8c',
      engineLabel: 'ABHIXFFLIVE Guard',
    },
  },
];

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  const units = ['B', 'KB', 'MB', 'GB'];
  let val = bytes;
  let unitIdx = 0;
  while (val >= 1024 && unitIdx < units.length - 1) {
    val /= 1024;
    unitIdx += 1;
  }
  return `${val >= 100 || unitIdx === 0 ? Math.round(val) : val.toFixed(1)} ${units[unitIdx]}`;
}

export function parseSizeLabelToBytes(label: string): number {
  const match = label.trim().match(/^([\d.]+)\s*(B|KB|MB|GB)$/i);
  if (!match) return 1_048_576;
  const value = parseFloat(match[1]);
  const unit = match[2].toUpperCase();
  const multipliers: Record<string, number> = {
    B: 1,
    KB: 1024,
    MB: 1024 * 1024,
    GB: 1024 * 1024 * 1024,
  };
  return Math.max(1, Math.round(value * (multipliers[unit] || 1024 * 1024)));
}

let activeRemoteSyncAdapter: RemoteSyncAdapter | null = null;

function sanitizeSettingsRecord(parsed: unknown): AdminSettings {
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return DEFAULT_ADMIN_SETTINGS;
  }
  const cleaned: Partial<AdminSettings> = {};
  for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
    if (value !== undefined && value !== null) {
      (cleaned as Record<string, unknown>)[key] = value;
    }
  }
  return { ...DEFAULT_ADMIN_SETTINGS, ...cleaned };
}

function triggerRemotePush(task?: Promise<void>): void {
  if (!task) return;
  task.catch(() => {
    // Keep local storage authoritative when offline or when backend API is unavailable
  });
}

export const storageService = {
  /**
   * Register a PHP/Node + DB sync adapter so all persistence calls transparently sync
   * with a remote backend without changing any React UI components.
   */
  registerRemoteSyncAdapter(adapter: RemoteSyncAdapter | null): void {
    activeRemoteSyncAdapter = adapter;
  },

  getRemoteSyncAdapter(): RemoteSyncAdapter | null {
    return activeRemoteSyncAdapter;
  },

  /**
   * Optional pull hook for future backend API integration.
   * Only writes data returned by the remote server; never clears or seeds defaults.
   */
  async syncFromRemote(): Promise<RemoteSyncSnapshot | null> {
    if (!activeRemoteSyncAdapter?.fetchSnapshot) return null;
    try {
      const snapshot = await activeRemoteSyncAdapter.fetchSnapshot();
      if (!snapshot) return null;
      if (Array.isArray(snapshot.files)) {
        localStorage.setItem(STORAGE_KEYS.FILES, JSON.stringify(snapshot.files));
      }
      if (Array.isArray(snapshot.categories) && snapshot.categories.length > 0) {
        localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(snapshot.categories));
      }
      if (snapshot.settings) {
        const merged = { ...this.loadSettings(), ...sanitizeSettingsRecord(snapshot.settings) };
        localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(merged));
      }
      return snapshot;
    } catch {
      return null;
    }
  },

  /**
   * Loads files from `abhixfflve_files_v1`.
   * STRICT PERSISTENCE GUARANTEE:
   * - If `abhixfflve_files_v1` already exists in localStorage (even if empty `[]` or modified),
   *   NEVER overwrite or re-seed it with default files.
   * - If absent, migrates any existing data from the legacy key once before falling back to seed.
   */
  loadFiles(): FileItem[] {
    try {
      const existingRaw = localStorage.getItem(STORAGE_KEYS.FILES);
      if (existingRaw !== null) {
        const parsed = JSON.parse(existingRaw);
        return Array.isArray(parsed) ? parsed : [];
      }

      // One-time non-destructive migration if previous key already held user data
      const legacyRaw = localStorage.getItem(LEGACY_KEYS.FILES);
      if (legacyRaw !== null) {
        const legacyParsed = JSON.parse(legacyRaw);
        if (Array.isArray(legacyParsed)) {
          localStorage.setItem(STORAGE_KEYS.FILES, JSON.stringify(legacyParsed));
          return legacyParsed;
        }
      }

      // First-ever initialization only
      localStorage.setItem(STORAGE_KEYS.FILES, JSON.stringify(SEED_FILES));
      return SEED_FILES;
    } catch {
      // If storage is unreadable, never overwrite existing key
      return [];
    }
  },

  saveFiles(files: FileItem[]): void {
    try {
      localStorage.setItem(STORAGE_KEYS.FILES, JSON.stringify(files));
    } catch {
      // Ignore quota errors
    }
    triggerRemotePush(activeRemoteSyncAdapter?.pushFiles?.(files));
  },

  /** Strictly manual admin action (triggered only via explicit confirmation in Settings). */
  resetCatalogToSeed(): FileItem[] {
    this.saveFiles(SEED_FILES);
    this.saveCategories(DEFAULT_CATEGORIES);
    return SEED_FILES;
  },

  /**
   * Loads categories from `abhixfflve_categories_v1`.
   * Never overwrites an existing key.
   */
  loadCategories(): string[] {
    try {
      const existingRaw = localStorage.getItem(STORAGE_KEYS.CATEGORIES);
      if (existingRaw !== null) {
        const parsed = JSON.parse(existingRaw);
        if (Array.isArray(parsed)) {
          return parsed.filter((c): c is string => typeof c === 'string' && c.trim().length > 0);
        }
        return DEFAULT_CATEGORIES;
      }

      const legacyRaw = localStorage.getItem(LEGACY_KEYS.CATEGORIES);
      if (legacyRaw !== null) {
        const legacyParsed = JSON.parse(legacyRaw);
        if (Array.isArray(legacyParsed) && legacyParsed.length > 0) {
          const valid = legacyParsed.filter(
            (c): c is string => typeof c === 'string' && c.trim().length > 0
          );
          if (valid.length > 0) {
            localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(valid));
            return valid;
          }
        }
      }

      localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(DEFAULT_CATEGORIES));
      return DEFAULT_CATEGORIES;
    } catch {
      return DEFAULT_CATEGORIES;
    }
  },

  saveCategories(categories: string[]): void {
    try {
      localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(categories));
    } catch {
      // Ignore storage errors
    }
    triggerRemotePush(activeRemoteSyncAdapter?.pushCategories?.(categories));
  },

  /**
   * Loads settings from `abhixfflve_settings_v1`.
   * Never overwrites existing user settings on load.
   */
  loadSettings(): AdminSettings {
    try {
      const existingRaw = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      if (existingRaw !== null) {
        return sanitizeSettingsRecord(JSON.parse(existingRaw));
      }

      const legacyRaw = localStorage.getItem(LEGACY_KEYS.SETTINGS);
      if (legacyRaw !== null) {
        const migrated = sanitizeSettingsRecord(JSON.parse(legacyRaw));
        localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(migrated));
        return migrated;
      }

      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(DEFAULT_ADMIN_SETTINGS));
      return DEFAULT_ADMIN_SETTINGS;
    } catch {
      return DEFAULT_ADMIN_SETTINGS;
    }
  },

  saveSettings(settings: AdminSettings): void {
    try {
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
    } catch {
      // Ignore storage errors
    }
    triggerRemotePush(activeRemoteSyncAdapter?.pushSettings?.(settings));
  },

  loadSupportRequests(): SupportRequest[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.REQUESTS);
      if (raw === null) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  },

  saveSupportRequests(requests: SupportRequest[]): void {
    try {
      localStorage.setItem(STORAGE_KEYS.REQUESTS, JSON.stringify(requests));
    } catch {
      // Ignore storage errors
    }
    triggerRemotePush(activeRemoteSyncAdapter?.pushSupportRequests?.(requests));
  },
};

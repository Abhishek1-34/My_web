import {
  AdminSettings,
  ChainOrder,
  FileItem,
  PreparedDownloadSession,
  ShortenerMode,
  ShortenerProvider,
} from '../types/file';
import { tokenService } from './tokenService';

/**
 * Modular Dual-Shortener Orchestrator (EarnLinks.in & VPLink.in).
 *
 * Supported API Contracts:
 * - EarnLinks.in: https://earnlinks.in/api?api={KEY}&url={ENCODED_URL}&format=text (with JSON fallback)
 * - VPLink.in:    https://vplink.in/api?api={KEY}&url={ENCODED_URL}&format=text (with JSON fallback)
 *
 * In browser-only previews, third-party shortener APIs often block cross-origin fetch via CORS.
 * When that happens, this service gracefully falls back to the local `/unlock?token=...&file=...`
 * flow so visitors still experience the complete countdown & 30-second anti-bypass validation.
 * For production PHP/Node deployment, point `shortenViaProvider` at your server proxy endpoint.
 */

export interface ResolvedMonetizationPolicy {
  mode: ShortenerMode;
  singleProvider: ShortenerProvider;
  chainOrder: ChainOrder;
}

export function resolveEffectivePolicy(
  file: FileItem,
  settings: AdminSettings
): ResolvedMonetizationPolicy {
  const mode: ShortenerMode =
    file.monetization.mode === 'global'
      ? settings.globalShortenerMode
      : file.monetization.mode;

  return {
    mode,
    singleProvider: file.monetization.singleProvider ?? settings.globalSingleProvider,
    chainOrder: file.monetization.chainOrder ?? settings.globalChainOrder,
  };
}

function buildProviderApiUrl(
  provider: ShortenerProvider,
  apiKey: string,
  targetUrl: string,
  format: 'text' | 'json'
): string {
  const base =
    provider === 'earnlinks'
      ? 'https://earnlinks.in/api'
      : 'https://vplink.in/api';
  const params = new URLSearchParams({
    api: apiKey.trim(),
    url: targetUrl,
  });
  if (format === 'text') {
    params.set('format', 'text');
  }
  return `${base}?${params.toString()}`;
}

function isHttpUrl(value: string): boolean {
  try {
    const u = new URL(value.trim());
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

async function fetchWithTimeout(url: string, timeoutMs = 4500): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { method: 'GET', signal: controller.signal });
  } finally {
    window.clearTimeout(timer);
  }
}

/**
 * Calls a single shortener API (text format first, JSON fallback for EarnLinks.in/VPLink.in).
 * Returns the shortened URL on success, or null when unconfigured or blocked by browser CORS.
 */
async function callShortenerProvider(
  provider: ShortenerProvider,
  apiKey: string,
  targetUrl: string
): Promise<{ shortenedUrl: string | null; corsOrFallback: boolean }> {
  if (!apiKey.trim()) {
    return { shortenedUrl: null, corsOrFallback: true };
  }

  // 1) Try ?format=text endpoint
  try {
    const textEndpoint = buildProviderApiUrl(provider, apiKey, targetUrl, 'text');
    const res = await fetchWithTimeout(textEndpoint);
    if (res.ok) {
      const text = (await res.text()).trim();
      if (isHttpUrl(text)) {
        return { shortenedUrl: text, corsOrFallback: false };
      }
      // Some endpoints return JSON even with format=text
      try {
        const maybeJson = JSON.parse(text);
        if (maybeJson?.shortenedUrl && isHttpUrl(maybeJson.shortenedUrl)) {
          return { shortenedUrl: maybeJson.shortenedUrl, corsOrFallback: false };
        }
      } catch {
        // Proceed to JSON fallback
      }
    }
  } catch {
    // Likely CORS in browser preview; try JSON fallback below only if needed
    return { shortenedUrl: null, corsOrFallback: true };
  }

  // 2) JSON fallback
  try {
    const jsonEndpoint = buildProviderApiUrl(provider, apiKey, targetUrl, 'json');
    const res = await fetchWithTimeout(jsonEndpoint);
    if (res.ok) {
      const data = await res.json();
      if (data?.shortenedUrl && isHttpUrl(data.shortenedUrl)) {
        return { shortenedUrl: data.shortenedUrl, corsOrFallback: false };
      }
    }
  } catch {
    // Graceful preview fallback on CORS/network failure
  }

  return { shortenedUrl: null, corsOrFallback: true };
}

export function buildUnlockUrl(token: string, fileId: string): string {
  const origin =
    typeof window !== 'undefined' && window.location.origin
      ? window.location.origin
      : 'https://abhixfflive.app';
  const params = new URLSearchParams({ token, file: fileId });
  return `${origin}/unlock?${params.toString()}`;
}

export function buildDirectDownloadArtifact(file: FileItem): {
  mode: 'direct-blob' | 'external-direct';
  fileName?: string;
  blobText?: string;
  externalUrl?: string;
  hostLabel?: string;
} {
  if (file.fileSource.type === 'direct') {
    const safeSlug = file.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const ext = file.format.toLowerCase();
    const fileName = file.fileSource.fileName || `${safeSlug || 'abhixfflive-release'}.${ext}`;

    const blobText = [
      `ABHIXFFLIVE Verified Release Package (Preview Artifact)`,
      `=======================================================`,
      `Title:       ${file.title}`,
      `Version:     ${file.version}`,
      `Category:    ${file.category}`,
      `Format:      ${file.format}`,
      `Listed Size: ${file.sizeLabel}`,
      `SHA-256:     ${file.virusScan.sha256}`,
      `Scan Status: ${file.virusScan.status.toUpperCase()}`,
      `Note:        ${file.fileSource.simulatedPayloadNote || 'Verified direct storage package from ABHIXFFLIVE.'}`,
    ].join('\n');

    return {
      mode: 'direct-blob',
      fileName,
      blobText,
      hostLabel: 'ABHIXFFLIVE Direct Storage',
    };
  }

  return {
    mode: 'external-direct',
    externalUrl: file.fileSource.externalUrl || 'https://drive.google.com',
    hostLabel: file.fileSource.hostLabel || 'External Mirror',
  };
}

/**
 * Prepares a visitor download session:
 * - If effective mode is 'none': returns direct artifact/mirror handoff (no shortener).
 * - If 'single' or 'chained': creates a unique one-time token with createdAt timestamp,
 *   constructs `/unlock?token=<TOKEN>&file=<FILE_ID>`, and runs the configured shortener chain
 *   (with graceful CORS preview fallback). Never leaks shortener names or raw file URLs to visitors.
 */
export async function prepareVisitorDownload(
  file: FileItem,
  settings: AdminSettings
): Promise<PreparedDownloadSession> {
  const policy = resolveEffectivePolicy(file, settings);

  const base = {
    fileId: file.id,
    fileTitle: file.title,
    fileFormat: file.format,
    sizeLabel: file.sizeLabel,
    version: file.version,
    virusStatus: file.virusScan.status,
  };

  if (policy.mode === 'none') {
    const artifact = buildDirectDownloadArtifact(file);
    if (artifact.mode === 'direct-blob') {
      return {
        ...base,
        kind: 'direct-blob',
        directFileName: artifact.fileName,
        directBlobText: artifact.blobText,
        hostLabel: artifact.hostLabel,
      };
    }
    return {
      ...base,
      kind: 'external-direct',
      redirectUrl: artifact.externalUrl,
      isExternalRedirect: true,
      hostLabel: artifact.hostLabel,
    };
  }

  // Create unique one-time token stamped with `createdAt`
  const tokenRecord = tokenService.createToken(file, policy.mode);
  const unlockDestination = buildUnlockUrl(tokenRecord.token, file.id);

  let currentUrl = unlockDestination;
  let usedExternalShortener = false;

  if (policy.mode === 'single') {
    const key =
      policy.singleProvider === 'earnlinks'
        ? settings.earnLinksApiKey
        : settings.vpLinkApiKey;
    const res = await callShortenerProvider(policy.singleProvider, key, currentUrl);
    if (res.shortenedUrl) {
      currentUrl = res.shortenedUrl;
      usedExternalShortener = true;
    }
  } else if (policy.mode === 'chained') {
    // Chained wrapping order:
    // If EarnLinks -> VPLink: visitor hits EarnLinks first, which forwards to VPLink, which forwards to /unlock.
    // So inner wrap is VPLink(unlockDestination), outer wrap is EarnLinks(vpUrl).
    const innerProvider: ShortenerProvider =
      policy.chainOrder === 'earnlinks-first' ? 'vplink' : 'earnlinks';
    const outerProvider: ShortenerProvider =
      policy.chainOrder === 'earnlinks-first' ? 'earnlinks' : 'vplink';

    const innerKey =
      innerProvider === 'earnlinks' ? settings.earnLinksApiKey : settings.vpLinkApiKey;
    const outerKey =
      outerProvider === 'earnlinks' ? settings.earnLinksApiKey : settings.vpLinkApiKey;

    const innerRes = await callShortenerProvider(innerProvider, innerKey, unlockDestination);
    if (innerRes.shortenedUrl) {
      currentUrl = innerRes.shortenedUrl;
      usedExternalShortener = true;
      const outerRes = await callShortenerProvider(outerProvider, outerKey, innerRes.shortenedUrl);
      if (outerRes.shortenedUrl) {
        currentUrl = outerRes.shortenedUrl;
      }
    } else {
      // If inner fell back due to CORS or missing key, still attempt outer provider gracefully
      const outerRes = await callShortenerProvider(outerProvider, outerKey, unlockDestination);
      if (outerRes.shortenedUrl) {
        currentUrl = outerRes.shortenedUrl;
        usedExternalShortener = true;
      }
    }
  }

  return {
    ...base,
    kind: 'gated',
    token: tokenRecord.token,
    redirectUrl: currentUrl,
    isExternalRedirect: usedExternalShortener,
  };
}

/**
 * Admin-only diagnostic helper to test a provider API key safely from Admin Settings.
 */
export async function testAdminShortenerConnection(
  provider: ShortenerProvider,
  apiKey: string
): Promise<{ ok: boolean; message: string; sampleUrl?: string }> {
  if (!apiKey.trim()) {
    return {
      ok: false,
      message: 'Enter an API key first to test live shortening (preview fallback remains active without a key).',
    };
  }
  const probeUrl = buildUnlockUrl('sample_test_token', 'sample_file');
  const res = await callShortenerProvider(provider, apiKey, probeUrl);
  if (res.shortenedUrl) {
    return {
      ok: true,
      message: 'Live API responded with a valid shortened URL.',
      sampleUrl: res.shortenedUrl,
    };
  }
  return {
    ok: false,
    message:
      'Browser CORS blocked the direct API request (normal in client previews). Deploy via PHP/Node backend proxy for live shortening; graceful preview fallback is active.',
  };
}

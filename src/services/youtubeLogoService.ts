/**
 * YouTube Thumbnail & Logo Resolver Utility
 * Supports youtube.com/watch?v=, youtu.be/, youtube.com/shorts/, and youtube.com/embed/ URLs.
 * Extracts the exact 11-character VIDEO_ID and returns https://img.youtube.com/vi/${videoId}/hqdefault.jpg.
 */

const YOUTUBE_ID_REGEX = /^[a-zA-Z0-9_-]{11}$/;

export interface YouTubeResolutionResult {
  valid: boolean;
  videoId?: string;
  thumbnailUrl?: string;
  error?: string;
}

export function extractYouTubeVideoId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  // Allow pasting a raw 11-character video ID directly
  if (YOUTUBE_ID_REGEX.test(trimmed)) {
    return trimmed;
  }

  let candidateUrl = trimmed;
  if (!/^https?:\/\//i.test(candidateUrl)) {
    candidateUrl = `https://${candidateUrl}`;
  }

  try {
    const parsed = new URL(candidateUrl);
    const host = parsed.hostname.replace(/^www\./i, '').replace(/^m\./i, '').toLowerCase();

    // Case 1: youtu.be/<VIDEO_ID>
    if (host === 'youtu.be') {
      const seg = parsed.pathname.split('/').filter(Boolean)[0];
      return seg && YOUTUBE_ID_REGEX.test(seg) ? seg : null;
    }

    // Case 2: youtube.com / youtube-nocookie.com
    if (host === 'youtube.com' || host === 'youtube-nocookie.com' || host === 'music.youtube.com') {
      // Standard watch?v=<VIDEO_ID>
      const vParam = parsed.searchParams.get('v');
      if (vParam && YOUTUBE_ID_REGEX.test(vParam)) {
        return vParam;
      }

      // /shorts/<VIDEO_ID>, /embed/<VIDEO_ID>, /live/<VIDEO_ID>, /v/<VIDEO_ID>
      const segments = parsed.pathname.split('/').filter(Boolean);
      if (segments.length >= 2 && ['shorts', 'embed', 'live', 'v'].includes(segments[0].toLowerCase())) {
        const idCandidate = segments[1];
        if (YOUTUBE_ID_REGEX.test(idCandidate)) {
          return idCandidate;
        }
      }
    }
  } catch {
    // Fall back to regex extraction for malformed partial strings
    const fallbackMatch = trimmed.match(
      /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
    );
    if (fallbackMatch && YOUTUBE_ID_REGEX.test(fallbackMatch[1])) {
      return fallbackMatch[1];
    }
  }

  return null;
}

export function resolveYouTubeThumbnail(input: string): YouTubeResolutionResult {
  const trimmed = input.trim();
  if (!trimmed) {
    return { valid: false, error: 'Paste a YouTube watch, Shorts, or youtu.be link.' };
  }

  const videoId = extractYouTubeVideoId(trimmed);
  if (!videoId) {
    return {
      valid: false,
      error: 'Could not extract a valid 11-character YouTube video ID from that URL.',
    };
  }

  return {
    valid: true,
    videoId,
    thumbnailUrl: `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`,
  };
}

/**
 * Reads an uploaded local image file and downscales it to a crisp 256x256 JPEG/PNG
 * data URL so localStorage stays lightweight and responsive.
 */
export function readUploadedLogoFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Please select a valid image file (PNG, JPG, WebP, or SVG).'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Unable to read image file.'));
    reader.onload = () => {
      const dataUrl = reader.result as string;
      if (file.type === 'image/svg+xml' || dataUrl.length < 180_000) {
        resolve(dataUrl);
        return;
      }

      const img = new Image();
      img.onload = () => {
        const maxDim = 256;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.onerror = () => resolve(dataUrl);
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

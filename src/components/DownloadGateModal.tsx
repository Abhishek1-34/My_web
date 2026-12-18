import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Download,
  Loader2,
  Lock,
  ShieldCheck,
  X,
} from 'lucide-react';
import { AdminSettings, FileItem, PreparedDownloadSession } from '../types/file';
import { prepareVisitorDownload } from '../services/shortenerService';
import { ScanStatusLabel } from './FileCard';
import { BrandLogo } from './BrandLogo';

interface DownloadGateModalProps {
  file: FileItem | null;
  settings: AdminSettings;
  onClose: () => void;
  onNavigateUnlock: (token: string, fileId: string) => void;
  onCompleteDirectDownload: (fileId: string) => void;
}

/**
 * Hidden Shortener Countdown Modal:
 * - Shows clean "Preparing your secure download in 3s..." countdown.
 * - NEVER shows shortener brand names, shortened URLs, or Copy buttons to visitors.
 * - Generates a unique one-time token with createdAt timestamp and routes to the
 *   configured shortener chain (or local /unlock preview route when CORS blocks browser API calls).
 */
export function DownloadGateModal({
  file,
  settings,
  onClose,
  onNavigateUnlock,
  onCompleteDirectDownload,
}: DownloadGateModalProps) {
  const totalSec = Math.max(1, settings.countdownSeconds || 3);
  const [secondsLeft, setSecondsLeft] = useState(totalSec);
  const [session, setSession] = useState<PreparedDownloadSession | null>(null);
  const [isPreparing, setIsPreparing] = useState(false);
  const [downloadStarted, setDownloadStarted] = useState(false);

  useEffect(() => {
    if (!file) {
      setSession(null);
      setDownloadStarted(false);
      return;
    }

    let cancelled = false;
    setSecondsLeft(totalSec);
    setSession(null);
    setDownloadStarted(false);
    setIsPreparing(true);

    // Prepare secure token & shortener chain in background during countdown
    prepareVisitorDownload(file, settings).then((prepared) => {
      if (!cancelled) {
        setSession(prepared);
        setIsPreparing(false);
      }
    });

    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [file, settings, totalSec]);

  useEffect(() => {
    if (!file) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [file, onClose]);

  if (!file) return null;

  const isReady = secondsLeft === 0 && !isPreparing && Boolean(session);
  const progressFraction = (totalSec - secondsLeft) / totalSec;

  const handleDirectBlobTrigger = () => {
    if (!session?.directBlobText || !session.directFileName) return;
    const blob = new Blob([session.directBlobText], { type: 'application/octet-stream' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = session.directFileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setDownloadStarted(true);
    onCompleteDirectDownload(session.fileId);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="secure-download-heading"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md glass-panel rounded-2xl overflow-hidden shadow-[0_24px_80px_-20px_rgba(225,29,72,0.35)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-white/[0.08] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <BrandLogo src={settings.brandLogoUrl} size="sm" />
            <div className="min-w-0">
              <h2
                id="secure-download-heading"
                className="text-base font-bold text-[#F5F5FA] truncate"
              >
                {secondsLeft > 0
                  ? `Preparing your secure download in ${secondsLeft}s...`
                  : 'Secure Download Ready'}
              </h2>
              <p className="text-xs text-slate-400">ABHIXFFLIVE Verified Gateway</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close download modal"
            className="p-1.5 text-slate-400 hover:text-white hover:bg-white/[0.08] rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5">
          {/* File info */}
          <div className="space-y-1">
            <div className="text-sm font-semibold text-[#F5F5FA]">{file.title}</div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 font-tabular">
              <span>{file.format}</span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span>{file.sizeLabel}</span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span>v{file.version}</span>
            </div>
          </div>

          {/* Safety verification box */}
          <div className="p-4 bg-black/40 border border-white/[0.08] rounded-xl space-y-2">
            <div className="flex items-center justify-between gap-2">
              <ScanStatusLabel status={file.virusScan.status} />
              <span className="inline-flex items-center gap-1 text-xs text-violet-300">
                <Lock className="w-3 h-3" aria-hidden="true" />
                One-time session
              </span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              ABHIXFFLIVE creates a unique one-time verification token for your download. Complete the brief verification step naturally to unlock your file.
            </p>
          </div>

          {/* Countdown progress bar */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-300">
                {secondsLeft > 0
                  ? `Preparing your secure download in ${secondsLeft}s...`
                  : isPreparing
                    ? 'Finalizing encrypted session...'
                    : 'Your secure download link is ready'}
              </span>
              <span className="font-tabular font-semibold text-violet-300">
                {secondsLeft > 0 ? `${secondsLeft}s` : 'Ready'}
              </span>
            </div>
            <div className="h-1.5 w-full bg-white/[0.08] rounded-full overflow-hidden">
              <div
                className="h-full w-full bg-gradient-to-r from-violet-500 via-fuchsia-500 to-rose-500 origin-left transition-transform duration-300 ease-out"
                style={{ transform: `scaleX(${Math.max(0.1, progressFraction)})` }}
              />
            </div>
          </div>

          {/* Primary Action Area — Strictly NO shortener names, NO raw URLs, NO copy buttons */}
          {!isReady ? (
            <button
              type="button"
              disabled
              className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 text-sm font-semibold text-slate-400 bg-white/[0.05] border border-white/[0.08] rounded-xl cursor-not-allowed font-tabular"
            >
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              {secondsLeft > 0 ? `Please wait ${secondsLeft}s...` : 'Securing link...'}
            </button>
          ) : session?.kind === 'gated' ? (
            session.isExternalRedirect && session.redirectUrl ? (
              <a
                href={session.redirectUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setDownloadStarted(true)}
                className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 text-sm font-semibold rounded-xl btn-brand"
              >
                <span>Continue to Secure Download</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </a>
            ) : (
              <button
                type="button"
                onClick={() => {
                  if (session.token) {
                    onNavigateUnlock(session.token, session.fileId);
                  }
                }}
                className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 text-sm font-semibold rounded-xl btn-brand cursor-pointer"
              >
                <span>Continue to Verification</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            )
          ) : session?.kind === 'direct-blob' ? (
            <button
              type="button"
              onClick={handleDirectBlobTrigger}
              className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 text-sm font-semibold rounded-xl btn-brand cursor-pointer"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>Download {session.fileFormat} ({session.sizeLabel})</span>
            </button>
          ) : (
            <a
              href={session?.redirectUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                setDownloadStarted(true);
                if (session) onCompleteDirectDownload(session.fileId);
              }}
              className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 text-sm font-semibold rounded-xl btn-brand"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>Proceed to Download</span>
            </a>
          )}

          {downloadStarted && (
            <div className="flex items-center gap-2 text-xs text-emerald-400">
              <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Secure download session launched.</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

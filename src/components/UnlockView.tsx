import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  ExternalLink,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { AdminSettings, FileItem, TokenValidationResult } from '../types/file';
import { tokenService } from '../services/tokenService';
import { buildDirectDownloadArtifact } from '../services/shortenerService';
import { FileThumbnail } from './FileThumbnail';
import { BrandLogo } from './BrandLogo';

interface UnlockViewProps {
  tokenParam: string | null;
  fileIdParam: string | null;
  files: FileItem[];
  settings: AdminSettings;
  onReturnHome: () => void;
  onRetryFileDownload: (file: FileItem) => void;
  onRecordDownload: (fileId: string) => void;
}

export function UnlockView({
  tokenParam,
  fileIdParam,
  files,
  settings,
  onReturnHome,
  onRetryFileDownload,
  onRecordDownload,
}: UnlockViewProps) {
  const [validation, setValidation] = useState<TokenValidationResult | null>(null);
  const [downloadTriggered, setDownloadTriggered] = useState(false);

  // Guard prevents React StrictMode double-mount from consuming a valid token twice
  const processedKeyRef = useRef<string | null>(null);

  useEffect(() => {
    const requestKey = `${tokenParam ?? ''}::${fileIdParam ?? ''}`;
    if (processedKeyRef.current === requestKey) return;
    processedKeyRef.current = requestKey;

    const result = tokenService.validateAndConsume(
      tokenParam,
      fileIdParam,
      settings.antiBypassMinSeconds || 30
    );
    setValidation(result);
    setDownloadTriggered(false);

    if (result.valid && result.record) {
      onRecordDownload(result.record.fileId);
    }
  }, [tokenParam, fileIdParam, settings.antiBypassMinSeconds, onRecordDownload]);

  const resolvedFileId = validation?.record?.fileId ?? fileIdParam ?? '';
  const targetFile = files.find((f) => f.id === resolvedFileId) ?? null;

  const artifact = targetFile ? buildDirectDownloadArtifact(targetFile) : null;

  const handleDirectDownload = () => {
    if (!artifact || artifact.mode !== 'direct-blob' || !artifact.blobText || !artifact.fileName) {
      return;
    }
    const blob = new Blob([artifact.blobText], { type: 'application/octet-stream' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = artifact.fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setDownloadTriggered(true);
  };

  if (!validation) {
    return (
      <main className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12">
        <div className="glass-panel rounded-2xl p-8 max-w-md w-full text-center text-sm text-slate-300">
          Validating your one-time download token...
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg glass-panel rounded-2xl p-7 sm:p-8 shadow-[0_24px_80px_-20px_rgba(124,58,237,0.4)]">
        {/* Brand Header */}
        <div className="flex items-center justify-between gap-3 pb-5 border-b border-white/[0.08]">
          <div className="flex items-center gap-2.5">
            <BrandLogo src={settings.brandLogoUrl} size="sm" />
            <span className="text-sm font-bold tracking-wide text-[#F5F5FA]">
              ABHIXFFLIVE Unlock
            </span>
          </div>
          <span className="text-xs font-tabular text-slate-400">
            One-Time Verification
          </span>
        </div>

        {/* VALID UNLOCK STATE */}
        {validation.valid && targetFile && artifact ? (
          <div className="mt-6 space-y-6">
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center text-emerald-400 shrink-0">
                <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-[#F5F5FA]">Download Unlocked</h1>
                <p className="mt-1 text-sm text-slate-300 leading-relaxed">
                  Verification passed after{' '}
                  <span className="font-tabular text-emerald-300 font-semibold">
                    {validation.elapsedSeconds}s
                  </span>
                  . Your one-time token has been consumed and cannot be reused.
                </p>
              </div>
            </div>

            {/* File summary */}
            <div className="p-4 bg-black/40 border border-white/[0.08] rounded-xl flex items-center gap-4">
              <FileThumbnail
                src={targetFile.logo.resolvedUrl}
                alt={targetFile.title}
                category={targetFile.category}
                size="md"
              />
              <div className="min-w-0 flex-1">
                <div className="font-semibold text-[#F5F5FA] truncate">{targetFile.title}</div>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-400 font-tabular">
                  <span>{targetFile.format}</span>
                  <span aria-hidden="true">·</span>
                  <span>{targetFile.sizeLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span>v{targetFile.version}</span>
                </div>
                <div className="mt-1.5 inline-flex items-center gap-1.5 text-xs text-emerald-400">
                  <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  Clean / Verified
                </div>
              </div>
            </div>

            {/* Download Trigger */}
            {artifact.mode === 'direct-blob' ? (
              <button
                type="button"
                onClick={handleDirectDownload}
                className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 text-sm font-semibold rounded-xl btn-brand cursor-pointer"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                Download {artifact.fileName}
              </button>
            ) : (
              <a
                href={artifact.externalUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setDownloadTriggered(true)}
                className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 text-sm font-semibold rounded-xl btn-brand"
              >
                <ExternalLink className="w-4 h-4" aria-hidden="true" />
                Start Download ({artifact.hostLabel})
              </a>
            )}

            {downloadTriggered && (
              <p className="text-xs text-center text-emerald-400">
                Download started. Thank you for using ABHIXFFLIVE.
              </p>
            )}

            <div className="pt-2 text-center">
              <button
                type="button"
                onClick={onReturnHome}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                Return to ABHIXFFLIVE Catalog
              </button>
            </div>
          </div>
        ) : (
          /* BLOCKED / BYPASS / ALREADY USED / INVALID STATES */
          <div className="mt-6 space-y-6">
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-rose-500/15 border border-rose-500/35 flex items-center justify-center text-rose-400 shrink-0">
                <ShieldAlert className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-[#F5F5FA]">
                  {validation.reason === 'bypass_detected'
                    ? 'Bypass Detected — Link Expired'
                    : validation.reason === 'already_used'
                      ? 'One-Time Link Already Used'
                      : 'Invalid or Missing Download Token'}
                </h1>
                <p className="mt-1.5 text-sm text-slate-300 leading-relaxed">
                  {validation.reason === 'bypass_detected'
                    ? `This verification link was opened too quickly (${validation.elapsedSeconds ?? 0}s elapsed; minimum ${validation.requiredSeconds}s required). For security, the token has been invalidated and download access is blocked.`
                    : validation.reason === 'already_used'
                      ? 'Each ABHIXFFLIVE download link can only be unlocked once. Please generate a fresh link from the catalog.'
                      : 'We could not verify this download link. Start a new download from the ABHIXFFLIVE catalog.'}
                </p>
              </div>
            </div>

            {validation.reason === 'bypass_detected' && (
              <div className="p-4 bg-rose-950/25 border border-rose-500/25 rounded-xl text-xs text-rose-200/90 space-y-1.5">
                <div className="font-semibold text-rose-300">Anti-Bypass Protection Triggered</div>
                <div className="font-tabular text-rose-200/80">
                  Elapsed: {validation.elapsedSeconds ?? 0}s · Required: {validation.requiredSeconds}s · Token Status: Invalidated
                </div>
                <p className="text-slate-300/85 pt-0.5">
                  Please retry and complete the full verification step without skipping or using bypass extensions.
                </p>
              </div>
            )}

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              {targetFile && (
                <button
                  type="button"
                  onClick={() => onRetryFileDownload(targetFile)}
                  className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold rounded-xl btn-brand cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4" aria-hidden="true" />
                  Retry Download
                </button>
              )}
              <button
                type="button"
                onClick={onReturnHome}
                className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-medium text-slate-200 bg-white/[0.06] border border-white/[0.1] hover:bg-white/[0.1] rounded-xl transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                Back to Catalog
              </button>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

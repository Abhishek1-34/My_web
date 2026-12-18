import { useEffect } from 'react';
import { Download, Flag, ShieldCheck, X } from 'lucide-react';
import { FileItem } from '../types/file';
import { FileThumbnail } from './FileThumbnail';
import { ScanStatusLabel } from './FileCard';

interface FileDetailModalProps {
  file: FileItem | null;
  onClose: () => void;
  onDownload: (file: FileItem) => void;
  onReportBrokenLink: (fileTitle: string) => void;
}

export function FileDetailModal({
  file,
  onClose,
  onDownload,
  onReportBrokenLink,
}: FileDetailModalProps) {
  useEffect(() => {
    if (!file) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [file, onClose]);

  if (!file) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="file-detail-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl glass-panel rounded-2xl overflow-hidden shadow-[0_24px_80px_-20px_rgba(124,58,237,0.45)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-white/[0.08] flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="flex flex-col sm:flex-row items-start gap-4 min-w-0 flex-1">
            <FileThumbnail
              src={file.logo.resolvedUrl}
              alt={file.title}
              category={file.category}
              size="banner-preview"
            />
            <div className="min-w-0 flex-1">
              <h2
                id="file-detail-title"
                className="text-lg sm:text-xl font-bold text-[#F5F5FA] leading-snug"
              >
                {file.title}
              </h2>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-400">
                <span className="text-violet-300 font-medium">{file.category}</span>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span className="font-tabular text-slate-200">Version {file.version}</span>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span className="font-tabular">{file.downloadsCount.toLocaleString()} downloads</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close file details"
            className="self-end sm:self-start p-2 text-slate-400 hover:text-white hover:bg-white/[0.08] rounded-lg transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body — strictly hides shortener names and raw source URLs */}
        <div className="p-6 space-y-6 max-h-[70vh] overflow-y-auto">
          <div>
            <h3 className="text-xs font-semibold text-slate-400 mb-2">Release Overview</h3>
            <p className="text-sm text-slate-200 leading-relaxed whitespace-pre-line">
              {file.fullDescription}
            </p>
          </div>

          {/* Metadata Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-5 border-t border-white/[0.08]">
            <div>
              <div className="text-xs text-slate-500">Format</div>
              <div className="mt-1 text-sm font-semibold font-tabular text-[#F5F5FA]">
                {file.format}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">File Size</div>
              <div className="mt-1 text-sm font-semibold font-tabular text-[#F5F5FA]">
                {file.sizeLabel}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Uploaded</div>
              <div className="mt-1 text-sm font-semibold font-tabular text-[#F5F5FA]">
                {file.uploadDate}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Delivery</div>
              <div className="mt-1 text-sm font-medium text-violet-200">
                ABHIXFFLIVE Verified
              </div>
            </div>
          </div>

          {/* Safety & Checksum Block */}
          <div className="pt-5 border-t border-white/[0.08] space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ScanStatusLabel status={file.virusScan.status} />
                <span className="text-xs text-slate-500">
                  by {file.virusScan.engineLabel}
                </span>
              </div>
              <span className="text-xs text-slate-500 font-tabular">
                Scanned {file.virusScan.scannedAt}
              </span>
            </div>

            <div className="flex items-center gap-2 text-xs text-slate-400 bg-black/40 border border-white/[0.08] rounded-xl px-3.5 py-2.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
              <span className="text-slate-500 shrink-0">SHA-256:</span>
              <code className="font-tabular text-slate-300 truncate">
                {file.virusScan.sha256}
              </code>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-black/35 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              onClose();
              onReportBrokenLink(file.title);
            }}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-rose-300 transition-colors cursor-pointer"
          >
            <Flag className="w-3.5 h-3.5" aria-hidden="true" />
            Report broken link
          </button>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-200 bg-white/[0.06] border border-white/[0.1] hover:bg-white/[0.1] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              Close
            </button>
            <button
              type="button"
              onClick={() => onDownload(file)}
              className="inline-flex items-center gap-2 px-5 py-2 text-xs font-semibold rounded-lg btn-brand whitespace-nowrap cursor-pointer"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              Download {file.format} ({file.sizeLabel})
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

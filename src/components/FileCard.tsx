import { AlertTriangle, Clock, Download, ShieldCheck } from 'lucide-react';
import { FileItem, VirusScanStatus } from '../types/file';
import { FileThumbnail } from './FileThumbnail';
import { BrandLogo } from './BrandLogo';

interface FileCardProps {
  file: FileItem;
  brandLogoUrl: string;
  onInspect: (file: FileItem) => void;
  onDownload: (file: FileItem) => void;
}

export function ScanStatusLabel({ status }: { status: VirusScanStatus }) {
  if (status === 'clean') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400 whitespace-nowrap">
        <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        Verified
      </span>
    );
  }
  if (status === 'pending') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-400 whitespace-nowrap">
        <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        Pending Scan
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-rose-400 whitespace-nowrap">
      <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      Flagged
    </span>
  );
}

export function FileCard({ file, brandLogoUrl, onInspect, onDownload }: FileCardProps) {
  return (
    <article
      onClick={() => onInspect(file)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onInspect(file);
        }
      }}
      role="button"
      tabIndex={0}
      aria-label={`View details for ${file.title}`}
      className="group flex flex-col justify-between glass-panel glass-panel-hover rounded-2xl overflow-hidden cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500"
    >
      {/* Top: Full-Width 16:9 YouTube-Style Thumbnail Banner */}
      <FileThumbnail
        src={file.logo.resolvedUrl}
        alt={file.title}
        category={file.category}
        size="banner"
      />

      {/* Body: YouTube Feed Row (Circular ABHIXFFLIVE Avatar + Title + Metadata + Description) */}
      <div className="flex-1 flex flex-col justify-between p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <BrandLogo src={brandLogoUrl} size="feed" className="mt-0.5" />

          <div className="min-w-0 flex-1">
            <h3 className="text-base font-bold text-[#F5F5FA] group-hover:text-violet-300 transition-colors leading-snug line-clamp-2">
              {file.title}
            </h3>

            {/* Unboxed Metadata Line: Format • Size • Category • Verified */}
            <div className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-slate-400">
              <span className="font-tabular font-semibold text-slate-200">{file.format}</span>
              <span aria-hidden="true" className="text-slate-600">•</span>
              <span className="font-tabular">{file.sizeLabel}</span>
              <span aria-hidden="true" className="text-slate-600">•</span>
              <span className="text-violet-300/95 font-medium">{file.category}</span>
              <span aria-hidden="true" className="text-slate-600">•</span>
              <ScanStatusLabel status={file.virusScan.status} />
            </div>

            <p className="mt-2.5 text-xs sm:text-sm text-slate-300/85 leading-relaxed line-clamp-2">
              {file.shortDescription}
            </p>
          </div>
        </div>

        {/* Footer: Upload Date + Version + Prominent Glowing Violet/Crimson Download Button */}
        <div className="mt-4 pt-3.5 border-t border-white/[0.08] flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 text-xs text-slate-500 font-tabular">
            <span>{file.uploadDate}</span>
            <span aria-hidden="true">·</span>
            <span>v{file.version}</span>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDownload(file);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl btn-brand whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Download
          </button>
        </div>
      </div>
    </article>
  );
}

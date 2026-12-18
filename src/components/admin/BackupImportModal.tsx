import { useEffect } from 'react';
import { AlertTriangle, FileJson, ShieldCheck, Upload, X } from 'lucide-react';
import { AdminBackupPayload } from '../../services/backupService';

interface BackupImportModalProps {
  pendingImport: {
    fileName: string;
    backup: AdminBackupPayload;
  } | null;
  currentFilesCount: number;
  currentCategoriesCount: number;
  onConfirm: () => void;
  onCancel: () => void;
}

export function BackupImportModal({
  pendingImport,
  currentFilesCount,
  currentCategoriesCount,
  onConfirm,
  onCancel,
}: BackupImportModalProps) {
  useEffect(() => {
    if (!pendingImport) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pendingImport, onCancel]);

  if (!pendingImport) return null;

  const { fileName, backup } = pendingImport;
  const formattedExportDate = (() => {
    const parsed = new Date(backup.exportedAt);
    return Number.isNaN(parsed.getTime()) ? backup.exportedAt : parsed.toLocaleString();
  })();

  const modeLabel =
    backup.settings.globalShortenerMode === 'none'
      ? 'None (Direct)'
      : backup.settings.globalShortenerMode === 'single'
        ? `1 Shortener (${backup.settings.globalSingleProvider === 'earnlinks' ? 'EarnLinks.in' : 'VPLink.in'})`
        : `2 Chained (${backup.settings.globalChainOrder === 'earnlinks-first' ? 'EarnLinks → VPLink' : 'VPLink → EarnLinks'})`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="backup-import-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div className="w-full max-w-lg glass-panel-strong rounded-2xl overflow-hidden shadow-[0_28px_90px_-15px_rgba(124,58,237,0.5)]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-white/[0.08] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-violet-500/15 border border-violet-400/30 flex items-center justify-center text-violet-300 shrink-0">
              <FileJson className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <h2 id="backup-import-title" className="text-base font-bold text-[#F5F5FA]">
                Confirm Backup Restore
              </h2>
              <p className="text-xs text-slate-400 font-tabular truncate max-w-[260px] sm:max-w-xs">
                {fileName}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onCancel}
            aria-label="Cancel backup import"
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-white/[0.06] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5">
          <div className="flex items-start gap-3 p-3.5 bg-amber-500/10 border border-amber-400/30 rounded-xl text-xs text-amber-200 leading-relaxed">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              Restoring this backup will replace your current{' '}
              <strong className="font-semibold text-white">{currentFilesCount} files</strong>,{' '}
              <strong className="font-semibold text-white">
                {currentCategoriesCount} categories
              </strong>
              , and non-secret settings. Click <strong>Cancel</strong> to keep existing data untouched.
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="p-3.5 bg-black/40 border border-white/[0.08] rounded-xl">
              <div className="text-[11px] text-slate-400">Files in Backup</div>
              <div className="mt-1 text-lg font-bold font-tabular text-[#F5F5FA]">
                {backup.files.length}
              </div>
            </div>
            <div className="p-3.5 bg-black/40 border border-white/[0.08] rounded-xl">
              <div className="text-[11px] text-slate-400">Categories in Backup</div>
              <div className="mt-1 text-lg font-bold font-tabular text-violet-300">
                {backup.categories.length}
              </div>
            </div>
          </div>

          <div className="p-3.5 bg-black/40 border border-white/[0.08] rounded-xl space-y-1.5 text-xs">
            <div className="flex items-center justify-between gap-3">
              <span className="text-slate-400">Exported At</span>
              <span className="font-tabular text-slate-200">{formattedExportDate}</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-slate-400">Shortener Mode</span>
              <span className="text-violet-300 font-medium">{modeLabel}</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-slate-400">Timers (Countdown / Anti-Bypass)</span>
              <span className="font-tabular text-slate-200">
                {backup.settings.countdownSeconds}s / {backup.settings.antiBypassMinSeconds}s
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-emerald-400">
            <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              Your existing EarnLinks.in and VPLink.in API keys remain private and preserved.
            </span>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-white/[0.08] bg-black/30 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-xs font-medium text-slate-200 bg-white/[0.06] border border-white/[0.1] hover:bg-white/[0.12] rounded-xl transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl btn-brand cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            Confirm Restore
          </button>
        </div>
      </div>
    </div>
  );
}

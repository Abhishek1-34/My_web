import { useEffect } from 'react';
import { AlertTriangle, Trash2, X } from 'lucide-react';
import { FileItem } from '../../types/file';
import { FileThumbnail } from '../FileThumbnail';

interface DeleteFileModalProps {
  file: FileItem | null;
  onConfirm: (fileId: string) => void;
  onCancel: () => void;
}

export function DeleteFileModal({ file, onConfirm, onCancel }: DeleteFileModalProps) {
  useEffect(() => {
    if (!file) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [file, onCancel]);

  if (!file) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-file-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div className="w-full max-w-md glass-panel-strong rounded-2xl overflow-hidden shadow-[0_28px_90px_-15px_rgba(225,29,72,0.45)]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-white/[0.08] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-rose-500/15 border border-rose-500/35 flex items-center justify-center text-rose-400 shrink-0">
              <AlertTriangle className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <h2 id="delete-file-modal-title" className="text-base font-bold text-[#F5F5FA]">
                Delete File Permanently?
              </h2>
              <p className="text-xs text-slate-400">Manual admin confirmation required</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onCancel}
            aria-label="Cancel file deletion"
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-white/[0.06] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-4">
          <div className="flex items-center gap-3.5 p-3.5 bg-black/40 border border-white/[0.08] rounded-xl">
            <FileThumbnail
              src={file.logo.resolvedUrl}
              alt={file.title}
              category={file.category}
              size="sm"
            />
            <div className="min-w-0">
              <div className="text-sm font-semibold text-[#F5F5FA] truncate">{file.title}</div>
              <div className="mt-0.5 text-xs text-slate-400 font-tabular">
                {file.category} · {file.format} · {file.sizeLabel} · v{file.version}
              </div>
            </div>
          </div>

          <p className="text-xs text-slate-300 leading-relaxed">
            This file will be permanently removed from your catalog and local storage. If you want to keep a copy before deleting, export a JSON backup first.
          </p>
        </div>

        {/* Footer */}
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
            onClick={() => onConfirm(file.id)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-500 rounded-xl shadow-[0_0_24px_-4px_rgba(225,29,72,0.7)] transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            Delete File
          </button>
        </div>
      </div>
    </div>
  );
}

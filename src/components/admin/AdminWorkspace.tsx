import { ChangeEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Database,
  Download,
  Edit3,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Inbox,
  KeyRound,
  Layers,
  Lock,
  Plus,
  RotateCcw,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Upload,
  X,
  Zap,
} from 'lucide-react';
import {
  AdminSettings,
  ChainOrder,
  DownloadTokenRecord,
  FileItem,
  FileMonetizationOverride,
  ShortenerMode,
  ShortenerProvider,
  SupportRequest,
  VirusScanStatus,
} from '../../types/file';
import { FileThumbnail } from '../FileThumbnail';
import { BrandLogo } from '../BrandLogo';
import { AdminFileForm } from './AdminFileForm';
import { AdminCategoriesPanel } from './AdminCategoriesPanel';
import { AdminSecurityPanel } from './AdminSecurityPanel';
import { BackupImportModal } from './BackupImportModal';
import { DeleteFileModal } from './DeleteFileModal';
import { DEFAULT_BRAND_LOGO } from '../../services/storageService';
import {
  AdminBackupPayload,
  createBackupPayload,
  downloadBackupJson,
  parseAndValidateBackupJson,
} from '../../services/backupService';
import { readUploadedLogoFile } from '../../services/youtubeLogoService';
import {
  resolveEffectivePolicy,
  testAdminShortenerConnection,
} from '../../services/shortenerService';
import { tokenService } from '../../services/tokenService';

type AdminTab = 'library' | 'editor' | 'categories' | 'security' | 'settings';

interface AdminWorkspaceProps {
  files: FileItem[];
  categories: string[];
  settings: AdminSettings;
  supportRequests: SupportRequest[];
  onSaveFile: (file: FileItem, isEdit: boolean) => void;
  onDeleteFile: (fileId: string) => void;
  onCycleFileMonetization: (fileId: string, nextMode: FileMonetizationOverride) => void;
  onCycleVirusStatus: (fileId: string, nextStatus: VirusScanStatus) => void;
  onCreateCategory: (name: string) => void;
  onRenameCategory: (oldName: string, newName: string) => void;
  onDeleteCategory: (name: string) => void;
  onUpdateSettings: (settings: AdminSettings) => void;
  onResetSeedCatalog: () => void;
  onRestoreBackup: (backup: AdminBackupPayload) => void;
  onToggleSupportStatus: (requestId: string) => void;
  onDeleteSupportRequest: (requestId: string) => void;
  onNotify: (message: string) => void;
  onLockAdmin: () => void;
}

const NEXT_SCAN_STATUS: Record<VirusScanStatus, VirusScanStatus> = {
  clean: 'pending',
  pending: 'flagged',
  flagged: 'clean',
};

const NEXT_MONETIZATION_MODE: Record<FileMonetizationOverride, FileMonetizationOverride> = {
  global: 'chained',
  chained: 'single',
  single: 'none',
  none: 'global',
};

export function AdminWorkspace({
  files,
  categories,
  settings,
  supportRequests,
  onSaveFile,
  onDeleteFile,
  onCycleFileMonetization,
  onCycleVirusStatus,
  onCreateCategory,
  onRenameCategory,
  onDeleteCategory,
  onUpdateSettings,
  onResetSeedCatalog,
  onRestoreBackup,
  onToggleSupportStatus,
  onDeleteSupportRequest,
  onNotify,
  onLockAdmin,
}: AdminWorkspaceProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('library');
  const [editingFile, setEditingFile] = useState<FileItem | null>(null);
  const [tableQuery, setTableQuery] = useState('');
  const [pendingDeleteFile, setPendingDeleteFile] = useState<FileItem | null>(null);

  // Settings drafts
  const [brandLogoDraft, setBrandLogoDraft] = useState(
    settings.brandLogoUrl ?? DEFAULT_BRAND_LOGO
  );
  const [earnLinksKeyDraft, setEarnLinksKeyDraft] = useState(settings.earnLinksApiKey ?? '');
  const [vpLinkKeyDraft, setVpLinkKeyDraft] = useState(settings.vpLinkApiKey ?? '');
  const [showEarnKey, setShowEarnKey] = useState(false);
  const [showVpKey, setShowVpKey] = useState(false);
  const [globalModeDraft, setGlobalModeDraft] = useState<ShortenerMode>(
    settings.globalShortenerMode ?? 'chained'
  );
  const [globalSingleDraft, setGlobalSingleDraft] = useState<ShortenerProvider>(
    settings.globalSingleProvider ?? 'earnlinks'
  );
  const [globalChainDraft, setGlobalChainDraft] = useState<ChainOrder>(
    settings.globalChainOrder ?? 'earnlinks-first'
  );
  const [countdownDraft, setCountdownDraft] = useState(settings.countdownSeconds ?? 3);
  const [antiBypassDraft, setAntiBypassDraft] = useState(settings.antiBypassMinSeconds ?? 30);
  const [settingsSaved, setSettingsSaved] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  // API diagnostic state
  const [testingProvider, setTestingProvider] = useState<ShortenerProvider | null>(null);
  const [testMessage, setTestMessage] = useState<string | null>(null);

  // Token audit log state
  const [tokenLog, setTokenLog] = useState<DownloadTokenRecord[]>(() => tokenService.listTokens());

  // Backup export/import state
  const backupFileInputRef = useRef<HTMLInputElement | null>(null);
  const [pendingBackupImport, setPendingBackupImport] = useState<{
    fileName: string;
    backup: AdminBackupPayload;
  } | null>(null);
  const [backupImportError, setBackupImportError] = useState<string | null>(null);

  // Sync non-secret settings drafts when settings change externally (e.g., after backup restore)
  useEffect(() => {
    setBrandLogoDraft(settings.brandLogoUrl ?? DEFAULT_BRAND_LOGO);
    setGlobalModeDraft(settings.globalShortenerMode ?? 'chained');
    setGlobalSingleDraft(settings.globalSingleProvider ?? 'earnlinks');
    setGlobalChainDraft(settings.globalChainOrder ?? 'earnlinks-first');
    setCountdownDraft(settings.countdownSeconds ?? 3);
    setAntiBypassDraft(settings.antiBypassMinSeconds ?? 30);
  }, [
    settings.brandLogoUrl,
    settings.globalShortenerMode,
    settings.globalSingleProvider,
    settings.globalChainOrder,
    settings.countdownSeconds,
    settings.antiBypassMinSeconds,
  ]);

  const filteredFiles = useMemo(() => {
    const q = tableQuery.trim().toLowerCase();
    if (!q) return files;
    return files.filter(
      (f) =>
        f.title.toLowerCase().includes(q) ||
        f.category.toLowerCase().includes(q) ||
        f.format.toLowerCase().includes(q)
    );
  }, [files, tableQuery]);

  const metrics = useMemo(() => {
    const gatedCount = files.filter(
      (f) => resolveEffectivePolicy(f, settings).mode !== 'none'
    ).length;
    const cleanCount = files.filter((f) => f.virusScan.status === 'clean').length;
    const totalDownloads = files.reduce((acc, f) => acc + f.downloadsCount, 0);
    return {
      total: files.length,
      gatedCount,
      cleanCount,
      totalDownloads,
    };
  }, [files, settings]);

  const openRequestsCount = supportRequests.filter((r) => r.status === 'open').length;

  const handleOpenNewForm = () => {
    setEditingFile(null);
    setActiveTab('editor');
  };

  const handleEditFile = (file: FileItem) => {
    setEditingFile(file);
    setActiveTab('editor');
  };

  const handleFormSave = (file: FileItem, isEdit: boolean) => {
    onSaveFile(file, isEdit);
    setEditingFile(null);
    setActiveTab('library');
  };

  const handleBrandLogoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readUploadedLogoFile(file);
      setBrandLogoDraft(dataUrl);
    } catch {
      // Ignore invalid logo file
    }
  };

  const handleSaveSettings = () => {
    onUpdateSettings({
      brandLogoUrl: brandLogoDraft.trim() || DEFAULT_BRAND_LOGO,
      earnLinksApiKey: earnLinksKeyDraft.trim(),
      vpLinkApiKey: vpLinkKeyDraft.trim(),
      globalShortenerMode: globalModeDraft,
      globalSingleProvider: globalSingleDraft,
      globalChainOrder: globalChainDraft,
      countdownSeconds: Math.min(10, Math.max(1, countdownDraft)),
      antiBypassMinSeconds: Math.min(180, Math.max(5, antiBypassDraft)),
    });
    setSettingsSaved(true);
    window.setTimeout(() => setSettingsSaved(false), 2200);
  };

  const handleTestProvider = async (provider: ShortenerProvider) => {
    setTestingProvider(provider);
    setTestMessage(null);
    try {
      const key = provider === 'earnlinks' ? earnLinksKeyDraft : vpLinkKeyDraft;
      const result = await testAdminShortenerConnection(provider, key);
      setTestMessage(
        `${provider === 'earnlinks' ? 'EarnLinks.in' : 'VPLink.in'}: ${result.message}`
      );
    } finally {
      setTestingProvider(null);
    }
  };

  const handleExportBackup = () => {
    setBackupImportError(null);
    const payload = createBackupPayload(files, categories, settings);
    const fileName = downloadBackupJson(payload);
    onNotify(`Exported ${fileName} (API keys excluded)`);
  };

  const handleTriggerImportBackup = () => {
    setBackupImportError(null);
    backupFileInputRef.current?.click();
  };

  const handleBackupFileSelected = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // Reset input value so re-selecting the same file after cancel still fires onChange
    e.target.value = '';
    if (!file) return;

    setBackupImportError(null);
    try {
      const text = await file.text();
      const result = parseAndValidateBackupJson(text);
      if (!result.ok) {
        setBackupImportError(result.error);
        return;
      }
      setPendingBackupImport({
        fileName: file.name,
        backup: result.backup,
      });
    } catch {
      setBackupImportError('Could not read the selected backup file.');
    }
  };

  const handleConfirmBackupImport = () => {
    if (!pendingBackupImport) return;
    onRestoreBackup(pendingBackupImport.backup);
    setPendingBackupImport(null);
    setEditingFile(null);
    setActiveTab('library');
  };

  const handleCancelBackupImport = () => {
    setPendingBackupImport(null);
  };

  const formatEffectiveModeLabel = (file: FileItem): string => {
    const policy = resolveEffectivePolicy(file, settings);
    const prefix = file.monetization.mode === 'global' ? 'Global: ' : '';
    if (policy.mode === 'none') return `${prefix}Direct`;
    if (policy.mode === 'single') {
      return `${prefix}${policy.singleProvider === 'earnlinks' ? 'EarnLinks.in' : 'VPLink.in'}`;
    }
    return `${prefix}${
      policy.chainOrder === 'earnlinks-first' ? 'EarnLinks → VPLink' : 'VPLink → EarnLinks'
    }`;
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col lg:flex-row gap-8 items-start">
        {/* Sidebar Navigation */}
        <aside className="w-full lg:w-60 shrink-0 space-y-6">
          <div className="flex lg:flex-col gap-1.5 overflow-x-auto pb-1 lg:pb-0">
            <button
              type="button"
              onClick={() => setActiveTab('library')}
              className={`inline-flex items-center gap-2.5 px-3.5 py-2.5 text-sm font-medium rounded-xl transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'library'
                  ? 'glass-panel text-white border-violet-400/35'
                  : 'text-slate-400 hover:text-white hover:bg-white/[0.04] border border-transparent'
              }`}
            >
              <Database className="w-4 h-4 text-violet-400 shrink-0" aria-hidden="true" />
              File Library
            </button>

            <button
              type="button"
              onClick={handleOpenNewForm}
              className={`inline-flex items-center gap-2.5 px-3.5 py-2.5 text-sm font-medium rounded-xl transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'editor'
                  ? 'glass-panel text-white border-violet-400/35'
                  : 'text-slate-400 hover:text-white hover:bg-white/[0.04] border border-transparent'
              }`}
            >
              <Plus className="w-4 h-4 text-rose-400 shrink-0" aria-hidden="true" />
              {editingFile ? 'Edit File' : 'Add New File'}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('categories')}
              className={`inline-flex items-center justify-between gap-2.5 px-3.5 py-2.5 text-sm font-medium rounded-xl transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'categories'
                  ? 'glass-panel text-white border-violet-400/35'
                  : 'text-slate-400 hover:text-white hover:bg-white/[0.04] border border-transparent'
              }`}
            >
              <span className="inline-flex items-center gap-2.5">
                <Layers className="w-4 h-4 text-violet-400 shrink-0" aria-hidden="true" />
                Categories
              </span>
              <span className="font-tabular text-xs text-slate-400">{categories.length}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('security')}
              className={`inline-flex items-center gap-2.5 px-3.5 py-2.5 text-sm font-medium rounded-xl transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'security'
                  ? 'glass-panel text-white border-violet-400/35'
                  : 'text-slate-400 hover:text-white hover:bg-white/[0.04] border border-transparent'
              }`}
            >
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
              Security & Logs
            </button>

            <button
              type="button"
              onClick={() => {
                setTokenLog(tokenService.listTokens());
                setActiveTab('settings');
              }}
              className={`inline-flex items-center justify-between gap-2.5 px-3.5 py-2.5 text-sm font-medium rounded-xl transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'settings'
                  ? 'glass-panel text-white border-violet-400/35'
                  : 'text-slate-400 hover:text-white hover:bg-white/[0.04] border border-transparent'
              }`}
            >
              <span className="inline-flex items-center gap-2.5">
                <Settings className="w-4 h-4 text-violet-400 shrink-0" aria-hidden="true" />
                Settings & Keys
              </span>
              {openRequestsCount > 0 && (
                <span className="font-tabular text-xs font-semibold text-rose-400">
                  {openRequestsCount}
                </span>
              )}
            </button>
          </div>

          {/* Backup & Restore (JSON) Controls */}
          <div className="pt-4 border-t border-white/[0.08] space-y-2">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 px-1">
              Data Backup
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
              <button
                type="button"
                onClick={handleExportBackup}
                className="w-full inline-flex items-center justify-center lg:justify-start gap-2 px-3.5 py-2 text-xs font-medium text-violet-200 bg-violet-500/12 border border-violet-400/25 hover:bg-violet-500/22 hover:border-violet-400/45 rounded-xl transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-violet-300 shrink-0" aria-hidden="true" />
                Export Backup (JSON)
              </button>
              <button
                type="button"
                onClick={handleTriggerImportBackup}
                className="w-full inline-flex items-center justify-center lg:justify-start gap-2 px-3.5 py-2 text-xs font-medium text-slate-200 bg-white/[0.05] border border-white/[0.1] hover:bg-white/[0.1] hover:text-white rounded-xl transition-colors cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
                Import Backup (JSON)
              </button>
            </div>
            <input
              ref={backupFileInputRef}
              key="admin-backup-import-input"
              type="file"
              accept="application/json,.json"
              onChange={handleBackupFileSelected}
              className="hidden"
              aria-label="Select JSON backup file to import"
            />
          </div>

          <div className="pt-4 border-t border-white/[0.08] hidden lg:block">
            <button
              type="button"
              onClick={onLockAdmin}
              className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-300 hover:text-white glass-panel rounded-xl transition-colors cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
              Lock Admin Session
            </button>
          </div>
        </aside>

        {/* Main Viewport */}
        <main className="flex-1 min-w-0 w-full">
          {backupImportError && (
            <div
              role="alert"
              className="mb-6 p-4 flex items-start justify-between gap-3 text-xs text-rose-200 bg-rose-500/15 border border-rose-500/35 rounded-xl"
            >
              <div className="leading-relaxed">
                <strong className="font-semibold text-rose-100">Backup import failed: </strong>
                {backupImportError} Existing data was not modified.
              </div>
              <button
                type="button"
                onClick={() => setBackupImportError(null)}
                aria-label="Dismiss backup error"
                className="p-1 text-rose-300 hover:text-white shrink-0 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
          {activeTab === 'library' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-bold text-[#F5F5FA]">ABHIXFFLIVE Catalog</h1>
                  <p className="mt-1 text-sm text-slate-400">
                    Manage files, per-file shortener routing, and virus-scan verification status.
                  </p>
                </div>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={onLockAdmin}
                    className="lg:hidden inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-200 glass-panel rounded-lg cursor-pointer"
                  >
                    <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                    Lock
                  </button>
                  <button
                    type="button"
                    onClick={handleOpenNewForm}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg btn-brand whitespace-nowrap cursor-pointer"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    Add New File
                  </button>
                </div>
              </div>

              {/* Metrics Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 px-5 glass-panel rounded-2xl">
                <div>
                  <div className="text-xs text-slate-400">Published Files</div>
                  <div className="mt-1 text-xl font-bold font-tabular text-[#F5F5FA]">
                    {metrics.total}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">Shortener Gated</div>
                  <div className="mt-1 text-xl font-bold font-tabular text-violet-300">
                    {metrics.gatedCount} / {metrics.total}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">Clean / Verified</div>
                  <div className="mt-1 text-xl font-bold font-tabular text-emerald-400">
                    {metrics.cleanCount}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">Total Downloads</div>
                  <div className="mt-1 text-xl font-bold font-tabular text-[#F5F5FA]">
                    {metrics.totalDownloads.toLocaleString()}
                  </div>
                </div>
              </div>

              {/* Filter Input */}
              <div className="relative max-w-sm">
                <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
                <input
                  type="search"
                  value={tableQuery}
                  onChange={(e) => setTableQuery(e.target.value)}
                  placeholder="Filter inventory by title, category, or format..."
                  className="w-full pl-10 pr-4 py-2 text-sm glass-input rounded-xl text-[#F5F5FA] placeholder:text-slate-500 focus:outline-none"
                />
              </div>

              {/* Inventory Table */}
              <div className="glass-panel rounded-2xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-white/[0.08] text-xs font-medium text-slate-400 bg-black/35">
                        <th className="py-3 px-4">File</th>
                        <th className="py-3 px-4">Source</th>
                        <th className="py-3 px-4 text-right">Size</th>
                        <th className="py-3 px-4">Shortener Route</th>
                        <th className="py-3 px-4">Virus Scan</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.06] text-sm">
                      {filteredFiles.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-10 px-4 text-center text-slate-400">
                            No files match your filter.
                          </td>
                        </tr>
                      ) : (
                        filteredFiles.map((file) => {
                          const policy = resolveEffectivePolicy(file, settings);
                          return (
                            <tr
                              key={file.id}
                              className="hover:bg-white/[0.03] transition-colors"
                            >
                              <td className="py-3 px-4">
                                <div className="flex items-center gap-3 min-w-[200px]">
                                  <FileThumbnail
                                    src={file.logo.resolvedUrl}
                                    alt={file.title}
                                    category={file.category}
                                    size="sm"
                                  />
                                  <div className="min-w-0">
                                    <div className="font-semibold text-[#F5F5FA] truncate max-w-[210px]">
                                      {file.title}
                                    </div>
                                    <div className="text-xs text-slate-400">
                                      {file.category} · <span className="font-tabular">{file.format}</span> ·{' '}
                                      <span className="font-tabular">v{file.version}</span>
                                    </div>
                                  </div>
                                </div>
                              </td>

                              <td className="py-3 px-4 whitespace-nowrap">
                                <div className="text-xs font-medium text-slate-200">
                                  {file.fileSource.type === 'direct' ? 'Direct Upload' : 'External Link'}
                                </div>
                                <div className="text-xs text-slate-500 truncate max-w-[130px]">
                                  {file.fileSource.type === 'direct'
                                    ? file.fileSource.fileName
                                    : file.fileSource.hostLabel || 'External Host'}
                                </div>
                              </td>

                              <td className="py-3 px-4 text-right font-tabular text-xs text-slate-300 whitespace-nowrap">
                                {file.sizeLabel}
                              </td>

                              <td className="py-3 px-4 whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() =>
                                    onCycleFileMonetization(
                                      file.id,
                                      NEXT_MONETIZATION_MODE[file.monetization.mode]
                                    )
                                  }
                                  title="Click to cycle Global / Chained / Single / Direct"
                                  className={`text-xs font-medium cursor-pointer hover:underline ${
                                    policy.mode === 'none'
                                      ? 'text-slate-400'
                                      : policy.mode === 'chained'
                                        ? 'text-rose-300'
                                        : 'text-violet-300'
                                  }`}
                                >
                                  {formatEffectiveModeLabel(file)}
                                </button>
                              </td>

                              <td className="py-3 px-4 whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() =>
                                    onCycleVirusStatus(file.id, NEXT_SCAN_STATUS[file.virusScan.status])
                                  }
                                  title="Click to cycle scan status"
                                  className={`text-xs font-medium cursor-pointer hover:underline ${
                                    file.virusScan.status === 'clean'
                                      ? 'text-emerald-400'
                                      : file.virusScan.status === 'pending'
                                        ? 'text-amber-400'
                                        : 'text-rose-400'
                                  }`}
                                >
                                  {file.virusScan.status === 'clean'
                                    ? 'Clean / Verified'
                                    : file.virusScan.status === 'pending'
                                      ? 'Pending Scan'
                                      : 'Flagged'}
                                </button>
                              </td>

                              <td className="py-3 px-4 text-right whitespace-nowrap">
                                <div className="inline-flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => handleEditFile(file)}
                                    aria-label={`Edit ${file.title}`}
                                    className="p-2 text-slate-400 hover:text-white hover:bg-white/[0.08] rounded-lg transition-colors cursor-pointer"
                                  >
                                    <Edit3 className="w-4 h-4" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setPendingDeleteFile(file)}
                                    aria-label={`Delete ${file.title}`}
                                    className="p-2 text-slate-400 hover:text-rose-400 hover:bg-white/[0.08] rounded-lg transition-colors cursor-pointer"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'editor' && (
            <div className="glass-panel rounded-2xl p-6">
              <AdminFileForm
                key={editingFile?.id ?? 'new-file'}
                initialFile={editingFile}
                categories={categories}
                settings={settings}
                onSave={handleFormSave}
                onCancel={() => {
                  setEditingFile(null);
                  setActiveTab('library');
                }}
              />
            </div>
          )}

          {activeTab === 'categories' && (
            <AdminCategoriesPanel
              categories={categories}
              files={files}
              onCreateCategory={onCreateCategory}
              onRenameCategory={onRenameCategory}
              onDeleteCategory={onDeleteCategory}
            />
          )}

          {activeTab === 'security' && (
            <AdminSecurityPanel onNotify={onNotify} />
          )}

          {activeTab === 'settings' && (
            <div className="space-y-8">
              {/* Hidden Shortener & Anti-Bypass Settings */}
              <section className="glass-panel rounded-2xl p-6 space-y-6">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-violet-500/15 border border-violet-400/30 flex items-center justify-center text-violet-300 shrink-0">
                    <KeyRound className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-[#F5F5FA]">
                      Shortener Chain & Hidden API Keys
                    </h2>
                    <p className="mt-1 text-xs text-slate-400 leading-relaxed">
                      Configure EarnLinks.in and VPLink.in API keys privately here. Visitors never see provider names or shortened links. If browser CORS blocks direct API calls in preview, downloads automatically fall back to the local <code className="font-tabular text-violet-300">/unlock</code> anti-bypass flow.
                    </p>
                  </div>
                </div>

                {/* Global Mode Selector */}
                <div className="space-y-3">
                  <label className="block text-xs font-medium text-slate-300">
                    Global Shortener Mode
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {(
                      [
                        { id: 'none', title: 'None (Direct)', desc: 'Bypass shorteners completely' },
                        { id: 'single', title: '1 Shortener', desc: 'EarnLinks.in OR VPLink.in' },
                        { id: 'chained', title: '2 Shorteners (Chained)', desc: 'Double-hop chain to /unlock' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setGlobalModeDraft(opt.id)}
                        className={`p-3.5 text-left rounded-xl border transition-colors cursor-pointer ${
                          globalModeDraft === opt.id
                            ? 'bg-violet-600/20 border-violet-400/50 text-white'
                            : 'bg-black/35 border-white/[0.08] text-slate-300 hover:border-white/[0.16]'
                        }`}
                      >
                        <div className="text-xs font-semibold">{opt.title}</div>
                        <div className="mt-0.5 text-[11px] text-slate-400">{opt.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Conditional Provider / Chain Order */}
                {globalModeDraft === 'single' && (
                  <div className="flex flex-wrap items-center gap-3 p-3.5 bg-black/35 border border-white/[0.08] rounded-xl">
                    <span className="text-xs font-medium text-slate-300">Single Shortener Provider:</span>
                    <div className="inline-flex p-1 bg-black/60 border border-white/[0.08] rounded-lg">
                      <button
                        type="button"
                        onClick={() => setGlobalSingleDraft('earnlinks')}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                          globalSingleDraft === 'earnlinks'
                            ? 'bg-violet-600 text-white'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        EarnLinks.in
                      </button>
                      <button
                        type="button"
                        onClick={() => setGlobalSingleDraft('vplink')}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                          globalSingleDraft === 'vplink'
                            ? 'bg-rose-600 text-white'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        VPLink.in
                      </button>
                    </div>
                  </div>
                )}

                {globalModeDraft === 'chained' && (
                  <div className="flex flex-wrap items-center gap-3 p-3.5 bg-black/35 border border-white/[0.08] rounded-xl">
                    <span className="text-xs font-medium text-slate-300">Chained Order:</span>
                    <div className="inline-flex p-1 bg-black/60 border border-white/[0.08] rounded-lg">
                      <button
                        type="button"
                        onClick={() => setGlobalChainDraft('earnlinks-first')}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                          globalChainDraft === 'earnlinks-first'
                            ? 'bg-violet-600 text-white'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        EarnLinks.in → VPLink.in
                      </button>
                      <button
                        type="button"
                        onClick={() => setGlobalChainDraft('vplink-first')}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                          globalChainDraft === 'vplink-first'
                            ? 'bg-rose-600 text-white'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        VPLink.in → EarnLinks.in
                      </button>
                    </div>
                  </div>
                )}

                {/* API Keys (Hidden in Admin Only) */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label htmlFor="earnlinks-key" className="text-xs font-medium text-slate-300">
                        EarnLinks.in API Key
                      </label>
                      <button
                        type="button"
                        onClick={() => handleTestProvider('earnlinks')}
                        disabled={testingProvider === 'earnlinks'}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-violet-300 hover:text-violet-200 cursor-pointer"
                      >
                        <Zap className="w-3 h-3" aria-hidden="true" />
                        {testingProvider === 'earnlinks' ? 'Testing...' : 'Test API'}
                      </button>
                    </div>
                    <div className="relative">
                      <input
                        id="earnlinks-key"
                        type={showEarnKey ? 'text' : 'password'}
                        value={earnLinksKeyDraft}
                        onChange={(e) => setEarnLinksKeyDraft(e.target.value)}
                        placeholder="EarnLinks.in API token"
                        className="w-full pl-3.5 pr-10 py-2.5 text-sm font-tabular glass-input rounded-xl text-[#F5F5FA] placeholder:text-slate-500 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowEarnKey((p) => !p)}
                        aria-label={showEarnKey ? 'Hide EarnLinks key' : 'Show EarnLinks key'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-white cursor-pointer"
                      >
                        {showEarnKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    <div className="text-[11px] font-tabular text-slate-500 truncate">
                      earnlinks.in/api?api={'{KEY}'}&url={'{URL}'}&format=text
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label htmlFor="vplink-key" className="text-xs font-medium text-slate-300">
                        VPLink.in API Key
                      </label>
                      <button
                        type="button"
                        onClick={() => handleTestProvider('vplink')}
                        disabled={testingProvider === 'vplink'}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-rose-300 hover:text-rose-200 cursor-pointer"
                      >
                        <Zap className="w-3 h-3" aria-hidden="true" />
                        {testingProvider === 'vplink' ? 'Testing...' : 'Test API'}
                      </button>
                    </div>
                    <div className="relative">
                      <input
                        id="vplink-key"
                        type={showVpKey ? 'text' : 'password'}
                        value={vpLinkKeyDraft}
                        onChange={(e) => setVpLinkKeyDraft(e.target.value)}
                        placeholder="VPLink.in API token"
                        className="w-full pl-3.5 pr-10 py-2.5 text-sm font-tabular glass-input rounded-xl text-[#F5F5FA] placeholder:text-slate-500 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowVpKey((p) => !p)}
                        aria-label={showVpKey ? 'Hide VPLink key' : 'Show VPLink key'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-white cursor-pointer"
                      >
                        {showVpKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    <div className="text-[11px] font-tabular text-slate-500 truncate">
                      vplink.in/api?api={'{KEY}'}&url={'{URL}'}&format=text
                    </div>
                  </div>
                </div>

                {testMessage && (
                  <div className="p-3 text-xs text-slate-200 bg-black/45 border border-violet-400/25 rounded-xl">
                    {testMessage}
                  </div>
                )}

                {/* Timing controls */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="countdown-sec" className="block text-xs font-medium text-slate-300 mb-1.5">
                      Pre-Redirect Countdown (seconds)
                    </label>
                    <input
                      id="countdown-sec"
                      type="number"
                      min={1}
                      max={10}
                      value={countdownDraft}
                      onChange={(e) => setCountdownDraft(Number(e.target.value) || 3)}
                      className="w-full px-3.5 py-2.5 text-sm font-tabular glass-input rounded-xl text-[#F5F5FA] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="antibypass-sec" className="block text-xs font-medium text-slate-300 mb-1.5">
                      Anti-Bypass Minimum Time on /unlock (seconds)
                    </label>
                    <input
                      id="antibypass-sec"
                      type="number"
                      min={5}
                      max={180}
                      value={antiBypassDraft}
                      onChange={(e) => setAntiBypassDraft(Number(e.target.value) || 30)}
                      className="w-full px-3.5 py-2.5 text-sm font-tabular glass-input rounded-xl text-[#F5F5FA] focus:outline-none"
                    />
                  </div>
                </div>

                {/* Circular Brand Logo Customizer */}
                <div className="pt-5 border-t border-white/[0.08] space-y-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
                    <ImageIcon className="w-4 h-4 text-violet-300" aria-hidden="true" />
                    ABHIXFFLIVE Circular Brand Logo
                  </div>
                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 p-4 bg-black/35 border border-white/[0.08] rounded-xl">
                    <BrandLogo src={brandLogoDraft} size="lg" />
                    <div className="flex-1 w-full space-y-2.5">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleBrandLogoUpload}
                        className="block w-full text-xs text-slate-300 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border file:border-white/[0.12] file:text-xs file:font-medium file:bg-white/[0.06] file:text-slate-200 hover:file:bg-white/[0.12] cursor-pointer"
                      />
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={brandLogoDraft}
                          onChange={(e) => setBrandLogoDraft(e.target.value)}
                          placeholder="Or paste circular logo URL"
                          className="flex-1 px-3 py-1.5 text-xs glass-input rounded-lg text-[#F5F5FA] placeholder:text-slate-500 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => setBrandLogoDraft(DEFAULT_BRAND_LOGO)}
                          className="text-xs text-slate-400 hover:text-violet-300 whitespace-nowrap cursor-pointer"
                        >
                          Reset Logo
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Save / Reset Bar */}
                <div className="pt-4 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-4">
                  <button
                    type="button"
                    onClick={handleSaveSettings}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold rounded-xl btn-brand cursor-pointer"
                  >
                    {settingsSaved ? (
                      <>
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        Settings Saved
                      </>
                    ) : (
                      'Save Settings'
                    )}
                  </button>

                  {confirmReset ? (
                    <div className="inline-flex items-center gap-2 text-xs">
                      <span className="text-slate-400">Restore demo files?</span>
                      <button
                        type="button"
                        onClick={() => {
                          onResetSeedCatalog();
                          setConfirmReset(false);
                        }}
                        className="px-2.5 py-1 font-semibold text-white bg-rose-600 hover:bg-rose-500 rounded-md cursor-pointer"
                      >
                        Confirm Reset
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmReset(false)}
                        className="text-slate-400 hover:text-white cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmReset(true)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-white cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      Reset Demo Catalog
                    </button>
                  )}
                </div>
              </section>

              {/* One-Time Token & Anti-Bypass Security Log */}
              <section className="glass-panel rounded-2xl p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <ShieldAlert className="w-4 h-4 text-rose-400" aria-hidden="true" />
                    <h2 className="text-lg font-bold text-[#F5F5FA]">
                      One-Time Token & 30s Anti-Bypass Log
                    </h2>
                  </div>
                  <div className="flex items-center gap-3 text-xs">
                    <span className="font-tabular text-slate-400">{tokenLog.length} tracked</span>
                    {tokenLog.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          tokenService.clearTokens();
                          setTokenLog([]);
                        }}
                        className="text-rose-300 hover:text-rose-200 cursor-pointer"
                      >
                        Clear Log
                      </button>
                    )}
                  </div>
                </div>

                {tokenLog.length === 0 ? (
                  <p className="text-sm text-slate-400">
                    No download tokens generated yet. Click Download on any gated file in the public catalog to test one-time token issuance and 30-second anti-bypass protection.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-white/[0.08] text-slate-400">
                          <th className="py-2 pr-3">File</th>
                          <th className="py-2 px-3">Token</th>
                          <th className="py-2 px-3">Status</th>
                          <th className="py-2 pl-3 text-right">Elapsed</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.06]">
                        {tokenLog.slice(0, 10).map((t) => {
                          const elapsed = t.usedAt
                            ? Math.max(0, Math.floor((t.usedAt - t.createdAt) / 1000))
                            : Math.max(0, Math.floor((Date.now() - t.createdAt) / 1000));
                          return (
                            <tr key={t.token}>
                              <td className="py-2.5 pr-3 font-medium text-slate-200 truncate max-w-[180px]">
                                {t.fileTitle}
                              </td>
                              <td className="py-2.5 px-3 font-tabular text-slate-400">
                                {t.token.slice(0, 12)}...
                              </td>
                              <td className="py-2.5 px-3">
                                {!t.used ? (
                                  <span className="text-violet-300">Active (Pending /unlock)</span>
                                ) : t.invalidatedReason === 'bypass_detected' ? (
                                  <span className="text-rose-400 font-medium">Bypass Blocked</span>
                                ) : (
                                  <span className="text-emerald-400 font-medium">Unlocked & Consumed</span>
                                )}
                              </td>
                              <td className="py-2.5 pl-3 text-right font-tabular text-slate-300">
                                {elapsed}s
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              {/* Visitor Support & File Requests Inbox */}
              <section className="glass-panel rounded-2xl p-6 space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <Inbox className="w-4 h-4 text-violet-400" aria-hidden="true" />
                    <h2 className="text-lg font-bold text-[#F5F5FA]">
                      Visitor Requests & Broken Link Reports
                    </h2>
                  </div>
                  <span className="text-xs font-tabular text-slate-400">
                    {supportRequests.length} total
                  </span>
                </div>

                {supportRequests.length === 0 ? (
                  <p className="text-sm text-slate-400 py-2">
                    No support submissions yet. Requests submitted via the public Support form appear here.
                  </p>
                ) : (
                  <div className="divide-y divide-white/[0.08]">
                    {supportRequests.map((req) => (
                      <div
                        key={req.id}
                        className="py-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                            <span className="font-semibold text-[#F5F5FA] text-sm">
                              {req.subject}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="capitalize">{req.type.replace('-', ' ')}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-tabular">{req.createdAt}</span>
                          </div>
                          <p className="text-sm text-slate-300 leading-relaxed">{req.message}</p>
                          <div className="text-xs text-slate-500">
                            From {req.name} ({req.email})
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => onToggleSupportStatus(req.id)}
                            className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                              req.status === 'resolved'
                                ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30'
                                : 'text-amber-300 bg-amber-500/10 border-amber-500/30'
                            }`}
                          >
                            {req.status === 'resolved' ? 'Resolved' : 'Mark Resolved'}
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteSupportRequest(req.id)}
                            aria-label="Delete request"
                            className="p-1.5 text-slate-400 hover:text-rose-400 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}
        </main>
      </div>

      <BackupImportModal
        pendingImport={pendingBackupImport}
        currentFilesCount={files.length}
        currentCategoriesCount={categories.length}
        onConfirm={handleConfirmBackupImport}
        onCancel={handleCancelBackupImport}
      />

      <DeleteFileModal
        file={pendingDeleteFile}
        onConfirm={(fileId) => {
          onDeleteFile(fileId);
          setPendingDeleteFile(null);
        }}
        onCancel={() => setPendingDeleteFile(null)}
      />
    </div>
  );
}

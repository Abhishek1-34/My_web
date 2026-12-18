import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowUpDown, FolderSearch, Search, X } from 'lucide-react';
import {
  AdminSettings,
  CategoryFilter,
  FileItem,
  FileMonetizationOverride,
  SortOption,
  SupportRequest,
  SupportRequestType,
  VirusScanStatus,
} from './types/file';
import { storageService } from './services/storageService';
import { AdminBackupPayload } from './services/backupService';
import { TopBar } from './components/TopBar';
import { BrandLogo } from './components/BrandLogo';
import { FileCard } from './components/FileCard';
import { FileDetailModal } from './components/FileDetailModal';
import { DownloadGateModal } from './components/DownloadGateModal';
import { UnlockView } from './components/UnlockView';
import { SupportSection } from './components/SupportSection';
import {
  TELEGRAM_CHANNEL_URL,
  TelegramLogoIcon,
  YOUTUBE_CHANNEL_URL,
  YouTubeLogoIcon,
} from './components/SocialIcons';
import { AdminPasswordGate } from './components/admin/AdminPasswordGate';
import { AdminWorkspace } from './components/admin/AdminWorkspace';

const ADMIN_SESSION_KEY = 'abhixfflive_admin_unlocked_v1';

interface RouteState {
  view: 'public' | 'admin' | 'unlock';
  token: string | null;
  fileId: string | null;
}

function parseCurrentRoute(): RouteState {
  if (typeof window === 'undefined') {
    return { view: 'public', token: null, fileId: null };
  }

  const pathname = window.location.pathname.toLowerCase();
  const hash = window.location.hash;

  if (pathname.startsWith('/admin') || hash.toLowerCase().startsWith('#/admin')) {
    return { view: 'admin', token: null, fileId: null };
  }

  if (pathname.startsWith('/unlock') || hash.toLowerCase().startsWith('#/unlock')) {
    const queryStr =
      window.location.search || (hash.includes('?') ? hash.slice(hash.indexOf('?')) : '');
    const params = new URLSearchParams(queryStr);
    return {
      view: 'unlock',
      token: params.get('token'),
      fileId: params.get('file'),
    };
  }

  return { view: 'public', token: null, fileId: null };
}

export default function App() {
  const [files, setFiles] = useState<FileItem[]>(() => storageService.loadFiles());
  const [categories, setCategories] = useState<string[]>(() => storageService.loadCategories());
  const [settings, setSettings] = useState<AdminSettings>(() => storageService.loadSettings());
  const [supportRequests, setSupportRequests] = useState<SupportRequest[]>(() =>
    storageService.loadSupportRequests()
  );

  const publicCategoryFilters = useMemo<CategoryFilter[]>(
    () => ['All', ...categories],
    [categories]
  );

  // Route & Admin session state
  const [route, setRoute] = useState<RouteState>(() => parseCurrentRoute());
  const [isAdminUnlocked, setIsAdminUnlocked] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(ADMIN_SESSION_KEY) === 'true';
    } catch {
      return false;
    }
  });

  // Public filter & sort state
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<CategoryFilter>('All');
  const [sortBy, setSortBy] = useState<SortOption>('newest');

  // Modals & Support prefill
  const [selectedFile, setSelectedFile] = useState<FileItem | null>(null);
  const [activeDownloadFile, setActiveDownloadFile] = useState<FileItem | null>(null);
  const [supportPrefill, setSupportPrefill] = useState<{
    subject: string;
    type: SupportRequestType;
  }>({ subject: '', type: 'file-request' });

  // Confirmation toast
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(id);
  }, [toast]);

  // Sync browser history across /, /admin, and /unlock
  useEffect(() => {
    const onRouteChange = () => {
      setRoute(parseCurrentRoute());
    };
    window.addEventListener('popstate', onRouteChange);
    window.addEventListener('hashchange', onRouteChange);
    return () => {
      window.removeEventListener('popstate', onRouteChange);
      window.removeEventListener('hashchange', onRouteChange);
    };
  }, []);

  const navigate = useCallback((nextPath: string, nextState: RouteState) => {
    setRoute(nextState);
    try {
      window.history.pushState({}, '', nextPath);
    } catch {
      window.location.hash = `#${nextPath}`;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const navigateHome = useCallback(() => {
    navigate('/', { view: 'public', token: null, fileId: null });
  }, [navigate]);

  const navigateAdmin = useCallback(() => {
    navigate('/admin', { view: 'admin', token: null, fileId: null });
  }, [navigate]);

  const navigateUnlock = useCallback(
    (token: string, fileId: string) => {
      setActiveDownloadFile(null);
      const params = new URLSearchParams({ token, file: fileId });
      navigate(`/unlock?${params.toString()}`, {
        view: 'unlock',
        token,
        fileId,
      });
    },
    [navigate]
  );

  const handleJumpToSection = (sectionId: string) => {
    if (route.view !== 'public') {
      navigateHome();
      window.setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }, 120);
      return;
    }
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
  };

  // Filtered and sorted public catalog
  const visibleFiles = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const filtered = files.filter((file) => {
      const matchesCategory = activeCategory === 'All' || file.category === activeCategory;
      if (!matchesCategory) return false;
      if (!query) return true;
      return (
        file.title.toLowerCase().includes(query) ||
        file.shortDescription.toLowerCase().includes(query) ||
        file.category.toLowerCase().includes(query) ||
        file.format.toLowerCase().includes(query)
      );
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'newest') return b.uploadDate.localeCompare(a.uploadDate);
      if (sortBy === 'name') return a.title.localeCompare(b.title);
      return b.sizeBytes - a.sizeBytes;
    });
  }, [files, searchQuery, activeCategory, sortBy]);

  const handleStartDownload = (file: FileItem) => {
    setSelectedFile(null);
    setActiveDownloadFile(file);
  };

  const handleRetryFromUnlock = (file: FileItem) => {
    navigateHome();
    window.setTimeout(() => {
      setActiveDownloadFile(file);
    }, 80);
  };

  const handleRecordDownload = useCallback((fileId: string) => {
    setFiles((prev) => {
      const next = prev.map((f) =>
        f.id === fileId ? { ...f, downloadsCount: f.downloadsCount + 1 } : f
      );
      storageService.saveFiles(next);
      return next;
    });
  }, []);

  const handleReportBrokenLink = (fileTitle: string) => {
    setSupportPrefill({
      subject: `Broken link: ${fileTitle}`,
      type: 'broken-link',
    });
    window.setTimeout(() => {
      document.getElementById('request-file')?.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  };

  // Admin handlers
  const handleUnlockAdmin = () => {
    setIsAdminUnlocked(true);
    try {
      sessionStorage.setItem(ADMIN_SESSION_KEY, 'true');
    } catch {
      // Ignore restricted sessionStorage
    }
    showToast('ABHIXFFLIVE Admin Panel unlocked');
  };

  const handleLockAdmin = () => {
    setIsAdminUnlocked(false);
    try {
      sessionStorage.removeItem(ADMIN_SESSION_KEY);
    } catch {
      // Ignore restricted sessionStorage
    }
    showToast('Admin session locked');
  };

  const handleSaveFile = (file: FileItem, isEdit: boolean) => {
    setFiles((prev) => {
      const next = isEdit
        ? prev.map((item) => (item.id === file.id ? file : item))
        : [file, ...prev];
      storageService.saveFiles(next);
      return next;
    });
    showToast(isEdit ? `Updated "${file.title}"` : `Published "${file.title}" as Clean / Verified`);
  };

  const handleDeleteFile = (fileId: string) => {
    setFiles((prev) => {
      const next = prev.filter((item) => item.id !== fileId);
      storageService.saveFiles(next);
      return next;
    });
    showToast('File removed from catalog');
  };

  const handleCycleFileMonetization = (
    fileId: string,
    nextMode: FileMonetizationOverride
  ) => {
    setFiles((prev) => {
      const next = prev.map((item) =>
        item.id === fileId
          ? {
              ...item,
              monetization: {
                ...item.monetization,
                mode: nextMode,
              },
            }
          : item
      );
      storageService.saveFiles(next);
      return next;
    });
    showToast(`File route updated to ${nextMode}`);
  };

  const handleCycleVirusStatus = (fileId: string, nextStatus: VirusScanStatus) => {
    setFiles((prev) => {
      const next = prev.map((item) =>
        item.id === fileId
          ? {
              ...item,
              virusScan: {
                ...item.virusScan,
                status: nextStatus,
                scannedAt: new Date().toISOString().split('T')[0],
              },
            }
          : item
      );
      storageService.saveFiles(next);
      return next;
    });
    showToast(`Scan status set to ${nextStatus === 'clean' ? 'Clean / Verified' : nextStatus}`);
  };

  const handleCreateCategory = (name: string) => {
    setCategories((prev) => {
      if (prev.some((c) => c.toLowerCase() === name.toLowerCase())) return prev;
      const next = [...prev, name];
      storageService.saveCategories(next);
      return next;
    });
    showToast(`Category "${name}" created`);
  };

  const handleRenameCategory = (oldName: string, newName: string) => {
    setCategories((prev) => {
      const next = prev.map((c) => (c === oldName ? newName : c));
      storageService.saveCategories(next);
      return next;
    });
    setFiles((prev) => {
      const next = prev.map((f) =>
        f.category === oldName ? { ...f, category: newName } : f
      );
      storageService.saveFiles(next);
      return next;
    });
    setActiveCategory((prev) => (prev === oldName ? newName : prev));
    showToast(`Renamed "${oldName}" to "${newName}"`);
  };

  const handleDeleteCategory = (name: string) => {
    setCategories((prev) => {
      if (prev.length <= 1) return prev;
      const next = prev.filter((c) => c !== name);
      const fallbackCategory = next[0];
      storageService.saveCategories(next);
      setFiles((currentFiles) => {
        const updatedFiles = currentFiles.map((f) =>
          f.category === name ? { ...f, category: fallbackCategory } : f
        );
        storageService.saveFiles(updatedFiles);
        return updatedFiles;
      });
      return next;
    });
    setActiveCategory((prev) => (prev === name ? 'All' : prev));
    showToast(`Deleted category "${name}"`);
  };

  const handleUpdateSettings = (nextSettings: AdminSettings) => {
    setSettings(nextSettings);
    storageService.saveSettings(nextSettings);
    showToast('Admin settings saved');
  };

  const handleResetSeedCatalog = () => {
    const seeded = storageService.resetCatalogToSeed();
    setFiles(seeded);
    setCategories(storageService.loadCategories());
    setActiveCategory('All');
    showToast('Catalog restored to ABHIXFFLIVE releases');
  };

  const handleRestoreBackup = (backup: AdminBackupPayload) => {
    setFiles(backup.files);
    storageService.saveFiles(backup.files);

    setCategories(backup.categories);
    storageService.saveCategories(backup.categories);

    setSettings((prev) => {
      const merged: AdminSettings = {
        ...prev,
        brandLogoUrl: backup.settings.brandLogoUrl,
        globalShortenerMode: backup.settings.globalShortenerMode,
        globalSingleProvider: backup.settings.globalSingleProvider,
        globalChainOrder: backup.settings.globalChainOrder,
        countdownSeconds: backup.settings.countdownSeconds,
        antiBypassMinSeconds: backup.settings.antiBypassMinSeconds,
      };
      storageService.saveSettings(merged);
      return merged;
    });

    setActiveCategory('All');
    setSelectedFile(null);
    showToast(
      `Backup restored (${backup.files.length} files, ${backup.categories.length} categories)`
    );
  };

  const handleSubmitSupportRequest = (request: SupportRequest) => {
    setSupportRequests((prev) => {
      const next = [request, ...prev];
      storageService.saveSupportRequests(next);
      return next;
    });
    showToast('Request submitted to ABHIXFFLIVE');
  };

  const handleToggleSupportStatus = (requestId: string) => {
    setSupportRequests((prev) => {
      const next = prev.map((req) =>
        req.id === requestId
          ? { ...req, status: req.status === 'open' ? ('resolved' as const) : ('open' as const) }
          : req
      );
      storageService.saveSupportRequests(next);
      return next;
    });
  };

  const handleDeleteSupportRequest = (requestId: string) => {
    setSupportRequests((prev) => {
      const next = prev.filter((req) => req.id !== requestId);
      storageService.saveSupportRequests(next);
      return next;
    });
  };

  return (
    <div className="min-h-screen flex flex-col obsidian-aura text-[#F5F5FA]">
      <TopBar
        brandLogoUrl={settings.brandLogoUrl}
        currentRoute={route.view}
        onNavigateHome={navigateHome}
        onNavigateAdmin={navigateAdmin}
        onJumpToSection={handleJumpToSection}
      />

      {route.view === 'admin' ? (
        isAdminUnlocked ? (
          <div className="flex-1">
            <AdminWorkspace
              files={files}
              categories={categories}
              settings={settings}
              supportRequests={supportRequests}
              onSaveFile={handleSaveFile}
              onDeleteFile={handleDeleteFile}
              onCycleFileMonetization={handleCycleFileMonetization}
              onCycleVirusStatus={handleCycleVirusStatus}
              onCreateCategory={handleCreateCategory}
              onRenameCategory={handleRenameCategory}
              onDeleteCategory={handleDeleteCategory}
              onUpdateSettings={handleUpdateSettings}
              onResetSeedCatalog={handleResetSeedCatalog}
              onRestoreBackup={handleRestoreBackup}
              onToggleSupportStatus={handleToggleSupportStatus}
              onDeleteSupportRequest={handleDeleteSupportRequest}
              onNotify={showToast}
              onLockAdmin={handleLockAdmin}
            />
          </div>
        ) : (
          <div className="flex-1">
            <AdminPasswordGate
              brandLogoUrl={settings.brandLogoUrl}
              onUnlock={handleUnlockAdmin}
              onCancel={navigateHome}
            />
          </div>
        )
      ) : route.view === 'unlock' ? (
        <div className="flex-1">
          <UnlockView
            tokenParam={route.token}
            fileIdParam={route.fileId}
            files={files}
            settings={settings}
            onReturnHome={navigateHome}
            onRetryFileDownload={handleRetryFromUnlock}
            onRecordDownload={handleRecordDownload}
          />
        </div>
      ) : (
        <main
          id="catalog"
          className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14"
        >
          {/* Hero with Circular ABHIXFFLIVE Brand Emblem */}
          <section className="flex flex-col sm:flex-row items-start sm:items-center gap-5 sm:gap-6 max-w-4xl">
            <BrandLogo src={settings.brandLogoUrl} size="lg" />
            <div>
              <div className="text-xs font-bold uppercase tracking-[0.16em] text-violet-300">
                ABHIXFFLIVE – Official updated free h4cks
              </div>
              <h1 className="mt-1.5 text-3xl sm:text-5xl font-extrabold text-[#F5F5FA] tracking-tight leading-[1.08] text-balance">
                FREE FIRE HACKS
              </h1>
              <div className="mt-2 text-xs sm:text-sm font-bold uppercase tracking-[0.14em] text-rose-400">
                FREE FIRE HACKS &amp; GAMING TOOLS
              </div>
              <p className="mt-2.5 text-sm sm:text-base text-slate-300/85 leading-relaxed max-w-2xl">
                Hologram, Invisible Gloo, Gaming Mods &amp; Exclusive Updates
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-2.5">
                <a
                  href={YOUTUBE_CHANNEL_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-semibold text-rose-100 bg-rose-500/15 border border-rose-500/35 hover:bg-rose-500/25 rounded-xl transition-colors whitespace-nowrap"
                >
                  <YouTubeLogoIcon className="w-4 h-4 shrink-0" />
                  @ABHIXFFLIVE
                </a>
                <a
                  href={TELEGRAM_CHANNEL_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-semibold text-sky-100 bg-sky-500/15 border border-sky-400/35 hover:bg-sky-500/25 rounded-xl transition-colors whitespace-nowrap"
                >
                  <TelegramLogoIcon className="w-4 h-4 shrink-0" />
                  ABHIXFFLIVEMODS
                </a>
              </div>
            </div>
          </section>

          {/* Translucent Frosted Search, Category Filter & Sort Toolbar */}
          <section
            className="mt-9 p-4 sm:p-5 glass-panel rounded-2xl space-y-4"
            aria-label="Gaming Files & Downloads search and filters"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-1 border-b border-white/[0.06]">
              <h2 className="text-xs sm:text-sm font-bold uppercase tracking-[0.12em] text-slate-200">
                Gaming Files &amp; Downloads
              </h2>
              <span className="text-xs text-slate-400 font-tabular">
                Showing {visibleFiles.length} of {files.length}{' '}
                {files.length === 1 ? 'file' : 'files'}
              </span>
            </div>

            <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
              {/* Real-time search bar */}
              <div className="relative flex-1">
                <Search
                  className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search Hologram, Invisible Gloo, FF Max APKs, Configs, Mods..."
                  aria-label="Search files"
                  className="w-full pl-10 pr-9 py-2.5 text-sm glass-input rounded-xl text-[#F5F5FA] placeholder:text-slate-500 focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-white cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Sort dropdown */}
              <div className="flex items-center gap-2 shrink-0">
                <label
                  htmlFor="catalog-sort"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 whitespace-nowrap"
                >
                  <ArrowUpDown className="w-3.5 h-3.5" aria-hidden="true" />
                  Sort
                </label>
                <select
                  id="catalog-sort"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  className="px-3.5 py-2.5 text-sm glass-input rounded-xl text-[#F5F5FA] focus:outline-none cursor-pointer"
                >
                  <option value="newest" className="bg-[#0D0C14]">
                    Newest First
                  </option>
                  <option value="name" className="bg-[#0D0C14]">
                    Name (A–Z)
                  </option>
                  <option value="size" className="bg-[#0D0C14]">
                    File Size (Largest)
                  </option>
                </select>
              </div>
            </div>

            {/* Category filter tabs */}
            <div
              role="tablist"
              aria-label="Filter files by category"
              className="flex flex-wrap items-center gap-1.5"
            >
              {publicCategoryFilters.map((cat) => {
                const isActive = activeCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveCategory(cat)}
                    className={`px-3.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                      isActive
                        ? 'btn-brand border-transparent font-semibold'
                        : 'bg-white/[0.04] text-slate-300 border-white/[0.09] hover:border-violet-400/35 hover:text-white'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </section>

          {/* File Catalog Grid */}
          <section className="mt-7" aria-label="Downloadable files">
            {visibleFiles.length === 0 ? (
              <div className="py-16 px-6 text-center glass-panel rounded-2xl">
                <div className="w-11 h-11 mx-auto rounded-xl bg-white/[0.06] border border-white/[0.1] flex items-center justify-center text-slate-300">
                  <FolderSearch className="w-5 h-5" aria-hidden="true" />
                </div>
                <h2 className="mt-4 text-base font-semibold text-[#F5F5FA]">
                  No matching files found
                </h2>
                <p className="mt-1.5 text-sm text-slate-400 max-w-md mx-auto">
                  Try another search keyword or switch back to all categories to browse all ABHIXFFLIVE releases.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setActiveCategory('All');
                  }}
                  className="mt-5 px-4 py-2 text-xs font-semibold rounded-lg btn-brand cursor-pointer"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {visibleFiles.map((file) => (
                  <FileCard
                    key={file.id}
                    file={file}
                    brandLogoUrl={settings.brandLogoUrl}
                    onInspect={setSelectedFile}
                    onDownload={handleStartDownload}
                  />
                ))}
              </div>
            )}
          </section>

          {/* User Support Section (FAQ Accordion + Contact / Request a File Form) */}
          <SupportSection
            prefilledSubject={supportPrefill.subject}
            prefilledType={supportPrefill.type}
            onSubmitRequest={handleSubmitSupportRequest}
          />
        </main>
      )}

      {/* Footer with Circular ABHIXFFLIVE Brand Logo & Creator Links */}
      <footer className="mt-16 border-t border-white/[0.08] bg-black/40 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <div className="flex items-center gap-2.5 text-center sm:text-left">
            <BrandLogo src={settings.brandLogoUrl} size="sm" />
            <span>© 2026 · all rights reserved by ABHIXFFLIVE · Use files responsibly.</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-5 sm:gap-6">
            <a
              href={YOUTUBE_CHANNEL_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-rose-200 hover:text-white transition-colors whitespace-nowrap"
            >
              <YouTubeLogoIcon className="w-4 h-4 shrink-0" />
              @ABHIXFFLIVE
            </a>
            <a
              href={TELEGRAM_CHANNEL_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-sky-200 hover:text-white transition-colors whitespace-nowrap"
            >
              <TelegramLogoIcon className="w-4 h-4 shrink-0" />
              ABHIXFFLIVEMODS
            </a>
            <button
              type="button"
              onClick={() => handleJumpToSection('catalog')}
              className="hover:text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              Downloads
            </button>
            <button
              type="button"
              onClick={() => handleJumpToSection('faq')}
              className="hover:text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              FAQ
            </button>
            <button
              type="button"
              onClick={() => handleJumpToSection('request-file')}
              className="hover:text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              Request File
            </button>
            <button
              type="button"
              onClick={navigateAdmin}
              className="hover:text-violet-300 transition-colors cursor-pointer whitespace-nowrap"
            >
              Admin
            </button>
            <a
              href="https://t.me/ABHIxFFLIVE"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-sky-200 bg-sky-500/10 border border-sky-400/25 hover:bg-sky-500/20 hover:text-white rounded-lg transition-colors whitespace-nowrap"
            >
              <TelegramLogoIcon className="w-3.5 h-3.5 shrink-0" />
              Admin TG
            </a>
          </div>
        </div>
      </footer>

      {/* Public Modals */}
      <FileDetailModal
        file={selectedFile}
        onClose={() => setSelectedFile(null)}
        onDownload={handleStartDownload}
        onReportBrokenLink={handleReportBrokenLink}
      />

      <DownloadGateModal
        file={activeDownloadFile}
        settings={settings}
        onClose={() => setActiveDownloadFile(null)}
        onNavigateUnlock={navigateUnlock}
        onCompleteDirectDownload={handleRecordDownload}
      />

      {/* Non-intrusive Confirmation Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 px-4 py-2.5 text-xs font-medium text-[#F5F5FA] glass-panel border-violet-400/40 rounded-xl shadow-2xl"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

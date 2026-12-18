import { ChangeEvent, FormEvent, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Link2,
  Loader2,
  ShieldCheck,
  Upload,
  Youtube,
} from 'lucide-react';
import {
  AdminSettings,
  ChainOrder,
  FileCategory,
  FileFormat,
  FileItem,
  FileMonetizationOverride,
  FileSourceType,
  LogoSourceType,
  ShortenerProvider,
} from '../../types/file';
import { FileThumbnail } from '../FileThumbnail';
import { readUploadedLogoFile, resolveYouTubeThumbnail } from '../../services/youtubeLogoService';
import { runSimulatedVirusScan, ScanProgressStep } from '../../services/virusScanService';
import { formatBytes, parseSizeLabelToBytes } from '../../services/storageService';

const FORMATS: FileFormat[] = ['APK', 'ZIP', 'PDF', 'EXE', 'DMG', 'TAR.GZ', '7Z', 'MP4'];

interface AdminFileFormProps {
  initialFile: FileItem | null;
  categories: string[];
  settings: AdminSettings;
  onSave: (file: FileItem, isEdit: boolean) => void;
  onCancel: () => void;
}

function detectHostLabel(url: string): string {
  try {
    const host = new URL(url).hostname.replace(/^www\./i, '').toLowerCase();
    if (host.includes('drive.google')) return 'Google Drive';
    if (host.includes('mediafire')) return 'MediaFire';
    if (host.includes('mega.nz') || host.includes('mega.co')) return 'MEGA';
    if (host.includes('github.com')) return 'GitHub Releases';
    if (host.includes('dropbox')) return 'Dropbox';
    return host;
  } catch {
    return 'External Host';
  }
}

export function AdminFileForm({
  initialFile,
  categories,
  settings,
  onSave,
  onCancel,
}: AdminFileFormProps) {
  const isEditing = Boolean(initialFile);
  const availableCategories = categories.length > 0 ? categories : ['Apps'];

  const [title, setTitle] = useState(initialFile?.title ?? '');
  const [version, setVersion] = useState(initialFile?.version ?? '1.0.0');
  const [category, setCategory] = useState<FileCategory>(
    initialFile?.category && availableCategories.includes(initialFile.category)
      ? initialFile.category
      : availableCategories[0]
  );
  const [format, setFormat] = useState<FileFormat>(initialFile?.format ?? 'APK');
  const [sizeLabel, setSizeLabel] = useState(initialFile?.sizeLabel ?? '18.5 MB');
  const [sizeBytes, setSizeBytes] = useState(initialFile?.sizeBytes ?? 19_398_656);
  const [shortDescription, setShortDescription] = useState(initialFile?.shortDescription ?? '');
  const [fullDescription, setFullDescription] = useState(initialFile?.fullDescription ?? '');

  // Logo state (3 sources: upload | url | youtube)
  const [logoSourceType, setLogoSourceType] = useState<LogoSourceType>(
    initialFile?.logo.sourceType ?? 'youtube'
  );
  const [uploadedLogoDataUrl, setUploadedLogoDataUrl] = useState(
    initialFile?.logo.sourceType === 'upload' ? (initialFile.logo.resolvedUrl ?? '') : ''
  );
  const [logoImageUrl, setLogoImageUrl] = useState(
    initialFile?.logo.sourceType === 'url' ? (initialFile.logo.rawInput ?? '') : ''
  );
  const [youtubeUrlInput, setYoutubeUrlInput] = useState(
    initialFile?.logo.sourceType === 'youtube' ? (initialFile.logo.rawInput ?? '') : ''
  );
  const [logoUploadError, setLogoUploadError] = useState('');

  // Dual File Source state (direct | external)
  const [fileSourceType, setFileSourceType] = useState<FileSourceType>(
    initialFile?.fileSource.type ?? 'direct'
  );
  const [directFileName, setDirectFileName] = useState(initialFile?.fileSource.fileName ?? '');
  const [directPayloadNote, setDirectPayloadNote] = useState(
    initialFile?.fileSource.simulatedPayloadNote ?? ''
  );
  const [externalUrl, setExternalUrl] = useState(initialFile?.fileSource.externalUrl ?? '');
  const [hostLabel, setHostLabel] = useState(initialFile?.fileSource.hostLabel ?? '');

  // Per-file Shortener / Monetization override
  const [monetizationMode, setMonetizationMode] = useState<FileMonetizationOverride>(
    initialFile?.monetization.mode ?? 'global'
  );
  const [singleProvider, setSingleProvider] = useState<ShortenerProvider>(
    initialFile?.monetization.singleProvider ?? settings.globalSingleProvider
  );
  const [chainOrder, setChainOrder] = useState<ChainOrder>(
    initialFile?.monetization.chainOrder ?? settings.globalChainOrder
  );

  // Validation & simulated virus-scan progress
  const [formError, setFormError] = useState('');
  const [scanStep, setScanStep] = useState<ScanProgressStep | null>(null);
  const [isScanning, setIsScanning] = useState(false);

  const youtubeResolution = useMemo(() => {
    if (!youtubeUrlInput.trim()) return null;
    return resolveYouTubeThumbnail(youtubeUrlInput);
  }, [youtubeUrlInput]);

  const resolvedLogoPreviewUrl = useMemo(() => {
    if (logoSourceType === 'upload') return uploadedLogoDataUrl;
    if (logoSourceType === 'url') return logoImageUrl.trim();
    return youtubeResolution?.valid ? youtubeResolution.thumbnailUrl ?? '' : '';
  }, [logoSourceType, uploadedLogoDataUrl, logoImageUrl, youtubeResolution]);

  const handleLogoFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLogoUploadError('');
    try {
      const dataUrl = await readUploadedLogoFile(file);
      setUploadedLogoDataUrl(dataUrl);
    } catch (err) {
      setLogoUploadError(err instanceof Error ? err.message : 'Failed to process image.');
    }
  };

  const handleDirectAssetSelect = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setDirectFileName(file.name);
    setSizeBytes(file.size);
    setSizeLabel(formatBytes(file.size));

    const ext = file.name.split('.').pop()?.toUpperCase();
    if (ext && FORMATS.includes(ext as FileFormat)) {
      setFormat(ext as FileFormat);
    }
    if (!title.trim()) {
      const cleanName = file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ');
      setTitle(cleanName);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!title.trim()) {
      setFormError('Please enter a file title.');
      return;
    }
    if (!shortDescription.trim()) {
      setFormError('Please enter a short description for the catalog card.');
      return;
    }
    if (fileSourceType === 'external' && !externalUrl.trim()) {
      setFormError('Please enter an external download URL (e.g. Drive, MediaFire, MEGA).');
      return;
    }
    if (fileSourceType === 'direct' && !directFileName.trim()) {
      setFormError('Please select a file or enter a filename for direct storage.');
      return;
    }

    setIsScanning(true);
    try {
      const scanResult = await runSimulatedVirusScan(
        `${title.trim()}-${version.trim()}-${directFileName || externalUrl}`,
        (step) => setScanStep(step)
      );

      const finalSizeBytes =
        fileSourceType === 'direct' && sizeBytes > 0
          ? sizeBytes
          : parseSizeLabelToBytes(sizeLabel);

      const rawLogoInput =
        logoSourceType === 'upload'
          ? 'local-upload'
          : logoSourceType === 'url'
            ? logoImageUrl.trim()
            : youtubeUrlInput.trim();

      const item: FileItem = {
        id:
          initialFile?.id ??
          `ax-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        title: title.trim(),
        version: version.trim() || '1.0',
        category,
        shortDescription: shortDescription.trim(),
        fullDescription: fullDescription.trim() || shortDescription.trim(),
        format,
        sizeBytes: finalSizeBytes,
        sizeLabel: sizeLabel.trim() || formatBytes(finalSizeBytes),
        uploadDate: initialFile?.uploadDate ?? new Date().toISOString().split('T')[0],
        downloadsCount: initialFile?.downloadsCount ?? 0,
        logo: {
          sourceType: logoSourceType,
          rawInput: rawLogoInput,
          resolvedUrl: resolvedLogoPreviewUrl,
          youtubeVideoId:
            logoSourceType === 'youtube' && youtubeResolution?.valid
              ? youtubeResolution.videoId
              : undefined,
        },
        fileSource:
          fileSourceType === 'direct'
            ? {
                type: 'direct',
                fileName: directFileName.trim(),
                simulatedPayloadNote:
                  directPayloadNote.trim() || 'Verified package stored on ABHIXFFLIVE.',
              }
            : {
                type: 'external',
                externalUrl: externalUrl.trim(),
                hostLabel: hostLabel.trim() || detectHostLabel(externalUrl.trim()),
              },
        monetization: {
          mode: monetizationMode,
          singleProvider: monetizationMode === 'single' ? singleProvider : undefined,
          chainOrder: monetizationMode === 'chained' ? chainOrder : undefined,
        },
        virusScan: scanResult,
      };

      onSave(item, isEditing);
    } finally {
      setIsScanning(false);
      setScanStep(null);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-white/[0.08]">
        <div>
          <h2 className="text-xl font-bold text-[#F5F5FA]">
            {isEditing ? `Edit File — ${initialFile?.title}` : 'Publish New File'}
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Configure file details, YouTube/image logo, source type, and hidden shortener policy.
          </p>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 text-xs font-medium text-slate-200 bg-white/[0.06] border border-white/[0.1] hover:bg-white/[0.1] rounded-lg transition-colors cursor-pointer"
        >
          Cancel
        </button>
      </div>

      {formError && (
        <div role="alert" className="p-3.5 text-sm text-rose-200 bg-rose-500/15 border border-rose-500/35 rounded-xl">
          {formError}
        </div>
      )}

      {/* Section 1: Metadata */}
      <section className="space-y-4">
        <h3 className="text-sm font-semibold text-[#F5F5FA]">1. File Metadata</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="file-title" className="block text-xs font-medium text-slate-300 mb-1.5">
              Title
            </label>
            <input
              id="file-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. FF Max OB47 Custom HUD & Config"
              className="w-full px-3.5 py-2.5 text-sm glass-input rounded-xl text-[#F5F5FA] placeholder:text-slate-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="file-category" className="block text-xs font-medium text-slate-300 mb-1.5">
                Category
              </label>
              <select
                id="file-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as FileCategory)}
                className="w-full px-3 py-2.5 text-sm glass-input rounded-xl text-[#F5F5FA] focus:outline-none"
              >
                {availableCategories.map((cat) => (
                  <option key={cat} value={cat} className="bg-[#0D0C14]">
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="file-version" className="block text-xs font-medium text-slate-300 mb-1.5">
                Version
              </label>
              <input
                id="file-version"
                type="text"
                value={version}
                onChange={(e) => setVersion(e.target.value)}
                placeholder="1.0.0"
                className="w-full px-3.5 py-2.5 text-sm font-tabular glass-input rounded-xl text-[#F5F5FA] placeholder:text-slate-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="file-format" className="block text-xs font-medium text-slate-300 mb-1.5">
              File Format
            </label>
            <select
              id="file-format"
              value={format}
              onChange={(e) => setFormat(e.target.value as FileFormat)}
              className="w-full px-3 py-2.5 text-sm font-tabular glass-input rounded-xl text-[#F5F5FA] focus:outline-none"
            >
              {FORMATS.map((fmt) => (
                <option key={fmt} value={fmt} className="bg-[#0D0C14]">
                  {fmt}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="file-size" className="block text-xs font-medium text-slate-300 mb-1.5">
              File Size
            </label>
            <input
              id="file-size"
              type="text"
              value={sizeLabel}
              onChange={(e) => {
                setSizeLabel(e.target.value);
                setSizeBytes(parseSizeLabelToBytes(e.target.value));
              }}
              placeholder="e.g. 28.4 MB"
              className="w-full px-3.5 py-2.5 text-sm font-tabular glass-input rounded-xl text-[#F5F5FA] placeholder:text-slate-500 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label htmlFor="file-short-desc" className="block text-xs font-medium text-slate-300 mb-1.5">
            Short Description (catalog card)
          </label>
          <input
            id="file-short-desc"
            type="text"
            value={shortDescription}
            onChange={(e) => setShortDescription(e.target.value)}
            placeholder="Concise one-sentence summary of this file"
            className="w-full px-3.5 py-2.5 text-sm glass-input rounded-xl text-[#F5F5FA] placeholder:text-slate-500 focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="file-full-desc" className="block text-xs font-medium text-slate-300 mb-1.5">
            Full Description & Notes (detail modal)
          </label>
          <textarea
            id="file-full-desc"
            rows={3}
            value={fullDescription}
            onChange={(e) => setFullDescription(e.target.value)}
            placeholder="Installation instructions, device requirements, or release notes..."
            className="w-full px-3.5 py-2.5 text-sm glass-input rounded-xl text-[#F5F5FA] placeholder:text-slate-500 focus:outline-none resize-y"
          />
        </div>
      </section>

      {/* Section 2: 3-Mode Logo / Icon System (including YouTube Thumbnail) */}
      <section className="pt-6 border-t border-white/[0.08] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-[#F5F5FA]">2. Logo / Icon Source</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Upload an image, paste a URL, or auto-extract a YouTube video/Shorts thumbnail.
            </p>
          </div>

          <div className="inline-flex items-center p-1 bg-black/50 border border-white/[0.08] rounded-xl">
            {(
              [
                { id: 'upload', label: 'Upload Image', icon: Upload },
                { id: 'url', label: 'Image URL', icon: Link2 },
                { id: 'youtube', label: 'YouTube Link', icon: Youtube },
              ] as const
            ).map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setLogoSourceType(id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  logoSourceType === id
                    ? 'bg-violet-600/30 text-violet-200 border border-violet-400/35'
                    : 'text-slate-400 hover:text-slate-200 border border-transparent'
                }`}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-start gap-5 p-4 bg-black/35 border border-white/[0.08] rounded-xl">
          <div className="flex flex-col items-center gap-2 w-full sm:w-auto shrink-0">
            <FileThumbnail
              src={resolvedLogoPreviewUrl}
              alt={title || 'Thumbnail preview'}
              category={category}
              size="banner-preview"
            />
            <span className="text-[11px] text-slate-500">16:9 Card Thumbnail Preview</span>
          </div>

          <div className="flex-1 w-full space-y-3">
            {logoSourceType === 'upload' && (
              <div key="logo-source-upload" className="space-y-2">
                <label className="block text-xs font-medium text-slate-300">
                  Select local icon image (PNG, JPG, WebP, SVG)
                </label>
                <input
                  key="logo-upload-input"
                  type="file"
                  accept="image/*"
                  onChange={handleLogoFileChange}
                  className="block w-full text-xs text-slate-300 file:mr-3 file:py-2 file:px-3.5 file:rounded-lg file:border file:border-white/[0.12] file:text-xs file:font-medium file:bg-white/[0.06] file:text-slate-200 hover:file:bg-white/[0.12] cursor-pointer"
                />
                {logoUploadError && <p className="text-xs text-rose-400">{logoUploadError}</p>}
                {uploadedLogoDataUrl && (
                  <button
                    type="button"
                    onClick={() => setUploadedLogoDataUrl('')}
                    className="text-xs text-slate-400 hover:text-rose-400 cursor-pointer"
                  >
                    Remove uploaded image
                  </button>
                )}
              </div>
            )}

            {logoSourceType === 'url' && (
              <div key="logo-source-url" className="space-y-1.5">
                <label htmlFor="logo-image-url" className="block text-xs font-medium text-slate-300">
                  Direct Image URL
                </label>
                <input
                  key="logo-url-input"
                  id="logo-image-url"
                  type="url"
                  value={logoImageUrl}
                  onChange={(e) => setLogoImageUrl(e.target.value)}
                  placeholder="https://example.com/icon.png"
                  className="w-full px-3.5 py-2 text-sm glass-input rounded-xl text-[#F5F5FA] placeholder:text-slate-500 focus:outline-none"
                />
                <p className="text-xs text-slate-500">
                  Falls back cleanly to the {category} icon if the URL fails to load.
                </p>
              </div>
            )}

            {logoSourceType === 'youtube' && (
              <div key="logo-source-youtube" className="space-y-2.5">
                <label htmlFor="logo-youtube-url" className="block text-xs font-medium text-slate-300">
                  YouTube Watch, youtu.be, or Shorts URL
                </label>
                <input
                  key="logo-youtube-input"
                  id="logo-youtube-url"
                  type="text"
                  value={youtubeUrlInput}
                  onChange={(e) => setYoutubeUrlInput(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=... or https://youtu.be/... or /shorts/..."
                  className="w-full px-3.5 py-2 text-sm glass-input rounded-xl text-[#F5F5FA] placeholder:text-slate-500 focus:outline-none"
                />

                {youtubeResolution?.valid ? (
                  <div className="text-xs text-emerald-400 space-y-1">
                    <div className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>
                        Extracted Video ID:{' '}
                        <code className="font-tabular text-emerald-300">{youtubeResolution.videoId}</code>
                      </span>
                    </div>
                    <div className="font-tabular text-[11px] text-slate-400 break-all">
                      {youtubeResolution.thumbnailUrl}
                    </div>
                  </div>
                ) : youtubeUrlInput.trim() ? (
                  <p className="text-xs text-amber-400">{youtubeResolution?.error}</p>
                ) : (
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span>Test formats:</span>
                    <button
                      type="button"
                      onClick={() => setYoutubeUrlInput('https://www.youtube.com/watch?v=aqz-KE-bpKQ')}
                      className="text-violet-300 hover:underline cursor-pointer"
                    >
                      watch?v=
                    </button>
                    <span>·</span>
                    <button
                      type="button"
                      onClick={() => setYoutubeUrlInput('https://youtu.be/YE7VzlLtp-4')}
                      className="text-violet-300 hover:underline cursor-pointer"
                    >
                      youtu.be/
                    </button>
                    <span>·</span>
                    <button
                      type="button"
                      onClick={() => setYoutubeUrlInput('https://www.youtube.com/shorts/dQw4w9WgXcQ')}
                      className="text-violet-300 hover:underline cursor-pointer"
                    >
                      /shorts/
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Section 3: Dual File Source */}
      <section className="pt-6 border-t border-white/[0.08] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-[#F5F5FA]">3. Dual File Source</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Choose direct package upload or link to an external host (Drive, MediaFire, MEGA).
            </p>
          </div>

          <div className="inline-flex items-center p-1 bg-black/50 border border-white/[0.08] rounded-xl">
            <button
              type="button"
              onClick={() => setFileSourceType('direct')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                fileSourceType === 'direct'
                  ? 'bg-violet-600/30 text-violet-200 border border-violet-400/35'
                  : 'text-slate-400 hover:text-slate-200 border border-transparent'
              }`}
            >
              Direct File Upload
            </button>
            <button
              type="button"
              onClick={() => setFileSourceType('external')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                fileSourceType === 'external'
                  ? 'bg-violet-600/30 text-violet-200 border border-violet-400/35'
                  : 'text-slate-400 hover:text-slate-200 border border-transparent'
              }`}
            >
              External Link
            </button>
          </div>
        </div>

        {fileSourceType === 'direct' ? (
          <div
            key="file-source-direct"
            className="p-4 bg-black/35 border border-white/[0.08] rounded-xl space-y-4"
          >
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Pick a local file to simulate upload (auto-fills filename, size, and format)
              </label>
              <input
                key="direct-file-input"
                type="file"
                onChange={handleDirectAssetSelect}
                className="block w-full text-xs text-slate-300 file:mr-3 file:py-2 file:px-3.5 file:rounded-lg file:border file:border-white/[0.12] file:text-xs file:font-medium file:bg-white/[0.06] file:text-slate-200 hover:file:bg-white/[0.12] cursor-pointer"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="direct-filename" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Stored Package Filename
                </label>
                <input
                  key="direct-filename-input"
                  id="direct-filename"
                  type="text"
                  value={directFileName}
                  onChange={(e) => setDirectFileName(e.target.value)}
                  placeholder="e.g. ABHIXFFLIVE-Tool-v2.apk"
                  className="w-full px-3.5 py-2 text-sm font-tabular glass-input rounded-xl text-[#F5F5FA] placeholder:text-slate-500 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="direct-note" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Package Note (optional)
                </label>
                <input
                  key="direct-note-input"
                  id="direct-note"
                  type="text"
                  value={directPayloadNote}
                  onChange={(e) => setDirectPayloadNote(e.target.value)}
                  placeholder="Signed universal build"
                  className="w-full px-3.5 py-2 text-sm glass-input rounded-xl text-[#F5F5FA] placeholder:text-slate-500 focus:outline-none"
                />
              </div>
            </div>
          </div>
        ) : (
          <div
            key="file-source-external"
            className="p-4 bg-black/35 border border-white/[0.08] rounded-xl grid grid-cols-1 sm:grid-cols-3 gap-4"
          >
            <div className="sm:col-span-2">
              <label htmlFor="external-url" className="block text-xs font-medium text-slate-300 mb-1.5">
                External Download URL (Google Drive, MediaFire, MEGA, etc.)
              </label>
              <input
                key="external-url-input"
                id="external-url"
                type="url"
                value={externalUrl}
                onChange={(e) => {
                  setExternalUrl(e.target.value);
                  if (!hostLabel.trim() && e.target.value.startsWith('http')) {
                    setHostLabel(detectHostLabel(e.target.value));
                  }
                }}
                placeholder="https://drive.google.com/file/d/..."
                className="w-full px-3.5 py-2 text-sm glass-input rounded-xl text-[#F5F5FA] placeholder:text-slate-500 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="external-host" className="block text-xs font-medium text-slate-300 mb-1.5">
                Host Name
              </label>
              <input
                key="external-host-input"
                id="external-host"
                type="text"
                value={hostLabel}
                onChange={(e) => setHostLabel(e.target.value)}
                placeholder="Google Drive / MEGA"
                className="w-full px-3.5 py-2 text-sm glass-input rounded-xl text-[#F5F5FA] placeholder:text-slate-500 focus:outline-none"
              />
            </div>
          </div>
        )}
      </section>

      {/* Section 4: Per-File Shortener Routing Policy (Hidden from Visitors) */}
      <section className="pt-6 border-t border-white/[0.08] space-y-4">
        <div>
          <h3 className="text-sm font-semibold text-[#F5F5FA]">
            4. Shortener & Anti-Bypass Routing (Hidden from Visitors)
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Choose whether this file inherits global Admin Settings or overrides the shortener chain. Visitors never see provider names or raw shortened URLs.
          </p>
        </div>

        <div className="p-4 bg-black/35 border border-white/[0.08] rounded-xl space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {(
              [
                { id: 'global', label: 'Use Global' },
                { id: 'none', label: 'None (Direct)' },
                { id: 'single', label: '1 Shortener' },
                { id: 'chained', label: '2 Chained' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setMonetizationMode(opt.id)}
                className={`py-2 px-3 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                  monetizationMode === opt.id
                    ? 'bg-violet-600/30 text-violet-100 border-violet-400/45'
                    : 'bg-white/[0.03] text-slate-400 border-white/[0.08] hover:text-slate-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {monetizationMode === 'global' && (
            <p className="text-xs text-slate-400">
              Currently inheriting Global Mode:{' '}
              <span className="text-violet-300 font-medium">
                {settings.globalShortenerMode === 'none'
                  ? 'None (Direct)'
                  : settings.globalShortenerMode === 'single'
                    ? `1 Shortener (${settings.globalSingleProvider === 'earnlinks' ? 'EarnLinks.in' : 'VPLink.in'})`
                    : `2 Shorteners (${settings.globalChainOrder === 'earnlinks-first' ? 'EarnLinks.in → VPLink.in' : 'VPLink.in → EarnLinks.in'})`}
              </span>
            </p>
          )}

          {monetizationMode === 'single' && (
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs text-slate-300">Active Provider:</span>
              <div className="inline-flex p-1 bg-black/60 border border-white/[0.08] rounded-lg">
                <button
                  type="button"
                  onClick={() => setSingleProvider('earnlinks')}
                  className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${
                    singleProvider === 'earnlinks'
                      ? 'bg-violet-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  EarnLinks.in
                </button>
                <button
                  type="button"
                  onClick={() => setSingleProvider('vplink')}
                  className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${
                    singleProvider === 'vplink'
                      ? 'bg-rose-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  VPLink.in
                </button>
              </div>
            </div>
          )}

          {monetizationMode === 'chained' && (
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs text-slate-300">Chain Order:</span>
              <div className="inline-flex p-1 bg-black/60 border border-white/[0.08] rounded-lg">
                <button
                  type="button"
                  onClick={() => setChainOrder('earnlinks-first')}
                  className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${
                    chainOrder === 'earnlinks-first'
                      ? 'bg-violet-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  EarnLinks.in → VPLink.in
                </button>
                <button
                  type="button"
                  onClick={() => setChainOrder('vplink-first')}
                  className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${
                    chainOrder === 'vplink-first'
                      ? 'bg-rose-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  VPLink.in → EarnLinks.in
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Simulated Pre-Publish Virus-Scan Progress */}
      {isScanning && scanStep && (
        <div className="p-4 bg-black/45 border border-emerald-400/35 rounded-xl space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-2 font-medium text-emerald-400">
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              {scanStep.label}
            </span>
            <span className="font-tabular text-slate-200">{scanStep.percent}%</span>
          </div>
          <div className="h-1.5 w-full bg-white/[0.08] rounded-full overflow-hidden">
            <div
              className="h-full w-full bg-emerald-400 origin-left transition-transform duration-300"
              style={{ transform: `scaleX(${scanStep.percent / 100})` }}
            />
          </div>
        </div>
      )}

      {/* Submit Bar */}
      <div className="pt-4 border-t border-white/[0.08] flex items-center justify-end gap-3">
        <button
          type="button"
          onClick={onCancel}
          disabled={isScanning}
          className="px-4 py-2.5 text-sm font-medium text-slate-200 bg-white/[0.06] border border-white/[0.1] hover:bg-white/[0.1] rounded-xl transition-colors cursor-pointer disabled:opacity-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isScanning}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-xl btn-brand cursor-pointer disabled:opacity-60"
        >
          {isScanning ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              Scanning & Publishing...
            </>
          ) : (
            <>
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              {isEditing ? 'Scan & Save Changes' : 'Scan & Publish File'}
            </>
          )}
        </button>
      </div>
    </form>
  );
}

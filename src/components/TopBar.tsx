import { BrandLogo } from './BrandLogo';
import {
  TELEGRAM_CHANNEL_URL,
  TelegramLogoIcon,
  YOUTUBE_CHANNEL_URL,
  YouTubeLogoIcon,
} from './SocialIcons';

interface TopBarProps {
  brandLogoUrl: string;
  currentRoute: 'public' | 'admin' | 'unlock';
  onNavigateHome: () => void;
  onNavigateAdmin: () => void;
  onJumpToSection: (sectionId: string) => void;
}

export function TopBar({
  brandLogoUrl,
  currentRoute,
  onNavigateHome,
  onNavigateAdmin,
  onJumpToSection,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-40 h-16 bg-[#06060A]/80 backdrop-blur-xl border-b border-white/[0.08]">
      <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Circular logo + single-line ABHIXFFLIVE wordmark */}
        <button
          type="button"
          onClick={onNavigateHome}
          className="inline-flex items-center gap-2.5 text-base sm:text-lg font-extrabold tracking-wide text-[#F5F5FA] hover:text-violet-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4"
        >
          <BrandLogo src={brandLogoUrl} size="sm" />
          <span>ABHIXFFLIVE</span>
        </button>

        {/* Zone 2: Clean single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-7 text-sm font-medium text-slate-400"
        >
          {currentRoute === 'public' ? (
            <>
              <button
                type="button"
                onClick={() => onJumpToSection('catalog')}
                className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Downloads
              </button>
              <button
                type="button"
                onClick={() => onJumpToSection('faq')}
                className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                FAQ
              </button>
              <button
                type="button"
                onClick={() => onJumpToSection('request-file')}
                className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Request File
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onNavigateHome}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Public Catalog
            </button>
          )}
        </nav>

        {/* Zone 3: Social links with crisp SVG logos + Admin Panel action */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <a
            href={YOUTUBE_CHANNEL_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="YouTube @ABHIXFFLIVE"
            title="YouTube @ABHIXFFLIVE"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-200 bg-white/[0.04] border border-white/[0.09] hover:border-rose-500/40 hover:bg-rose-500/10 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <YouTubeLogoIcon className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline">@ABHIXFFLIVE</span>
          </a>

          <a
            href={TELEGRAM_CHANNEL_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Telegram ABHIXFFLIVEMODS"
            title="Telegram ABHIXFFLIVEMODS"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-200 bg-white/[0.04] border border-white/[0.09] hover:border-sky-400/40 hover:bg-sky-500/10 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <TelegramLogoIcon className="w-4 h-4 shrink-0" />
            <span className="hidden xl:inline">ABHIXFFLIVEMODS</span>
          </a>

          {currentRoute === 'admin' ? (
            <button
              type="button"
              onClick={onNavigateHome}
              className="px-3.5 py-2 text-xs font-semibold text-slate-100 bg-white/[0.06] border border-white/[0.12] hover:bg-white/[0.1] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Exit Admin
            </button>
          ) : (
            <button
              type="button"
              onClick={onNavigateAdmin}
              className="px-3.5 py-2 text-xs font-semibold rounded-lg btn-brand whitespace-nowrap shrink-0 cursor-pointer"
            >
              Admin Panel
            </button>
          )}
        </div>
      </div>
    </header>
  );
}

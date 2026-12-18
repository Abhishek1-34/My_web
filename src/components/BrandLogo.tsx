import { useEffect, useState } from 'react';
import { DEFAULT_BRAND_LOGO } from '../services/storageService';

interface BrandLogoProps {
  src?: string;
  size?: 'sm' | 'feed' | 'md' | 'lg';
  className?: string;
}

const SIZE_MAP: Record<'sm' | 'feed' | 'md' | 'lg', string> = {
  sm: 'w-8 h-8',
  feed: 'w-9 h-9 sm:w-10 sm:h-10',
  md: 'w-12 h-12',
  lg: 'w-16 h-16',
};

export function BrandLogo({
  src = DEFAULT_BRAND_LOGO,
  size = 'sm',
  className = '',
}: BrandLogoProps) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  const dims = SIZE_MAP[size];
  const resolvedSrc = src?.trim() || DEFAULT_BRAND_LOGO;

  return (
    <div
      className={`${dims} relative shrink-0 rounded-full p-[1.5px] bg-gradient-to-tr from-violet-600 via-fuchsia-500 to-rose-600 shadow-[0_0_20px_-4px_rgba(139,92,246,0.65)] ${className}`}
    >
      <div className="w-full h-full rounded-full overflow-hidden bg-[#08070E] flex items-center justify-center">
        {!hasError ? (
          <img
            src={resolvedSrc}
            alt="ABHIXFFLIVE logo"
            referrerPolicy="no-referrer"
            onError={() => setHasError(true)}
            className="w-full h-full object-cover rounded-full"
          />
        ) : (
          <svg
            viewBox="0 0 64 64"
            aria-label="ABHIXFFLIVE emblem"
            className="w-full h-full p-2"
          >
            <defs>
              <linearGradient id="ax-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#A78BFA" />
                <stop offset="100%" stopColor="#F43F5E" />
              </linearGradient>
            </defs>
            <path
              d="M32 6L54 18V36C54 47 44 55 32 59C20 55 10 47 10 36V18L32 6Z"
              fill="none"
              stroke="url(#ax-grad)"
              strokeWidth="3.5"
            />
            <path
              d="M32 16L44 45H37.5L35 38.5H29L26.5 45H20L32 16ZM32 25.5L30.2 33H33.8L32 25.5Z"
              fill="url(#ax-grad)"
            />
          </svg>
        )}
      </div>
    </div>
  );
}

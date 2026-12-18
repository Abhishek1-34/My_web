import { useEffect, useState } from 'react';
import {
  FileText,
  Film,
  Folder,
  Gamepad2,
  Sliders,
  Smartphone,
  Terminal,
  Wrench,
} from 'lucide-react';
import { FileCategory } from '../types/file';

interface FileThumbnailProps {
  src?: string;
  alt: string;
  category: FileCategory;
  size?: 'sm' | 'md' | 'lg' | 'banner' | 'banner-preview';
  className?: string;
}

const SIZE_CLASSES: Record<
  'sm' | 'md' | 'lg' | 'banner' | 'banner-preview',
  { box: string; icon: string; hoverScale?: boolean }
> = {
  sm: { box: 'w-10 h-10 rounded-lg', icon: 'w-4 h-4' },
  md: { box: 'w-14 h-14 rounded-xl', icon: 'w-6 h-6' },
  lg: { box: 'w-16 h-16 rounded-xl', icon: 'w-7 h-7' },
  banner: {
    box: 'aspect-video w-full rounded-t-2xl',
    icon: 'w-11 h-11',
    hoverScale: true,
  },
  'banner-preview': {
    box: 'aspect-video w-full sm:w-52 rounded-xl',
    icon: 'w-8 h-8',
  },
};

function CategoryFallbackIcon({
  category,
  className,
}: {
  category: FileCategory;
  className: string;
}) {
  const normalized = category.trim().toLowerCase();
  if (normalized.includes('ff') || normalized.includes('apk') || normalized.includes('mod')) {
    return <Gamepad2 className={className} aria-hidden="true" />;
  }
  if (normalized.includes('config') || normalized.includes('sensi')) {
    return <Sliders className={className} aria-hidden="true" />;
  }
  if (normalized.includes('app')) {
    return <Smartphone className={className} aria-hidden="true" />;
  }
  if (normalized.includes('tool')) {
    return <Wrench className={className} aria-hidden="true" />;
  }
  if (normalized.includes('script')) {
    return <Terminal className={className} aria-hidden="true" />;
  }
  if (normalized.includes('media') || normalized.includes('overlay')) {
    return <Film className={className} aria-hidden="true" />;
  }
  if (normalized.includes('doc') || normalized.includes('guide')) {
    return <FileText className={className} aria-hidden="true" />;
  }
  return <Folder className={className} aria-hidden="true" />;
}

export function FileThumbnail({
  src,
  alt,
  category,
  size = 'md',
  className = '',
}: FileThumbnailProps) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  const dims = SIZE_CLASSES[size];
  const trimmedSrc = src?.trim();
  const isBanner = size === 'banner' || size === 'banner-preview';

  if (!trimmedSrc || hasError) {
    return (
      <div
        className={`${dims.box} shrink-0 relative overflow-hidden bg-gradient-to-br from-[#170F2B] via-[#0B0A14] to-[#260B18] ${
          isBanner ? 'border-b border-white/[0.08]' : 'border border-violet-400/20'
        } flex flex-col items-center justify-center gap-2 text-violet-300 ${className}`}
        aria-label={`${alt} thumbnail`}
      >
        <CategoryFallbackIcon category={category} className={dims.icon} />
        {isBanner && (
          <span className="text-xs font-medium text-slate-400 tracking-wide">
            {category}
          </span>
        )}
      </div>
    );
  }

  return (
    <div
      className={`${dims.box} shrink-0 overflow-hidden bg-[#0C0B14] ${
        isBanner ? 'border-b border-white/[0.08]' : 'border border-white/[0.1]'
      } ${className}`}
    >
      <img
        src={trimmedSrc}
        alt={alt}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setHasError(true)}
        className={`w-full h-full object-cover ${
          dims.hoverScale
            ? 'transition-transform duration-300 ease-out group-hover:scale-[1.03]'
            : ''
        }`}
      />
    </div>
  );
}

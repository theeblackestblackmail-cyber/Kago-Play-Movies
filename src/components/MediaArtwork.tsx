import { useState } from 'react';
import { Film, Tv, User } from 'lucide-react';
import type { MediaType } from '../types/media';

interface PosterArtworkProps {
  src: string | null | undefined;
  title: string;
  subtitle?: string;
  mediaType?: MediaType;
  palette?: [string, string];
  className?: string;
  aspect?: 'poster' | 'backdrop' | 'still';
}

function hashPalette(seed: string): [string, string] {
  const palettes: Array<[string, string]> = [
    ['#141926', '#E11D48'],
    ['#121E28', '#2563EB'],
    ['#1A1524', '#7C3AED'],
    ['#12211D', '#059669'],
    ['#211A14', '#D97706'],
    ['#1B1620', '#BE123C'],
    ['#111D22', '#0D9488'],
  ];
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) % 10000;
  }
  return palettes[Math.abs(hash) % palettes.length];
}

export function MediaArtwork({
  src,
  title,
  subtitle,
  mediaType = 'movie',
  palette,
  className = '',
  aspect = 'poster',
}: PosterArtworkProps) {
  const [failed, setFailed] = useState(false);
  const [bgDark, accent] = palette ?? hashPalette(title);

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={title}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setFailed(true)}
        className={`w-full h-full object-cover ${className}`}
      />
    );
  }

  // Art-directed Criterion-inspired typographic fallback poster (zero broken images)
  return (
    <div
      className={`relative w-full h-full overflow-hidden flex flex-col justify-between p-4 select-none ${className}`}
      style={{
        background: `radial-gradient(circle at 82% 18%, ${accent}42 0%, ${bgDark} 58%, #0B0D12 100%)`,
      }}
      aria-label={title}
    >
      {/* Subtle geometric cinema frame motif */}
      <svg
        className="absolute inset-0 w-full h-full opacity-[0.14] pointer-events-none"
        viewBox="0 0 240 320"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <circle cx="195" cy="65" r="78" fill="none" stroke="white" strokeWidth="0.8" />
        <circle cx="195" cy="65" r="46" fill="none" stroke="white" strokeWidth="0.6" />
        <line x1="20" y1="0" x2="20" y2="320" stroke="white" strokeWidth="0.5" />
        <line x1="0" y1="264" x2="240" y2="264" stroke="white" strokeWidth="0.5" />
      </svg>

      <div className="relative z-10 flex items-center justify-between text-white/55">
        {mediaType === 'tv' ? (
          <Tv className="w-4 h-4 shrink-0" aria-hidden="true" />
        ) : (
          <Film className="w-4 h-4 shrink-0" aria-hidden="true" />
        )}
        <span className="font-mono text-[10px] tracking-wider uppercase text-white/45">
          {mediaType === 'tv' ? 'Series' : 'Feature'}
        </span>
      </div>

      <div className="relative z-10 mt-auto">
        {subtitle && (
          <p className="text-[11px] text-white/60 truncate mb-1">{subtitle}</p>
        )}
        <p
          className={`font-display font-semibold text-white/95 leading-tight tracking-tight ${
            aspect === 'poster' ? 'text-base sm:text-lg line-clamp-3' : 'text-sm sm:text-base line-clamp-2'
          }`}
        >
          {title}
        </p>
      </div>
    </div>
  );
}

interface ActorAvatarProps {
  src: string | null | undefined;
  name: string;
  accentHue?: string;
  className?: string;
}

export function ActorAvatar({
  src,
  name,
  accentHue,
  className = '',
}: ActorAvatarProps) {
  const [failed, setFailed] = useState(false);
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  const [bgDark, accent] = accentHue ? ['#141824', accentHue] : hashPalette(name);

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={name}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setFailed(true)}
        className={`w-full h-full object-cover ${className}`}
      />
    );
  }

  return (
    <div
      className={`relative w-full h-full flex flex-col items-center justify-center select-none overflow-hidden ${className}`}
      style={{
        background: `radial-gradient(circle at 30% 25%, ${accent}38 0%, ${bgDark} 70%, #0B0D12 100%)`,
      }}
      aria-label={name}
    >
      {initials ? (
        <span className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-white/90">
          {initials}
        </span>
      ) : (
        <User className="w-7 h-7 text-white/50" aria-hidden="true" />
      )}
    </div>
  );
}

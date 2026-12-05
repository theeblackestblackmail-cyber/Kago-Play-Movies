import { useRef } from 'react';
import { ChevronLeft, ChevronRight, Play, Star, X } from 'lucide-react';
import type { MediaItem, WatchProgress } from '../types/media';
import { formatPlaybackTime, getReleaseYear } from '../utils/subtitles';
import { MediaArtwork } from './MediaArtwork';
import { Tilt3DCard } from './Tilt3DCard';

interface MediaCarouselProps {
  title: string;
  subtitle?: string;
  items: MediaItem[];
  loading?: boolean;
  onSelectMedia: (item: MediaItem) => void;
}

export function MediaCarousel({
  title,
  subtitle,
  items,
  loading = false,
  onSelectMedia,
}: MediaCarouselProps) {
  const scrollerRef = useRef<HTMLDivElement | null>(null);

  const scrollByAmount = (direction: 'left' | 'right') => {
    const el = scrollerRef.current;
    if (!el) return;
    const distance = Math.max(320, el.clientWidth * 0.78);
    el.scrollBy({
      left: direction === 'left' ? -distance : distance,
      behavior: 'smooth',
    });
  };

  if (!loading && items.length === 0) return null;

  return (
    <section className="relative">
      <div className="flex items-end justify-between gap-4 mb-4">
        <div>
          <h2 className="font-display text-lg sm:text-xl font-semibold tracking-tight text-white">
            {title}
          </h2>
          {subtitle && <p className="text-xs text-zinc-400 mt-0.5">{subtitle}</p>}
        </div>
        <div className="hidden sm:flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => scrollByAmount('left')}
            aria-label={`Scroll ${title} left`}
            className="w-9 h-9 flex items-center justify-center rounded-lg bg-white/[0.05] hover:bg-white/[0.12] border border-white/[0.07] text-zinc-300 hover:text-white transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollByAmount('right')}
            aria-label={`Scroll ${title} right`}
            className="w-9 h-9 flex items-center justify-center rounded-lg bg-white/[0.05] hover:bg-white/[0.12] border border-white/[0.07] text-zinc-300 hover:text-white transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div
        ref={scrollerRef}
        className="flex gap-3.5 sm:gap-4 overflow-x-auto no-scrollbar pt-2 pb-3 snap-x snap-mandatory scroll-smooth"
      >
        {loading
          ? Array.from({ length: 7 }).map((_, idx) => (
              <div
                key={idx}
                className="w-[148px] sm:w-[172px] lg:w-[186px] shrink-0 snap-start"
              >
                <div className="aspect-[2/3] rounded-xl bg-white/[0.06] animate-pulse" />
                <div className="h-3.5 w-3/4 bg-white/[0.06] rounded mt-2.5 animate-pulse" />
                <div className="h-3 w-1/2 bg-white/[0.04] rounded mt-1.5 animate-pulse" />
              </div>
            ))
          : items.map((item) => {
              const year = getReleaseYear(item.releaseDate);
              return (
                <button
                  key={`${item.mediaType}-${item.id}`}
                  type="button"
                  onClick={() => onSelectMedia(item)}
                  className="group w-[148px] sm:w-[172px] lg:w-[186px] shrink-0 snap-start text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 rounded-xl"
                >
                  <Tilt3DCard maxTilt={9} liftPx={6} className="aspect-[2/3] rounded-xl">
                    <div className="relative w-full h-full rounded-xl overflow-hidden bg-[#13161F] border border-white/[0.08] group-hover:border-white/20 shadow-lg shadow-black/40 group-hover:shadow-2xl group-hover:shadow-rose-950/30 transition-all duration-200">
                      <MediaArtwork
                        src={item.posterPath || item.backdropPath}
                        title={item.title}
                        subtitle={item.director}
                        mediaType={item.mediaType}
                        palette={item.palette}
                        aspect="poster"
                        className="transition-transform duration-300 group-hover:scale-[1.04]"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
                    </div>
                  </Tilt3DCard>

                  <div className="mt-2.5 px-0.5">
                    <p className="text-sm font-medium text-zinc-100 group-hover:text-white truncate transition-colors">
                      {item.title}
                    </p>
                    <div className="flex items-center gap-1.5 text-xs text-zinc-400 mt-0.5">
                      <span className="inline-flex items-center gap-0.5 font-mono tabular-nums text-amber-400/95">
                        <Star
                          className="w-3 h-3 fill-amber-400 text-amber-400"
                          aria-hidden="true"
                        />
                        {item.voteAverage > 0 ? item.voteAverage.toFixed(1) : '—'}
                      </span>
                      {year && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">{year}</span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span>{item.mediaType === 'tv' ? 'TV' : 'Film'}</span>
                    </div>
                  </div>
                </button>
              );
            })}
      </div>
    </section>
  );
}

interface ContinueWatchingRowProps {
  items: WatchProgress[];
  onResume: (entry: WatchProgress) => void;
  onRemove: (key: string) => void;
}

export function ContinueWatchingRow({
  items,
  onResume,
  onRemove,
}: ContinueWatchingRowProps) {
  if (items.length === 0) return null;

  return (
    <section aria-label="Continue Watching">
      <div className="flex items-end justify-between mb-4">
        <div>
          <h2 className="font-display text-lg sm:text-xl font-semibold tracking-tight text-white">
            Continue Watching
          </h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            Resume right where you left off on this device
          </p>
        </div>
      </div>

      <div className="flex gap-4 overflow-x-auto no-scrollbar pt-1 pb-3 snap-x snap-mandatory">
        {items.map((entry) => {
          const pct =
            entry.duration > 0
              ? Math.min(100, Math.max(2, Math.round((entry.currentTime / entry.duration) * 100)))
              : 0;
          const remaining = Math.max(0, entry.duration - entry.currentTime);

          return (
            <Tilt3DCard
              key={entry.key}
              maxTilt={6}
              liftPx={5}
              className="w-[272px] sm:w-[304px] shrink-0 snap-start rounded-xl"
            >
              <div className="group relative rounded-xl overflow-hidden bg-[#13161F] border border-white/[0.08] hover:border-white/20 shadow-lg shadow-black/40 transition-colors">
                <button
                  type="button"
                  onClick={() => onResume(entry)}
                  className="w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                >
                  <div className="relative aspect-video bg-[#0B0D12] overflow-hidden">
                    <MediaArtwork
                      src={entry.backdropPath || entry.posterPath}
                      title={entry.title}
                      mediaType={entry.mediaType}
                      palette={entry.palette}
                      aspect="backdrop"
                      className="transition-transform duration-300 group-hover:scale-[1.04]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />

                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="w-11 h-11 rounded-full bg-rose-600/95 group-hover:bg-rose-500 text-white flex items-center justify-center shadow-xl transition-transform duration-200 group-hover:scale-105">
                        <Play className="w-4 h-4 fill-current ml-0.5" aria-hidden="true" />
                      </span>
                    </div>

                    {/* Progress Track */}
                    <div className="absolute bottom-0 inset-x-0 h-1 bg-white/20">
                      <div className="h-full bg-rose-500" style={{ width: `${pct}%` }} />
                    </div>
                  </div>

                  <div className="p-3.5">
                    <p className="text-sm font-semibold text-white truncate">{entry.title}</p>
                    <div className="flex items-center justify-between gap-2 mt-1 text-xs text-zinc-400">
                      <span className="truncate">
                        {entry.subtitle || (entry.mediaType === 'tv' ? 'Series' : 'Movie')}
                      </span>
                      <span className="font-mono tabular-nums text-zinc-300 shrink-0">
                        {formatPlaybackTime(remaining)} left
                      </span>
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemove(entry.key);
                  }}
                  aria-label={`Remove ${entry.title} from Continue Watching`}
                  className="absolute top-2 right-2 w-8 h-8 rounded-full bg-black/70 hover:bg-black/90 text-zinc-300 hover:text-white flex items-center justify-center opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </Tilt3DCard>
          );
        })}
      </div>
    </section>
  );
}

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Film,
  Info,
  Play,
  Star,
} from 'lucide-react';
import { GENRE_MAP } from '../data/demoCatalog';
import type { MediaItem } from '../types/media';
import { getReleaseYear } from '../utils/subtitles';
import { MediaArtwork } from './MediaArtwork';
import { SpatialCinemaStage } from './SpatialCinemaStage';

interface HeroCarouselProps {
  items: MediaItem[];
  loading: boolean;
  isInWatchlist: (item: MediaItem) => boolean;
  onToggleWatchlist: (item: MediaItem) => void;
  onPlayItem: (item: MediaItem) => void;
  onWatchTrailer: (item: MediaItem) => void;
  onSelectMedia: (item: MediaItem) => void;
}

function getCircularOffset(index: number, active: number, total: number): number {
  let diff = index - active;
  const half = Math.floor(total / 2);
  if (diff > half) diff -= total;
  if (diff < -half) diff += total;
  return diff;
}

export function HeroCarousel({
  items,
  loading,
  isInWatchlist,
  onToggleWatchlist,
  onPlayItem,
  onWatchTrailer,
  onSelectMedia,
}: HeroCarouselProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [pointer, setPointer] = useState({ x: 0, y: 0 });
  const touchStartXRef = useRef<number | null>(null);
  const sectionRef = useRef<HTMLElement | null>(null);

  const safeIndex = items.length > 0 ? activeIndex % items.length : 0;
  const activeItem = items[safeIndex];

  const goPrev = useCallback(() => {
    if (items.length <= 1) return;
    setActiveIndex((prev) => (prev - 1 + items.length) % items.length);
  }, [items.length]);

  const goNext = useCallback(() => {
    if (items.length <= 1) return;
    setActiveIndex((prev) => (prev + 1) % items.length);
  }, [items.length]);

  useEffect(() => {
    if (paused || items.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % items.length);
    }, 8000);
    return () => window.clearInterval(timer);
  }, [paused, items.length]);

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== 'mouse' || !sectionRef.current) return;
    const rect = sectionRef.current.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    setPointer({ x: nx, y: ny });
  };

  const handlePointerLeave = () => {
    setPaused(false);
    setPointer({ x: 0, y: 0 });
  };

  if (loading || !activeItem) {
    return (
      <section className="relative w-full min-h-[540px] lg:min-h-[620px] bg-[#0B0D12] overflow-hidden border-b border-white/[0.06]">
        <div className="max-w-7xl mx-auto h-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-center px-4 sm:px-6 lg:px-10 pt-24 pb-16">
          <div className="lg:col-span-6 space-y-4">
            <div className="h-4 w-48 bg-white/10 rounded animate-pulse" />
            <div className="h-12 w-3/4 bg-white/10 rounded animate-pulse" />
            <div className="h-4 w-full max-w-lg bg-white/10 rounded animate-pulse" />
            <div className="h-4 w-2/3 max-w-md bg-white/10 rounded animate-pulse" />
            <div className="flex gap-3 pt-2">
              <div className="h-11 w-32 bg-white/10 rounded-xl animate-pulse" />
              <div className="h-11 w-36 bg-white/10 rounded-xl animate-pulse" />
            </div>
          </div>
          <div className="lg:col-span-6 flex items-center justify-center">
            <div className="w-[210px] sm:w-[248px] aspect-[2/3] rounded-2xl bg-white/[0.08] animate-pulse" />
          </div>
        </div>
      </section>
    );
  }

  const saved = isInWatchlist(activeItem);
  const year = getReleaseYear(activeItem.releaseDate);
  const genreLabels =
    activeItem.genres && activeItem.genres.length > 0
      ? activeItem.genres.slice(0, 3)
      : activeItem.genreIds
          .map((id) => GENRE_MAP[id])
          .filter((g): g is string => Boolean(g))
          .slice(0, 3);

  const hasDirectPlay = Boolean(activeItem.sources && activeItem.sources.length > 0);
  const accentHex = activeItem.palette?.[1] || '#E11D48';

  return (
    <section
      ref={sectionRef}
      className="relative w-full min-h-[580px] lg:min-h-[660px] overflow-hidden bg-[#0B0D12] border-b border-white/[0.06]"
      onMouseEnter={() => setPaused(true)}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onTouchStart={(e) => {
        touchStartXRef.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        if (touchStartXRef.current === null) return;
        const deltaX = (e.changedTouches[0]?.clientX ?? 0) - touchStartXRef.current;
        touchStartXRef.current = null;
        if (Math.abs(deltaX) > 42) {
          if (deltaX < 0) goNext();
          else goPrev();
        }
      }}
      aria-label="Featured 3D cinema showcase"
    >
      {/* Layer 0: Atmospheric Film Backdrop */}
      <div className="absolute inset-0 z-0 transition-opacity duration-500">
        <MediaArtwork
          key={`${activeItem.mediaType}-${activeItem.id}`}
          src={activeItem.backdropPath || activeItem.posterPath}
          title={activeItem.title}
          mediaType={activeItem.mediaType}
          palette={activeItem.palette}
          aspect="backdrop"
          className="w-full h-full object-cover object-center scale-[1.04] opacity-40"
        />
        {/* Measured Cinematic Scrims ensuring WCAG AA contrast over bright frames */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B0D12] via-[#0B0D12]/68 to-[#0B0D12]/45" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0B0D12]/96 via-[#0B0D12]/72 to-[#0B0D12]/35" />
      </div>

      {/* Layer 1: Live Three.js Spatial Cinema Aperture & Volumetric Bokeh Stage */}
      <SpatialCinemaStage
        accentHex={accentHex}
        slideIndex={safeIndex}
        pointerX={pointer.x}
        pointerY={pointer.y}
      />

      {/* Layer 2: Foreground Editorial Copy + Interactive 3D Coverflow Deck */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 pt-24 pb-10 sm:pt-28 sm:pb-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Left Column: Editorial Metadata, Title & Primary Actions */}
          <div className="lg:col-span-6 order-2 lg:order-1">
            {/* Clean Unboxed Metadata Line (Zero-Pill Discipline) */}
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm text-zinc-300 mb-3">
              <span className="inline-flex items-center gap-1 font-mono font-semibold tabular-nums text-amber-400">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
                {activeItem.voteAverage > 0 ? activeItem.voteAverage.toFixed(1) : 'NR'}
              </span>
              {year && (
                <>
                  <span className="text-zinc-500" aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums text-zinc-200">{year}</span>
                </>
              )}
              <span className="text-zinc-500" aria-hidden="true">·</span>
              <span className="text-zinc-300">
                {activeItem.mediaType === 'tv' ? 'Series' : 'Film'}
              </span>
              {genreLabels.length > 0 && (
                <>
                  <span className="text-zinc-500" aria-hidden="true">·</span>
                  <span className="text-zinc-300">{genreLabels.join(' / ')}</span>
                </>
              )}
            </div>

            {/* Display Headline */}
            <h1
              className="font-display font-bold tracking-tight text-white leading-[1.06] text-balance"
              style={{ fontSize: 'clamp(2rem, 4.1vw, 3.6rem)' }}
            >
              {activeItem.title}
            </h1>

            {/* Synopsis */}
            <p className="mt-3.5 text-sm sm:text-base text-zinc-300 leading-relaxed line-clamp-3 max-w-xl">
              {activeItem.overview}
            </p>

            {/* Primary Actions (No backdrop-blur over WebGL canvas) */}
            <div className="flex flex-wrap items-center gap-3 mt-6">
              <button
                type="button"
                onClick={() => onPlayItem(activeItem)}
                className="min-h-[44px] inline-flex items-center gap-2.5 px-6 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-sm font-semibold transition-colors whitespace-nowrap shadow-lg shadow-rose-950/50"
              >
                <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                {hasDirectPlay ? 'Play Now' : 'Play Source'}
              </button>

              <button
                type="button"
                onClick={() => onWatchTrailer(activeItem)}
                className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#161A26]/90 hover:bg-[#1E2434] border border-white/15 text-white text-sm font-medium transition-colors whitespace-nowrap"
              >
                <Film className="w-4 h-4" aria-hidden="true" />
                Watch Trailer
              </button>

              <button
                type="button"
                onClick={() => onToggleWatchlist(activeItem)}
                className={`min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-medium transition-colors whitespace-nowrap ${
                  saved
                    ? 'bg-white text-[#0B0D12] border-white'
                    : 'bg-[#161A26]/85 hover:bg-[#1E2434] border-white/15 text-white'
                }`}
              >
                {saved ? (
                  <>
                    <Check className="w-4 h-4" aria-hidden="true" />
                    In Watchlist
                  </>
                ) : (
                  <>
                    <Bookmark className="w-4 h-4" aria-hidden="true" />
                    Watchlist
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => onSelectMedia(activeItem)}
                aria-label={`Details for ${activeItem.title}`}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-sm font-medium text-zinc-300 hover:text-white hover:bg-[#161A26]/80 transition-colors whitespace-nowrap"
              >
                <Info className="w-4 h-4" aria-hidden="true" />
                Details
              </button>
            </div>
          </div>

          {/* Right Column: Interactive 3D Coverflow Stage */}
          <div className="lg:col-span-6 order-1 lg:order-2 flex flex-col items-center justify-center">
            <div
              className="relative w-full h-[310px] sm:h-[380px] lg:h-[430px] flex items-center justify-center select-none"
              style={{ perspective: '1350px' }}
            >
              <div
                className="relative w-full h-full flex items-center justify-center"
                style={{
                  transformStyle: 'preserve-3d',
                  transform: `rotateX(${(-pointer.y * 4.5).toFixed(2)}deg) rotateY(${(pointer.x * 6).toFixed(2)}deg)`,
                  transition: 'transform 180ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              >
                {items.map((slide, idx) => {
                  const offset = getCircularOffset(idx, safeIndex, items.length);
                  const absOffset = Math.abs(offset);
                  if (absOffset > 2) return null;

                  const isCenter = offset === 0;
                  const translateX = offset * 145;
                  const translateZ = isCenter ? 76 : absOffset === 1 ? -46 : -145;
                  const rotateY = offset * -32;
                  const scale = isCenter ? 1 : absOffset === 1 ? 0.84 : 0.68;
                  const opacity = isCenter ? 1 : absOffset === 1 ? 0.72 : 0.32;
                  const zIndex = 30 - absOffset * 10;

                  return (
                    <button
                      key={`${slide.mediaType}-${slide.id}`}
                      type="button"
                      onClick={() => {
                        if (isCenter) {
                          onSelectMedia(slide);
                        } else {
                          setActiveIndex(idx);
                        }
                      }}
                      aria-label={
                        isCenter
                          ? `Open details for ${slide.title}`
                          : `Focus ${slide.title} in 3D carousel`
                      }
                      className="absolute w-[184px] sm:w-[228px] lg:w-[254px] aspect-[2/3] rounded-2xl overflow-hidden text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 group"
                      style={{
                        zIndex,
                        opacity,
                        transform: `translate3d(${translateX}px, 0, ${translateZ}px) rotateY(${rotateY}deg) scale(${scale})`,
                        transition:
                          'transform 560ms cubic-bezier(0.22, 1, 0.36, 1), opacity 420ms ease-out',
                        boxShadow: isCenter
                          ? '0 32px 70px -15px rgba(0, 0, 0, 0.85), 0 0 0 1px rgba(255, 255, 255, 0.16)'
                          : '0 18px 40px -12px rgba(0, 0, 0, 0.75), 0 0 0 1px rgba(255, 255, 255, 0.08)',
                      }}
                    >
                      <MediaArtwork
                        src={slide.posterPath || slide.backdropPath}
                        title={slide.title}
                        subtitle={slide.director}
                        mediaType={slide.mediaType}
                        palette={slide.palette}
                        aspect="poster"
                        className="w-full h-full object-cover"
                      />

                      {/* Specular rim & bottom gradient */}
                      <div
                        className="pointer-events-none absolute inset-0"
                        style={{
                          background: isCenter
                            ? 'linear-gradient(155deg, rgba(255,255,255,0.16) 0%, transparent 38%, rgba(11,13,18,0.84) 100%)'
                            : 'linear-gradient(180deg, rgba(11,13,18,0.15) 0%, rgba(11,13,18,0.75) 100%)',
                        }}
                      />

                      {isCenter && (
                        <div className="absolute inset-x-0 bottom-0 p-4 flex items-end justify-between gap-2">
                          <div className="min-w-0">
                            <p className="font-display text-sm font-semibold text-white truncate">
                              {slide.title}
                            </p>
                            <p className="text-[11px] font-mono text-zinc-300 mt-0.5 tabular-nums">
                              {slide.voteAverage > 0 ? `★ ${slide.voteAverage.toFixed(1)}` : 'Featured'}
                              {getReleaseYear(slide.releaseDate)
                                ? ` · ${getReleaseYear(slide.releaseDate)}`
                                : ''}
                            </p>
                          </div>
                          <span className="w-9 h-9 rounded-full bg-rose-600 group-hover:bg-rose-500 text-white flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 shadow-lg">
                            <Play className="w-3.5 h-3.5 fill-current ml-0.5" aria-hidden="true" />
                          </span>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Spatial Deck Controls */}
        {items.length > 1 && (
          <div className="flex items-center justify-between mt-8 pt-4 border-t border-white/[0.08]">
            <div className="flex items-center gap-2">
              {items.map((slide, idx) => (
                <button
                  key={`${slide.mediaType}-${slide.id}`}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-label={`Show featured title ${idx + 1}: ${slide.title}`}
                  className="py-2 focus-visible:outline-none"
                >
                  <span
                    className={`block h-1 rounded-full transition-all duration-300 ${
                      idx === safeIndex ? 'w-10 bg-rose-500' : 'w-5 bg-white/25 hover:bg-white/45'
                    }`}
                  />
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <span className="hidden sm:inline font-mono text-xs tabular-nums text-zinc-400 mr-2">
                {String(safeIndex + 1).padStart(2, '0')} / {String(items.length).padStart(2, '0')}
              </span>
              <button
                type="button"
                onClick={goPrev}
                aria-label="Previous featured title"
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full bg-[#161A26]/90 hover:bg-[#1E2434] border border-white/12 text-white transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={goNext}
                aria-label="Next featured title"
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full bg-[#161A26]/90 hover:bg-[#1E2434] border border-white/12 text-white transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

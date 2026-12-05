import { FileVideo, Link as LinkIcon, SlidersHorizontal } from 'lucide-react';
import type { HomeFeedData } from '../services/tmdb';
import type { MediaItem, WatchProgress } from '../types/media';
import { HeroCarousel } from '../components/HeroCarousel';
import { ContinueWatchingRow, MediaCarousel } from '../components/MediaCarousel';

interface HomePageProps {
  feed: HomeFeedData | null;
  loading: boolean;
  continueWatching: WatchProgress[];
  isInWatchlist: (item: MediaItem) => boolean;
  onToggleWatchlist: (item: MediaItem) => void;
  onPlayItem: (item: MediaItem) => void;
  onWatchTrailer: (item: MediaItem) => void;
  onSelectMedia: (item: MediaItem) => void;
  onResumeProgress: (entry: WatchProgress) => void;
  onRemoveProgress: (key: string) => void;
  onOpenCustomPlayer: () => void;
  onOpenSettings: () => void;
}

const GENRE_ROWS: Array<{ id: number; title: string }> = [
  { id: 28, title: 'Action' },
  { id: 878, title: 'Sci-Fi' },
  { id: 53, title: 'Thriller' },
  { id: 35, title: 'Comedy' },
  { id: 99, title: 'Documentary' },
];

export function HomePage({
  feed,
  loading,
  continueWatching,
  isInWatchlist,
  onToggleWatchlist,
  onPlayItem,
  onWatchTrailer,
  onSelectMedia,
  onResumeProgress,
  onRemoveProgress,
  onOpenCustomPlayer,
  onOpenSettings,
}: HomePageProps) {
  return (
    <div className="pb-24 md:pb-16">
      {/* Full-Width Cinematic Hero Carousel */}
      <HeroCarousel
        items={feed?.hero ?? []}
        loading={loading}
        isInWatchlist={isInWatchlist}
        onToggleWatchlist={onToggleWatchlist}
        onPlayItem={onPlayItem}
        onWatchTrailer={onWatchTrailer}
        onSelectMedia={onSelectMedia}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 mt-8 sm:mt-10 space-y-10 sm:space-y-12">
        {/* Compact Legal Direct Source & Catalog Utility Strip */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 sm:px-5 rounded-2xl bg-[#13161F]/80 backdrop-blur-md border border-white/[0.07]">
          <div className="min-w-0">
            <p className="text-sm font-medium text-white">
              {feed?.source === 'tmdb'
                ? 'Live TMDB & Open Cinema Mirrors Active'
                : 'Live Trending Movies, Series & Open Cinema'}
            </p>
            <p className="text-xs text-zinc-400 mt-0.5">
              {feed?.source === 'tmdb'
                ? 'Full TMDB discovery paired with automatic Internet Archive multi-mirror failover and local playback.'
                : 'Real-time charts, official previews, TVMaze guides, and Internet Archive films with automatic failover.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onOpenCustomPlayer}
              className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/[0.08] hover:bg-white/[0.15] border border-white/[0.08] text-xs font-medium text-white transition-colors whitespace-nowrap"
            >
              <LinkIcon className="w-3.5 h-3.5 text-rose-400" aria-hidden="true" />
              Play URL / Local Video
            </button>
            {feed?.source !== 'tmdb' && (
              <button
                type="button"
                onClick={onOpenSettings}
                className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.1] border border-white/[0.08] text-xs font-medium text-zinc-200 transition-colors whitespace-nowrap"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                Connect TMDB Key
              </button>
            )}
          </div>
        </div>

        {/* Continue Watching Row */}
        <ContinueWatchingRow
          items={continueWatching}
          onResume={onResumeProgress}
          onRemove={onRemoveProgress}
        />

        {/* Core Curated Carousels */}
        <MediaCarousel
          title="Trending Today"
          items={feed?.trending ?? []}
          loading={loading}
          onSelectMedia={onSelectMedia}
        />

        {(loading || (feed?.publicDomainArchive && feed.publicDomainArchive.length > 0)) && (
          <MediaCarousel
            title="Public Domain & Open Repositories"
            subtitle="Live Internet Archive & Creative Commons catalog with automatic multi-mirror failover"
            items={feed?.publicDomainArchive ?? []}
            loading={loading}
            onSelectMedia={onSelectMedia}
          />
        )}

        <MediaCarousel
          title="Popular Movies"
          items={feed?.popularMovies ?? []}
          loading={loading}
          onSelectMedia={onSelectMedia}
        />

        <MediaCarousel
          title="Top Rated Series"
          items={feed?.topRatedSeries ?? []}
          loading={loading}
          onSelectMedia={onSelectMedia}
        />

        <MediaCarousel
          title="Upcoming Releases"
          items={feed?.upcoming ?? []}
          loading={loading}
          onSelectMedia={onSelectMedia}
        />

        {/* Genre Rows */}
        {GENRE_ROWS.map((genre) => (
          <MediaCarousel
            key={genre.id}
            title={genre.title}
            items={feed?.byGenre[genre.id] ?? []}
            loading={loading}
            onSelectMedia={onSelectMedia}
          />
        ))}

        {/* Quiet Footer */}
        <footer className="pt-8 border-t border-white/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-zinc-500">
          <div className="flex items-center gap-2">
            <FileVideo className="w-3.5 h-3.5 text-zinc-500" aria-hidden="true" />
            <span>Kago Play · Legal media playback &amp; TMDB discovery</span>
          </div>
          <span>Open films courtesy of Blender Foundation (CC BY) &amp; Internet Archive</span>
        </footer>
      </div>
    </div>
  );
}

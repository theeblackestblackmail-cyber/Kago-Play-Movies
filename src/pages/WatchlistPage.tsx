import { useRef, useState } from 'react';
import {
  Bookmark,
  Check,
  Download,
  Share2,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  encodeWatchlistShareUrl,
  exportWatchlistJson,
  parseImportedWatchlist,
} from '../services/storage';
import type { MediaItem } from '../types/media';
import { getReleaseYear } from '../utils/subtitles';
import { MediaArtwork } from '../components/MediaArtwork';

interface WatchlistPageProps {
  items: MediaItem[];
  onSelectMedia: (item: MediaItem) => void;
  onRemoveItem: (item: MediaItem) => void;
  onImportItems: (imported: MediaItem[]) => void;
  onExploreHome: () => void;
}

export function WatchlistPage({
  items,
  onSelectMedia,
  onRemoveItem,
  onImportItems,
  onExploreHome,
}: WatchlistPageProps) {
  const [filterType, setFilterType] = useState<'all' | 'movie' | 'tv'>('all');
  const [toast, setToast] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const showNotice = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3500);
  };

  const filtered = items.filter((i) =>
    filterType === 'all' ? true : i.mediaType === filterType
  );

  const handleExportJson = () => {
    const json = exportWatchlistJson(items);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kago-play-watchlist-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showNotice('Watchlist exported as JSON.');
  };

  const handleImportFile = async (file: File) => {
    try {
      const text = await file.text();
      const imported = parseImportedWatchlist(text);
      if (imported.length === 0) {
        showNotice('No valid movie or TV items found in that file.');
        return;
      }
      onImportItems(imported);
      showNotice(`Imported ${imported.length} title${imported.length === 1 ? '' : 's'} into your Watchlist.`);
    } catch {
      showNotice('Invalid JSON file. Export a Kago Play watchlist JSON first.');
    }
  };

  const handleShareLink = async () => {
    if (items.length === 0) return;
    const shareUrl = encodeWatchlistShareUrl(items);
    try {
      await navigator.clipboard.writeText(shareUrl);
      showNotice('Shareable watchlist link copied to clipboard.');
    } catch {
      window.location.hash = shareUrl.split('#')[1] || '';
      showNotice('Shareable link updated in address bar.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 pt-6 md:pt-24 pb-24 md:pb-16">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-white/[0.08]">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
            My Watchlist
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            Stored privately on this device. Export as JSON or share a link anytime.
          </p>
        </div>

        {/* Utility Actions: Export, Import, Share Link */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={items.length === 0}
            onClick={handleShareLink}
            className="min-h-[40px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/[0.07] hover:bg-white/[0.13] disabled:opacity-40 border border-white/[0.08] text-xs font-medium text-white transition-colors whitespace-nowrap"
          >
            <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
            Share Link
          </button>

          <button
            type="button"
            disabled={items.length === 0}
            onClick={handleExportJson}
            className="min-h-[40px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/[0.07] hover:bg-white/[0.13] disabled:opacity-40 border border-white/[0.08] text-xs font-medium text-white transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Export JSON
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[40px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/[0.07] hover:bg-white/[0.13] border border-white/[0.08] text-xs font-medium text-white transition-colors whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            Import JSON
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleImportFile(f);
              e.target.value = '';
            }}
          />
        </div>
      </div>

      {toast && (
        <div className="mt-4 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-xs font-medium text-emerald-200">
          <Check className="w-4 h-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Filter Tabs */}
      {items.length > 0 && (
        <div className="flex items-center justify-between gap-4 mt-6">
          <div className="inline-flex items-center p-1 rounded-xl bg-[#13161F] border border-white/[0.08]">
            {(
              [
                ['all', `All (${items.length})`],
                ['movie', `Movies (${items.filter((i) => i.mediaType === 'movie').length})`],
                ['tv', `Series (${items.filter((i) => i.mediaType === 'tv').length})`],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setFilterType(val)}
                className={`min-h-[36px] px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  filterType === val
                    ? 'bg-rose-600 text-white'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Watchlist Grid */}
      {items.length === 0 ? (
        <div className="mt-10 py-20 text-center rounded-2xl bg-[#13161F]/60 border border-white/[0.06] px-6">
          <Bookmark className="w-9 h-9 text-zinc-500 mx-auto mb-3" aria-hidden="true" />
          <h2 className="font-display text-lg font-semibold text-white">
            Your watchlist is empty
          </h2>
          <p className="text-sm text-zinc-400 mt-1 max-w-md mx-auto">
            Save movies and series while browsing, or import a previously exported Kago Play JSON
            list.
          </p>
          <button
            type="button"
            onClick={onExploreHome}
            className="mt-5 px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-sm font-semibold text-white transition-colors"
          >
            Browse Catalog
          </button>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 sm:gap-5">
          {filtered.map((item) => {
            const year = getReleaseYear(item.releaseDate);
            return (
              <div key={`${item.mediaType}-${item.id}`} className="group relative">
                <button
                  type="button"
                  onClick={() => onSelectMedia(item)}
                  className="w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 rounded-xl"
                >
                  <div className="aspect-[2/3] rounded-xl overflow-hidden bg-[#13161F] border border-white/[0.07] transition-transform duration-200 group-hover:-translate-y-1">
                    <MediaArtwork
                      src={item.posterPath || item.backdropPath}
                      title={item.title}
                      mediaType={item.mediaType}
                      palette={item.palette}
                      aspect="poster"
                    />
                  </div>
                  <div className="mt-2.5 px-0.5">
                    <p className="text-sm font-medium text-zinc-100 group-hover:text-white truncate">
                      {item.title}
                    </p>
                    <div className="flex items-center gap-1.5 text-xs text-zinc-400 mt-0.5">
                      <span className="inline-flex items-center gap-0.5 font-mono tabular-nums text-amber-400">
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

                <button
                  type="button"
                  onClick={() => onRemoveItem(item)}
                  aria-label={`Remove ${item.title} from watchlist`}
                  className="absolute top-2 right-2 w-8 h-8 rounded-full bg-black/75 hover:bg-rose-600 text-zinc-200 hover:text-white flex items-center justify-center opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-all"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

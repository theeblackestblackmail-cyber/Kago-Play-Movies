import { useEffect, useState } from 'react';
import { RotateCcw, Search as SearchIcon, Star, X } from 'lucide-react';
import { GENRES } from '../data/demoCatalog';
import { searchAndDiscover, type SearchResultsData } from '../services/tmdb';
import type { ActorSummary, MediaItem, SearchFilters } from '../types/media';
import { getReleaseYear } from '../utils/subtitles';
import { ActorAvatar, MediaArtwork } from '../components/MediaArtwork';

interface SearchPageProps {
  tmdbRevision: number;
  onSelectMedia: (item: MediaItem) => void;
  onSelectActor: (actorId: number) => void;
}

const DEFAULT_FILTERS: SearchFilters = {
  query: '',
  mediaType: 'all',
  genreId: null,
  year: '',
  minRating: 0,
};

const YEAR_OPTIONS: Array<{ value: string; label: string }> = [
  { value: '', label: 'Any Year' },
  { value: '2027', label: '2027' },
  { value: '2026', label: '2026' },
  { value: '2025', label: '2025' },
  { value: '2024', label: '2024' },
  { value: '2012', label: '2012' },
  { value: '2010', label: '2010' },
  { value: 'classic', label: 'Pre-2000 Classics' },
];

const RATING_OPTIONS = [
  { value: 0, label: 'Any Rating' },
  { value: 7, label: '7.0+' },
  { value: 8, label: '8.0+' },
  { value: 8.5, label: '8.5+' },
];

export function SearchPage({
  tmdbRevision,
  onSelectMedia,
  onSelectActor,
}: SearchPageProps) {
  const [filters, setFilters] = useState<SearchFilters>(DEFAULT_FILTERS);
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [results, setResults] = useState<SearchResultsData>({
    source: 'demo',
    items: [],
    actors: [],
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(filters.query);
    }, 280);
    return () => window.clearTimeout(timer);
  }, [filters.query]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    searchAndDiscover({
      ...filters,
      query: debouncedQuery,
    })
      .then((data) => {
        if (active) {
          setResults(data);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [
    debouncedQuery,
    filters.mediaType,
    filters.genreId,
    filters.year,
    filters.minRating,
    tmdbRevision,
  ]);

  const hasActiveFilters =
    filters.query.trim() !== '' ||
    filters.mediaType !== 'all' ||
    filters.genreId !== null ||
    filters.year !== '' ||
    filters.minRating > 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 pt-6 md:pt-24 pb-24 md:pb-16">
      {/* Header & Search Input */}
      <div className="max-w-3xl">
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
          Search &amp; Discover
        </h1>
        <p className="text-sm text-zinc-400 mt-1">
          Find movies, television series, and cast filmographies instantly.
        </p>

        <div className="relative mt-5">
          <SearchIcon
            className="w-5 h-5 text-zinc-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={filters.query}
            onChange={(e) => setFilters((f) => ({ ...f, query: e.target.value }))}
            placeholder="Search titles, genres, directors, or actors…"
            aria-label="Search movies, TV shows, and actors"
            className="w-full h-12 sm:h-13 pl-12 pr-11 rounded-2xl bg-[#13161F] border border-white/10 text-sm sm:text-base text-white placeholder:text-zinc-500 focus:outline-none focus:border-rose-500 transition-colors"
          />
          {filters.query && (
            <button
              type="button"
              onClick={() => setFilters((f) => ({ ...f, query: '' }))}
              aria-label="Clear search query"
              className="absolute right-2 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-zinc-400 hover:text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Interactive Filter Controls */}
      <div className="mt-6 space-y-4 pb-6 border-b border-white/[0.08]">
        {/* Media Type Segmented Filter + Year & Rating Selectors */}
        <div className="flex flex-wrap items-center gap-3">
          <div
            className="inline-flex items-center p-1 rounded-xl bg-[#13161F] border border-white/[0.08]"
            role="group"
            aria-label="Filter by media type"
          >
            {(
              [
                ['all', 'All'],
                ['movie', 'Movies'],
                ['tv', 'TV Shows'],
                ['person', 'Actors'],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setFilters((f) => ({ ...f, mediaType: val }))}
                className={`min-h-[36px] px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  filters.mediaType === val
                    ? 'bg-rose-600 text-white'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {filters.mediaType !== 'person' && (
            <>
              <select
                value={filters.year}
                onChange={(e) => setFilters((f) => ({ ...f, year: e.target.value }))}
                aria-label="Filter by release year"
                className="min-h-[40px] bg-[#13161F] border border-white/[0.08] rounded-xl px-3.5 text-xs font-medium text-zinc-200 focus:outline-none focus:border-rose-500"
              >
                {YEAR_OPTIONS.map((opt) => (
                  <option key={opt.value || 'any'} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>

              <div
                className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#13161F] border border-white/[0.08]"
                role="group"
                aria-label="Filter by minimum rating"
              >
                {RATING_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setFilters((f) => ({ ...f, minRating: opt.value }))}
                    className={`min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-mono tabular-nums transition-colors whitespace-nowrap ${
                      filters.minRating === opt.value
                        ? 'bg-white/15 text-white'
                        : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </>
          )}

          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => setFilters(DEFAULT_FILTERS)}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3 text-xs font-medium text-zinc-400 hover:text-white transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Reset Filters
            </button>
          )}
        </div>

        {/* Genre Interactive Filter Buttons */}
        {filters.mediaType !== 'person' && (
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            <button
              type="button"
              onClick={() => setFilters((f) => ({ ...f, genreId: null }))}
              className={`min-h-[36px] px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                filters.genreId === null
                  ? 'bg-white text-[#0B0D12]'
                  : 'bg-white/[0.05] text-zinc-300 hover:bg-white/[0.11]'
              }`}
            >
              All Genres
            </button>
            {GENRES.map((genre) => (
              <button
                key={genre.id}
                type="button"
                onClick={() =>
                  setFilters((f) => ({
                    ...f,
                    genreId: f.genreId === genre.id ? null : genre.id,
                  }))
                }
                className={`min-h-[36px] px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  filters.genreId === genre.id
                    ? 'bg-white text-[#0B0D12]'
                    : 'bg-white/[0.05] text-zinc-300 hover:bg-white/[0.11]'
                }`}
              >
                {genre.name}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Results Area */}
      <div className="mt-8 space-y-10">
        {/* Matching Actors Section */}
        {results.actors.length > 0 && (
          <section>
            <h2 className="font-display text-lg font-semibold text-white mb-4">
              People &amp; Cast
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {results.actors.map((actor: ActorSummary) => (
                <button
                  key={actor.id}
                  type="button"
                  onClick={() => onSelectActor(actor.id)}
                  className="group text-left p-3 rounded-2xl bg-[#13161F] border border-white/[0.07] hover:border-white/20 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                >
                  <div className="aspect-square rounded-xl overflow-hidden bg-[#0B0D12] mb-3">
                    <ActorAvatar
                      src={actor.profilePath}
                      name={actor.name}
                      accentHue={actor.accentHue}
                      className="transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                  <p className="text-sm font-semibold text-white truncate">{actor.name}</p>
                  <p className="text-xs text-zinc-400 truncate mt-0.5">
                    {actor.knownForDepartment}
                    {actor.knownForTitles && actor.knownForTitles.length > 0
                      ? ` · ${actor.knownForTitles[0]}`
                      : ''}
                  </p>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Movies & TV Shows Grid */}
        {filters.mediaType !== 'person' && (
          <section>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-lg font-semibold text-white">
                {debouncedQuery.trim() ? `Results for “${debouncedQuery.trim()}”` : 'Browse Catalog'}
              </h2>
              {!loading && (
                <span className="font-mono text-xs tabular-nums text-zinc-500">
                  {results.items.length} {results.items.length === 1 ? 'title' : 'titles'}
                </span>
              )}
            </div>

            {loading ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 sm:gap-5">
                {Array.from({ length: 12 }).map((_, i) => (
                  <div key={i}>
                    <div className="aspect-[2/3] rounded-xl bg-white/[0.06] animate-pulse" />
                    <div className="h-3.5 w-3/4 bg-white/[0.06] rounded mt-2.5 animate-pulse" />
                    <div className="h-3 w-1/2 bg-white/[0.04] rounded mt-1.5 animate-pulse" />
                  </div>
                ))}
              </div>
            ) : results.items.length === 0 ? (
              <div className="py-16 text-center rounded-2xl bg-[#13161F]/60 border border-white/[0.06]">
                <p className="font-display text-lg font-medium text-white">
                  No matching titles found
                </p>
                <p className="text-sm text-zinc-400 mt-1">
                  Try clearing a filter or searching for a different keyword.
                </p>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={() => setFilters(DEFAULT_FILTERS)}
                    className="mt-4 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-medium text-white transition-colors"
                  >
                    Reset All Filters
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 sm:gap-5">
                {results.items.map((item) => {
                  const year = getReleaseYear(item.releaseDate);
                  return (
                    <button
                      key={`${item.mediaType}-${item.id}`}
                      type="button"
                      onClick={() => onSelectMedia(item)}
                      className="group text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 rounded-xl"
                    >
                      <div className="relative aspect-[2/3] rounded-xl overflow-hidden bg-[#13161F] border border-white/[0.07] transition-transform duration-200 group-hover:-translate-y-1">
                        <MediaArtwork
                          src={item.posterPath || item.backdropPath}
                          title={item.title}
                          subtitle={item.director}
                          mediaType={item.mediaType}
                          palette={item.palette}
                          aspect="poster"
                          className="transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                      </div>
                      <div className="mt-2.5 px-0.5">
                        <p className="text-sm font-medium text-zinc-100 group-hover:text-white truncate">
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
            )}
          </section>
        )}
      </div>
    </div>
  );
}

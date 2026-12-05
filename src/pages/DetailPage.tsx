import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  Check,
  CheckCircle2,
  Circle,
  Download,
  Film,
  HardDriveDownload,
  Link as LinkIcon,
  Play,
  Star,
} from 'lucide-react';
import { GENRE_MAP } from '../data/demoCatalog';
import { fetchMediaDetail, fetchSeasonEpisodes } from '../services/tmdb';
import {
  getCustomSourcesForMedia,
  makeEpisodeWatchedKey,
  saveCustomSourcesForMedia,
} from '../services/storage';
import type {
  DownloadProgress,
  Episode,
  MediaDetail,
  MediaItem,
  MediaType,
  OfflineDownload,
  VideoSource,
} from '../types/media';
import { formatRuntime, getReleaseYear } from '../utils/subtitles';
import { ActorAvatar, MediaArtwork } from '../components/MediaArtwork';
import { MediaCarousel } from '../components/MediaCarousel';
import { CustomSourceModal } from '../components/CustomSourceModal';

interface DetailPageProps {
  mediaType: MediaType;
  mediaId: number;
  tmdbRevision: number;
  isInWatchlist: (item: MediaItem) => boolean;
  onToggleWatchlist: (item: MediaItem) => void;
  watchedEpisodes: Record<string, boolean>;
  onToggleEpisodeWatched: (tvId: number, season: number, ep: number) => void;
  offlineDownloads: OfflineDownload[];
  activeDownloads: Record<string, DownloadProgress>;
  onStartDownload: (detail: MediaDetail, sources: VideoSource[]) => void;
  onPlayOffline: (download: OfflineDownload) => void;
  onPlaySession: (
    detail: MediaDetail,
    sources: VideoSource[],
    episode?: Episode
  ) => void;
  onWatchTrailer: (title: string, youtubeKey: string) => void;
  onSelectMedia: (item: MediaItem) => void;
  onSelectActor: (actorId: number) => void;
  onBack: () => void;
}

export function DetailPage({
  mediaType,
  mediaId,
  tmdbRevision,
  isInWatchlist,
  onToggleWatchlist,
  watchedEpisodes,
  onToggleEpisodeWatched,
  offlineDownloads,
  activeDownloads,
  onStartDownload,
  onPlayOffline,
  onPlaySession,
  onWatchTrailer,
  onSelectMedia,
  onSelectActor,
  onBack,
}: DetailPageProps) {
  const [detail, setDetail] = useState<MediaDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedSeason, setSelectedSeason] = useState(1);
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [loadingEpisodes, setLoadingEpisodes] = useState(false);
  const [customSources, setCustomSources] = useState<VideoSource[]>([]);
  const [showSourceModal, setShowSourceModal] = useState(false);
  const [pendingEpisode, setPendingEpisode] = useState<Episode | undefined>(undefined);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setSelectedSeason(1);
    setEpisodes([]);
    setCustomSources(getCustomSourcesForMedia(mediaType, mediaId));

    fetchMediaDetail(mediaType, mediaId)
      .then((res) => {
        if (!active) return;
        setDetail(res.detail);
        setLoading(false);
        if (res.detail?.mediaType === 'tv' && res.detail.seasons && res.detail.seasons.length > 0) {
          setSelectedSeason(res.detail.seasons[0].seasonNumber);
        }
      })
      .catch(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [mediaType, mediaId, tmdbRevision]);

  useEffect(() => {
    if (!detail || detail.mediaType !== 'tv') return;
    const seasonObj = detail.seasons?.find((s) => s.seasonNumber === selectedSeason);
    if (seasonObj?.episodes && seasonObj.episodes.length > 0) {
      setEpisodes(seasonObj.episodes);
      return;
    }

    let active = true;
    setLoadingEpisodes(true);
    fetchSeasonEpisodes(detail.id, selectedSeason)
      .then((eps) => {
        if (active) {
          setEpisodes(eps);
          setLoadingEpisodes(false);
        }
      })
      .catch(() => {
        if (active) setLoadingEpisodes(false);
      });

    return () => {
      active = false;
    };
  }, [detail, selectedSeason]);

  const combinedSources = useMemo(() => {
    const builtIn = detail?.sources ?? [];
    return [...customSources, ...builtIn];
  }, [customSources, detail?.sources]);

  const downloadableSource = useMemo(
    () => combinedSources.find((s) => s.downloadable && s.format !== 'hls'),
    [combinedSources]
  );

  const downloadId = `${mediaType}:${mediaId}`;
  const offlineCopy = offlineDownloads.find((d) => d.id === downloadId);
  const activeDownload = activeDownloads[downloadId];

  if (loading) {
    return (
      <div className="pb-24 md:pb-16">
        <div className="h-[46vh] min-h-[340px] bg-[#13161F] animate-pulse" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 -mt-20 relative z-10 flex flex-col md:flex-row gap-8">
          <div className="w-44 sm:w-56 aspect-[2/3] rounded-2xl bg-white/10 animate-pulse shrink-0" />
          <div className="flex-1 space-y-4 pt-6">
            <div className="h-9 w-2/3 bg-white/10 rounded animate-pulse" />
            <div className="h-4 w-1/2 bg-white/10 rounded animate-pulse" />
            <div className="h-24 w-full bg-white/5 rounded animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  if (!detail) {
    return (
      <div className="max-w-3xl mx-auto px-4 pt-28 pb-24 text-center">
        <p className="font-display text-2xl font-semibold text-white">Title unavailable</p>
        <p className="text-sm text-zinc-400 mt-2">
          This movie or series could not be loaded. Return home or check your TMDB settings.
        </p>
        <button
          type="button"
          onClick={onBack}
          className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-sm font-medium text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Go Back
        </button>
      </div>
    );
  }

  const saved = isInWatchlist(detail);
  const year = getReleaseYear(detail.releaseDate);
  const runtimeLabel = formatRuntime(detail.runtime);
  const genreLabels =
    detail.genres && detail.genres.length > 0
      ? detail.genres
      : detail.genreIds.map((g) => GENRE_MAP[g]).filter((g): g is string => Boolean(g));

  const handlePrimaryPlay = () => {
    if (offlineCopy) {
      onPlayOffline(offlineCopy);
      return;
    }
    if (combinedSources.length > 0) {
      onPlaySession(detail, combinedSources);
    } else {
      setPendingEpisode(undefined);
      setShowSourceModal(true);
    }
  };

  const handleEpisodePlay = (ep: Episode) => {
    const epSources = [...customSources, ...(ep.sources ?? []), ...(detail.sources ?? [])];
    if (epSources.length > 0) {
      onPlaySession(detail, epSources, ep);
    } else {
      setPendingEpisode(ep);
      setShowSourceModal(true);
    }
  };

  return (
    <div className="pb-24 md:pb-16">
      {/* Backdrop Header */}
      <div className="relative h-[46vh] sm:h-[52vh] min-h-[340px] max-h-[540px] bg-[#0B0D12] overflow-hidden">
        <MediaArtwork
          src={detail.backdropPath || detail.posterPath}
          title={detail.title}
          mediaType={detail.mediaType}
          palette={detail.palette}
          aspect="backdrop"
          className="w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B0D12] via-[#0B0D12]/60 to-[#0B0D12]/30" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0B0D12]/80 via-transparent to-transparent" />

        {/* Back Button */}
        <div className="absolute top-4 md:top-20 left-4 sm:left-6 lg:left-10 z-20">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[40px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-black/55 hover:bg-black/75 backdrop-blur-md border border-white/10 text-sm font-medium text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>
        </div>
      </div>

      {/* Main Detail Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 -mt-28 sm:-mt-36 relative z-10">
        <div className="flex flex-col md:flex-row gap-6 lg:gap-10">
          {/* Poster Card */}
          <div className="w-40 sm:w-52 md:w-60 aspect-[2/3] rounded-2xl overflow-hidden bg-[#13161F] border border-white/10 shadow-2xl shrink-0">
            <MediaArtwork
              src={detail.posterPath || detail.backdropPath}
              title={detail.title}
              subtitle={detail.director}
              mediaType={detail.mediaType}
              palette={detail.palette}
              aspect="poster"
            />
          </div>

          {/* Info Column */}
          <div className="flex-1 min-w-0 md:pt-12">
            {/* Clean Unboxed Metadata Line */}
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm text-zinc-300 mb-2.5">
              <span className="inline-flex items-center gap-1 font-mono font-semibold tabular-nums text-amber-400">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
                {detail.voteAverage > 0 ? detail.voteAverage.toFixed(1) : 'NR'}
              </span>
              {year && (
                <>
                  <span className="text-zinc-500" aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{year}</span>
                </>
              )}
              {runtimeLabel && (
                <>
                  <span className="text-zinc-500" aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {detail.mediaType === 'tv' ? `${runtimeLabel}/ep` : runtimeLabel}
                  </span>
                </>
              )}
              {detail.numberOfSeasons && (
                <>
                  <span className="text-zinc-500" aria-hidden="true">·</span>
                  <span>
                    {detail.numberOfSeasons}{' '}
                    {detail.numberOfSeasons === 1 ? 'Season' : 'Seasons'}
                  </span>
                </>
              )}
              {genreLabels.length > 0 && (
                <>
                  <span className="text-zinc-500" aria-hidden="true">·</span>
                  <span className="text-zinc-300">{genreLabels.join(' / ')}</span>
                </>
              )}
            </div>

            <h1
              className="font-display font-bold tracking-tight text-white leading-tight text-balance"
              style={{ fontSize: 'clamp(1.85rem, 3.6vw, 3rem)' }}
            >
              {detail.title}
            </h1>

            {detail.tagline && (
              <p className="text-sm sm:text-base italic text-zinc-400 mt-1.5">
                {detail.tagline}
              </p>
            )}

            <p className="mt-4 text-sm sm:text-base text-zinc-300 leading-relaxed max-w-3xl">
              {detail.overview}
            </p>

            {/* Director, Mirror Count & Licensing Attribution (Unboxed) */}
            {(detail.director || detail.licenseBadge || combinedSources.length > 0) && (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-400 mt-4">
                {detail.director && (
                  <span>
                    Directed by{' '}
                    <strong className="font-medium text-zinc-200">{detail.director}</strong>
                  </span>
                )}
                {combinedSources.length > 0 && (
                  <>
                    {detail.director && <span aria-hidden="true">·</span>}
                    <span className="font-mono text-zinc-300 tabular-nums">
                      {combinedSources.length}{' '}
                      {combinedSources.length === 1 ? 'mirror' : 'mirrors'} · Auto-failover
                    </span>
                  </>
                )}
                {detail.licenseBadge && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono text-zinc-400">{detail.licenseBadge}</span>
                  </>
                )}
              </div>
            )}

            {/* Primary Actions Bar */}
            <div className="flex flex-wrap items-center gap-3 mt-6">
              <button
                type="button"
                onClick={handlePrimaryPlay}
                className="min-h-[44px] inline-flex items-center gap-2.5 px-6 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-sm font-semibold transition-colors whitespace-nowrap shadow-lg shadow-rose-950/30"
              >
                <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                {offlineCopy
                  ? 'Play Offline Copy'
                  : combinedSources.length > 0
                  ? 'Play Source'
                  : 'Add & Play Stream'}
              </button>

              {detail.trailerKey && (
                <button
                  type="button"
                  onClick={() => onWatchTrailer(detail.title, detail.trailerKey!)}
                  className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/[0.08] hover:bg-white/[0.15] border border-white/10 text-white text-sm font-medium transition-colors whitespace-nowrap"
                >
                  <Film className="w-4 h-4" aria-hidden="true" />
                  Watch Trailer
                </button>
              )}

              <button
                type="button"
                onClick={() => onToggleWatchlist(detail)}
                className={`min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-medium transition-colors whitespace-nowrap ${
                  saved
                    ? 'bg-white text-[#0B0D12] border-white'
                    : 'bg-white/[0.08] hover:bg-white/[0.15] border-white/10 text-white'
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
                onClick={() => {
                  setPendingEpisode(undefined);
                  setShowSourceModal(true);
                }}
                className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.12] border border-white/[0.08] text-zinc-200 text-sm font-medium transition-colors whitespace-nowrap"
              >
                <LinkIcon className="w-4 h-4" aria-hidden="true" />
                Stream URL
              </button>

              {/* Save for Offline Button (Uses Multi-Mirror Failover) */}
              {downloadableSource && (
                <button
                  type="button"
                  disabled={Boolean(activeDownload)}
                  onClick={() => {
                    if (offlineCopy) {
                      onPlayOffline(offlineCopy);
                    } else {
                      const mp4Mirrors = combinedSources.filter(
                        (s) => s.downloadable !== false && s.format !== 'hls' && s.format !== 'blob'
                      );
                      onStartDownload(detail, mp4Mirrors);
                    }
                  }}
                  className={`min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-medium transition-colors whitespace-nowrap ${
                    offlineCopy
                      ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                      : 'bg-white/[0.05] hover:bg-white/[0.12] border-white/[0.08] text-zinc-200'
                  }`}
                >
                  {offlineCopy ? (
                    <>
                      <HardDriveDownload className="w-4 h-4" aria-hidden="true" />
                      Saved Offline
                    </>
                  ) : activeDownload ? (
                    <>
                      <Download className="w-4 h-4 animate-bounce" aria-hidden="true" />
                      <span className="font-mono tabular-nums">
                        {activeDownload.status === 'switching'
                          ? 'Switching mirror…'
                          : `Saving ${activeDownload.percent}%`}
                      </span>
                    </>
                  ) : (
                    <>
                      <Download className="w-4 h-4" aria-hidden="true" />
                      Save for Offline
                    </>
                  )}
                </button>
              )}
            </div>

            {/* Active Offline Download Progress Bar */}
            {activeDownload && (
              <div className="mt-4 max-w-md p-3.5 rounded-xl bg-[#13161F] border border-white/10">
                <div className="flex items-center justify-between gap-2 text-xs mb-2">
                  <span className="text-zinc-300 font-medium truncate">
                    {activeDownload.status === 'error'
                      ? activeDownload.errorMessage || 'Download failed'
                      : activeDownload.status === 'switching'
                      ? `Switching to ${activeDownload.activeMirrorLabel || 'backup mirror'}…`
                      : activeDownload.activeMirrorLabel
                      ? `${activeDownload.activeMirrorLabel} (Mirror ${activeDownload.attemptIndex ?? 1}/${activeDownload.totalMirrors ?? 1})`
                      : 'Saving video to offline IndexedDB…'}
                  </span>
                  <span className="font-mono tabular-nums text-rose-400 shrink-0">
                    {activeDownload.percent}%
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-200 ${
                      activeDownload.status === 'error' ? 'bg-amber-500' : 'bg-rose-500'
                    }`}
                    style={{ width: `${activeDownload.percent}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* TV Show Season & Episode Selector */}
        {detail.mediaType === 'tv' && detail.seasons && detail.seasons.length > 0 && (
          <section className="mt-12 pt-8 border-t border-white/[0.08]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div>
                <h2 className="font-display text-xl font-semibold text-white">Episodes</h2>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Select a season and click any episode to stream or track progress
                </p>
              </div>

              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                {detail.seasons.map((season) => (
                  <button
                    key={season.id}
                    type="button"
                    onClick={() => setSelectedSeason(season.seasonNumber)}
                    className={`min-h-[38px] px-4 py-1.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      selectedSeason === season.seasonNumber
                        ? 'bg-rose-600 text-white'
                        : 'bg-[#13161F] border border-white/[0.08] text-zinc-300 hover:text-white'
                    }`}
                  >
                    {season.name}
                  </button>
                ))}
              </div>
            </div>

            {loadingEpisodes ? (
              <div className="space-y-3">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-28 rounded-2xl bg-white/[0.05] animate-pulse"
                  />
                ))}
              </div>
            ) : episodes.length === 0 ? (
              <p className="text-sm text-zinc-400 py-8">
                Episode guide unavailable for this season.
              </p>
            ) : (
              <div className="space-y-3">
                {episodes.map((ep) => {
                  const watchedKey = makeEpisodeWatchedKey(
                    detail.id,
                    ep.seasonNumber,
                    ep.episodeNumber
                  );
                  const isWatched = Boolean(watchedEpisodes[watchedKey]);

                  return (
                    <div
                      key={ep.id}
                      className="group flex flex-col sm:flex-row items-stretch sm:items-center gap-4 p-3.5 rounded-2xl bg-[#13161F] border border-white/[0.07] hover:border-white/15 transition-colors"
                    >
                      {/* Episode Thumbnail */}
                      <button
                        type="button"
                        onClick={() => handleEpisodePlay(ep)}
                        className="relative w-full sm:w-48 aspect-video rounded-xl overflow-hidden bg-[#0B0D12] shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                      >
                        <MediaArtwork
                          src={ep.stillPath || detail.backdropPath}
                          title={ep.name}
                          mediaType="tv"
                          palette={detail.palette}
                          aspect="still"
                          className="transition-transform duration-300 group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-black/35 group-hover:bg-black/20 transition-colors flex items-center justify-center">
                          <span className="w-10 h-10 rounded-full bg-rose-600/90 text-white flex items-center justify-center shadow-lg">
                            <Play className="w-4 h-4 fill-current ml-0.5" aria-hidden="true" />
                          </span>
                        </div>
                      </button>

                      {/* Episode Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-zinc-400 mb-1">
                          <span className="font-mono font-semibold text-zinc-200 tabular-nums">
                            E{String(ep.episodeNumber).padStart(2, '0')}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">{ep.runtime}m</span>
                          {ep.voteAverage > 0 && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="inline-flex items-center gap-0.5 font-mono tabular-nums text-amber-400">
                                <Star className="w-3 h-3 fill-amber-400" aria-hidden="true" />
                                {ep.voteAverage.toFixed(1)}
                              </span>
                            </>
                          )}
                          {isWatched && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-emerald-400 font-medium">Watched</span>
                            </>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => handleEpisodePlay(ep)}
                          className="text-left font-display text-base font-semibold text-white hover:text-rose-400 transition-colors"
                        >
                          {ep.name}
                        </button>
                        <p className="text-xs sm:text-sm text-zinc-400 mt-1 line-clamp-2 leading-relaxed">
                          {ep.overview}
                        </p>
                      </div>

                      {/* Watched Toggle */}
                      <div className="flex sm:flex-col items-center justify-end gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            onToggleEpisodeWatched(detail.id, ep.seasonNumber, ep.episodeNumber)
                          }
                          aria-label={isWatched ? 'Mark episode unwatched' : 'Mark episode watched'}
                          className={`min-h-[40px] px-3 py-2 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                            isWatched
                              ? 'bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                              : 'bg-white/[0.05] text-zinc-400 hover:text-white hover:bg-white/[0.1]'
                          }`}
                        >
                          {isWatched ? (
                            <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                          ) : (
                            <Circle className="w-4 h-4" aria-hidden="true" />
                          )}
                          <span>{isWatched ? 'Watched' : 'Mark Watched'}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* Cast Carousel */}
        {detail.cast.length > 0 && (
          <section className="mt-12 pt-8 border-t border-white/[0.08]">
            <h2 className="font-display text-xl font-semibold text-white mb-4">
              Top Billed Cast
            </h2>
            <div className="flex gap-3.5 overflow-x-auto no-scrollbar pb-2">
              {detail.cast.map((person) => (
                <button
                  key={person.id}
                  type="button"
                  onClick={() => onSelectActor(person.id)}
                  className="group w-32 sm:w-36 shrink-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 rounded-xl"
                >
                  <div className="aspect-[3/4] rounded-xl overflow-hidden bg-[#13161F] border border-white/[0.07]">
                    <ActorAvatar
                      src={person.profilePath}
                      name={person.name}
                      accentHue={person.accentHue}
                      className="transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                  <p className="text-sm font-medium text-white group-hover:text-rose-400 truncate mt-2 transition-colors">
                    {person.name}
                  </p>
                  {person.character && (
                    <p className="text-xs text-zinc-400 truncate">{person.character}</p>
                  )}
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Similar Titles */}
        {detail.similar && detail.similar.length > 0 && (
          <div className="mt-12 pt-8 border-t border-white/[0.08]">
            <MediaCarousel
              title="More Like This"
              items={detail.similar}
              onSelectMedia={onSelectMedia}
            />
          </div>
        )}
      </div>

      {/* Custom Source Attachment Modal */}
      {showSourceModal && (
        <CustomSourceModal
          title={
            pendingEpisode
              ? `${detail.title} · S${pendingEpisode.seasonNumber}E${pendingEpisode.episodeNumber}`
              : detail.title
          }
          existingSources={customSources}
          onClose={() => setShowSourceModal(false)}
          onSaveSources={(savedSources) => {
            saveCustomSourcesForMedia(detail.mediaType, detail.id, savedSources);
            setCustomSources(savedSources);
          }}
          onPlaySources={(newSources) => {
            setShowSourceModal(false);
            const merged = [...newSources, ...(detail.sources ?? [])];
            onPlaySession(detail, merged, pendingEpisode);
          }}
        />
      )}
    </div>
  );
}

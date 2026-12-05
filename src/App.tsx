import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Download, X } from 'lucide-react';
import {
  clearAllOfflineDownloads,
  decodeWatchlistFromHash,
  deleteOfflineDownload,
  downloadVideoWithFailover,
  getContinueWatching,
  getCustomSourcesForMedia,
  getOfflineBlobUrl,
  getResumeTime,
  getWatchedEpisodes,
  getWatchlist,
  listOfflineDownloads,
  removeWatchProgress,
  saveCustomSourcesForMedia,
  saveWatchlist,
  setEpisodeWatched,
  toggleWatchlistItem,
} from './services/storage';
import { discoverPublicDomainMirrorsForTitle } from './services/openCinema';
import { fetchHomeFeed, fetchMediaDetail, type HomeFeedData } from './services/tmdb';
import { DEMO_CATALOG } from './data/demoCatalog';
import type {
  AppRoute,
  DownloadProgress,
  Episode,
  MediaDetail,
  MediaItem,
  NavTab,
  OfflineDownload,
  PlaybackSession,
  VideoSource,
  WatchProgress,
} from './types/media';
import { Navbar } from './components/Navbar';
import { VideoPlayerModal } from './components/VideoPlayerModal';
import { TrailerModal } from './components/TrailerModal';
import { CustomSourceModal } from './components/CustomSourceModal';
import { SettingsModal } from './components/SettingsModal';
import { HomePage } from './pages/HomePage';
import { SearchPage } from './pages/SearchPage';
import { DetailPage } from './pages/DetailPage';
import { ActorPage } from './pages/ActorPage';
import { WatchlistPage } from './pages/WatchlistPage';
import { DownloadsPage } from './pages/DownloadsPage';

export default function App() {
  const [routeStack, setRouteStack] = useState<AppRoute[]>([{ view: 'home' }]);
  const currentRoute = routeStack[routeStack.length - 1];

  const [tmdbRevision, setTmdbRevision] = useState(0);
  const [homeFeed, setHomeFeed] = useState<HomeFeedData | null>(null);
  const [homeLoading, setHomeLoading] = useState(true);

  const [watchlist, setWatchlist] = useState<MediaItem[]>(() => getWatchlist());
  const [continueWatching, setContinueWatching] = useState<WatchProgress[]>(() =>
    getContinueWatching()
  );
  const [watchedEpisodes, setWatchedEpisodes] = useState<Record<string, boolean>>(() =>
    getWatchedEpisodes()
  );
  const [offlineDownloads, setOfflineDownloads] = useState<OfflineDownload[]>([]);
  const [activeDownloads, setActiveDownloads] = useState<Record<string, DownloadProgress>>({});
  const abortControllersRef = useRef<Record<string, AbortController>>({});

  // Modals & Players
  const [playbackSession, setPlaybackSession] = useState<PlaybackSession | null>(null);
  const activeOfflineBlobRef = useRef<string | null>(null);
  const [trailerState, setTrailerState] = useState<{ title: string; key: string } | null>(null);
  const [customModalMedia, setCustomModalMedia] = useState<MediaItem | null>(null);
  const [showGlobalCustomPlayer, setShowGlobalCustomPlayer] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  // Shared watchlist link banner
  const [sharedImportItems, setSharedImportItems] = useState<MediaItem[] | null>(null);
  const [bannerMessage, setBannerMessage] = useState<string | null>(null);

  const flashBanner = useCallback((msg: string) => {
    setBannerMessage(msg);
    window.setTimeout(() => setBannerMessage(null), 3500);
  }, []);

  // Load home catalog
  useEffect(() => {
    let active = true;
    setHomeLoading(true);
    fetchHomeFeed()
      .then((data) => {
        if (active) {
          setHomeFeed(data);
          setHomeLoading(false);
        }
      })
      .catch(() => {
        if (active) setHomeLoading(false);
      });
    return () => {
      active = false;
    };
  }, [tmdbRevision]);

  // Load offline IndexedDB library
  const refreshOfflineList = useCallback(() => {
    listOfflineDownloads()
      .then(setOfflineDownloads)
      .catch(() => {});
  }, []);

  useEffect(() => {
    refreshOfflineList();
  }, [refreshOfflineList]);

  // Check URL hash for a shared watchlist link on load
  useEffect(() => {
    const shared = decodeWatchlistFromHash(window.location.hash);
    if (shared && shared.length > 0) {
      setSharedImportItems(shared);
    }
  }, []);

  // Navigation helpers
  const navigateTab = useCallback((tab: NavTab) => {
    setRouteStack([{ view: tab }]);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const openMediaDetail = useCallback((item: MediaItem) => {
    setRouteStack((prev) => [...prev, { view: 'detail', mediaType: item.mediaType, id: item.id }]);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const openActorProfile = useCallback((actorId: number) => {
    setRouteStack((prev) => [...prev, { view: 'actor', id: actorId }]);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const goBack = useCallback(() => {
    setRouteStack((prev) => (prev.length > 1 ? prev.slice(0, -1) : [{ view: 'home' }]));
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  // Active bottom/top nav tab highlight
  const activeNavTab: NavTab =
    currentRoute.view === 'home' ||
    currentRoute.view === 'search' ||
    currentRoute.view === 'watchlist' ||
    currentRoute.view === 'downloads'
      ? currentRoute.view
      : 'home';

  // Watchlist handlers
  const checkWatchlist = useCallback(
    (item: MediaItem) =>
      watchlist.some((w) => w.mediaType === item.mediaType && w.id === item.id),
    [watchlist]
  );

  const handleToggleWatchlist = useCallback((item: MediaItem) => {
    const next = toggleWatchlistItem(item);
    setWatchlist(next);
  }, []);

  const handleImportWatchlist = useCallback((imported: MediaItem[]) => {
    setWatchlist((prev) => {
      const merged = [...prev];
      for (const item of imported) {
        if (!merged.some((m) => m.mediaType === item.mediaType && m.id === item.id)) {
          merged.unshift(item);
        }
      }
      saveWatchlist(merged);
      return merged;
    });
  }, []);

  // Watched episodes handler
  const handleToggleEpisodeWatched = useCallback(
    (tvId: number, season: number, ep: number) => {
      const key = `tv:${tvId}:s${season}e${ep}`;
      const currentlyWatched = Boolean(watchedEpisodes[key]);
      const next = setEpisodeWatched(tvId, season, ep, !currentlyWatched);
      setWatchedEpisodes(next);
    },
    [watchedEpisodes]
  );

  const handleEpisodeAutoWatched = useCallback(
    (tvId: number, season: number, ep: number) => {
      const next = setEpisodeWatched(tvId, season, ep, true);
      setWatchedEpisodes(next);
    },
    []
  );

  // Close player cleanly (revoking temporary offline blob URL if any)
  const closePlayback = useCallback(() => {
    setPlaybackSession(null);
    if (activeOfflineBlobRef.current) {
      URL.revokeObjectURL(activeOfflineBlobRef.current);
      activeOfflineBlobRef.current = null;
    }
  }, []);

  // Play from Detail page or Hero
  const launchMediaPlayback = useCallback(
    (detail: MediaItem, sources: VideoSource[], episode?: Episode) => {
      const resumeTime = getResumeTime(
        detail.mediaType,
        detail.id,
        episode?.seasonNumber,
        episode?.episodeNumber
      );

      setPlaybackSession({
        title: detail.title,
        subtitle: episode
          ? `S${episode.seasonNumber} E${episode.episodeNumber} · ${episode.name}`
          : detail.mediaType === 'tv'
          ? 'Series Stream'
          : undefined,
        mediaId: detail.id,
        mediaType: detail.mediaType,
        posterPath: detail.posterPath,
        backdropPath: detail.backdropPath,
        palette: detail.palette,
        seasonNumber: episode?.seasonNumber,
        episodeNumber: episode?.episodeNumber,
        sources,
        subtitles: detail.subtitles,
        resumeTime,
      });
    },
    []
  );

  // Play triggered from Hero banner
  const handleHeroPlay = useCallback(
    async (item: MediaItem) => {
      const offlineId = `${item.mediaType}:${item.id}`;
      const offlineCopy = offlineDownloads.find((d) => d.id === offlineId);
      if (offlineCopy) {
        const blobUrl = await getOfflineBlobUrl(offlineCopy.id);
        if (blobUrl) {
          if (activeOfflineBlobRef.current) URL.revokeObjectURL(activeOfflineBlobRef.current);
          activeOfflineBlobRef.current = blobUrl;
          launchMediaPlayback(item, [
            {
              id: `offline-${offlineCopy.id}`,
              label: `Offline (${offlineCopy.quality})`,
              quality: offlineCopy.quality,
              url: blobUrl,
              format: 'blob',
              license: offlineCopy.license || 'Offline Copy',
            },
          ]);
          return;
        }
      }

      const custom = getCustomSourcesForMedia(item.mediaType, item.id);
      const demoMatch = DEMO_CATALOG.find(
        (m) => m.id === item.id && m.mediaType === item.mediaType
      );
      const merged = [...custom, ...(item.sources ?? []), ...(demoMatch?.sources ?? [])];

      if (merged.length > 0) {
        launchMediaPlayback(
          { ...item, subtitles: item.subtitles ?? demoMatch?.subtitles },
          merged
        );
        return;
      }

      // Dynamically check Internet Archive for public-domain multi-node mirrors
      if (item.mediaType === 'movie') {
        const discovered = await discoverPublicDomainMirrorsForTitle(
          item.title,
          item.archiveIdentifier
        );
        if (discovered.sources.length > 0) {
          launchMediaPlayback(
            { ...item, subtitles: discovered.subtitles },
            discovered.sources
          );
          return;
        }
      }

      setCustomModalMedia(item);
    },
    [launchMediaPlayback, offlineDownloads]
  );

  // Resume from Continue Watching row
  const handleResumeProgress = useCallback(
    async (entry: WatchProgress) => {
      const demoMatch = DEMO_CATALOG.find(
        (m) => m.id === entry.mediaId && m.mediaType === entry.mediaType
      );
      const custom = getCustomSourcesForMedia(entry.mediaType, entry.mediaId);

      const sources: VideoSource[] = [];
      if (entry.sourceUrl && !entry.sourceUrl.startsWith('blob:')) {
        sources.push({
          id: 'resume-last',
          label: 'Last Played Stream',
          quality: 'Auto',
          url: entry.sourceUrl,
          format: entry.sourceUrl.toLowerCase().includes('.m3u8') ? 'hls' : 'mp4',
        });
      }
      for (const s of [...custom, ...(demoMatch?.sources ?? [])]) {
        if (!sources.some((x) => x.url === s.url)) {
          sources.push(s);
        }
      }

      if (sources.length === 0) {
        setCustomModalMedia({
          id: entry.mediaId,
          mediaType: entry.mediaType,
          title: entry.title,
          overview: '',
          posterPath: entry.posterPath,
          backdropPath: entry.backdropPath,
          releaseDate: '',
          voteAverage: 0,
          genreIds: [],
          palette: entry.palette,
        });
        return;
      }

      setPlaybackSession({
        title: entry.title,
        subtitle: entry.subtitle,
        mediaId: entry.mediaId,
        mediaType: entry.mediaType,
        posterPath: entry.posterPath,
        backdropPath: entry.backdropPath,
        palette: entry.palette,
        seasonNumber: entry.seasonNumber,
        episodeNumber: entry.episodeNumber,
        sources,
        subtitles: demoMatch?.subtitles,
        resumeTime: entry.currentTime,
      });
    },
    []
  );

  // Play Offline IndexedDB file
  const handlePlayOffline = useCallback(async (download: OfflineDownload) => {
    const blobUrl = await getOfflineBlobUrl(download.id);
    if (!blobUrl) {
      flashBanner('Offline file could not be read from browser storage.');
      return;
    }
    if (activeOfflineBlobRef.current) {
      URL.revokeObjectURL(activeOfflineBlobRef.current);
    }
    activeOfflineBlobRef.current = blobUrl;

    const resumeTime =
      download.mediaId && download.mediaType
        ? getResumeTime(download.mediaType, download.mediaId)
        : 0;

    setPlaybackSession({
      title: download.title,
      subtitle: download.subtitle || 'Offline Library',
      mediaId: download.mediaId,
      mediaType: download.mediaType,
      posterPath: download.posterPath,
      backdropPath: download.backdropPath,
      palette: download.palette,
      sources: [
        {
          id: `offline-${download.id}`,
          label: `Offline · ${download.quality}`,
          quality: download.quality,
          url: blobUrl,
          format: 'blob',
          license: download.license || 'Saved Offline',
        },
      ],
      resumeTime,
    });
  }, [flashBanner]);

  // Watch Official Trailer (works for both Demo & live TMDB)
  const handleWatchHeroTrailer = useCallback(
    async (item: MediaItem) => {
      if (item.trailerKey) {
        setTrailerState({ title: item.title, key: item.trailerKey });
        return;
      }
      const res = await fetchMediaDetail(item.mediaType, item.id);
      if (res.detail?.trailerKey) {
        setTrailerState({ title: item.title, key: res.detail.trailerKey });
      } else {
        flashBanner(`No official YouTube trailer found for "${item.title}".`);
      }
    },
    [flashBanner]
  );

  // Offline Download Manager (IndexedDB with Automatic Multi-Mirror Failover)
  const handleStartDownload = useCallback(
    async (detail: MediaDetail, sources: VideoSource[]) => {
      const id = `${detail.mediaType}:${detail.id}`;
      if (activeDownloads[id]) return;

      const controller = new AbortController();
      abortControllersRef.current[id] = controller;

      // Combine passed mirrors + attempt live Archive.org backup mirrors if needed
      let mirrorQueue = [...sources];
      if (mirrorQueue.length < 2 && detail.mediaType === 'movie') {
        try {
          const extra = await discoverPublicDomainMirrorsForTitle(
            detail.title,
            detail.archiveIdentifier
          );
          const seen = new Set(mirrorQueue.map((m) => m.url));
          for (const m of extra.sources) {
            if (!seen.has(m.url) && m.format !== 'hls') {
              seen.add(m.url);
              mirrorQueue.push(m);
            }
          }
        } catch {
          // proceed with existing mirrors
        }
      }

      setActiveDownloads((prev) => ({
        ...prev,
        [id]: {
          id,
          title: detail.title,
          loadedBytes: 0,
          totalBytes: 0,
          percent: 1,
          status: 'downloading',
          activeMirrorLabel: mirrorQueue[0]?.label,
          attemptIndex: 1,
          totalMirrors: mirrorQueue.length,
        },
      }));

      try {
        await downloadVideoWithFailover(
          {
            id,
            mediaId: detail.id,
            mediaType: detail.mediaType,
            title: detail.title,
            subtitle: detail.licenseBadge || 'Offline Copy',
            posterPath: detail.posterPath,
            backdropPath: detail.backdropPath,
            palette: detail.palette,
            sources: mirrorQueue,
          },
          (update) => {
            setActiveDownloads((prev) => ({
              ...prev,
              [id]: {
                id,
                title: detail.title,
                loadedBytes: update.loadedBytes,
                totalBytes: update.totalBytes,
                percent: update.percent,
                status: update.status,
                activeMirrorLabel: update.activeMirrorLabel,
                attemptIndex: update.attemptIndex,
                totalMirrors: update.totalMirrors,
              },
            }));
          },
          controller.signal
        );

        delete abortControllersRef.current[id];
        setActiveDownloads((prev) => {
          const copy = { ...prev };
          delete copy[id];
          return copy;
        });
        refreshOfflineList();
        flashBanner(`Saved "${detail.title}" to Offline Library.`);
      } catch (err) {
        delete abortControllersRef.current[id];
        if ((err as DOMException)?.name === 'AbortError') {
          setActiveDownloads((prev) => {
            const copy = { ...prev };
            delete copy[id];
            return copy;
          });
          return;
        }
        setActiveDownloads((prev) => ({
          ...prev,
          [id]: {
            id,
            title: detail.title,
            loadedBytes: 0,
            totalBytes: 0,
            percent: 0,
            status: 'error',
            errorMessage:
              'All available download mirrors failed or blocked CORS. Try saving a local MP4 in Downloads.',
          },
        }));
      }
    },
    [activeDownloads, flashBanner, refreshOfflineList]
  );

  const handleCancelDownload = useCallback((id: string) => {
    abortControllersRef.current[id]?.abort();
    delete abortControllersRef.current[id];
    setActiveDownloads((prev) => {
      const copy = { ...prev };
      delete copy[id];
      return copy;
    });
  }, []);

  const handleDeleteOffline = useCallback(
    async (id: string) => {
      await deleteOfflineDownload(id);
      refreshOfflineList();
    },
    [refreshOfflineList]
  );

  const handleClearAllOffline = useCallback(async () => {
    await clearAllOfflineDownloads();
    refreshOfflineList();
    flashBanner('Offline storage cleared.');
  }, [flashBanner, refreshOfflineList]);

  return (
    <div className="min-h-dvh bg-[#0B0D12] text-[#F4F6FA]">
      <Navbar
        activeTab={activeNavTab}
        onNavigateTab={navigateTab}
        onOpenSettings={() => setShowSettings(true)}
        watchlistCount={watchlist.length}
        downloadsCount={offlineDownloads.length}
      />

      {/* Shared Watchlist Import Prompt (only if opened via #share-watchlist=...) */}
      {sharedImportItems && (
        <div className="fixed top-4 md:top-20 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-lg p-4 rounded-2xl bg-[#13161F]/95 backdrop-blur-xl border border-white/15 shadow-2xl flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-white">
              Shared Watchlist ({sharedImportItems.length} titles)
            </p>
            <p className="text-xs text-zinc-400 truncate">
              Import these movies &amp; series into your local Watchlist?
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                handleImportWatchlist(sharedImportItems);
                setSharedImportItems(null);
                window.history.replaceState(null, '', window.location.pathname);
                navigateTab('watchlist');
                flashBanner(`Imported ${sharedImportItems.length} titles from shared link.`);
              }}
              className="px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-xs font-semibold text-white transition-colors"
            >
              Import
            </button>
            <button
              type="button"
              onClick={() => {
                setSharedImportItems(null);
                window.history.replaceState(null, '', window.location.pathname);
              }}
              aria-label="Dismiss shared watchlist prompt"
              className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white/10 text-zinc-400"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Subtle Floating Feedback Toast */}
      {bannerMessage && (
        <div className="fixed bottom-20 md:bottom-6 right-4 sm:right-6 z-40 inline-flex items-center gap-2.5 px-4 py-3 rounded-xl bg-[#181C27]/95 backdrop-blur-xl border border-white/15 shadow-2xl text-xs font-medium text-white max-w-sm">
          {bannerMessage.includes('Saved') ? (
            <Download className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <Check className="w-4 h-4 text-rose-400 shrink-0" />
          )}
          <span>{bannerMessage}</span>
        </div>
      )}

      {/* Main Content Router */}
      <main>
        {currentRoute.view === 'home' && (
          <HomePage
            feed={homeFeed}
            loading={homeLoading}
            continueWatching={continueWatching}
            isInWatchlist={checkWatchlist}
            onToggleWatchlist={handleToggleWatchlist}
            onPlayItem={handleHeroPlay}
            onWatchTrailer={handleWatchHeroTrailer}
            onSelectMedia={openMediaDetail}
            onResumeProgress={handleResumeProgress}
            onRemoveProgress={(key) => setContinueWatching(removeWatchProgress(key))}
            onOpenCustomPlayer={() => setShowGlobalCustomPlayer(true)}
            onOpenSettings={() => setShowSettings(true)}
          />
        )}

        {currentRoute.view === 'search' && (
          <SearchPage
            tmdbRevision={tmdbRevision}
            onSelectMedia={openMediaDetail}
            onSelectActor={openActorProfile}
          />
        )}

        {currentRoute.view === 'watchlist' && (
          <WatchlistPage
            items={watchlist}
            onSelectMedia={openMediaDetail}
            onRemoveItem={handleToggleWatchlist}
            onImportItems={handleImportWatchlist}
            onExploreHome={() => navigateTab('home')}
          />
        )}

        {currentRoute.view === 'downloads' && (
          <DownloadsPage
            downloads={offlineDownloads}
            activeDownloads={activeDownloads}
            onPlayOffline={handlePlayOffline}
            onStartDownload={handleStartDownload}
            onCancelDownload={handleCancelDownload}
            onDeleteDownload={handleDeleteOffline}
            onClearAllDownloads={handleClearAllOffline}
            onDownloadsMutated={refreshOfflineList}
          />
        )}

        {currentRoute.view === 'detail' && (
          <DetailPage
            mediaType={currentRoute.mediaType}
            mediaId={currentRoute.id}
            tmdbRevision={tmdbRevision}
            isInWatchlist={checkWatchlist}
            onToggleWatchlist={handleToggleWatchlist}
            watchedEpisodes={watchedEpisodes}
            onToggleEpisodeWatched={handleToggleEpisodeWatched}
            offlineDownloads={offlineDownloads}
            activeDownloads={activeDownloads}
            onStartDownload={handleStartDownload}
            onPlayOffline={handlePlayOffline}
            onPlaySession={launchMediaPlayback}
            onWatchTrailer={(title, key) => setTrailerState({ title, key })}
            onSelectMedia={openMediaDetail}
            onSelectActor={openActorProfile}
            onBack={goBack}
          />
        )}

        {currentRoute.view === 'actor' && (
          <ActorPage
            actorId={currentRoute.id}
            tmdbRevision={tmdbRevision}
            onSelectMedia={openMediaDetail}
            onBack={goBack}
          />
        )}
      </main>

      {/* Custom HTML5 / HLS Video Player Overlay */}
      {playbackSession && (
        <VideoPlayerModal
          session={playbackSession}
          onClose={closePlayback}
          onProgressUpdated={() => setContinueWatching(getContinueWatching())}
          onEpisodeAutoWatched={handleEpisodeAutoWatched}
        />
      )}

      {/* Official YouTube Trailer Lightbox */}
      {trailerState && (
        <TrailerModal
          title={trailerState.title}
          youtubeKey={trailerState.key}
          onClose={() => setTrailerState(null)}
        />
      )}

      {/* Custom Source Modal triggered from Hero or Continue Watching */}
      {customModalMedia && (
        <CustomSourceModal
          title={customModalMedia.title}
          existingSources={getCustomSourcesForMedia(
            customModalMedia.mediaType,
            customModalMedia.id
          )}
          onClose={() => setCustomModalMedia(null)}
          onSaveSources={(saved) =>
            saveCustomSourcesForMedia(customModalMedia.mediaType, customModalMedia.id, saved)
          }
          onPlaySources={(sources) => {
            const media = customModalMedia;
            setCustomModalMedia(null);
            launchMediaPlayback(media, sources);
          }}
        />
      )}

      {/* Standalone Direct URL / Local Video Launcher Modal */}
      {showGlobalCustomPlayer && (
        <CustomSourceModal
          title="Direct Media Player"
          onClose={() => setShowGlobalCustomPlayer(false)}
          onPlaySources={(sources, customTitle) => {
            setShowGlobalCustomPlayer(false);
            setPlaybackSession({
              title: customTitle || 'Direct Media Player',
              subtitle: 'User-Provided Legal Source',
              sources,
            });
          }}
        />
      )}

      {/* TMDB API Settings Modal */}
      {showSettings && (
        <SettingsModal
          onClose={() => setShowSettings(false)}
          onTmdbKeyChanged={() => setTmdbRevision((r) => r + 1)}
        />
      )}
    </div>
  );
}

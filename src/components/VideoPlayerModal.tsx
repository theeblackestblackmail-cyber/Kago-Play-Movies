import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Hls from 'hls.js';
import {
  AlertCircle,
  Check,
  FileUp,
  Gauge,
  Layers,
  Link as LinkIcon,
  Maximize,
  Minimize,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Search,
  Subtitles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type {
  PlaybackSession,
  SubtitleStyle,
  SubtitleTrack,
  VideoSource,
} from '../types/media';
import {
  getSubtitleStyle,
  makeProgressKey,
  saveSubtitleStyle,
  upsertWatchProgress,
} from '../services/storage';
import { discoverPublicDomainMirrorsForTitle } from '../services/openCinema';
import {
  createSubtitleBlobUrl,
  detectStreamFormat,
  fetchSubtitleToBlobUrl,
  formatPlaybackTime,
  isValidStreamUrl,
} from '../utils/subtitles';

interface VideoPlayerModalProps {
  session: PlaybackSession;
  onClose: () => void;
  onProgressUpdated: () => void;
  onEpisodeAutoWatched?: (tvId: number, seasonNumber: number, episodeNumber: number) => void;
}

const PLAYBACK_RATES = [0.5, 0.75, 1, 1.25, 1.5, 2];
const STARTUP_TIMEOUT_MS = 11000;

interface HlsQualityLevel {
  index: number;
  label: string;
}

type ActivePopover = 'none' | 'quality' | 'speed' | 'subtitles';

export function VideoPlayerModal({
  session,
  onClose,
  onProgressUpdated,
  onEpisodeAutoWatched,
}: VideoPlayerModalProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);
  const hideTimerRef = useRef<number | null>(null);
  const startupTimerRef = useRef<number | null>(null);
  const seekBarRef = useRef<HTMLDivElement | null>(null);
  const pendingResumeRef = useRef<number>(session.resumeTime ?? 0);
  const shouldResumePlayRef = useRef<boolean>(true);
  const createdBlobUrlsRef = useRef<string[]>([]);
  const autoWatchedFiredRef = useRef<boolean>(false);
  const failedIdsRef = useRef<Set<string>>(new Set());
  const archiveSearchedRef = useRef<boolean>(false);

  const [sources, setSources] = useState<VideoSource[]>(session.sources);
  const [activeSourceId, setActiveSourceId] = useState<string>(
    session.initialSourceId ?? session.sources[0]?.id ?? ''
  );
  const [failedSourceIds, setFailedSourceIds] = useState<string[]>([]);
  const [failoverNotice, setFailoverNotice] = useState<string | null>(null);
  const [searchingMirrors, setSearchingMirrors] = useState<boolean>(false);

  const [hlsLevels, setHlsLevels] = useState<HlsQualityLevel[]>([]);
  const [activeHlsLevel, setActiveHlsLevel] = useState<number>(-1); // -1 = Auto

  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isBuffering, setIsBuffering] = useState<boolean>(true);
  const [currentTime, setCurrentTime] = useState<number>(session.resumeTime ?? 0);
  const [duration, setDuration] = useState<number>(0);
  const [bufferedEnd, setBufferedEnd] = useState<number>(0);
  const [volume, setVolume] = useState<number>(1);
  const [muted, setMuted] = useState<boolean>(false);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [controlsVisible, setControlsVisible] = useState<boolean>(true);
  const [popover, setPopover] = useState<ActivePopover>('none');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Seek hover preview state
  const [hoverTime, setHoverTime] = useState<number | null>(null);
  const [hoverPercent, setHoverPercent] = useState<number>(0);

  // Subtitles state
  const [subtitles, setSubtitles] = useState<Array<SubtitleTrack & { resolvedUrl: string }>>([]);
  const [activeSubtitleId, setActiveSubtitleId] = useState<string>('off');
  const [subtitleStyle, setSubtitleStyle] = useState<SubtitleStyle>(() => getSubtitleStyle());
  const [subtitleUrlInput, setSubtitleUrlInput] = useState('');
  const [subtitleError, setSubtitleError] = useState<string | null>(null);

  // Quick custom source input inside Quality menu
  const [quickUrl, setQuickUrl] = useState('');
  const [quickUrlError, setQuickUrlError] = useState<string | null>(null);

  const activeSource = useMemo(
    () => sources.find((s) => s.id === activeSourceId) ?? sources[0],
    [sources, activeSourceId]
  );

  // Clear startup timeout helper
  const clearStartupTimer = useCallback(() => {
    if (startupTimerRef.current) {
      window.clearTimeout(startupTimerRef.current);
      startupTimerRef.current = null;
    }
  }, []);

  // Build resolved Blob URLs for any built-in VTT subtitle tracks
  useEffect(() => {
    const resolved: Array<SubtitleTrack & { resolvedUrl: string }> = [];
    for (const track of session.subtitles ?? []) {
      if (track.vttContent) {
        const blobUrl = createSubtitleBlobUrl(track.vttContent, `${track.id}.vtt`);
        createdBlobUrlsRef.current.push(blobUrl);
        resolved.push({ ...track, resolvedUrl: blobUrl });
      } else if (track.src) {
        resolved.push({ ...track, resolvedUrl: track.src });
      }
    }
    setSubtitles(resolved);
    if (resolved.length > 0) {
      setActiveSubtitleId(resolved[0].id);
    }

    return () => {
      for (const u of createdBlobUrlsRef.current) {
        URL.revokeObjectURL(u);
      }
      createdBlobUrlsRef.current = [];
    };
  }, [session.subtitles]);

  // Persist watch progress helper
  const persistProgress = useCallback(
    (time: number, dur: number) => {
      if (!session.mediaId || !session.mediaType || !Number.isFinite(dur) || dur <= 10) {
        return;
      }
      const key = makeProgressKey(
        session.mediaType,
        session.mediaId,
        session.seasonNumber,
        session.episodeNumber
      );
      upsertWatchProgress({
        key,
        mediaId: session.mediaId,
        mediaType: session.mediaType,
        title: session.title,
        subtitle: session.subtitle,
        posterPath: session.posterPath ?? null,
        backdropPath: session.backdropPath ?? null,
        palette: session.palette,
        currentTime: time,
        duration: dur,
        updatedAt: Date.now(),
        sourceUrl: activeSource?.url,
        seasonNumber: session.seasonNumber,
        episodeNumber: session.episodeNumber,
      });
      onProgressUpdated();

      if (
        session.mediaType === 'tv' &&
        session.seasonNumber &&
        session.episodeNumber &&
        dur > 0 &&
        time / dur >= 0.9 &&
        !autoWatchedFiredRef.current
      ) {
        autoWatchedFiredRef.current = true;
        onEpisodeAutoWatched?.(session.mediaId, session.seasonNumber, session.episodeNumber);
      }
    },
    [
      activeSource?.url,
      onEpisodeAutoWatched,
      onProgressUpdated,
      session.backdropPath,
      session.episodeNumber,
      session.mediaId,
      session.mediaType,
      session.palette,
      session.posterPath,
      session.seasonNumber,
      session.subtitle,
      session.title,
    ]
  );

  /**
   * Automatic Failover Handler:
   * Marks the failing source as unavailable, preserves playback position,
   * and seamlessly switches to the next healthy alternative mirror.
   * If all configured mirrors fail, attempts dynamic Internet Archive mirror discovery once.
   */
  const triggerAutomaticFailover = useCallback(
    async (failedId: string, reason: string) => {
      clearStartupTimer();
      if (failedIdsRef.current.has(failedId)) return;
      failedIdsRef.current.add(failedId);
      setFailedSourceIds(Array.from(failedIdsRef.current));

      const video = videoRef.current;
      if (video && Number.isFinite(video.currentTime) && video.currentTime > 1) {
        pendingResumeRef.current = video.currentTime;
      }
      shouldResumePlayRef.current = true;

      // Find next healthy mirror in our current list
      const nextMirror = sources.find((s) => !failedIdsRef.current.has(s.id));
      if (nextMirror) {
        const nextIdx = sources.findIndex((s) => s.id === nextMirror.id) + 1;
        setFailoverNotice(
          `${reason} — switching to mirror ${nextIdx}/${sources.length}: ${nextMirror.label}`
        );
        setActiveSourceId(nextMirror.id);
        return;
      }

      // All static mirrors exhausted -> attempt live Internet Archive public-domain mirror lookup once
      if (!archiveSearchedRef.current) {
        archiveSearchedRef.current = true;
        setSearchingMirrors(true);
        setFailoverNotice('All initial mirrors failed — checking Internet Archive backup nodes…');
        try {
          const discovered = await discoverPublicDomainMirrorsForTitle(session.title);
          const existingUrls = new Set(sources.map((s) => s.url));
          const freshMirrors = discovered.sources.filter((m) => !existingUrls.has(m.url));

          if (freshMirrors.length > 0) {
            setSources((prev) => [...prev, ...freshMirrors]);
            setFailoverNotice(
              `Found ${freshMirrors.length} archive backup mirror${freshMirrors.length > 1 ? 's' : ''} — loading ${freshMirrors[0].label}`
            );
            setActiveSourceId(freshMirrors[0].id);
            setSearchingMirrors(false);
            return;
          }
        } catch {
          // continue to error state
        } finally {
          setSearchingMirrors(false);
        }
      }

      // Every available mirror failed
      setFailoverNotice(null);
      setIsBuffering(false);
      setErrorMessage(
        `All ${sources.length} stream mirror${sources.length === 1 ? '' : 's'} failed to play (${reason}). Load another direct MP4/HLS URL or open a local video file.`
      );
    },
    [clearStartupTimer, session.title, sources]
  );

  // Load media source via HLS.js or native HTML5 with automatic startup-timeout failover
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !activeSource) return;

    clearStartupTimer();
    setErrorMessage(null);
    setIsBuffering(true);
    setHlsLevels([]);
    setActiveHlsLevel(-1);

    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    const currentId = activeSource.id;
    const isHls =
      activeSource.format === 'hls' || activeSource.url.toLowerCase().includes('.m3u8');

    // Guard against hanging / dead mirrors that never respond
    startupTimerRef.current = window.setTimeout(() => {
      if (video.readyState < 2) {
        void triggerAutomaticFailover(currentId, 'Mirror timed out');
      }
    }, STARTUP_TIMEOUT_MS);

    const onLoadedMetadata = () => {
      clearStartupTimer();
      setDuration(video.duration || 0);
      if (
        pendingResumeRef.current > 1 &&
        video.duration &&
        pendingResumeRef.current < video.duration - 2
      ) {
        video.currentTime = pendingResumeRef.current;
      }
      pendingResumeRef.current = 0;
      video.playbackRate = playbackRate;
      if (shouldResumePlayRef.current) {
        video.play().catch(() => {
          setIsPlaying(false);
        });
      }
    };

    const onCanPlay = () => {
      clearStartupTimer();
      setIsBuffering(false);
      // Clear failover banner shortly after healthy playback starts
      window.setTimeout(() => {
        setFailoverNotice(null);
      }, 2800);
    };

    video.addEventListener('loadedmetadata', onLoadedMetadata);
    video.addEventListener('canplay', onCanPlay);

    if (isHls && Hls.isSupported()) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: false,
        manifestLoadingTimeOut: 8000,
        fragLoadingTimeOut: 10000,
      });
      hlsRef.current = hls;
      hls.loadSource(activeSource.url);
      hls.attachMedia(video);

      hls.on(Hls.Events.MANIFEST_PARSED, (_evt, data) => {
        const levels: HlsQualityLevel[] = data.levels
          .map((lvl, idx) => ({
            index: idx,
            label: lvl.height
              ? `${lvl.height}p`
              : `${Math.round((lvl.bitrate || 0) / 1000)} kbps`,
          }))
          .sort((a, b) => parseInt(b.label, 10) - parseInt(a.label, 10));
        setHlsLevels(levels);
      });

      hls.on(Hls.Events.ERROR, (_evt, data) => {
        if (data.fatal) {
          if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
            hls.recoverMediaError();
            return;
          }
          void triggerAutomaticFailover(currentId, 'HLS mirror unreachable');
        }
      });
    } else if (isHls && video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = activeSource.url;
      video.load();
    } else {
      video.src = activeSource.url;
      video.load();
    }

    return () => {
      clearStartupTimer();
      video.removeEventListener('loadedmetadata', onLoadedMetadata);
      video.removeEventListener('canplay', onCanPlay);
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSource?.id, activeSource?.url]);

  // Sync HTML5 textTrack modes whenever activeSubtitleId or subtitles change
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const syncTracks = () => {
      const tracks = video.textTracks;
      for (let i = 0; i < tracks.length; i++) {
        const track = tracks[i];
        const matchingSub = subtitles[i];
        if (matchingSub && matchingSub.id === activeSubtitleId) {
          track.mode = 'showing';
        } else {
          track.mode = 'hidden';
        }
      }
    };

    syncTracks();
    const timer = window.setTimeout(syncTracks, 250);
    return () => window.clearTimeout(timer);
  }, [activeSubtitleId, subtitles]);

  // Save progress periodically while playing
  useEffect(() => {
    const interval = window.setInterval(() => {
      const video = videoRef.current;
      if (video && !video.paused && video.duration > 0) {
        persistProgress(video.currentTime, video.duration);
      }
    }, 2500);
    return () => window.clearInterval(interval);
  }, [persistProgress]);

  // Save progress on unmount
  useEffect(() => {
    return () => {
      const video = videoRef.current;
      if (video && video.duration > 0 && video.currentTime > 2) {
        persistProgress(video.currentTime, video.duration);
      }
    };
  }, [persistProgress]);

  // Fullscreen listener
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Auto-hide controls overlay
  const bumpControls = useCallback(() => {
    setControlsVisible(true);
    if (hideTimerRef.current) {
      window.clearTimeout(hideTimerRef.current);
    }
    hideTimerRef.current = window.setTimeout(() => {
      if (popover === 'none' && videoRef.current && !videoRef.current.paused) {
        setControlsVisible(false);
      }
    }, 3000);
  }, [popover]);

  useEffect(() => {
    if (!isPlaying || popover !== 'none') {
      setControlsVisible(true);
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    } else {
      bumpControls();
    }
  }, [isPlaying, popover, bumpControls]);

  const togglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video.play().catch(() => {});
    } else {
      video.pause();
      persistProgress(video.currentTime, video.duration);
    }
  }, [persistProgress]);

  const seekBy = useCallback(
    (delta: number) => {
      const video = videoRef.current;
      if (!video || !Number.isFinite(video.duration)) return;
      const target = Math.max(0, Math.min(video.duration, video.currentTime + delta));
      video.currentTime = target;
      setCurrentTime(target);
      bumpControls();
    },
    [bumpControls]
  );

  const toggleMute = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    const nextMuted = !video.muted;
    video.muted = nextMuted;
    setMuted(nextMuted);
  }, []);

  const toggleFullscreen = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      el.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }

      if (e.key === 'Escape') {
        if (popover !== 'none') {
          setPopover('none');
        } else {
          onClose();
        }
      } else if (e.key === ' ' || e.key.toLowerCase() === 'k') {
        e.preventDefault();
        togglePlay();
      } else if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'j') {
        e.preventDefault();
        seekBy(-10);
      } else if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'l') {
        e.preventDefault();
        seekBy(10);
      } else if (e.key.toLowerCase() === 'm') {
        toggleMute();
      } else if (e.key.toLowerCase() === 'f') {
        toggleFullscreen();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, popover, seekBy, toggleFullscreen, toggleMute, togglePlay]);

  const handleSwitchSource = (sourceId: string) => {
    const video = videoRef.current;
    if (video && Number.isFinite(video.currentTime)) {
      pendingResumeRef.current = video.currentTime;
      shouldResumePlayRef.current = !video.paused;
    }
    // Allow user to explicitly retry a previously failed mirror
    failedIdsRef.current.delete(sourceId);
    setFailedSourceIds(Array.from(failedIdsRef.current));
    setFailoverNotice(null);
    setActiveSourceId(sourceId);
    setPopover('none');
  };

  const handleRetryAllMirrors = () => {
    failedIdsRef.current.clear();
    setFailedSourceIds([]);
    archiveSearchedRef.current = false;
    setErrorMessage(null);
    setFailoverNotice('Retrying mirrors from primary source…');
    if (sources[0]) {
      setActiveSourceId('');
      window.setTimeout(() => setActiveSourceId(sources[0].id), 30);
    }
  };

  const handleManualArchiveSearch = async () => {
    setSearchingMirrors(true);
    setErrorMessage(null);
    try {
      const discovered = await discoverPublicDomainMirrorsForTitle(session.title);
      if (discovered.sources.length > 0) {
        const existingUrls = new Set(sources.map((s) => s.url));
        const fresh = discovered.sources.filter((m) => !existingUrls.has(m.url));
        const target = fresh[0] ?? discovered.sources[0];
        if (fresh.length > 0) {
          setSources((prev) => [...prev, ...fresh]);
        }
        failedIdsRef.current.delete(target.id);
        setFailedSourceIds(Array.from(failedIdsRef.current));
        setFailoverNotice(`Loaded Internet Archive mirror: ${target.label}`);
        setActiveSourceId(target.id);
      } else {
        setErrorMessage(
          `No matching public-domain MP4 found on Internet Archive for "${session.title}". Paste your own legal MP4/HLS link or open a local file.`
        );
      }
    } finally {
      setSearchingMirrors(false);
    }
  };

  const handleSelectHlsLevel = (levelIdx: number) => {
    if (hlsRef.current) {
      hlsRef.current.currentLevel = levelIdx;
    }
    setActiveHlsLevel(levelIdx);
    setPopover('none');
  };

  const handleRateChange = (rate: number) => {
    if (videoRef.current) {
      videoRef.current.playbackRate = rate;
    }
    setPlaybackRate(rate);
    setPopover('none');
  };

  const handleSeekPointer = (clientX: number) => {
    const bar = seekBarRef.current;
    const video = videoRef.current;
    if (!bar || !video || !duration) return;
    const rect = bar.getBoundingClientRect();
    const pct = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const target = pct * duration;
    video.currentTime = target;
    setCurrentTime(target);
  };

  const handleSeekHover = (clientX: number) => {
    const bar = seekBarRef.current;
    if (!bar || !duration) return;
    const rect = bar.getBoundingClientRect();
    const pct = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    setHoverPercent(pct * 100);
    setHoverTime(pct * duration);
  };

  const handleSubtitleFileUpload = async (file: File) => {
    try {
      setSubtitleError(null);
      const text = await file.text();
      const blobUrl = createSubtitleBlobUrl(text, file.name);
      createdBlobUrlsRef.current.push(blobUrl);
      const id = `sub-file-${Date.now()}`;
      const label = file.name.replace(/\.[^.]+$/, '');
      setSubtitles((prev) => [...prev, { id, label, language: 'en', resolvedUrl: blobUrl }]);
      setActiveSubtitleId(id);
    } catch {
      setSubtitleError('Unable to read subtitle file. Use a valid .vtt or .srt file.');
    }
  };

  const handleSubtitleUrlAdd = async () => {
    const trimmed = subtitleUrlInput.trim();
    if (!isValidStreamUrl(trimmed)) {
      setSubtitleError('Enter a valid https:// URL to a .vtt or .srt file.');
      return;
    }
    try {
      setSubtitleError(null);
      const blobUrl = await fetchSubtitleToBlobUrl(trimmed);
      createdBlobUrlsRef.current.push(blobUrl);
      const id = `sub-url-${Date.now()}`;
      setSubtitles((prev) => [
        ...prev,
        { id, label: 'Remote Captions', language: 'en', resolvedUrl: blobUrl },
      ]);
      setActiveSubtitleId(id);
      setSubtitleUrlInput('');
    } catch {
      setSubtitleError('Failed to fetch subtitle URL (check CORS or link).');
    }
  };

  const updateSubStyle = (patch: Partial<SubtitleStyle>) => {
    const next = { ...subtitleStyle, ...patch };
    setSubtitleStyle(next);
    saveSubtitleStyle(next);
  };

  const handleQuickAddStream = () => {
    const trimmed = quickUrl.trim();
    if (!isValidStreamUrl(trimmed)) {
      setQuickUrlError('Enter a valid http(s):// MP4 or HLS (.m3u8) URL.');
      return;
    }
    setQuickUrlError(null);
    const fmt = detectStreamFormat(trimmed);
    const newSource: VideoSource = {
      id: `custom-inline-${Date.now()}`,
      label: fmt === 'hls' ? 'Custom HLS' : 'Custom Direct Stream',
      quality: fmt === 'hls' ? 'HLS' : 'Custom',
      url: trimmed,
      format: fmt,
      license: 'User-Provided URL',
    };
    setSources((prev) => [newSource, ...prev]);
    handleSwitchSource(newSource.id);
    setQuickUrl('');
  };

  const handleLocalVideoPick = (file: File) => {
    const blobUrl = URL.createObjectURL(file);
    createdBlobUrlsRef.current.push(blobUrl);
    const newSource: VideoSource = {
      id: `local-pick-${Date.now()}`,
      label: file.name.slice(0, 26),
      quality: 'Local',
      url: blobUrl,
      format: 'blob',
      license: 'Local Device File',
    };
    setSources((prev) => [newSource, ...prev]);
    handleSwitchSource(newSource.id);
  };

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const bufferedPct = duration > 0 ? Math.min(100, (bufferedEnd / duration) * 100) : 0;
  const subStyleClasses = `kv-sub-${subtitleStyle.fontSize} kv-sub-bg-${subtitleStyle.background} kv-sub-color-${subtitleStyle.color}`;
  const activeMirrorIdx = Math.max(1, sources.findIndex((s) => s.id === activeSource?.id) + 1);

  const requiresNoCors =
    Boolean(activeSource?.url) &&
    /(^https?:\/\/[^/]*apple\.com\/)|(\.m4v(\?|$))/i.test(activeSource?.url ?? '');

  return (
    <div
      ref={containerRef}
      onMouseMove={bumpControls}
      onTouchStart={bumpControls}
      className={`fixed inset-0 z-50 bg-black flex flex-col justify-center items-center select-none ${subStyleClasses}`}
      role="dialog"
      aria-modal="true"
      aria-label={`Playing ${session.title}`}
    >
      {/* HTML5 Video Element */}
      <video
        ref={videoRef}
        crossOrigin={requiresNoCors ? undefined : 'anonymous'}
        playsInline
        onClick={() => {
          if (popover !== 'none') {
            setPopover('none');
          } else {
            togglePlay();
          }
        }}
        onPlay={() => {
          setIsPlaying(true);
          setIsBuffering(false);
        }}
        onPause={() => setIsPlaying(false)}
        onWaiting={() => setIsBuffering(true)}
        onTimeUpdate={(e) => {
          const v = e.currentTarget;
          setCurrentTime(v.currentTime);
          if (v.buffered.length > 0) {
            setBufferedEnd(v.buffered.end(v.buffered.length - 1));
          }
        }}
        onDurationChange={(e) => setDuration(e.currentTarget.duration || 0)}
        onError={() => {
          if (activeSource) {
            void triggerAutomaticFailover(activeSource.id, 'Mirror failed to load');
          }
        }}
        className="w-full h-full object-contain bg-black cursor-pointer"
      >
        {subtitles.map((sub) => (
          <track
            key={sub.id}
            kind="subtitles"
            label={sub.label}
            srcLang={sub.language}
            src={sub.resolvedUrl}
            default={sub.id === activeSubtitleId}
          />
        ))}
      </video>

      {/* Live Automatic Failover Notice Banner */}
      {failoverNotice && !errorMessage && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 z-30 inline-flex items-center gap-2.5 px-4 py-2 rounded-xl bg-[#13161F]/92 backdrop-blur-xl border border-white/15 text-xs font-medium text-zinc-100 shadow-xl max-w-[calc(100vw-2rem)]">
          <RefreshCw className="w-3.5 h-3.5 text-rose-400 animate-spin shrink-0" />
          <span className="truncate">{failoverNotice}</span>
        </div>
      )}

      {/* Buffering Indicator */}
      {(isBuffering || searchingMirrors) && !errorMessage && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="w-12 h-12 rounded-full border-2 border-white/20 border-t-rose-500 animate-spin" />
        </div>
      )}

      {/* Playback Error Overlay (shown only after all failover mirrors have been exhausted) */}
      {errorMessage && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/82 backdrop-blur-md p-6">
          <div className="max-w-md w-full bg-[#13161F] border border-white/10 rounded-2xl p-6 text-left">
            <div className="flex items-start gap-3 mb-4">
              <AlertCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
              <div>
                <h3 className="font-display text-lg font-semibold text-white">
                  All Mirrors Exhausted
                </h3>
                <p className="text-sm text-zinc-400 mt-1 leading-relaxed">{errorMessage}</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 mt-5">
              <button
                type="button"
                onClick={handleRetryAllMirrors}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium bg-rose-600 hover:bg-rose-500 text-white rounded-lg transition-colors whitespace-nowrap"
              >
                <RefreshCw className="w-4 h-4" />
                Retry Mirrors
              </button>
              <button
                type="button"
                disabled={searchingMirrors}
                onClick={handleManualArchiveSearch}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium bg-white/10 hover:bg-white/15 text-white rounded-lg transition-colors whitespace-nowrap"
              >
                <Search className="w-4 h-4" />
                {searchingMirrors ? 'Searching…' : 'Check Archive.org'}
              </button>
              <label className="px-4 py-2 text-sm font-medium bg-white/10 hover:bg-white/15 text-white rounded-lg cursor-pointer transition-colors whitespace-nowrap">
                Local Video
                <input
                  type="file"
                  accept="video/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleLocalVideoPick(f);
                  }}
                />
              </label>
              <button
                type="button"
                onClick={onClose}
                className="px-3 py-2 text-sm font-medium text-zinc-400 hover:text-white transition-colors whitespace-nowrap"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Top Gradient Header Bar */}
      <div
        className={`absolute top-0 inset-x-0 z-20 px-4 sm:px-6 pt-4 pb-12 bg-gradient-to-b from-black/85 via-black/45 to-transparent transition-opacity duration-200 ${
          controlsVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        <div className="flex items-start justify-between gap-4 max-w-7xl mx-auto">
          <div className="min-w-0">
            <h2 className="font-display text-lg sm:text-xl font-semibold text-white truncate">
              {session.title}
            </h2>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-zinc-300/85 mt-0.5">
              {session.subtitle && <span className="truncate">{session.subtitle}</span>}
              {session.subtitle && activeSource && <span aria-hidden="true">·</span>}
              {activeSource && (
                <span className="font-mono text-zinc-400 truncate">
                  Mirror {activeMirrorIdx}/{sources.length} · {activeSource.label}
                  {activeSource.license ? ` · ${activeSource.license}` : ''}
                </span>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              if (videoRef.current && videoRef.current.duration > 0) {
                persistProgress(videoRef.current.currentTime, videoRef.current.duration);
              }
              onClose();
            }}
            aria-label="Close video player"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Bottom Controls Overlay */}
      <div
        className={`absolute bottom-0 inset-x-0 z-20 px-4 sm:px-6 pb-5 pt-16 bg-gradient-to-t from-black/90 via-black/55 to-transparent transition-opacity duration-200 ${
          controlsVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        <div className="max-w-7xl mx-auto">
          {/* Interactive Seek Bar with Preview Tooltip */}
          <div
            ref={seekBarRef}
            onMouseMove={(e) => handleSeekHover(e.clientX)}
            onMouseLeave={() => setHoverTime(null)}
            onClick={(e) => handleSeekPointer(e.clientX)}
            className="relative group py-3 cursor-pointer"
            role="slider"
            aria-label="Seek timeline"
            aria-valuemin={0}
            aria-valuemax={Math.floor(duration)}
            aria-valuenow={Math.floor(currentTime)}
            tabIndex={0}
          >
            {hoverTime !== null && (
              <div
                className="absolute -top-7 -translate-x-1/2 px-2 py-0.5 rounded bg-[#13161F]/95 border border-white/15 font-mono text-[11px] tabular-nums text-white pointer-events-none"
                style={{ left: `${Math.max(4, Math.min(96, hoverPercent))}%` }}
              >
                {formatPlaybackTime(hoverTime)}
              </div>
            )}

            <div className="relative h-1.5 group-hover:h-2 transition-all rounded-full bg-white/20 overflow-hidden">
              <div
                className="absolute inset-y-0 left-0 bg-white/30"
                style={{ width: `${bufferedPct}%` }}
              />
              <div
                className="absolute inset-y-0 left-0 bg-rose-600"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            <div
              className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-white shadow-md scale-0 group-hover:scale-100 transition-transform pointer-events-none"
              style={{ left: `${progressPct}%` }}
            />
          </div>

          {/* Controls Row */}
          <div className="flex items-center justify-between gap-2 sm:gap-4 mt-1">
            {/* Left Transport Controls */}
            <div className="flex items-center gap-1 sm:gap-2">
              <button
                type="button"
                onClick={togglePlay}
                aria-label={isPlaying ? 'Pause' : 'Play'}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg hover:bg-white/10 text-white transition-colors"
              >
                {isPlaying ? (
                  <Pause className="w-5 h-5 fill-current" />
                ) : (
                  <Play className="w-5 h-5 fill-current" />
                )}
              </button>

              <button
                type="button"
                onClick={() => seekBy(-10)}
                aria-label="Rewind 10 seconds"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg hover:bg-white/10 text-zinc-200 hover:text-white transition-colors"
                title="Back 10s"
              >
                <RotateCcw className="w-4 h-4" />
                <span className="font-mono text-[10px] ml-0.5 tabular-nums">10</span>
              </button>

              <button
                type="button"
                onClick={() => seekBy(10)}
                aria-label="Forward 10 seconds"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg hover:bg-white/10 text-zinc-200 hover:text-white transition-colors"
                title="Forward 10s"
              >
                <RotateCw className="w-4 h-4" />
                <span className="font-mono text-[10px] ml-0.5 tabular-nums">10</span>
              </button>

              {/* Volume */}
              <div className="hidden sm:flex items-center gap-1.5 ml-1">
                <button
                  type="button"
                  onClick={toggleMute}
                  aria-label={muted ? 'Unmute' : 'Mute'}
                  className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg hover:bg-white/10 text-zinc-200 hover:text-white transition-colors"
                >
                  {muted || volume === 0 ? (
                    <VolumeX className="w-5 h-5" />
                  ) : (
                    <Volume2 className="w-5 h-5" />
                  )}
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={muted ? 0 : volume}
                  aria-label="Volume"
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setVolume(val);
                    if (videoRef.current) {
                      videoRef.current.volume = val;
                      videoRef.current.muted = val === 0;
                    }
                    setMuted(val === 0);
                  }}
                  className="w-20 accent-rose-600 cursor-pointer"
                />
              </div>

              {/* Timestamp */}
              <div className="ml-1 sm:ml-2 font-mono text-xs tabular-nums text-zinc-300 whitespace-nowrap">
                <span>{formatPlaybackTime(currentTime)}</span>
                <span className="text-zinc-500 mx-1">/</span>
                <span className="text-zinc-400">{formatPlaybackTime(duration)}</span>
              </div>
            </div>

            {/* Right Utility Controls */}
            <div className="relative flex items-center gap-1">
              <button
                type="button"
                onClick={() => setPopover((p) => (p === 'subtitles' ? 'none' : 'subtitles'))}
                aria-label="Subtitles and caption settings"
                className={`min-w-[44px] min-h-[44px] px-2.5 flex items-center justify-center gap-1.5 rounded-lg transition-colors whitespace-nowrap ${
                  activeSubtitleId !== 'off' || popover === 'subtitles'
                    ? 'bg-white/15 text-rose-400'
                    : 'hover:bg-white/10 text-zinc-200'
                }`}
              >
                <Subtitles className="w-5 h-5" />
                <span className="hidden md:inline text-xs font-medium">Captions</span>
              </button>

              <button
                type="button"
                onClick={() => setPopover((p) => (p === 'speed' ? 'none' : 'speed'))}
                aria-label="Playback speed"
                className={`min-w-[44px] min-h-[44px] px-2.5 flex items-center justify-center gap-1 rounded-lg transition-colors whitespace-nowrap ${
                  popover === 'speed' ? 'bg-white/15 text-white' : 'hover:bg-white/10 text-zinc-200'
                }`}
              >
                <Gauge className="w-4 h-4" />
                <span className="font-mono text-xs tabular-nums">{playbackRate}x</span>
              </button>

              <button
                type="button"
                onClick={() => setPopover((p) => (p === 'quality' ? 'none' : 'quality'))}
                aria-label="Video mirrors and quality"
                className={`min-w-[44px] min-h-[44px] px-2.5 flex items-center justify-center gap-1.5 rounded-lg transition-colors whitespace-nowrap ${
                  popover === 'quality'
                    ? 'bg-white/15 text-white'
                    : 'hover:bg-white/10 text-zinc-200'
                }`}
              >
                <Layers className="w-4 h-4" />
                <span className="hidden sm:inline text-xs font-medium">
                  {activeHlsLevel >= 0
                    ? hlsLevels.find((l) => l.index === activeHlsLevel)?.label || 'HLS'
                    : `${activeSource?.quality || 'Source'} (${activeMirrorIdx}/${sources.length})`}
                </span>
              </button>

              <button
                type="button"
                onClick={toggleFullscreen}
                aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg hover:bg-white/10 text-zinc-200 hover:text-white transition-colors"
              >
                {isFullscreen ? (
                  <Minimize className="w-5 h-5" />
                ) : (
                  <Maximize className="w-5 h-5" />
                )}
              </button>

              {/* POPOVER: Playback Speed */}
              {popover === 'speed' && (
                <div className="absolute right-0 bottom-14 w-44 rounded-xl bg-[#13161F]/95 backdrop-blur-xl border border-white/10 p-2 shadow-2xl z-30">
                  <p className="px-2.5 py-1.5 text-xs font-medium text-zinc-400">
                    Playback Speed
                  </p>
                  {PLAYBACK_RATES.map((rate) => (
                    <button
                      key={rate}
                      type="button"
                      onClick={() => handleRateChange(rate)}
                      className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-sm font-mono tabular-nums transition-colors ${
                        playbackRate === rate
                          ? 'bg-rose-600/20 text-rose-400'
                          : 'text-zinc-200 hover:bg-white/10'
                      }`}
                    >
                      <span>{rate === 1 ? '1x (Normal)' : `${rate}x`}</span>
                      {playbackRate === rate && <Check className="w-4 h-4" />}
                    </button>
                  ))}
                </div>
              )}

              {/* POPOVER: Source Mirrors & Quality Selector */}
              {popover === 'quality' && (
                <div className="absolute right-0 bottom-14 w-80 max-w-[calc(100vw-2rem)] rounded-xl bg-[#13161F]/95 backdrop-blur-xl border border-white/10 p-3 shadow-2xl z-30 max-h-[72vh] overflow-y-auto">
                  <div className="flex items-center justify-between px-2 py-1">
                    <p className="text-xs font-medium text-zinc-400">
                      Auto-Failover Mirrors ({sources.length})
                    </p>
                    <span className="font-mono text-[10px] text-zinc-500">Auto-switch on error</span>
                  </div>
                  <div className="space-y-1 mt-1">
                    {sources.map((src, idx) => {
                      const isFailed = failedSourceIds.includes(src.id);
                      const isCurrent = activeSource?.id === src.id;
                      return (
                        <button
                          key={src.id}
                          type="button"
                          onClick={() => handleSwitchSource(src.id)}
                          className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-left transition-colors ${
                            isCurrent
                              ? 'bg-rose-600/20 text-white'
                              : isFailed
                              ? 'text-zinc-500 hover:bg-white/5 hover:text-zinc-300'
                              : 'text-zinc-300 hover:bg-white/10'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-medium truncate">
                              {idx + 1}. {src.label}
                            </p>
                            <p className="text-[11px] text-zinc-400 truncate">
                              {isFailed
                                ? 'Skipped automatically (click to retry)'
                                : src.license || src.format.toUpperCase()}
                            </p>
                          </div>
                          {isCurrent && <Check className="w-4 h-4 text-rose-400 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>

                  {hlsLevels.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-white/10">
                      <p className="px-2 py-1 text-xs font-medium text-zinc-400">
                        HLS Adaptive Resolution
                      </p>
                      <div className="grid grid-cols-3 gap-1.5 mt-1">
                        <button
                          type="button"
                          onClick={() => handleSelectHlsLevel(-1)}
                          className={`px-2.5 py-1.5 rounded-lg text-xs font-mono transition-colors ${
                            activeHlsLevel === -1
                              ? 'bg-rose-600 text-white'
                              : 'bg-white/5 text-zinc-300 hover:bg-white/10'
                          }`}
                        >
                          Auto
                        </button>
                        {hlsLevels.map((lvl) => (
                          <button
                            key={lvl.index}
                            type="button"
                            onClick={() => handleSelectHlsLevel(lvl.index)}
                            className={`px-2.5 py-1.5 rounded-lg text-xs font-mono transition-colors ${
                              activeHlsLevel === lvl.index
                                ? 'bg-rose-600 text-white'
                                : 'bg-white/5 text-zinc-300 hover:bg-white/10'
                            }`}
                          >
                            {lvl.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Add Custom Stream URL or Local Video inside player */}
                  <div className="mt-3 pt-3 border-t border-white/10 space-y-2">
                    <p className="px-1 text-xs font-medium text-zinc-400">
                      Load Direct URL (.mp4 / .m3u8) or Local File
                    </p>
                    <div className="flex gap-1.5">
                      <input
                        type="url"
                        value={quickUrl}
                        onChange={(e) => setQuickUrl(e.target.value)}
                        placeholder="https://…/video.mp4 or .m3u8"
                        className="flex-1 min-w-0 bg-black/50 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-rose-500"
                      />
                      <button
                        type="button"
                        onClick={handleQuickAddStream}
                        className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white text-xs font-medium rounded-lg transition-colors whitespace-nowrap"
                      >
                        Load
                      </button>
                    </div>
                    {quickUrlError && (
                      <p className="text-[11px] text-rose-400 px-1">{quickUrlError}</p>
                    )}
                    <label className="w-full flex items-center justify-center gap-2 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-xs font-medium text-zinc-200 cursor-pointer transition-colors">
                      <FileUp className="w-3.5 h-3.5" />
                      Choose Local Video File
                      <input
                        type="file"
                        accept="video/*"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) handleLocalVideoPick(f);
                        }}
                      />
                    </label>
                  </div>
                </div>
              )}

              {/* POPOVER: Subtitles & Styling */}
              {popover === 'subtitles' && (
                <div className="absolute right-0 bottom-14 w-80 max-w-[calc(100vw-2rem)] rounded-xl bg-[#13161F]/95 backdrop-blur-xl border border-white/10 p-3 shadow-2xl z-30 max-h-[72vh] overflow-y-auto">
                  <p className="px-1.5 py-1 text-xs font-medium text-zinc-400">
                    Subtitle Track
                  </p>
                  <div className="space-y-1 mt-1">
                    <button
                      type="button"
                      onClick={() => setActiveSubtitleId('off')}
                      className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-sm transition-colors ${
                        activeSubtitleId === 'off'
                          ? 'bg-rose-600/20 text-rose-400'
                          : 'text-zinc-200 hover:bg-white/10'
                      }`}
                    >
                      <span>Off</span>
                      {activeSubtitleId === 'off' && <Check className="w-4 h-4" />}
                    </button>
                    {subtitles.map((sub) => (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => setActiveSubtitleId(sub.id)}
                        className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-sm transition-colors ${
                          activeSubtitleId === sub.id
                            ? 'bg-rose-600/20 text-rose-400'
                            : 'text-zinc-200 hover:bg-white/10'
                        }`}
                      >
                        <span className="truncate">{sub.label}</span>
                        {activeSubtitleId === sub.id && <Check className="w-4 h-4 shrink-0" />}
                      </button>
                    ))}
                  </div>

                  {/* Load .vtt or .srt file / URL */}
                  <div className="mt-3 pt-3 border-t border-white/10 space-y-2">
                    <p className="px-1 text-xs font-medium text-zinc-400">
                      Load Captions (.vtt / .srt)
                    </p>
                    <label className="w-full flex items-center justify-center gap-2 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-xs font-medium text-zinc-200 cursor-pointer transition-colors">
                      <FileUp className="w-3.5 h-3.5" />
                      Upload .vtt or .srt File
                      <input
                        type="file"
                        accept=".vtt,.srt,text/vtt"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) handleSubtitleFileUpload(f);
                        }}
                      />
                    </label>
                    <div className="flex gap-1.5">
                      <input
                        type="url"
                        value={subtitleUrlInput}
                        onChange={(e) => setSubtitleUrlInput(e.target.value)}
                        placeholder="https://…/captions.vtt or .srt"
                        className="flex-1 min-w-0 bg-black/50 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-rose-500"
                      />
                      <button
                        type="button"
                        onClick={handleSubtitleUrlAdd}
                        className="px-2.5 py-1.5 bg-white/10 hover:bg-white/20 text-white text-xs font-medium rounded-lg transition-colors flex items-center gap-1 whitespace-nowrap"
                      >
                        <LinkIcon className="w-3 h-3" />
                        Add
                      </button>
                    </div>
                    {subtitleError && (
                      <p className="text-[11px] text-rose-400 px-1">{subtitleError}</p>
                    )}
                  </div>

                  {/* Appearance Controls */}
                  <div className="mt-3 pt-3 border-t border-white/10 space-y-2.5">
                    <div>
                      <p className="px-1 text-xs font-medium text-zinc-400 mb-1.5">
                        Font Size
                      </p>
                      <div className="grid grid-cols-4 gap-1">
                        {(['sm', 'md', 'lg', 'xl'] as const).map((sz) => (
                          <button
                            key={sz}
                            type="button"
                            onClick={() => updateSubStyle({ fontSize: sz })}
                            className={`py-1.5 rounded-lg text-xs font-medium transition-colors ${
                              subtitleStyle.fontSize === sz
                                ? 'bg-rose-600 text-white'
                                : 'bg-white/5 text-zinc-300 hover:bg-white/10'
                            }`}
                          >
                            {sz.toUpperCase()}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <p className="px-1 text-xs font-medium text-zinc-400 mb-1.5">
                        Background
                      </p>
                      <div className="grid grid-cols-3 gap-1">
                        {(
                          [
                            ['none', 'None'],
                            ['semi', 'Translucent'],
                            ['solid', 'Solid'],
                          ] as const
                        ).map(([val, label]) => (
                          <button
                            key={val}
                            type="button"
                            onClick={() => updateSubStyle({ background: val })}
                            className={`py-1.5 rounded-lg text-xs font-medium transition-colors ${
                              subtitleStyle.background === val
                                ? 'bg-rose-600 text-white'
                                : 'bg-white/5 text-zinc-300 hover:bg-white/10'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <p className="px-1 text-xs font-medium text-zinc-400 mb-1.5">
                        Caption Text Color
                      </p>
                      <div className="grid grid-cols-3 gap-1">
                        {(
                          [
                            ['white', 'White'],
                            ['amber', 'Amber'],
                            ['cyan', 'Ice'],
                          ] as const
                        ).map(([val, label]) => (
                          <button
                            key={val}
                            type="button"
                            onClick={() => updateSubStyle({ color: val })}
                            className={`py-1.5 rounded-lg text-xs font-medium transition-colors ${
                              subtitleStyle.color === val
                                ? 'bg-rose-600 text-white'
                                : 'bg-white/5 text-zinc-300 hover:bg-white/10'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

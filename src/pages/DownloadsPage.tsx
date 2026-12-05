import { useEffect, useRef, useState } from 'react';
import {
  Download,
  FilePlus2,
  HardDrive,
  Play,
  Trash2,
  X,
} from 'lucide-react';
import { PUBLIC_DOMAIN_LIBRARY } from '../data/demoCatalog';
import { getOfflineStorageStats, saveLocalFileToOffline } from '../services/storage';
import type {
  DownloadProgress,
  MediaDetail,
  OfflineDownload,
  VideoSource,
} from '../types/media';
import { formatBytes } from '../utils/subtitles';
import { MediaArtwork } from '../components/MediaArtwork';

interface DownloadsPageProps {
  downloads: OfflineDownload[];
  activeDownloads: Record<string, DownloadProgress>;
  onPlayOffline: (download: OfflineDownload) => void;
  onStartDownload: (detail: MediaDetail, sources: VideoSource[]) => void;
  onCancelDownload: (id: string) => void;
  onDeleteDownload: (id: string) => void;
  onClearAllDownloads: () => void;
  onDownloadsMutated: () => void;
}

export function DownloadsPage({
  downloads,
  activeDownloads,
  onPlayOffline,
  onStartDownload,
  onCancelDownload,
  onDeleteDownload,
  onClearAllDownloads,
  onDownloadsMutated,
}: DownloadsPageProps) {
  const [stats, setStats] = useState({
    offlineBytes: 0,
    usedBytes: 0,
    quotaBytes: 1024 * 1024 * 1024,
    count: 0,
  });
  const [importing, setImporting] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const localInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    getOfflineStorageStats().then(setStats).catch(() => {});
  }, [downloads]);

  const activeList = Object.values(activeDownloads);
  const usedPct =
    stats.quotaBytes > 0
      ? Math.min(100, Math.max(stats.offlineBytes > 0 ? 1 : 0, (stats.offlineBytes / stats.quotaBytes) * 100))
      : 0;

  const handleImportLocalVideo = async (file: File) => {
    setImporting(true);
    try {
      await saveLocalFileToOffline(file);
      onDownloadsMutated();
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 pt-6 md:pt-24 pb-24 md:pb-16">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-white/[0.08]">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Offline Library
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            Store authorized public-domain MP4s or local video files in IndexedDB for offline playback.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={importing}
            onClick={() => localInputRef.current?.click()}
            className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-xs font-semibold text-white transition-colors whitespace-nowrap"
          >
            <FilePlus2 className="w-4 h-4" aria-hidden="true" />
            {importing ? 'Saving File…' : 'Save Local Video Offline'}
          </button>
          <input
            ref={localInputRef}
            type="file"
            accept="video/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleImportLocalVideo(f);
              e.target.value = '';
            }}
          />

          {downloads.length > 0 && !confirmClear && (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="min-h-[40px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.08] text-xs font-medium text-zinc-300 hover:text-white transition-colors whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              Clear Storage
            </button>
          )}
          {confirmClear && (
            <div className="inline-flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onClearAllDownloads();
                  setConfirmClear(false);
                }}
                className="min-h-[40px] px-3.5 py-2 rounded-xl bg-rose-600 text-xs font-semibold text-white"
              >
                Confirm Delete All
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="min-h-[40px] px-3 py-2 text-xs text-zinc-400 hover:text-white"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Storage Manager Summary */}
      <section className="mt-6 p-5 rounded-2xl bg-[#13161F] border border-white/[0.08]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2.5">
            <HardDrive className="w-4 h-4 text-rose-400 shrink-0" aria-hidden="true" />
            <span className="text-sm font-semibold text-white">Offline Storage Manager</span>
          </div>
          <div className="font-mono text-xs tabular-nums text-zinc-300">
            <span>{formatBytes(stats.offlineBytes)} stored</span>
            <span className="text-zinc-500 mx-2">·</span>
            <span className="text-zinc-400">
              {downloads.length} {downloads.length === 1 ? 'video' : 'videos'} · Quota{' '}
              {formatBytes(stats.quotaBytes)}
            </span>
          </div>
        </div>
        <div className="h-2 rounded-full bg-white/10 overflow-hidden">
          <div
            className="h-full bg-rose-600 rounded-full transition-all duration-300"
            style={{ width: `${usedPct}%` }}
          />
        </div>
      </section>

      {/* Active Downloads Progress List */}
      {activeList.length > 0 && (
        <section className="mt-8 space-y-3">
          <h2 className="font-display text-lg font-semibold text-white">
            Active Downloads
          </h2>
          {activeList.map((dl) => (
            <div
              key={dl.id}
              className="p-4 rounded-2xl bg-[#13161F] border border-white/[0.08] flex flex-col sm:flex-row sm:items-center gap-4"
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-white truncate">{dl.title}</p>
                    {dl.activeMirrorLabel && (
                      <p className="text-[11px] text-zinc-400 truncate mt-0.5">
                        {dl.status === 'switching'
                          ? `Failover: switching to ${dl.activeMirrorLabel}`
                          : `${dl.activeMirrorLabel} · Mirror ${dl.attemptIndex ?? 1}/${dl.totalMirrors ?? 1}`}
                      </p>
                    )}
                  </div>
                  <span className="font-mono text-xs tabular-nums text-rose-400 shrink-0">
                    {dl.status === 'error'
                      ? 'Failed'
                      : dl.status === 'switching'
                      ? 'Switching…'
                      : `${dl.percent}% · ${formatBytes(dl.loadedBytes)}`}
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-200 ${
                      dl.status === 'error' ? 'bg-amber-500' : 'bg-rose-500'
                    }`}
                    style={{ width: `${dl.percent}%` }}
                  />
                </div>
                {dl.errorMessage && (
                  <p className="text-xs text-amber-300 mt-1.5">{dl.errorMessage}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => onCancelDownload(dl.id)}
                aria-label={`Cancel download for ${dl.title}`}
                className="min-w-[38px] min-h-[38px] self-end sm:self-center flex items-center justify-center rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-zinc-300 hover:text-white transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ))}
        </section>
      )}

      {/* Saved Offline Videos */}
      <section className="mt-8">
        <h2 className="font-display text-lg font-semibold text-white mb-4">
          Saved on This Device
        </h2>

        {downloads.length === 0 ? (
          <div className="py-12 px-6 text-center rounded-2xl bg-[#13161F]/60 border border-white/[0.06]">
            <Download className="w-8 h-8 text-zinc-500 mx-auto mb-3" aria-hidden="true" />
            <p className="font-display text-base font-semibold text-white">
              No offline videos saved yet
            </p>
            <p className="text-sm text-zinc-400 mt-1 max-w-md mx-auto">
              Download any Creative Commons or Public Domain title below, or save a local MP4 from
              your device to watch anytime without a network connection.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {downloads.map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-4 p-3.5 rounded-2xl bg-[#13161F] border border-white/[0.08]"
              >
                <button
                  type="button"
                  onClick={() => onPlayOffline(item)}
                  className="relative w-32 sm:w-36 aspect-video rounded-xl overflow-hidden bg-[#0B0D12] shrink-0 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                >
                  <MediaArtwork
                    src={item.backdropPath || item.posterPath}
                    title={item.title}
                    mediaType={item.mediaType}
                    palette={item.palette}
                    aspect="backdrop"
                  />
                  <div className="absolute inset-0 bg-black/35 group-hover:bg-black/20 flex items-center justify-center transition-colors">
                    <span className="w-9 h-9 rounded-full bg-rose-600 text-white flex items-center justify-center shadow">
                      <Play className="w-4 h-4 fill-current ml-0.5" aria-hidden="true" />
                    </span>
                  </div>
                </button>

                <div className="flex-1 min-w-0">
                  <p className="font-display text-base font-semibold text-white truncate">
                    {item.title}
                  </p>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-zinc-400 mt-1">
                    <span className="font-mono tabular-nums text-zinc-300">
                      {formatBytes(item.sizeBytes)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{item.quality}</span>
                    {item.license && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{item.license}</span>
                      </>
                    )}
                  </div>
                  <div className="flex items-center gap-3 mt-3">
                    <button
                      type="button"
                      onClick={() => onPlayOffline(item)}
                      className="text-xs font-semibold text-rose-400 hover:text-rose-300 transition-colors"
                    >
                      Play Offline
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteDownload(item.id)}
                      className="text-xs font-medium text-zinc-400 hover:text-white transition-colors"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Public Domain & Creative Commons Ready-to-Download Catalog */}
      <section className="mt-12 pt-8 border-t border-white/[0.08]">
        <div className="mb-5">
          <h2 className="font-display text-lg font-semibold text-white">
            Available for Offline Download (Creative Commons &amp; Public Domain)
          </h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            Direct legal MP4 files from Blender Foundation Open Movies &amp; Internet Archive
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {PUBLIC_DOMAIN_LIBRARY.slice(0, 6).map((item) => {
            const mp4Mirrors = (item.sources ?? []).filter(
              (s) => s.downloadable !== false && s.format !== 'hls' && s.format !== 'blob'
            );
            const primaryMirror = mp4Mirrors[0];
            if (!primaryMirror) return null;
            const dlId = `${item.mediaType}:${item.id}`;
            const alreadySaved = downloads.find((d) => d.id === dlId);
            const active = activeDownloads[dlId];

            return (
              <div
                key={dlId}
                className="flex items-center justify-between gap-3.5 p-3.5 rounded-2xl bg-[#13161F] border border-white/[0.07]"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-14 aspect-[2/3] rounded-lg overflow-hidden bg-[#0B0D12] shrink-0">
                    <MediaArtwork
                      src={item.posterPath || item.backdropPath}
                      title={item.title}
                      mediaType={item.mediaType}
                      palette={item.palette}
                      aspect="poster"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white truncate">{item.title}</p>
                    <p className="text-xs text-zinc-400 truncate mt-0.5">
                      {primaryMirror.quality} MP4 · {mp4Mirrors.length}{' '}
                      {mp4Mirrors.length === 1 ? 'mirror' : 'mirrors'}
                    </p>
                  </div>
                </div>

                {alreadySaved ? (
                  <button
                    type="button"
                    onClick={() => onPlayOffline(alreadySaved)}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl bg-emerald-500/15 text-emerald-300 text-xs font-medium whitespace-nowrap shrink-0"
                  >
                    Play
                  </button>
                ) : active ? (
                  <span className="font-mono text-xs tabular-nums text-rose-400 shrink-0">
                    {active.percent}%
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => onStartDownload(item, mp4Mirrors)}
                    className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.08] hover:bg-white/[0.15] text-xs font-medium text-white transition-colors whitespace-nowrap shrink-0"
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    Save
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

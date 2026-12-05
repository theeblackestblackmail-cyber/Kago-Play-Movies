import { useEffect, useState } from 'react';
import { FileVideo, Link as LinkIcon, Play, Plus, Trash2, X } from 'lucide-react';
import type { VideoSource } from '../types/media';
import { detectStreamFormat, isValidStreamUrl } from '../utils/subtitles';

interface CustomSourceModalProps {
  title: string;
  existingSources?: VideoSource[];
  onClose: () => void;
  onPlaySources: (sources: VideoSource[], customTitle?: string) => void;
  onSaveSources?: (sources: VideoSource[]) => void;
}

interface DraftRow {
  id: string;
  quality: string;
  url: string;
}

const SAMPLE_STREAMS = [
  {
    name: 'Tears of Steel (HLS · Blender CC)',
    quality: '1080p',
    url: 'https://demo.unified-streaming.com/k8s/features/stable/video/tears-of-steel/tears-of-steel.ism/.m3u8',
  },
  {
    name: 'Sintel (720p MP4 · Blender CC)',
    quality: '720p',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4',
  },
  {
    name: 'Big Buck Bunny (HLS · Mux Open Test)',
    quality: '1080p',
    url: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
  },
];

export function CustomSourceModal({
  title,
  existingSources = [],
  onClose,
  onPlaySources,
  onSaveSources,
}: CustomSourceModalProps) {
  const [customTitle, setCustomTitle] = useState(title);
  const [rows, setRows] = useState<DraftRow[]>(() =>
    existingSources.length > 0
      ? existingSources.map((s) => ({ id: s.id, quality: s.quality, url: s.url }))
      : [{ id: `src-${Date.now()}`, quality: '1080p', url: '' }]
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const addRow = () => {
    const presets = ['1080p', '720p', '480p', 'Auto'];
    const nextQuality = presets[rows.length % presets.length];
    setRows((prev) => [...prev, { id: `src-${Date.now()}-${prev.length}`, quality: nextQuality, url: '' }]);
  };

  const removeRow = (id: string) => {
    setRows((prev) => (prev.length > 1 ? prev.filter((r) => r.id !== id) : prev));
  };

  const updateRow = (id: string, patch: Partial<DraftRow>) => {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  };

  const handleSubmit = () => {
    const filled = rows.filter((r) => r.url.trim().length > 0);
    if (filled.length === 0) {
      setError('Paste at least one direct MP4, WebM, or HLS (.m3u8) URL, or select a local video file.');
      return;
    }

    for (const row of filled) {
      if (!isValidStreamUrl(row.url)) {
        setError(`Invalid stream URL: "${row.url}". Must begin with http:// or https://.`);
        return;
      }
    }

    setError(null);
    const built: VideoSource[] = filled.map((r) => {
      const fmt = detectStreamFormat(r.url);
      return {
        id: r.id,
        quality: r.quality || 'Auto',
        label: `${r.quality || 'Auto'} ${fmt === 'hls' ? 'HLS' : fmt.toUpperCase()}`,
        url: r.url.trim(),
        format: fmt,
        license: 'User-Provided Legal Source',
        downloadable: fmt !== 'hls',
      };
    });

    onSaveSources?.(built);
    onPlaySources(built, customTitle.trim() || title);
  };

  const handleLocalFile = (file: File) => {
    const blobUrl = URL.createObjectURL(file);
    const localSource: VideoSource = {
      id: `local-${Date.now()}`,
      label: `${file.name} (Local)`,
      quality: 'Original',
      url: blobUrl,
      format: 'blob',
      license: 'Local Device File',
      downloadable: false,
    };
    onPlaySources([localSource], customTitle.trim() || file.name.replace(/\.[^.]+$/, ''));
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Play legal stream URL or local video"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-[#13161F] border border-white/10 rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/[0.08]">
          <div>
            <h3 className="font-display text-lg font-semibold text-white">
              Play Direct Stream or Local File
            </h3>
            <p className="text-xs text-zinc-400 mt-0.5">
              Supports legal MP4, WebM, HLS (.m3u8) URLs, and local device videos
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg hover:bg-white/10 text-zinc-300 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 overflow-y-auto">
          {/* Title Input */}
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">
              Session Title
            </label>
            <input
              type="text"
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              placeholder="e.g. Tears of Steel"
              className="w-full bg-[#0B0D12] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-rose-500"
            />
          </div>

          {/* Multi-Quality Stream URLs */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-zinc-400">
                Stream URLs (Add multiple qualities to switch in-player)
              </span>
              <button
                type="button"
                onClick={addRow}
                className="inline-flex items-center gap-1 text-xs font-medium text-rose-400 hover:text-rose-300 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Quality
              </button>
            </div>

            {rows.map((row) => (
              <div key={row.id} className="flex items-center gap-2">
                <select
                  value={row.quality}
                  onChange={(e) => updateRow(row.id, { quality: e.target.value })}
                  aria-label="Stream quality"
                  className="bg-[#0B0D12] border border-white/10 rounded-xl px-2.5 py-2.5 text-xs font-mono text-zinc-200 focus:outline-none focus:border-rose-500 shrink-0"
                >
                  <option value="4K">4K</option>
                  <option value="1080p">1080p</option>
                  <option value="720p">720p</option>
                  <option value="480p">480p</option>
                  <option value="Auto">Auto</option>
                </select>
                <div className="relative flex-1 min-w-0">
                  <LinkIcon className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="url"
                    value={row.url}
                    onChange={(e) => updateRow(row.id, { url: e.target.value })}
                    placeholder="https://example.com/movie.mp4 or playlist.m3u8"
                    className="w-full bg-[#0B0D12] border border-white/10 rounded-xl pl-8 pr-3 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-rose-500"
                  />
                </div>
                {rows.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeRow(row.id)}
                    aria-label="Remove stream row"
                    className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg hover:bg-white/10 text-zinc-400 hover:text-rose-400 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>

          {/* Quick-Fill Legal Creative Commons Sample Streams */}
          <div className="space-y-2">
            <p className="text-xs font-medium text-zinc-400">
              Or test with a Creative Commons open film stream:
            </p>
            <div className="flex flex-wrap gap-2">
              {SAMPLE_STREAMS.map((sample) => (
                <button
                  key={sample.url}
                  type="button"
                  onClick={() => {
                    setRows([{ id: `sample-${Date.now()}`, quality: sample.quality, url: sample.url }]);
                    if (!customTitle.trim() || customTitle === 'Direct Media Player') {
                      setCustomTitle(sample.name.split(' (')[0]);
                    }
                    setError(null);
                  }}
                  className="px-3 py-1.5 text-xs font-medium bg-white/[0.06] hover:bg-white/[0.12] text-zinc-200 rounded-lg transition-colors text-left"
                >
                  {sample.name}
                </button>
              ))}
            </div>
          </div>

          {error && <p className="text-xs text-rose-400">{error}</p>}

          {/* Local File Picker */}
          <div className="pt-4 border-t border-white/[0.08]">
            <label className="w-full flex items-center justify-center gap-2.5 px-4 py-3 rounded-xl border border-dashed border-white/15 hover:border-rose-500/60 bg-white/[0.02] hover:bg-white/[0.05] text-sm font-medium text-zinc-200 cursor-pointer transition-colors">
              <FileVideo className="w-4 h-4 text-rose-400" />
              Play Local Video File (.mp4, .webm, .mkv)
              <input
                type="file"
                accept="video/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleLocalFile(file);
                }}
              />
            </label>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-white/[0.08] bg-[#0F121A]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-zinc-300 hover:text-white transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-sm font-semibold transition-colors whitespace-nowrap"
          >
            <Play className="w-4 h-4 fill-current" />
            Launch Player
          </button>
        </div>
      </div>
    </div>
  );
}

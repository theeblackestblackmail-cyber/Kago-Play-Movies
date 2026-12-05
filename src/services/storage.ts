import type {
  MediaItem,
  MediaType,
  OfflineDownload,
  SubtitleStyle,
  VideoSource,
  WatchProgress,
} from '../types/media';

const KEYS = {
  watchlist: 'kagoplay_watchlist_v1',
  continueWatching: 'kagoplay_continue_v1',
  watchedEpisodes: 'kagoplay_watched_eps_v1',
  customSources: 'kagoplay_custom_sources_v1',
  subtitleStyle: 'kagoplay_subtitle_style_v1',
};

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore quota errors
  }
}

/* ==================== WATCHLIST ==================== */

export function getWatchlist(): MediaItem[] {
  return readJson<MediaItem[]>(KEYS.watchlist, []);
}

export function saveWatchlist(items: MediaItem[]): void {
  writeJson(KEYS.watchlist, items);
}

export function isInWatchlist(mediaType: MediaType, id: number): boolean {
  return getWatchlist().some((w) => w.mediaType === mediaType && w.id === id);
}

export function toggleWatchlistItem(item: MediaItem): MediaItem[] {
  const current = getWatchlist();
  const exists = current.some(
    (w) => w.mediaType === item.mediaType && w.id === item.id
  );
  const next = exists
    ? current.filter((w) => !(w.mediaType === item.mediaType && w.id === item.id))
    : [item, ...current];
  saveWatchlist(next);
  return next;
}

export function exportWatchlistJson(items: MediaItem[]): string {
  return JSON.stringify(
    {
      app: 'Kago Play',
      version: 1,
      exportedAt: new Date().toISOString(),
      items,
    },
    null,
    2
  );
}

export function parseImportedWatchlist(rawJson: string): MediaItem[] {
  const parsed = JSON.parse(rawJson) as unknown;
  const arr = Array.isArray(parsed)
    ? parsed
    : typeof parsed === 'object' &&
      parsed !== null &&
      Array.isArray((parsed as { items?: unknown[] }).items)
    ? (parsed as { items: unknown[] }).items
    : null;

  if (!arr) {
    throw new Error('Invalid watchlist JSON format.');
  }

  const valid: MediaItem[] = [];
  for (const entry of arr) {
    if (
      typeof entry === 'object' &&
      entry !== null &&
      typeof (entry as MediaItem).id === 'number' &&
      typeof (entry as MediaItem).title === 'string' &&
      ((entry as MediaItem).mediaType === 'movie' ||
        (entry as MediaItem).mediaType === 'tv')
    ) {
      const m = entry as MediaItem;
      valid.push({
        id: m.id,
        mediaType: m.mediaType,
        title: m.title,
        overview: typeof m.overview === 'string' ? m.overview : '',
        posterPath: typeof m.posterPath === 'string' ? m.posterPath : null,
        backdropPath: typeof m.backdropPath === 'string' ? m.backdropPath : null,
        releaseDate: typeof m.releaseDate === 'string' ? m.releaseDate : '',
        voteAverage: typeof m.voteAverage === 'number' ? m.voteAverage : 0,
        genreIds: Array.isArray(m.genreIds) ? m.genreIds : [],
        genres: Array.isArray(m.genres) ? m.genres : undefined,
        palette: Array.isArray(m.palette) && m.palette.length === 2 ? m.palette : undefined,
      });
    }
  }
  return valid;
}

export function encodeWatchlistShareUrl(items: MediaItem[]): string {
  const compact = items.slice(0, 40).map((i) => ({
    i: i.id,
    t: i.mediaType === 'tv' ? 't' : 'm',
    n: i.title,
    y: i.releaseDate,
    r: i.voteAverage,
    p: i.posterPath,
    g: i.genreIds,
  }));
  const json = JSON.stringify(compact);
  const bytes = new TextEncoder().encode(json);
  let bin = '';
  for (let idx = 0; idx < bytes.length; idx++) {
    bin += String.fromCharCode(bytes[idx]);
  }
  const b64 = btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}#share-watchlist=${b64}`;
}

export function decodeWatchlistFromHash(hash: string): MediaItem[] | null {
  const prefix = '#share-watchlist=';
  if (!hash.startsWith(prefix)) return null;
  try {
    const b64 = hash.slice(prefix.length).replace(/-/g, '+').replace(/_/g, '/');
    const pad = b64.length % 4 ? '='.repeat(4 - (b64.length % 4)) : '';
    const bin = atob(b64 + pad);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      bytes[i] = bin.charCodeAt(i);
    }
    const parsed = JSON.parse(new TextDecoder().decode(bytes)) as Array<{
      i: number;
      t: 'm' | 't';
      n: string;
      y?: string;
      r?: number;
      p?: string | null;
      g?: number[];
    }>;
    if (!Array.isArray(parsed)) return null;
    return parsed
      .filter((x) => typeof x.i === 'number' && typeof x.n === 'string')
      .map((x) => ({
        id: x.i,
        mediaType: x.t === 't' ? 'tv' : 'movie',
        title: x.n,
        overview: '',
        posterPath: x.p ?? null,
        backdropPath: null,
        releaseDate: x.y ?? '',
        voteAverage: x.r ?? 0,
        genreIds: Array.isArray(x.g) ? x.g : [],
      }));
  } catch {
    return null;
  }
}

/* ==================== CONTINUE WATCHING ==================== */

export function makeProgressKey(
  mediaType: MediaType,
  mediaId: number,
  seasonNumber?: number,
  episodeNumber?: number
): string {
  if (mediaType === 'tv' && seasonNumber && episodeNumber) {
    return `tv:${mediaId}:s${seasonNumber}e${episodeNumber}`;
  }
  return `${mediaType}:${mediaId}`;
}

export function getContinueWatching(): WatchProgress[] {
  const list = readJson<WatchProgress[]>(KEYS.continueWatching, []);
  return list.sort((a, b) => b.updatedAt - a.updatedAt);
}

export function upsertWatchProgress(entry: WatchProgress): WatchProgress[] {
  const current = getContinueWatching();
  const filtered = current.filter((item) => item.key !== entry.key);
  const next = [entry, ...filtered].slice(0, 24);
  writeJson(KEYS.continueWatching, next);
  return next;
}

export function removeWatchProgress(key: string): WatchProgress[] {
  const next = getContinueWatching().filter((item) => item.key !== key);
  writeJson(KEYS.continueWatching, next);
  return next;
}

export function getResumeTime(
  mediaType: MediaType,
  mediaId: number,
  seasonNumber?: number,
  episodeNumber?: number
): number {
  const key = makeProgressKey(mediaType, mediaId, seasonNumber, episodeNumber);
  const found = getContinueWatching().find((w) => w.key === key);
  if (!found) return 0;
  // If almost finished (>95%), start fresh
  if (found.duration > 0 && found.currentTime / found.duration > 0.95) return 0;
  return found.currentTime;
}

/* ==================== WATCHED EPISODES ==================== */

export function getWatchedEpisodes(): Record<string, boolean> {
  return readJson<Record<string, boolean>>(KEYS.watchedEpisodes, {});
}

export function makeEpisodeWatchedKey(
  tvId: number,
  seasonNumber: number,
  episodeNumber: number
): string {
  return `tv:${tvId}:s${seasonNumber}e${episodeNumber}`;
}

export function setEpisodeWatched(
  tvId: number,
  seasonNumber: number,
  episodeNumber: number,
  watched: boolean
): Record<string, boolean> {
  const map = getWatchedEpisodes();
  const key = makeEpisodeWatchedKey(tvId, seasonNumber, episodeNumber);
  if (watched) {
    map[key] = true;
  } else {
    delete map[key];
  }
  writeJson(KEYS.watchedEpisodes, map);
  return { ...map };
}

/* ==================== CUSTOM USER SOURCES ==================== */

export function getCustomSourcesForMedia(
  mediaType: MediaType,
  mediaId: number
): VideoSource[] {
  const all = readJson<Record<string, VideoSource[]>>(KEYS.customSources, {});
  return all[`${mediaType}:${mediaId}`] ?? [];
}

export function saveCustomSourcesForMedia(
  mediaType: MediaType,
  mediaId: number,
  sources: VideoSource[]
): void {
  const all = readJson<Record<string, VideoSource[]>>(KEYS.customSources, {});
  all[`${mediaType}:${mediaId}`] = sources;
  writeJson(KEYS.customSources, all);
}

/* ==================== SUBTITLE STYLE ==================== */

export const DEFAULT_SUBTITLE_STYLE: SubtitleStyle = {
  fontSize: 'md',
  background: 'semi',
  color: 'white',
};

export function getSubtitleStyle(): SubtitleStyle {
  return readJson<SubtitleStyle>(KEYS.subtitleStyle, DEFAULT_SUBTITLE_STYLE);
}

export function saveSubtitleStyle(style: SubtitleStyle): void {
  writeJson(KEYS.subtitleStyle, style);
}

/* ==================== INDEXEDDB OFFLINE LIBRARY ==================== */

const DB_NAME = 'kagoplay_offline_v1';
const STORE_NAME = 'videos';

interface OfflineRecord {
  id: string;
  meta: OfflineDownload;
  blob: Blob;
}

function openOfflineDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('IndexedDB unavailable'));
  });
}

export async function listOfflineDownloads(): Promise<OfflineDownload[]> {
  try {
    const db = await openOfflineDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const records = (req.result as OfflineRecord[]) || [];
        resolve(
          records
            .map((r) => r.meta)
            .sort((a, b) => b.downloadedAt - a.downloadedAt)
        );
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function getOfflineRecord(id: string): Promise<OfflineRecord | null> {
  try {
    const db = await openOfflineDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(id);
      req.onsuccess = () => resolve((req.result as OfflineRecord) ?? null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function getOfflineBlobUrl(id: string): Promise<string | null> {
  const rec = await getOfflineRecord(id);
  if (!rec) return null;
  return URL.createObjectURL(rec.blob);
}

async function putOfflineRecord(record: OfflineRecord): Promise<void> {
  const db = await openOfflineDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('Failed to save offline file'));
  });
}

export async function deleteOfflineDownload(id: string): Promise<void> {
  const db = await openOfflineDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function clearAllOfflineDownloads(): Promise<void> {
  const db = await openOfflineDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function saveLocalFileToOffline(
  file: File,
  info?: { title?: string; subtitle?: string }
): Promise<OfflineDownload> {
  const id = `local:${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const cleanTitle =
    info?.title?.trim() || file.name.replace(/\.[^.]+$/, '') || 'Local Video';
  const meta: OfflineDownload = {
    id,
    title: cleanTitle,
    subtitle: info?.subtitle || 'Imported Local Video',
    posterPath: null,
    backdropPath: null,
    palette: ['#131B2E', '#E11D48'],
    sourceUrl: file.name,
    quality: 'Original',
    mimeType: file.type || 'video/mp4',
    sizeBytes: file.size,
    downloadedAt: Date.now(),
    license: 'User Local File',
  };
  await putOfflineRecord({ id, meta, blob: file });
  return meta;
}

export async function downloadVideoForOffline(
  params: {
    id: string;
    mediaId?: number;
    mediaType?: MediaType;
    title: string;
    subtitle?: string;
    posterPath: string | null;
    backdropPath: string | null;
    palette?: [string, string];
    sourceUrl: string;
    quality: string;
    license?: string;
  },
  onProgress: (loadedBytes: number, totalBytes: number, percent: number) => void,
  signal?: AbortSignal
): Promise<OfflineDownload> {
  const response = await fetch(params.sourceUrl, { signal, mode: 'cors' });
  if (!response.ok) {
    throw new Error(`Download failed (HTTP ${response.status})`);
  }

  const contentType = response.headers.get('content-type') || 'video/mp4';
  const contentLength = Number(response.headers.get('content-length') || 0);

  let blob: Blob;
  if (response.body) {
    const reader = response.body.getReader();
    const chunks: Uint8Array<ArrayBuffer>[] = [];
    let loaded = 0;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        chunks.push(value);
        loaded += value.byteLength;
        const pct = contentLength > 0 ? Math.min(99, Math.round((loaded / contentLength) * 100)) : 50;
        onProgress(loaded, contentLength || loaded, pct);
      }
    }
    blob = new Blob(chunks, { type: contentType });
  } else {
    blob = await response.blob();
    onProgress(blob.size, blob.size, 99);
  }

  const meta: OfflineDownload = {
    id: params.id,
    mediaId: params.mediaId,
    mediaType: params.mediaType,
    title: params.title,
    subtitle: params.subtitle,
    posterPath: params.posterPath,
    backdropPath: params.backdropPath,
    palette: params.palette,
    sourceUrl: params.sourceUrl,
    quality: params.quality,
    mimeType: blob.type || contentType,
    sizeBytes: blob.size,
    downloadedAt: Date.now(),
    license: params.license,
  };

  await putOfflineRecord({ id: params.id, meta, blob });
  onProgress(blob.size, blob.size, 100);
  return meta;
}

/**
 * Downloads a video to IndexedDB using automatic multi-mirror failover.
 * If the primary MP4 mirror fails (HTTP error, CORS block, or network interruption),
 * automatically tries the next alternative legal mirror in the list until one succeeds.
 */
export async function downloadVideoWithFailover(
  params: {
    id: string;
    mediaId?: number;
    mediaType?: MediaType;
    title: string;
    subtitle?: string;
    posterPath: string | null;
    backdropPath: string | null;
    palette?: [string, string];
    sources: VideoSource[];
  },
  onProgress: (update: {
    loadedBytes: number;
    totalBytes: number;
    percent: number;
    status: 'downloading' | 'switching' | 'saving';
    activeMirrorLabel: string;
    attemptIndex: number;
    totalMirrors: number;
  }) => void,
  signal?: AbortSignal
): Promise<OfflineDownload> {
  const candidates = params.sources.filter(
    (s) => s.format !== 'hls' && s.format !== 'blob' && s.downloadable !== false
  );

  if (candidates.length === 0) {
    throw new Error('No direct downloadable MP4/WebM mirror available for this title.');
  }

  let lastError: Error | null = null;

  for (let i = 0; i < candidates.length; i++) {
    if (signal?.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }

    const mirror = candidates[i];
    if (i > 0) {
      onProgress({
        loadedBytes: 0,
        totalBytes: 0,
        percent: 2,
        status: 'switching',
        activeMirrorLabel: `Mirror ${i + 1}/${candidates.length} · ${mirror.label}`,
        attemptIndex: i + 1,
        totalMirrors: candidates.length,
      });
    }

    try {
      const saved = await downloadVideoForOffline(
        {
          id: params.id,
          mediaId: params.mediaId,
          mediaType: params.mediaType,
          title: params.title,
          subtitle: params.subtitle,
          posterPath: params.posterPath,
          backdropPath: params.backdropPath,
          palette: params.palette,
          sourceUrl: mirror.url,
          quality: mirror.quality,
          license: mirror.license,
        },
        (loaded, total, pct) => {
          onProgress({
            loadedBytes: loaded,
            totalBytes: total,
            percent: pct,
            status: pct >= 99 ? 'saving' : 'downloading',
            activeMirrorLabel: mirror.label,
            attemptIndex: i + 1,
            totalMirrors: candidates.length,
          });
        },
        signal
      );
      return saved;
    } catch (err) {
      if ((err as DOMException)?.name === 'AbortError') {
        throw err;
      }
      lastError = err instanceof Error ? err : new Error('Mirror download failed');
    }
  }

  throw lastError || new Error('All download mirrors failed.');
}

export async function getOfflineStorageStats(): Promise<{
  offlineBytes: number;
  usedBytes: number;
  quotaBytes: number;
  count: number;
}> {
  const list = await listOfflineDownloads();
  const offlineBytes = list.reduce((sum, item) => sum + item.sizeBytes, 0);
  let usedBytes = offlineBytes;
  let quotaBytes = 1024 * 1024 * 1024; // 1 GB fallback estimate

  if (navigator.storage && typeof navigator.storage.estimate === 'function') {
    try {
      const est = await navigator.storage.estimate();
      if (typeof est.usage === 'number') usedBytes = est.usage;
      if (typeof est.quota === 'number' && est.quota > 0) quotaBytes = est.quota;
    } catch {
      // ignore
    }
  }

  return {
    offlineBytes,
    usedBytes,
    quotaBytes,
    count: list.length,
  };
}

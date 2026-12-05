export type MediaType = 'movie' | 'tv';

export interface VideoSource {
  id: string;
  label: string; // e.g. "1080p HLS", "720p MP4", "480p Archive MP4", "Local File"
  quality: string; // e.g. "1080p", "720p", "480p", "Auto"
  url: string;
  format: 'mp4' | 'hls' | 'webm' | 'blob';
  license?: string; // e.g. "CC BY 3.0 · Blender Foundation", "Public Domain · Internet Archive"
  downloadable?: boolean;
}

export interface SubtitleTrack {
  id: string;
  label: string;
  language: string;
  src?: string;
  vttContent?: string;
}

export interface Genre {
  id: number;
  name: string;
}

export interface CastMember {
  id: number;
  name: string;
  character: string;
  profilePath: string | null;
  knownForDepartment?: string;
  accentHue?: string;
}

export interface Episode {
  id: number;
  episodeNumber: number;
  seasonNumber: number;
  name: string;
  overview: string;
  runtime: number;
  airDate: string;
  stillPath: string | null;
  voteAverage: number;
  sources?: VideoSource[];
}

export interface Season {
  id: number;
  seasonNumber: number;
  name: string;
  overview: string;
  airDate: string;
  episodeCount: number;
  posterPath: string | null;
  episodes?: Episode[];
}

export interface MediaItem {
  id: number;
  mediaType: MediaType;
  title: string;
  tagline?: string;
  overview: string;
  posterPath: string | null;
  backdropPath: string | null;
  releaseDate: string; // YYYY-MM-DD
  voteAverage: number;
  voteCount?: number;
  genreIds: number[];
  genres?: string[];
  runtime?: number; // minutes
  numberOfSeasons?: number;
  trailerKey?: string | null; // Official YouTube video key
  sources?: VideoSource[];
  subtitles?: SubtitleTrack[];
  licenseBadge?: string; // Clean unboxed attribution text, e.g. "Creative Commons" or "Public Domain"
  director?: string;
  archiveIdentifier?: string; // Internet Archive public-domain identifier for dynamic mirror resolution
  palette?: [string, string]; // Curated fallback poster gradient for Criterion-style typographic art
}

export interface MediaDetail extends MediaItem {
  status?: string;
  originalLanguage?: string;
  cast: CastMember[];
  seasons?: Season[];
  similar?: MediaItem[];
}

export interface ActorSummary {
  id: number;
  name: string;
  profilePath: string | null;
  knownForDepartment: string;
  knownForTitles?: string[];
  accentHue?: string;
}

export interface ActorDetail extends ActorSummary {
  biography: string;
  birthday: string | null;
  deathday?: string | null;
  placeOfBirth: string | null;
  filmography: MediaItem[];
}

export interface WatchProgress {
  key: string; // `${mediaType}:${id}` or `${mediaType}:${id}:s${s}e${e}`
  mediaId: number;
  mediaType: MediaType;
  title: string;
  subtitle?: string; // e.g. "S1 E2 · Signal in the Static"
  posterPath: string | null;
  backdropPath: string | null;
  palette?: [string, string];
  currentTime: number;
  duration: number;
  updatedAt: number;
  sourceUrl?: string;
  seasonNumber?: number;
  episodeNumber?: number;
}

export interface OfflineDownload {
  id: string; // `${mediaType}:${mediaId}` or custom id
  mediaId?: number;
  mediaType?: MediaType;
  title: string;
  subtitle?: string;
  posterPath: string | null;
  backdropPath: string | null;
  palette?: [string, string];
  sourceUrl: string;
  quality: string;
  mimeType: string;
  sizeBytes: number;
  downloadedAt: number;
  license?: string;
}

export interface DownloadProgress {
  id: string;
  title: string;
  loadedBytes: number;
  totalBytes: number;
  percent: number;
  status: 'downloading' | 'switching' | 'saving' | 'error';
  activeMirrorLabel?: string;
  attemptIndex?: number;
  totalMirrors?: number;
  errorMessage?: string;
}

export interface SubtitleStyle {
  fontSize: 'sm' | 'md' | 'lg' | 'xl';
  background: 'none' | 'semi' | 'solid';
  color: 'white' | 'amber' | 'cyan';
}

export interface PlaybackSession {
  title: string;
  subtitle?: string;
  mediaId?: number;
  mediaType?: MediaType;
  posterPath?: string | null;
  backdropPath?: string | null;
  palette?: [string, string];
  seasonNumber?: number;
  episodeNumber?: number;
  sources: VideoSource[];
  initialSourceId?: string;
  subtitles?: SubtitleTrack[];
  resumeTime?: number;
}

export type NavTab = 'home' | 'search' | 'watchlist' | 'downloads';

export type AppRoute =
  | { view: 'home' }
  | { view: 'search' }
  | { view: 'watchlist' }
  | { view: 'downloads' }
  | { view: 'detail'; mediaType: MediaType; id: number }
  | { view: 'actor'; id: number };

export interface SearchFilters {
  query: string;
  mediaType: 'all' | 'movie' | 'tv' | 'person';
  genreId: number | null;
  year: string;
  minRating: number;
}

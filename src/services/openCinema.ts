import type { MediaDetail, MediaItem, SubtitleTrack, VideoSource } from '../types/media';
import { detectStreamFormat, isValidStreamUrl } from '../utils/subtitles';

const ARCHIVE_SEARCH_URL = 'https://archive.org/advancedsearch.php';
const ARCHIVE_META_URL = 'https://archive.org/metadata';
const REPO_SOURCES_STORAGE_KEY = 'kagoplay_legal_repo_urls_v1';

/**
 * Curated legal open-source media repositories & public-domain collections
 * (Creative Commons / Public Domain only — zero unauthorized sources).
 */
export interface LegalRepoSource {
  id: string;
  name: string;
  url: string;
  type: 'archive-collection' | 'github-json';
  enabled: boolean;
  description: string;
}

export const DEFAULT_LEGAL_REPOS: LegalRepoSource[] = [
  {
    id: 'ia-feature-films',
    name: 'Internet Archive · Feature Films',
    url: 'collection:feature_films',
    type: 'archive-collection',
    enabled: true,
    description: 'Public-domain feature films with multi-node MP4 mirrors via archive.org API.',
  },
  {
    id: 'ia-scifi-horror',
    name: 'Internet Archive · Sci-Fi & Classic Noir',
    url: 'collection:SciFi_Horror',
    type: 'archive-collection',
    enabled: true,
    description: 'Classic public-domain science fiction, mystery, and horror archive.',
  },
  {
    id: 'gh-open-media-samples',
    name: 'Open Cinema JSON Feed (Blender & CC)',
    url: 'https://gist.githubusercontent.com/jsturgis/3b19447b304616f18657/raw/a8c1f60074542d28fa8da4fe58c3788610803a65/gistfile1.txt',
    type: 'github-json',
    enabled: true,
    description: 'Public GitHub Gist JSON manifest of Creative Commons Blender & open sample MP4s.',
  },
];

export function getSavedLegalRepos(): LegalRepoSource[] {
  try {
    const raw = localStorage.getItem(REPO_SOURCES_STORAGE_KEY);
    if (!raw) return DEFAULT_LEGAL_REPOS;
    const parsed = JSON.parse(raw) as LegalRepoSource[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_LEGAL_REPOS;
  } catch {
    return DEFAULT_LEGAL_REPOS;
  }
}

export function saveLegalRepos(repos: LegalRepoSource[]): void {
  try {
    localStorage.setItem(REPO_SOURCES_STORAGE_KEY, JSON.stringify(repos));
  } catch {
    // ignore storage errors
  }
}

/* ==================== INTERNET ARCHIVE LIVE API ==================== */

interface ArchiveSearchDoc {
  identifier: string;
  title?: string | string[];
  description?: string | string[];
  date?: string;
  year?: string | number;
  creator?: string | string[];
  downloads?: number;
  subject?: string | string[];
}

interface ArchiveMetadataFile {
  name: string;
  format?: string;
  size?: string;
  height?: string;
  width?: string;
  length?: string;
}

interface ArchiveMetadataResponse {
  d1?: string;
  d2?: string;
  dir?: string;
  files?: ArchiveMetadataFile[];
  metadata?: {
    identifier?: string;
    title?: string;
    description?: string | string[];
    date?: string;
    year?: string;
    creator?: string | string[];
    subject?: string | string[];
  };
}

// Stable deterministic numeric ID for Archive items (prefixed at 900000+ so they never collide with TMDB/demo IDs)
const archiveIdToIdentifier = new Map<number, string>();

export function identifierToNumericId(identifier: string): number {
  let hash = 0;
  for (let i = 0; i < identifier.length; i++) {
    hash = (hash * 31 + identifier.charCodeAt(i)) % 90000000;
  }
  const numericId = 900000000 + Math.abs(hash);
  archiveIdToIdentifier.set(numericId, identifier);
  return numericId;
}

export function getArchiveIdentifierForNumericId(id: number): string | null {
  return archiveIdToIdentifier.get(id) ?? null;
}

function normalizeText(val: string | string[] | undefined): string {
  if (!val) return '';
  const raw = Array.isArray(val) ? val.join(' ') : val;
  // Strip basic HTML tags returned occasionally in Archive descriptions
  return raw.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

function parseArchiveYear(doc: ArchiveSearchDoc): string {
  const raw = String(doc.year || doc.date || '').trim();
  const match = raw.match(/\b(19\d{2}|20\d{2})\b/);
  return match ? `${match[1]}-01-01` : '1960-01-01';
}

function inferArchiveGenres(subjectRaw: string | string[] | undefined): {
  genreIds: number[];
  genres: string[];
} {
  const text = normalizeText(subjectRaw).toLowerCase();
  const genreIds: number[] = [];
  const genres: string[] = [];

  const rules: Array<[string, number, string]> = [
    ['sci', 878, 'Sci-Fi'],
    ['horror', 27, 'Horror'],
    ['noir', 53, 'Thriller'],
    ['thriller', 53, 'Thriller'],
    ['mystery', 9648, 'Mystery'],
    ['comedy', 35, 'Comedy'],
    ['action', 28, 'Action'],
    ['adventure', 28, 'Action'],
    ['documentary', 99, 'Documentary'],
    ['animation', 16, 'Animation'],
    ['cartoon', 16, 'Animation'],
    ['drama', 18, 'Drama'],
  ];

  for (const [needle, id, name] of rules) {
    if (text.includes(needle) && !genreIds.includes(id)) {
      genreIds.push(id);
      genres.push(name);
    }
  }

  if (genreIds.length === 0) {
    genreIds.push(18);
    genres.push('Drama');
  }

  return { genreIds: genreIds.slice(0, 3), genres: genres.slice(0, 3) };
}

/**
 * Queries Internet Archive's public Advanced Search API for playable MP4 feature films.
 */
export async function fetchInternetArchiveCatalog(
  query = '',
  collection = 'feature_films',
  rows = 14
): Promise<MediaItem[]> {
  const cleanQuery = query.replace(/["():]/g, ' ').trim();
  const lucene = cleanQuery
    ? `mediatype:movies AND format:MP4 AND (collection:feature_films OR collection:SciFi_Horror OR collection:classic_tv) AND title:(${cleanQuery})`
    : `collection:${collection} AND format:MP4 AND mediatype:movies`;

  const url = new URL(ARCHIVE_SEARCH_URL);
  url.searchParams.set('q', lucene);
  url.searchParams.append('fl[]', 'identifier');
  url.searchParams.append('fl[]', 'title');
  url.searchParams.append('fl[]', 'description');
  url.searchParams.append('fl[]', 'date');
  url.searchParams.append('fl[]', 'year');
  url.searchParams.append('fl[]', 'creator');
  url.searchParams.append('fl[]', 'downloads');
  url.searchParams.append('fl[]', 'subject');
  url.searchParams.append('sort[]', 'downloads desc');
  url.searchParams.set('rows', String(rows));
  url.searchParams.set('page', '1');
  url.searchParams.set('output', 'json');

  const res = await fetch(url.toString());
  if (!res.ok) {
    throw new Error(`Internet Archive search error (${res.status})`);
  }

  const data = (await res.json()) as {
    response?: { docs?: ArchiveSearchDoc[] };
  };
  const docs = data.response?.docs ?? [];

  return docs
    .filter((d) => Boolean(d.identifier) && Boolean(d.title))
    .map((doc) => {
      const id = identifierToNumericId(doc.identifier);
      const title = normalizeText(doc.title);
      const overview =
        normalizeText(doc.description) ||
        'Public-domain feature film preserved by the Internet Archive.';
      const { genreIds, genres } = inferArchiveGenres(doc.subject);
      const downloads = doc.downloads ?? 10000;
      // Map download popularity gracefully to a clean 7.0–8.8 scale for sorting
      const approxRating = Number(
        Math.min(8.8, Math.max(7.0, 6.8 + Math.log10(Math.max(100, downloads)) * 0.32)).toFixed(1)
      );

      return {
        id,
        mediaType: 'movie',
        title,
        overview,
        posterPath: `https://archive.org/services/img/${encodeURIComponent(doc.identifier)}`,
        backdropPath: `https://archive.org/services/img/${encodeURIComponent(doc.identifier)}`,
        releaseDate: parseArchiveYear(doc),
        voteAverage: approxRating,
        genreIds,
        genres,
        director: normalizeText(doc.creator) || 'Public Domain Archive',
        licenseBadge: 'Public Domain · Internet Archive',
        archiveIdentifier: doc.identifier,
      };
    });
}

/**
 * Resolves ALL available MP4/WebM mirrors (primary CDN + Internet Archive d1/d2 storage nodes)
 * and any VTT/SRT subtitle files for a specific Internet Archive identifier.
 */
export async function resolveArchiveItemMirrors(
  identifier: string
): Promise<{
  sources: VideoSource[];
  subtitles: SubtitleTrack[];
  runtimeMinutes?: number;
  metadata?: ArchiveMetadataResponse['metadata'];
}> {
  const res = await fetch(`${ARCHIVE_META_URL}/${encodeURIComponent(identifier)}`);
  if (!res.ok) {
    throw new Error(`Archive metadata unavailable (${res.status})`);
  }
  const data = (await res.json()) as ArchiveMetadataResponse;
  const files = data.files ?? [];

  // Prefer playable H.264 MP4s (excluding tiny preview clips or trailers when full movie exists)
  const videoFiles = files
    .filter((f) => {
      const lower = f.name.toLowerCase();
      return (
        (lower.endsWith('.mp4') || lower.endsWith('.webm')) &&
        !lower.includes('_ia_thumb') &&
        !lower.startsWith('__')
      );
    })
    .sort((a, b) => {
      const hA = parseInt(a.height || '0', 10);
      const hB = parseInt(b.height || '0', 10);
      if (hB !== hA) return hB - hA;
      return parseInt(b.size || '0', 10) - parseInt(a.size || '0', 10);
    });

  const sources: VideoSource[] = [];
  const seenUrls = new Set<string>();

  const pushSource = (src: VideoSource) => {
    if (!seenUrls.has(src.url)) {
      seenUrls.add(src.url);
      sources.push(src);
    }
  };

  // Take up to 3 distinct quality derivative files and create multi-node mirrors
  for (const file of videoFiles.slice(0, 3)) {
    const encodedFile = file.name
      .split('/')
      .map((seg) => encodeURIComponent(seg))
      .join('/');
    const height = parseInt(file.height || '0', 10);
    const quality =
      height >= 1000
        ? '1080p'
        : height >= 680
        ? '720p'
        : height >= 440
        ? '480p'
        : file.name.includes('512kb')
        ? '480p'
        : 'SD';
    const format = file.name.toLowerCase().endsWith('.webm') ? 'webm' : 'mp4';

    // Mirror 1: Primary archive.org CDN redirector
    pushSource({
      id: `ia-cdn-${file.name}`,
      label: `${quality} Archive CDN (${format.toUpperCase()})`,
      quality,
      url: `https://archive.org/download/${encodeURIComponent(identifier)}/${encodedFile}`,
      format,
      license: 'Public Domain · Internet Archive',
      downloadable: true,
    });

    // Mirror 2: Direct storage node d1 (great failover when primary load balancer throttles)
    if (data.d1 && data.dir) {
      pushSource({
        id: `ia-d1-${file.name}`,
        label: `${quality} Archive Mirror 1`,
        quality,
        url: `https://${data.d1}${data.dir}/${encodedFile}`,
        format,
        license: 'Public Domain · Archive Node 1',
        downloadable: true,
      });
    }

    // Mirror 3: Direct storage node d2
    if (data.d2 && data.dir) {
      pushSource({
        id: `ia-d2-${file.name}`,
        label: `${quality} Archive Mirror 2`,
        quality,
        url: `https://${data.d2}${data.dir}/${encodedFile}`,
        format,
        license: 'Public Domain · Archive Node 2',
        downloadable: true,
      });
    }
  }

  // Extract any VTT or SRT subtitles bundled in the Archive item
  const subtitles: SubtitleTrack[] = files
    .filter((f) => {
      const lower = f.name.toLowerCase();
      return lower.endsWith('.vtt') || lower.endsWith('.srt');
    })
    .slice(0, 4)
    .map((f, idx) => {
      const encoded = f.name
        .split('/')
        .map((seg) => encodeURIComponent(seg))
        .join('/');
      return {
        id: `ia-sub-${idx}`,
        label: f.name.replace(/\.[^.]+$/, '').slice(0, 28),
        language: 'en',
        src: `https://archive.org/download/${encodeURIComponent(identifier)}/${encoded}`,
      };
    });

  const primaryLengthSec = parseFloat(videoFiles[0]?.length || '0');
  const runtimeMinutes =
    Number.isFinite(primaryLengthSec) && primaryLengthSec > 60
      ? Math.round(primaryLengthSec / 60)
      : undefined;

  return { sources, subtitles, runtimeMinutes, metadata: data.metadata };
}

/**
 * Dynamically searches Internet Archive by movie title to discover legal public-domain
 * alternative stream mirrors if existing links fail or when browsing live TMDB titles.
 */
export async function discoverPublicDomainMirrorsForTitle(
  title: string,
  archiveIdentifier?: string
): Promise<{ sources: VideoSource[]; subtitles: SubtitleTrack[] }> {
  try {
    if (archiveIdentifier) {
      const resolved = await resolveArchiveItemMirrors(archiveIdentifier);
      if (resolved.sources.length > 0) {
        return { sources: resolved.sources, subtitles: resolved.subtitles };
      }
    }

    const matches = await fetchInternetArchiveCatalog(title, 'feature_films', 4);
    const normalizedTarget = title.toLowerCase().replace(/[^a-z0-9]/g, '');

    // Prioritize close title matches so we only return genuine matches for the requested film
    const best =
      matches.find((m) => {
        const cand = m.title.toLowerCase().replace(/[^a-z0-9]/g, '');
        return cand.includes(normalizedTarget) || normalizedTarget.includes(cand);
      }) ?? null;

    if (!best?.archiveIdentifier) {
      return { sources: [], subtitles: [] };
    }

    const resolved = await resolveArchiveItemMirrors(best.archiveIdentifier);
    return { sources: resolved.sources, subtitles: resolved.subtitles };
  } catch {
    return { sources: [], subtitles: [] };
  }
}

export async function fetchArchiveMovieDetail(
  numericId: number
): Promise<MediaDetail | null> {
  const identifier = getArchiveIdentifierForNumericId(numericId);
  if (!identifier) return null;

  try {
    const resolved = await resolveArchiveItemMirrors(identifier);
    const meta = resolved.metadata;
    const title = normalizeText(meta?.title) || identifier;
    const overview =
      normalizeText(meta?.description) ||
      'Public-domain motion picture preserved by the Internet Archive.';
    const { genreIds, genres } = inferArchiveGenres(meta?.subject);
    const yearRaw = String(meta?.year || meta?.date || '').match(/\b(19\d{2}|20\d{2})\b/);

    return {
      id: numericId,
      mediaType: 'movie',
      title,
      overview,
      posterPath: `https://archive.org/services/img/${encodeURIComponent(identifier)}`,
      backdropPath: `https://archive.org/services/img/${encodeURIComponent(identifier)}`,
      releaseDate: yearRaw ? `${yearRaw[1]}-01-01` : '',
      voteAverage: 7.9,
      genreIds,
      genres,
      runtime: resolved.runtimeMinutes,
      director: normalizeText(meta?.creator) || 'Public Domain Archive',
      licenseBadge: 'Public Domain · Internet Archive',
      archiveIdentifier: identifier,
      sources: resolved.sources,
      subtitles: resolved.subtitles,
      status: 'Public Domain',
      cast: [],
    };
  } catch {
    return null;
  }
}

/* ==================== PUBLIC LEGAL GITHUB JSON MANIFEST LOADER ==================== */

interface PublicJsonVideoEntry {
  title?: string;
  description?: string;
  subtitle?: string;
  sources?: string[];
  thumb?: string;
}

/**
 * Parses a public legal GitHub / Gist JSON video manifest (e.g. Google GTV / Blender CC JSON)
 * into playable MediaItems with multi-mirror failover sources.
 */
export async function fetchPublicJsonRepoCatalog(repoUrl: string): Promise<MediaItem[]> {
  if (!isValidStreamUrl(repoUrl)) {
    throw new Error('Invalid repository URL');
  }

  const res = await fetch(repoUrl);
  if (!res.ok) {
    throw new Error(`Failed to fetch public repo (${res.status})`);
  }

  const rawText = await res.text();
  // Support both strict JSON and Google's classic `var mediaJSON = { ... };` gist format
  const jsonStart = rawText.indexOf('{');
  const jsonEnd = rawText.lastIndexOf('}');
  const arrStart = rawText.indexOf('[');
  const arrEnd = rawText.lastIndexOf(']');

  let parsed: unknown;
  if (jsonStart !== -1 && (arrStart === -1 || jsonStart < arrStart)) {
    parsed = JSON.parse(rawText.slice(jsonStart, jsonEnd + 1));
  } else if (arrStart !== -1) {
    parsed = JSON.parse(rawText.slice(arrStart, arrEnd + 1));
  } else {
    throw new Error('Unrecognized JSON manifest format');
  }

  const videos: PublicJsonVideoEntry[] = [];
  if (Array.isArray(parsed)) {
    videos.push(...(parsed as PublicJsonVideoEntry[]));
  } else if (
    typeof parsed === 'object' &&
    parsed !== null &&
    Array.isArray((parsed as { categories?: Array<{ videos?: PublicJsonVideoEntry[] }> }).categories)
  ) {
    for (const cat of (parsed as { categories: Array<{ videos?: PublicJsonVideoEntry[] }> }).categories) {
      if (Array.isArray(cat.videos)) {
        videos.push(...cat.videos);
      }
    }
  } else if (
    typeof parsed === 'object' &&
    parsed !== null &&
    Array.isArray((parsed as { videos?: PublicJsonVideoEntry[] }).videos)
  ) {
    videos.push(...(parsed as { videos: PublicJsonVideoEntry[] }).videos);
  }

  return videos
    .filter((v) => v.title && Array.isArray(v.sources) && v.sources.length > 0)
    .map((v, idx) => {
      const safeSources: VideoSource[] = (v.sources ?? [])
        .map((u) => u.replace(/^http:\/\//i, 'https://'))
        .filter((u) => isValidStreamUrl(u))
        .map((u, sIdx) => {
          const fmt = detectStreamFormat(u);
          return {
            id: `repo-src-${idx}-${sIdx}`,
            label: `${fmt === 'hls' ? 'Adaptive HLS' : 'Direct MP4'} · Mirror ${sIdx + 1}`,
            quality: fmt === 'hls' ? '1080p' : '720p',
            url: u,
            format: fmt,
            license: v.subtitle || 'Open Media Manifest',
            downloadable: fmt !== 'hls',
          };
        });

      const title = v.title || `Open Video ${idx + 1}`;
      const id = identifierToNumericId(`gh-repo:${title}`);
      return {
        id,
        mediaType: 'movie' as const,
        title,
        overview: v.description || 'Open-source Creative Commons video from public JSON repository.',
        posterPath: null,
        backdropPath: null,
        releaseDate: '2012-01-01',
        voteAverage: 8.1,
        genreIds: [16, 878],
        genres: ['Open Cinema'],
        director: v.subtitle || 'Open Repository',
        licenseBadge: v.subtitle || 'Public Repo · Open License',
        sources: safeSources,
      };
    })
    .filter((item) => item.sources && item.sources.length > 0);
}

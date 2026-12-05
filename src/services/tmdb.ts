import {
  DEMO_ACTORS,
  DEMO_CATALOG,
  GENRE_MAP,
  getDemoActorsList,
  getDemoHomeCollections,
} from '../data/demoCatalog';
import {
  discoverPublicDomainMirrorsForTitle,
  fetchArchiveMovieDetail,
  fetchInternetArchiveCatalog,
  fetchPublicJsonRepoCatalog,
  getArchiveIdentifierForNumericId,
  getSavedLegalRepos,
} from './openCinema';
import {
  fetchLiveTrendingMovies,
  fetchLiveTrendingSeries,
  fetchTvMazeActorDetail,
  fetchTvMazeSeriesDetail,
  getCachedLiveMovieDetail,
  ITUNES_ID_OFFSET,
  searchLiveMoviesItunes,
  searchLiveSeriesTvMaze,
  TVMAZE_ACTOR_OFFSET,
  TVMAZE_SHOW_OFFSET,
} from './liveTrending';
import type {
  ActorDetail,
  ActorSummary,
  Episode,
  MediaDetail,
  MediaItem,
  MediaType,
  SearchFilters,
} from '../types/media';

const TMDB_BASE = 'https://api.themoviedb.org/3';
const TMDB_IMG_W500 = 'https://image.tmdb.org/t/p/w500';
const TMDB_IMG_ORIGINAL = 'https://image.tmdb.org/t/p/original';
const KEY_STORAGE = 'kagoplay_tmdb_api_key';

export function getStoredTmdbKey(): string {
  try {
    return localStorage.getItem(KEY_STORAGE)?.trim() || '';
  } catch {
    return '';
  }
}

export function saveTmdbKey(key: string): void {
  try {
    const trimmed = key.trim();
    if (!trimmed) {
      localStorage.removeItem(KEY_STORAGE);
    } else {
      localStorage.setItem(KEY_STORAGE, trimmed);
    }
  } catch {
    // ignore storage errors
  }
}

export function isTmdbConfigured(): boolean {
  return getStoredTmdbKey().length > 10;
}

function imgUrl(path: string | null | undefined, size: 'w500' | 'original' = 'w500'): string | null {
  if (!path) return null;
  if (path.startsWith('http') || path.startsWith('/src/')) return path;
  return `${size === 'original' ? TMDB_IMG_ORIGINAL : TMDB_IMG_W500}${path}`;
}

async function tmdbFetch<T>(
  endpoint: string,
  params: Record<string, string | number | undefined> = {},
  overrideKey?: string
): Promise<T> {
  const apiKey = (overrideKey ?? getStoredTmdbKey()).trim();
  if (!apiKey) {
    throw new Error('TMDB API key not configured');
  }

  const isBearerToken = apiKey.length > 64 || apiKey.startsWith('eyJ');
  const url = new URL(`${TMDB_BASE}${endpoint}`);
  if (!isBearerToken) {
    url.searchParams.set('api_key', apiKey);
  }
  url.searchParams.set('language', 'en-US');

  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== '') {
      url.searchParams.set(k, String(v));
    }
  }

  const headers: Record<string, string> = {
    Accept: 'application/json',
  };
  if (isBearerToken) {
    headers.Authorization = `Bearer ${apiKey}`;
  }

  const res = await fetch(url.toString(), { headers });
  if (!res.ok) {
    throw new Error(`TMDB error (${res.status})`);
  }
  return (await res.json()) as T;
}

export async function validateTmdbKey(key: string): Promise<{ ok: boolean; message: string }> {
  if (!key.trim()) {
    return { ok: false, message: 'Enter a TMDB v3 API Key or v4 Read Access Token.' };
  }
  try {
    await tmdbFetch('/configuration', {}, key.trim());
    return { ok: true, message: 'Connected to TMDB live API.' };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unable to authenticate';
    return {
      ok: false,
      message: `Validation failed (${msg}). Verify your TMDB key and try again.`,
    };
  }
}

interface TmdbRawItem {
  id: number;
  media_type?: string;
  title?: string;
  name?: string;
  tagline?: string;
  overview?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  release_date?: string;
  first_air_date?: string;
  vote_average?: number;
  vote_count?: number;
  genre_ids?: number[];
  genres?: Array<{ id: number; name: string }>;
  runtime?: number;
  episode_run_time?: number[];
  number_of_seasons?: number;
  status?: string;
  original_language?: string;
}

function mapTmdbItem(raw: TmdbRawItem, forcedType?: MediaType): MediaItem {
  const mediaType: MediaType =
    forcedType ?? (raw.media_type === 'tv' || (!raw.title && Boolean(raw.name)) ? 'tv' : 'movie');
  const genreIds = raw.genre_ids ?? raw.genres?.map((g) => g.id) ?? [];
  const genres =
    raw.genres?.map((g) => g.name) ??
    genreIds.map((id) => GENRE_MAP[id]).filter((g): g is string => Boolean(g));

  return {
    id: raw.id,
    mediaType,
    title: raw.title || raw.name || 'Untitled',
    tagline: raw.tagline,
    overview: raw.overview || 'No synopsis available yet.',
    posterPath: imgUrl(raw.poster_path, 'w500'),
    backdropPath: imgUrl(raw.backdrop_path, 'original'),
    releaseDate: raw.release_date || raw.first_air_date || '',
    voteAverage: Number((raw.vote_average ?? 0).toFixed(1)),
    voteCount: raw.vote_count,
    genreIds,
    genres,
    runtime: raw.runtime ?? raw.episode_run_time?.[0],
    numberOfSeasons: raw.number_of_seasons,
  };
}

export interface HomeFeedData {
  source: 'tmdb' | 'demo';
  hero: MediaItem[];
  trending: MediaItem[];
  popularMovies: MediaItem[];
  topRatedSeries: MediaItem[];
  upcoming: MediaItem[];
  publicDomainArchive: MediaItem[];
  byGenre: Record<number, MediaItem[]>;
}

async function loadEnabledPublicRepos(): Promise<MediaItem[]> {
  const repos = getSavedLegalRepos().filter((r) => r.enabled);
  const results: MediaItem[] = [];
  const seen = new Set<string>();

  const settled = await Promise.allSettled(
    repos.map(async (repo) => {
      if (repo.type === 'archive-collection') {
        const col = repo.url.replace(/^collection:/i, '').trim() || 'feature_films';
        return fetchInternetArchiveCatalog('', col, 10);
      }
      return fetchPublicJsonRepoCatalog(repo.url);
    })
  );

  for (const res of settled) {
    if (res.status === 'fulfilled') {
      for (const item of res.value) {
        const key = `${item.mediaType}:${item.title.toLowerCase()}`;
        if (!seen.has(key)) {
          seen.add(key);
          results.push(item);
        }
      }
    }
  }

  return results.slice(0, 18);
}

export async function fetchHomeFeed(): Promise<HomeFeedData> {
  const archivePromise = loadEnabledPublicRepos().catch(() => [] as MediaItem[]);

  if (!isTmdbConfigured()) {
    const demo = getDemoHomeCollections();
    const [publicDomainArchive, liveMovies, liveSeries] = await Promise.all([
      archivePromise,
      fetchLiveTrendingMovies().catch(() => [] as MediaItem[]),
      fetchLiveTrendingSeries().catch(() => [] as MediaItem[]),
    ]);

    const mergedTrending = [...liveMovies.slice(0, 10), ...demo.trending];
    const mergedPopularMovies = [...liveMovies, ...demo.popularMovies].slice(0, 20);
    const mergedTopSeries = [...liveSeries, ...demo.topRatedSeries].slice(0, 20);

    // Build Hero deck mixing our 3D showcase backdrops + latest live trending releases
    const hero = [...demo.hero.slice(0, 3), ...liveMovies.slice(0, 4)].slice(0, 6);

    const byGenre: Record<number, MediaItem[]> = { ...demo.byGenre };
    for (const gid of [28, 878, 53, 35, 99]) {
      const liveMatches = [...liveMovies, ...liveSeries].filter((m) =>
        m.genreIds.includes(gid)
      );
      const existing = byGenre[gid] ?? [];
      const seen = new Set(existing.map((e) => e.title.toLowerCase()));
      byGenre[gid] = [
        ...liveMatches.filter((m) => !seen.has(m.title.toLowerCase())),
        ...existing,
      ].slice(0, 16);
    }

    return {
      source: 'demo',
      hero,
      trending: mergedTrending.slice(0, 18),
      popularMovies: mergedPopularMovies,
      topRatedSeries: mergedTopSeries,
      upcoming: [...liveMovies.slice(10, 18), ...demo.upcoming].slice(0, 16),
      publicDomainArchive,
      byGenre,
    };
  }

  try {
    const [
      trendingRes,
      popularRes,
      topTvRes,
      upcomingRes,
      actionRes,
      scifiRes,
      thrillerRes,
      comedyRes,
      docRes,
      publicDomainArchive,
    ] = await Promise.all([
      tmdbFetch<{ results: TmdbRawItem[] }>('/trending/all/day'),
      tmdbFetch<{ results: TmdbRawItem[] }>('/movie/popular'),
      tmdbFetch<{ results: TmdbRawItem[] }>('/tv/top_rated'),
      tmdbFetch<{ results: TmdbRawItem[] }>('/movie/upcoming'),
      tmdbFetch<{ results: TmdbRawItem[] }>('/discover/movie', { with_genres: 28, sort_by: 'popularity.desc' }),
      tmdbFetch<{ results: TmdbRawItem[] }>('/discover/movie', { with_genres: 878, sort_by: 'popularity.desc' }),
      tmdbFetch<{ results: TmdbRawItem[] }>('/discover/movie', { with_genres: 53, sort_by: 'popularity.desc' }),
      tmdbFetch<{ results: TmdbRawItem[] }>('/discover/movie', { with_genres: 35, sort_by: 'popularity.desc' }),
      tmdbFetch<{ results: TmdbRawItem[] }>('/discover/movie', { with_genres: 99, sort_by: 'popularity.desc' }),
      archivePromise,
    ]);

    const trending = trendingRes.results
      .filter((r) => r.media_type === 'movie' || r.media_type === 'tv')
      .map((r) => mapTmdbItem(r));

    const hero = trending.filter((item) => Boolean(item.backdropPath)).slice(0, 5);

    return {
      source: 'tmdb',
      hero: hero.length > 0 ? hero : trending.slice(0, 4),
      trending: trending.slice(0, 16),
      popularMovies: popularRes.results.map((r) => mapTmdbItem(r, 'movie')).slice(0, 16),
      topRatedSeries: topTvRes.results.map((r) => mapTmdbItem(r, 'tv')).slice(0, 16),
      upcoming: upcomingRes.results.map((r) => mapTmdbItem(r, 'movie')).slice(0, 16),
      publicDomainArchive,
      byGenre: {
        28: actionRes.results.map((r) => mapTmdbItem(r, 'movie')).slice(0, 14),
        878: scifiRes.results.map((r) => mapTmdbItem(r, 'movie')).slice(0, 14),
        53: thrillerRes.results.map((r) => mapTmdbItem(r, 'movie')).slice(0, 14),
        35: comedyRes.results.map((r) => mapTmdbItem(r, 'movie')).slice(0, 14),
        99: docRes.results.map((r) => mapTmdbItem(r, 'movie')).slice(0, 14),
      },
    };
  } catch {
    const publicDomainArchive = await archivePromise;
    return { source: 'demo', ...getDemoHomeCollections(), publicDomainArchive };
  }
}

export interface SearchResultsData {
  source: 'tmdb' | 'demo';
  items: MediaItem[];
  actors: ActorSummary[];
}

export async function searchAndDiscover(filters: SearchFilters): Promise<SearchResultsData> {
  const q = filters.query.trim();

  if (!isTmdbConfigured()) {
    const base = runDemoSearch(filters);
    if (filters.mediaType !== 'person') {
      try {
        const [archiveItems, liveMovies, liveSeries] = await Promise.all([
          filters.mediaType === 'tv'
            ? Promise.resolve([] as MediaItem[])
            : fetchInternetArchiveCatalog(q, 'feature_films', q ? 10 : 6).catch(() => []),
          q && filters.mediaType !== 'tv'
            ? searchLiveMoviesItunes(q).catch(() => [])
            : filters.mediaType !== 'tv'
            ? fetchLiveTrendingMovies().catch(() => [])
            : Promise.resolve([] as MediaItem[]),
          q && filters.mediaType !== 'movie'
            ? searchLiveSeriesTvMaze(q).catch(() => [])
            : filters.mediaType !== 'movie'
            ? fetchLiveTrendingSeries().catch(() => [])
            : Promise.resolve([] as MediaItem[]),
        ]);

        const combinedExternal = applyClientFilters(
          [...liveMovies, ...liveSeries, ...archiveItems],
          filters
        );
        const existingTitles = new Set(base.items.map((i) => i.title.toLowerCase()));
        const uniqueExternal: MediaItem[] = [];
        for (const item of combinedExternal) {
          const key = item.title.toLowerCase();
          if (!existingTitles.has(key)) {
            existingTitles.add(key);
            uniqueExternal.push(item);
          }
        }
        return {
          ...base,
          items: [...base.items, ...uniqueExternal].slice(0, 36),
        };
      } catch {
        return base;
      }
    }
    return base;
  }

  try {
    if (q) {
      if (filters.mediaType === 'person') {
        const res = await tmdbFetch<{
          results: Array<{
            id: number;
            name: string;
            profile_path: string | null;
            known_for_department?: string;
            known_for?: Array<{ title?: string; name?: string }>;
          }>;
        }>('/search/person', { query: q });

        return {
          source: 'tmdb',
          items: [],
          actors: res.results.slice(0, 20).map((p) => ({
            id: p.id,
            name: p.name,
            profilePath: imgUrl(p.profile_path, 'w500'),
            knownForDepartment: p.known_for_department || 'Acting',
            knownForTitles: p.known_for?.map((k) => k.title || k.name || '').filter(Boolean),
          })),
        };
      }

      const endpoint =
        filters.mediaType === 'movie'
          ? '/search/movie'
          : filters.mediaType === 'tv'
          ? '/search/tv'
          : '/search/multi';

      const res = await tmdbFetch<{
        results: Array<
          TmdbRawItem & {
            profile_path?: string | null;
            known_for_department?: string;
            known_for?: Array<{ title?: string; name?: string }>;
          }
        >;
      }>(endpoint, { query: q });

      const actors: ActorSummary[] = [];
      let items: MediaItem[] = [];

      for (const row of res.results) {
        if (row.media_type === 'person') {
          actors.push({
            id: row.id,
            name: row.name || 'Unknown',
            profilePath: imgUrl(row.profile_path, 'w500'),
            knownForDepartment: row.known_for_department || 'Acting',
            knownForTitles: row.known_for?.map((k) => k.title || k.name || '').filter(Boolean),
          });
        } else {
          const forced =
            filters.mediaType === 'movie'
              ? 'movie'
              : filters.mediaType === 'tv'
              ? 'tv'
              : undefined;
          items.push(mapTmdbItem(row, forced));
        }
      }

      items = applyClientFilters(items, filters);
      return { source: 'tmdb', items, actors: actors.slice(0, 8) };
    }

    // No query -> Discover mode with filters
    if (filters.mediaType === 'person') {
      const res = await tmdbFetch<{
        results: Array<{
          id: number;
          name: string;
          profile_path: string | null;
          known_for_department?: string;
          known_for?: Array<{ title?: string; name?: string }>;
        }>;
      }>('/person/popular');

      return {
        source: 'tmdb',
        items: [],
        actors: res.results.slice(0, 20).map((p) => ({
          id: p.id,
          name: p.name,
          profilePath: imgUrl(p.profile_path, 'w500'),
          knownForDepartment: p.known_for_department || 'Acting',
          knownForTitles: p.known_for?.map((k) => k.title || k.name || '').filter(Boolean),
        })),
      };
    }

    const commonParams: Record<string, string | number | undefined> = {
      sort_by: 'popularity.desc',
      with_genres: filters.genreId ?? undefined,
      'vote_average.gte': filters.minRating > 0 ? filters.minRating : undefined,
      'vote_count.gte': filters.minRating > 0 ? 50 : undefined,
    };

    if (filters.mediaType === 'movie') {
      const res = await tmdbFetch<{ results: TmdbRawItem[] }>('/discover/movie', {
        ...commonParams,
        primary_release_year: filters.year || undefined,
      });
      return { source: 'tmdb', items: res.results.map((r) => mapTmdbItem(r, 'movie')), actors: [] };
    }

    if (filters.mediaType === 'tv') {
      const res = await tmdbFetch<{ results: TmdbRawItem[] }>('/discover/tv', {
        ...commonParams,
        first_air_date_year: filters.year || undefined,
      });
      return { source: 'tmdb', items: res.results.map((r) => mapTmdbItem(r, 'tv')), actors: [] };
    }

    const [mov, tv] = await Promise.all([
      tmdbFetch<{ results: TmdbRawItem[] }>('/discover/movie', {
        ...commonParams,
        primary_release_year: filters.year || undefined,
      }),
      tmdbFetch<{ results: TmdbRawItem[] }>('/discover/tv', {
        ...commonParams,
        first_air_date_year: filters.year || undefined,
      }),
    ]);

    const merged: MediaItem[] = [];
    const maxLen = Math.max(mov.results.length, tv.results.length);
    for (let i = 0; i < maxLen; i++) {
      if (mov.results[i]) merged.push(mapTmdbItem(mov.results[i], 'movie'));
      if (tv.results[i]) merged.push(mapTmdbItem(tv.results[i], 'tv'));
    }

    return { source: 'tmdb', items: merged.slice(0, 24), actors: [] };
  } catch {
    return runDemoSearch(filters);
  }
}

function applyClientFilters(items: MediaItem[], filters: SearchFilters): MediaItem[] {
  return items.filter((item) => {
    if (filters.mediaType === 'movie' && item.mediaType !== 'movie') return false;
    if (filters.mediaType === 'tv' && item.mediaType !== 'tv') return false;
    if (filters.genreId && !item.genreIds.includes(filters.genreId)) return false;
    if (filters.year) {
      const yr = item.releaseDate?.slice(0, 4) || '';
      if (filters.year === 'classic') {
        if (!yr || Number(yr) >= 2000) return false;
      } else if (yr !== filters.year) {
        return false;
      }
    }
    if (filters.minRating > 0 && item.voteAverage < filters.minRating) return false;
    return true;
  });
}

function runDemoSearch(filters: SearchFilters): SearchResultsData {
  const q = filters.query.trim().toLowerCase();
  const actors = getDemoActorsList().filter((a) => {
    if (!q) return filters.mediaType === 'person';
    return (
      a.name.toLowerCase().includes(q) ||
      a.knownForTitles?.some((t) => t.toLowerCase().includes(q))
    );
  });

  if (filters.mediaType === 'person') {
    return { source: 'demo', items: [], actors: q ? actors : getDemoActorsList() };
  }

  let items: MediaItem[] = DEMO_CATALOG.filter((m) => {
    if (!q) return true;
    return (
      m.title.toLowerCase().includes(q) ||
      m.overview.toLowerCase().includes(q) ||
      m.genres?.some((g) => g.toLowerCase().includes(q)) ||
      m.director?.toLowerCase().includes(q) ||
      m.cast.some((c) => c.name.toLowerCase().includes(q))
    );
  });

  items = applyClientFilters(items, filters);
  return { source: 'demo', items, actors: q ? actors : [] };
}

export async function fetchMediaDetail(
  mediaType: MediaType,
  id: number
): Promise<{ source: 'tmdb' | 'demo'; detail: MediaDetail | null }> {
  // Handle live Internet Archive public-domain movies
  if (id >= 900000000 && getArchiveIdentifierForNumericId(id)) {
    const archiveDetail = await fetchArchiveMovieDetail(id);
    if (archiveDetail) {
      return { source: 'demo', detail: archiveDetail };
    }
  }

  // Handle live TVMaze series
  if (mediaType === 'tv' && id >= TVMAZE_SHOW_OFFSET && id < 900000000) {
    const tvDetail = await fetchTvMazeSeriesDetail(id);
    if (tvDetail) {
      return { source: 'demo', detail: tvDetail };
    }
  }

  // Handle live Apple iTunes trending movies (enrich with Internet Archive public-domain mirrors if available)
  if (mediaType === 'movie' && id >= ITUNES_ID_OFFSET && id < TVMAZE_SHOW_OFFSET) {
    const cached = getCachedLiveMovieDetail(id);
    if (cached) {
      const extraMirrors = await discoverPublicDomainMirrorsForTitle(cached.title).catch(() => ({
        sources: [],
        subtitles: [],
      }));
      const mergedSources = [
        ...(cached.sources ?? []),
        ...extraMirrors.sources.filter(
          (s) => !(cached.sources ?? []).some((e) => e.url === s.url)
        ),
      ];
      return {
        source: 'demo',
        detail: {
          ...cached,
          sources: mergedSources.length > 0 ? mergedSources : cached.sources,
          subtitles:
            extraMirrors.subtitles.length > 0 ? extraMirrors.subtitles : cached.subtitles,
        },
      };
    }
  }

  const demoMatch = DEMO_CATALOG.find((m) => m.id === id && m.mediaType === mediaType);
  if (!isTmdbConfigured()) {
    return { source: 'demo', detail: demoMatch ?? null };
  }

  try {
    interface TmdbDetailResp extends TmdbRawItem {
      credits?: {
        cast?: Array<{
          id: number;
          name: string;
          character?: string;
          profile_path?: string | null;
          known_for_department?: string;
        }>;
        crew?: Array<{ job?: string; name: string }>;
      };
      videos?: {
        results?: Array<{
          key: string;
          site: string;
          type: string;
          official?: boolean;
        }>;
      };
      seasons?: Array<{
        id: number;
        season_number: number;
        name: string;
        overview: string;
        air_date: string;
        episode_count: number;
        poster_path: string | null;
      }>;
      similar?: {
        results?: TmdbRawItem[];
      };
    }

    const raw = await tmdbFetch<TmdbDetailResp>(`/${mediaType}/${id}`, {
      append_to_response: 'credits,videos,similar',
    });

    const base = mapTmdbItem(raw, mediaType);
    const videos = raw.videos?.results ?? [];
    const trailer =
      videos.find((v) => v.site === 'YouTube' && v.type === 'Trailer' && v.official) ||
      videos.find((v) => v.site === 'YouTube' && v.type === 'Trailer') ||
      videos.find((v) => v.site === 'YouTube');

    const director =
      raw.credits?.crew?.find((c) => c.job === 'Director')?.name ||
      raw.credits?.crew?.find((c) => c.job === 'Executive Producer')?.name;

    const seasons = raw.seasons
      ?.filter((s) => s.season_number > 0)
      .map((s) => ({
        id: s.id,
        seasonNumber: s.season_number,
        name: s.name,
        overview: s.overview,
        airDate: s.air_date || '',
        episodeCount: s.episode_count,
        posterPath: imgUrl(s.poster_path, 'w500'),
      }));

    // Automatically check Internet Archive for legal public-domain multi-mirror streams
    const publicDomainMirrors =
      mediaType === 'movie'
        ? await discoverPublicDomainMirrorsForTitle(base.title)
        : { sources: [], subtitles: [] };

    const detail: MediaDetail = {
      ...base,
      status: raw.status,
      originalLanguage: raw.original_language,
      director,
      trailerKey: trailer?.key ?? null,
      sources: publicDomainMirrors.sources.length > 0 ? publicDomainMirrors.sources : undefined,
      subtitles: publicDomainMirrors.subtitles.length > 0 ? publicDomainMirrors.subtitles : undefined,
      licenseBadge:
        publicDomainMirrors.sources.length > 0
          ? 'Public Domain Mirrors · Internet Archive'
          : undefined,
      cast: (raw.credits?.cast ?? []).slice(0, 14).map((c) => ({
        id: c.id,
        name: c.name,
        character: c.character || '',
        profilePath: imgUrl(c.profile_path, 'w500'),
        knownForDepartment: c.known_for_department,
      })),
      seasons,
      similar: (raw.similar?.results ?? []).slice(0, 10).map((r) => mapTmdbItem(r, mediaType)),
    };

    return { source: 'tmdb', detail };
  } catch {
    return { source: 'demo', detail: demoMatch ?? null };
  }
}

export async function fetchSeasonEpisodes(
  tvId: number,
  seasonNumber: number
): Promise<Episode[]> {
  const demoMatch = DEMO_CATALOG.find((m) => m.id === tvId && m.mediaType === 'tv');
  if (!isTmdbConfigured()) {
    return (
      demoMatch?.seasons?.find((s) => s.seasonNumber === seasonNumber)?.episodes ?? []
    );
  }

  try {
    interface TmdbSeasonResp {
      episodes?: Array<{
        id: number;
        episode_number: number;
        season_number: number;
        name: string;
        overview: string;
        runtime?: number | null;
        air_date?: string;
        still_path?: string | null;
        vote_average?: number;
      }>;
    }

    const res = await tmdbFetch<TmdbSeasonResp>(`/tv/${tvId}/season/${seasonNumber}`);
    return (res.episodes ?? []).map((ep) => ({
      id: ep.id,
      episodeNumber: ep.episode_number,
      seasonNumber: ep.season_number,
      name: ep.name,
      overview: ep.overview || 'Episode description pending.',
      runtime: ep.runtime || 45,
      airDate: ep.air_date || '',
      stillPath: imgUrl(ep.still_path, 'w500'),
      voteAverage: Number((ep.vote_average ?? 0).toFixed(1)),
    }));
  } catch {
    return (
      demoMatch?.seasons?.find((s) => s.seasonNumber === seasonNumber)?.episodes ?? []
    );
  }
}

export async function fetchActorDetail(
  actorId: number
): Promise<{ source: 'tmdb' | 'demo'; actor: ActorDetail | null }> {
  // Handle live TVMaze cast profiles
  if (actorId >= TVMAZE_ACTOR_OFFSET) {
    const tvActor = await fetchTvMazeActorDetail(actorId);
    if (tvActor) {
      return { source: 'demo', actor: tvActor };
    }
  }

  const demoActor = DEMO_ACTORS[actorId] ?? null;
  if (!isTmdbConfigured()) {
    return { source: 'demo', actor: demoActor };
  }

  try {
    interface TmdbPersonResp {
      id: number;
      name: string;
      biography?: string;
      birthday?: string | null;
      deathday?: string | null;
      place_of_birth?: string | null;
      profile_path?: string | null;
      known_for_department?: string;
      combined_credits?: {
        cast?: Array<TmdbRawItem & { popularity?: number }>;
      };
    }

    const raw = await tmdbFetch<TmdbPersonResp>(`/person/${actorId}`, {
      append_to_response: 'combined_credits',
    });

    const seen = new Set<string>();
    const filmography = (raw.combined_credits?.cast ?? [])
      .filter((c) => c.media_type === 'movie' || c.media_type === 'tv')
      .sort((a, b) => (b.popularity ?? 0) - (a.popularity ?? 0))
      .reduce<MediaItem[]>((acc, item) => {
        const key = `${item.media_type}:${item.id}`;
        if (!seen.has(key)) {
          seen.add(key);
          acc.push(mapTmdbItem(item));
        }
        return acc;
      }, [])
      .slice(0, 24);

    return {
      source: 'tmdb',
      actor: {
        id: raw.id,
        name: raw.name,
        profilePath: imgUrl(raw.profile_path, 'w500'),
        knownForDepartment: raw.known_for_department || 'Acting',
        biography:
          raw.biography?.trim() ||
          'Biography details are currently unavailable for this artist.',
        birthday: raw.birthday ?? null,
        deathday: raw.deathday ?? null,
        placeOfBirth: raw.place_of_birth ?? null,
        filmography,
      },
    };
  } catch {
    return { source: 'demo', actor: demoActor };
  }
}

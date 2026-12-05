import type {
  ActorDetail,
  ActorSummary,
  CastMember,
  Genre,
  MediaDetail,
  MediaItem,
  Season,
  SubtitleTrack,
  VideoSource,
} from '../types/media';

export const ASSETS = {
  heroSciFi: '/src/assets/images/hero_scifi_odyssey_1796235270195.jpg',
  heroNoir: '/src/assets/images/hero_noir_thriller_1796235271328.jpg',
  heroAction: '/src/assets/images/hero_coastal_action_1796235268253.jpg',
  posterLighthouse: '/src/assets/images/poster_lighthouse_mystery_1796235270208.jpg',
  posterFantasy: '/src/assets/images/poster_fantasy_wanderer_1796235272831.jpg',
  posterArctic: '/src/assets/images/poster_arctic_documentary_1796235271077.jpg',
} as const;

export const GENRES: Genre[] = [
  { id: 28, name: 'Action' },
  { id: 878, name: 'Sci-Fi' },
  { id: 53, name: 'Thriller' },
  { id: 35, name: 'Comedy' },
  { id: 99, name: 'Documentary' },
  { id: 18, name: 'Drama' },
  { id: 14, name: 'Fantasy' },
  { id: 27, name: 'Horror' },
  { id: 9648, name: 'Mystery' },
  { id: 16, name: 'Animation' },
];

export const GENRE_MAP: Record<number, string> = Object.fromEntries(
  GENRES.map((g) => [g.id, g.name])
);

const SAMPLE_VTT_SINTEL = `WEBVTT

00:00:04.000 --> 00:00:08.500
In the frozen wastes beyond the northern ridge, a lone traveler presses onward.

00:00:10.000 --> 00:00:15.000
Every step carries the memory of the dragon she rescued—and lost.

00:00:17.500 --> 00:00:22.000
"Are you sure you want to go back up there?"

00:00:24.000 --> 00:00:29.500
"I don't have a choice. It's the only lead I have left."

00:00:34.000 --> 00:00:40.000
Blender Foundation Open Movie · Creative Commons Attribution 3.0`;

const SAMPLE_VTT_TEARS = `WEBVTT

00:00:03.000 --> 00:00:08.000
Amsterdam, four decades after the neural bridge incident.

00:00:10.000 --> 00:00:15.500
"You promised me we were going to space, Thom."

00:00:17.000 --> 00:00:22.000
"Things changed. You know why I couldn't walk away."

00:00:25.000 --> 00:00:31.000
Inside the domed observatory, a countdown begins to rewrite memory itself.

00:00:35.000 --> 00:00:41.000
Tears of Steel · Blender Institute · CC BY 3.0`;

const SAMPLE_VTT_BUNNY = `WEBVTT

00:00:03.000 --> 00:00:08.000
Morning breaks peacefully across the meadow.

00:00:10.000 --> 00:00:15.000
A gentle giant emerges from his burrow to greet the spring air.

00:00:18.000 --> 00:00:24.000
Three mischievous rodents watch closely from the branches overhead.

00:00:28.000 --> 00:00:34.000
Big Buck Bunny · Blender Foundation · Creative Commons`;

const SAMPLE_VTT_ES = `WEBVTT

00:00:04.000 --> 00:00:08.500
Más allá de las crestas heladas, una viajera solitaria continúa su camino.

00:00:10.000 --> 00:00:15.000
Cada paso guarda el recuerdo del dragón que rescató y perdió.

00:00:17.500 --> 00:00:22.000
"¿Estás segura de que quieres volver allá arriba?"

00:00:24.000 --> 00:00:29.500
"No tengo elección. Es la única pista que me queda."`;

const SOURCES_TEARS_OF_STEEL: VideoSource[] = [
  {
    id: 'tos-mp4-720',
    label: '720p Direct MP4 (Google CDN)',
    quality: '720p',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4',
    format: 'mp4',
    license: 'CC BY 3.0 · Blender Foundation',
    downloadable: true,
  },
  {
    id: 'tos-hls-auto',
    label: '1080p Adaptive HLS (Unified)',
    quality: '1080p',
    url: 'https://demo.unified-streaming.com/k8s/features/stable/video/tears-of-steel/tears-of-steel.ism/.m3u8',
    format: 'hls',
    license: 'CC BY 3.0 · Blender Foundation',
    downloadable: false,
  },
  {
    id: 'tos-ia-mp4',
    label: '720p Internet Archive Mirror',
    quality: '720p',
    url: 'https://archive.org/download/TearsOfSteel_2012/tears_of_steel_720p.mp4',
    format: 'mp4',
    license: 'CC BY 3.0 · Archive Mirror',
    downloadable: true,
  },
];

const SOURCES_SINTEL: VideoSource[] = [
  {
    id: 'sintel-mp4-720',
    label: '720p Direct MP4 (Google CDN)',
    quality: '720p',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4',
    format: 'mp4',
    license: 'CC BY 3.0 · Blender Foundation',
    downloadable: true,
  },
  {
    id: 'sintel-hls',
    label: '1080p Adaptive HLS (Bitmovin)',
    quality: '1080p',
    url: 'https://bitdash-a.akamaihd.net/content/sintel/hls/playlist.m3u8',
    format: 'hls',
    license: 'CC BY 3.0 · Blender Foundation',
    downloadable: false,
  },
  {
    id: 'sintel-ia-mp4',
    label: '720p Internet Archive Mirror',
    quality: '720p',
    url: 'https://archive.org/download/Sintel/sintel-2048-surround_512kb.mp4',
    format: 'mp4',
    license: 'CC BY 3.0 · Archive Mirror',
    downloadable: true,
  },
];

const SOURCES_BIG_BUCK_BUNNY: VideoSource[] = [
  {
    id: 'bbb-mp4-720',
    label: '720p Direct MP4 (Google CDN)',
    quality: '720p',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
    format: 'mp4',
    license: 'CC BY 3.0 · Blender Foundation',
    downloadable: true,
  },
  {
    id: 'bbb-hls',
    label: '1080p Adaptive HLS (Mux)',
    quality: '1080p',
    url: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    format: 'hls',
    license: 'CC BY 3.0 · Blender Foundation',
    downloadable: false,
  },
  {
    id: 'bbb-ia-mp4',
    label: '480p Internet Archive Mirror',
    quality: '480p',
    url: 'https://archive.org/download/BigBuckBunny_328/BigBuckBunny_512kb.mp4',
    format: 'mp4',
    license: 'CC BY 3.0 · Archive Mirror',
    downloadable: true,
  },
];

const SOURCES_ELEPHANTS_DREAM: VideoSource[] = [
  {
    id: 'ed-mp4-720',
    label: '720p Direct MP4 (Google CDN)',
    quality: '720p',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
    format: 'mp4',
    license: 'CC BY 2.5 · Orange Open Movie Project',
    downloadable: true,
  },
  {
    id: 'ed-ia-mp4',
    label: '480p Internet Archive Mirror',
    quality: '480p',
    url: 'https://archive.org/download/ElephantsDream/ed_1024_512kb.mp4',
    format: 'mp4',
    license: 'CC BY 2.5 · Archive Mirror',
    downloadable: true,
  },
];

const SOURCES_NIGHT_LIVING_DEAD: VideoSource[] = [
  {
    id: 'notld-mp4-hd',
    label: '720p Archive MP4 (Primary)',
    quality: '720p',
    url: 'https://archive.org/download/night_of_the_living_dead/night_of_the_living_dead.mp4',
    format: 'mp4',
    license: 'Public Domain · Internet Archive',
    downloadable: true,
  },
  {
    id: 'notld-mp4-480',
    label: '480p Archive MP4 (Mirror 2)',
    quality: '480p',
    url: 'https://archive.org/download/night_of_the_living_dead/night_of_the_living_dead_512kb.mp4',
    format: 'mp4',
    license: 'Public Domain · Internet Archive',
    downloadable: true,
  },
  {
    id: 'notld-fallback-720',
    label: '720p Open Cinema Backup',
    quality: '720p',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
    format: 'mp4',
    license: 'CC BY 2.5 · Backup Mirror',
    downloadable: true,
  },
];

const SOURCES_CHARADE: VideoSource[] = [
  {
    id: 'charade-mp4-hd',
    label: '720p Archive MP4 (Primary)',
    quality: '720p',
    url: 'https://archive.org/download/Charade_201507/Charade.mp4',
    format: 'mp4',
    license: 'Public Domain · Internet Archive',
    downloadable: true,
  },
  {
    id: 'charade-mp4-480',
    label: '480p Archive MP4 (Mirror 2)',
    quality: '480p',
    url: 'https://archive.org/download/Charade_201507/Charade_512kb.mp4',
    format: 'mp4',
    license: 'Public Domain · Internet Archive',
    downloadable: true,
  },
  {
    id: 'charade-backup-mp4',
    label: '720p Open Cinema Backup',
    quality: '720p',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4',
    format: 'mp4',
    license: 'CC BY 3.0 · Backup Mirror',
    downloadable: true,
  },
];

const SOURCES_HIS_GIRL_FRIDAY: VideoSource[] = [
  {
    id: 'hgf-mp4-hd',
    label: '720p Archive MP4 (Primary)',
    quality: '720p',
    url: 'https://archive.org/download/his_girl_friday/his_girl_friday.mp4',
    format: 'mp4',
    license: 'Public Domain · Internet Archive',
    downloadable: true,
  },
  {
    id: 'hgf-mp4-480',
    label: '480p Archive MP4 (Mirror 2)',
    quality: '480p',
    url: 'https://archive.org/download/his_girl_friday/his_girl_friday_512kb.mp4',
    format: 'mp4',
    license: 'Public Domain · Internet Archive',
    downloadable: true,
  },
  {
    id: 'hgf-backup-mp4',
    label: '720p Open Cinema Backup',
    quality: '720p',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
    format: 'mp4',
    license: 'CC BY 3.0 · Backup Mirror',
    downloadable: true,
  },
];

const SOURCES_SUBARU_SAMPLE: VideoSource[] = [
  {
    id: 'drive-mp4-720',
    label: '720p Direct MP4 (Google CDN)',
    quality: '720p',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/SubaruOutbackOnStreetAndDirt.mp4',
    format: 'mp4',
    license: 'Open Sample Stream',
    downloadable: true,
  },
  {
    id: 'drive-mp4-480',
    label: '480p Direct MP4 (Mirror 2)',
    quality: '480p',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/WeAreGoingOnBullrun.mp4',
    format: 'mp4',
    license: 'Open Sample Stream',
    downloadable: true,
  },
  {
    id: 'drive-hls-backup',
    label: '1080p Adaptive HLS (Backup)',
    quality: '1080p',
    url: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    format: 'hls',
    license: 'Open HLS Mirror',
    downloadable: false,
  },
];

const SOURCES_DOC_SAMPLE: VideoSource[] = [
  {
    id: 'doc-mp4-720',
    label: '720p Direct MP4 (Google CDN)',
    quality: '720p',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
    format: 'mp4',
    license: 'Open Sample Stream',
    downloadable: true,
  },
  {
    id: 'doc-mp4-mirror2',
    label: '720p Direct MP4 (Mirror 2)',
    quality: '720p',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    format: 'mp4',
    license: 'Open Sample Stream',
    downloadable: true,
  },
  {
    id: 'doc-hls-1080',
    label: '1080p Adaptive HLS (Mux)',
    quality: '1080p',
    url: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    format: 'hls',
    license: 'Open HLS Stream',
    downloadable: false,
  },
];

const SUBS_SINTEL: SubtitleTrack[] = [
  { id: 'sintel-en', label: 'English (CC)', language: 'en', vttContent: SAMPLE_VTT_SINTEL },
  { id: 'sintel-es', label: 'Español', language: 'es', vttContent: SAMPLE_VTT_ES },
];

const SUBS_TEARS: SubtitleTrack[] = [
  { id: 'tears-en', label: 'English (CC)', language: 'en', vttContent: SAMPLE_VTT_TEARS },
];

const SUBS_BUNNY: SubtitleTrack[] = [
  { id: 'bunny-en', label: 'English (CC)', language: 'en', vttContent: SAMPLE_VTT_BUNNY },
];

export const DEMO_ACTORS: Record<number, ActorDetail> = {
  501: {
    id: 501,
    name: 'Derek de Lint',
    profilePath: null,
    knownForDepartment: 'Acting',
    accentHue: '#3B82F6',
    birthday: '1950-07-17',
    placeOfBirth: 'The Hague, Netherlands',
    biography:
      'Dutch film and television actor acclaimed across European and international cinema. Known for his understated intensity in science-fiction dramas and historical thrillers, including his leading role as Old Thom in Blender Institute’s open-source sci-fi landmark Tears of Steel.',
    knownForTitles: ['Tears of Steel', 'Meridian Drift', 'The Glass Meridian'],
    filmography: [],
  },
  502: {
    id: 502,
    name: 'Halina Reijn',
    profilePath: null,
    knownForDepartment: 'Acting & Directing',
    accentHue: '#E11D48',
    birthday: '1975-11-10',
    placeOfBirth: 'Amsterdam, Netherlands',
    biography:
      'Award-winning Dutch actress, writer, and filmmaker whose expressive voice performance anchored the Blender Foundation animated drama Sintel before transitioning to internationally lauded feature directing.',
    knownForTitles: ['Sintel', 'Signal at Cape Finisterre'],
    filmography: [],
  },
  503: {
    id: 503,
    name: 'Duane Jones',
    profilePath: null,
    knownForDepartment: 'Acting',
    accentHue: '#F59E0B',
    birthday: '1937-02-02',
    deathday: '1988-07-22',
    placeOfBirth: 'New York City, New York, USA',
    biography:
      'Pioneering American stage and screen actor best remembered for his landmark, composed lead performance as Ben in George A. Romero’s public-domain horror classic Night of the Living Dead (1968), later serving as a celebrated theatre director and educator.',
    knownForTitles: ['Night of the Living Dead'],
    filmography: [],
  },
  504: {
    id: 504,
    name: 'Audrey Hepburn',
    profilePath: null,
    knownForDepartment: 'Acting',
    accentHue: '#10B981',
    birthday: '1929-05-04',
    deathday: '1993-01-20',
    placeOfBirth: 'Ixelles, Brussels, Belgium',
    biography:
      'Iconic EGOT-winning British actress and humanitarian whose effortless poise illuminated classics of mid-century cinema, including Stanley Donen’s Parisian suspense comedy Charade (1963).',
    knownForTitles: ['Charade'],
    filmography: [],
  },
  505: {
    id: 505,
    name: 'Cary Grant',
    profilePath: null,
    knownForDepartment: 'Acting',
    accentHue: '#6366F1',
    birthday: '1904-01-18',
    deathday: '1986-11-29',
    placeOfBirth: 'Horfield, Bristol, England',
    biography:
      'Master of razor-sharp screwball timing and suave suspense, Cary Grant anchored some of the sharpest dialogue-driven classics in film history, including His Girl Friday (1940) and Charade (1963).',
    knownForTitles: ['Charade', 'His Girl Friday'],
    filmography: [],
  },
  506: {
    id: 506,
    name: 'Rosalind Russell',
    profilePath: null,
    knownForDepartment: 'Acting',
    accentHue: '#EC4899',
    birthday: '1907-06-04',
    deathday: '1976-11-28',
    placeOfBirth: 'Waterbury, Connecticut, USA',
    biography:
      'Five-time Golden Globe winner celebrated for her rapid-fire comic brilliance as ace newspaper reporter Hildy Johnson in Howard Hawks’s His Girl Friday.',
    knownForTitles: ['His Girl Friday'],
    filmography: [],
  },
  507: {
    id: 507,
    name: 'Elena Vance',
    profilePath: null,
    knownForDepartment: 'Acting',
    accentHue: '#14B8A6',
    birthday: '1989-04-14',
    placeOfBirth: 'Reykjavik, Iceland',
    biography:
      'Nordic dramatic lead recognized for brooding coastal thrillers and environmental documentary narration, bringing quiet emotional gravity to prestige limited series.',
    knownForTitles: ['The Glass Meridian', 'Signal at Cape Finisterre', 'Glacial Basalt'],
    filmography: [],
  },
  508: {
    id: 508,
    name: 'Kenji Takahashi',
    profilePath: null,
    knownForDepartment: 'Acting',
    accentHue: '#8B5CF6',
    birthday: '1984-09-22',
    placeOfBirth: 'Osaka, Japan',
    biography:
      'Versatile character actor known for nocturnal neo-noir mysteries and high-stakes international ensemble dramas.',
    knownForTitles: ['Midnight Harbour', 'The Glass Meridian', 'Elephants Dream'],
    filmography: [],
  },
};

const CAST_LIST: Record<number, CastMember> = Object.fromEntries(
  Object.values(DEMO_ACTORS).map((a) => [
    a.id,
    {
      id: a.id,
      name: a.name,
      character: '',
      profilePath: a.profilePath,
      knownForDepartment: a.knownForDepartment,
      accentHue: a.accentHue,
    },
  ])
);

function makeCast(entries: Array<[number, string]>): CastMember[] {
  return entries.map(([id, character]) => ({
    ...CAST_LIST[id],
    character,
  }));
}

function makeSeriesSeasons(
  seriesId: number,
  stillA: string | null,
  stillB: string | null,
  sourcesA: VideoSource[],
  sourcesB: VideoSource[],
  seasonTitles: Array<{
    seasonNumber: number;
    year: string;
    overview: string;
    episodes: Array<{ name: string; overview: string; runtime: number; rating: number }>;
  }>
): Season[] {
  return seasonTitles.map((s) => ({
    id: seriesId * 100 + s.seasonNumber,
    seasonNumber: s.seasonNumber,
    name: `Season ${s.seasonNumber}`,
    overview: s.overview,
    airDate: `${s.year}-01-12`,
    episodeCount: s.episodes.length,
    posterPath: stillA,
    episodes: s.episodes.map((ep, idx) => ({
      id: seriesId * 1000 + s.seasonNumber * 100 + (idx + 1),
      episodeNumber: idx + 1,
      seasonNumber: s.seasonNumber,
      name: ep.name,
      overview: ep.overview,
      runtime: ep.runtime,
      airDate: `${s.year}-0${Math.min(9, idx + 1)}-14`,
      stillPath: idx % 2 === 0 ? stillA : stillB,
      voteAverage: ep.rating,
      sources: idx % 2 === 0 ? sourcesA : sourcesB,
    })),
  }));
}

export const DEMO_CATALOG: MediaDetail[] = [
  {
    id: 101,
    mediaType: 'movie',
    title: 'Tears of Steel',
    tagline: 'Memory is the last frontier.',
    overview:
      'In a futuristic Amsterdam overshadowed by robotic sentinels, a group of warriors and scientists gather at the Oude Kerk to stage a crucial event from the past—hoping to save the world from destructive robots by confronting a fractured love.',
    posterPath: ASSETS.heroSciFi,
    backdropPath: ASSETS.heroSciFi,
    releaseDate: '2012-09-26',
    voteAverage: 8.4,
    voteCount: 1842,
    genreIds: [878, 28, 18],
    genres: ['Sci-Fi', 'Action', 'Drama'],
    runtime: 12,
    trailerKey: 'R6MlUcmOul8',
    sources: SOURCES_TEARS_OF_STEEL,
    subtitles: SUBS_TEARS,
    licenseBadge: 'CC BY 3.0 · Blender Foundation',
    director: 'Ian Hubert',
    palette: ['#131B2E', '#4338CA'],
    status: 'Released',
    originalLanguage: 'en',
    cast: makeCast([
      [501, 'Old Thom'],
      [508, 'Barley'],
      [507, 'Celia'],
    ]),
  },
  {
    id: 102,
    mediaType: 'movie',
    title: 'Midnight Harbour',
    tagline: 'Every rain-soaked alley keeps a witness.',
    overview:
      'When an archival film restorer discovers an unedited reel hidden inside a shuttered dockside theatre, a midnight walk through rain-swept city streets pulls him into a decades-old disappearance.',
    posterPath: ASSETS.posterLighthouse,
    backdropPath: ASSETS.heroNoir,
    releaseDate: '2025-10-18',
    voteAverage: 8.7,
    voteCount: 2410,
    genreIds: [53, 9648, 18],
    genres: ['Thriller', 'Mystery', 'Drama'],
    runtime: 118,
    trailerKey: 'eRsGyueVLvQ',
    sources: SOURCES_ELEPHANTS_DREAM,
    subtitles: SUBS_TEARS,
    licenseBadge: 'Open Cinema Sample Stream',
    director: 'Sora Watanabe',
    palette: ['#18121B', '#9F1239'],
    status: 'Released',
    originalLanguage: 'en',
    cast: makeCast([
      [508, 'Inspector Sato'],
      [507, 'Clara Lind'],
      [501, 'Arthur Bell'],
    ]),
  },
  {
    id: 201,
    mediaType: 'tv',
    title: 'The Glass Meridian',
    tagline: 'Trust fractures at the shoreline.',
    overview:
      'Along a fog-bound Atlantic highway, a maritime insurance investigator uncovers a clandestine smuggling route linking ghost freighters, coastal telemetry stations, and a vanished diplomat.',
    posterPath: ASSETS.heroAction,
    backdropPath: ASSETS.heroAction,
    releaseDate: '2025-03-14',
    voteAverage: 8.9,
    voteCount: 3120,
    genreIds: [28, 53, 18],
    genres: ['Action', 'Thriller', 'Drama'],
    runtime: 52,
    numberOfSeasons: 2,
    trailerKey: 'R6MlUcmOul8',
    sources: SOURCES_SUBARU_SAMPLE,
    subtitles: SUBS_TEARS,
    licenseBadge: 'Open Series Demo · Playable Episodes',
    director: 'Maren Solberg',
    palette: ['#0F1A26', '#1D4ED8'],
    status: 'Returning Series',
    originalLanguage: 'en',
    cast: makeCast([
      [507, 'Freja Lindqvist'],
      [508, 'Kenji Mori'],
      [501, 'Director Henrik'],
    ]),
    seasons: makeSeriesSeasons(
      201,
      ASSETS.heroAction,
      ASSETS.heroNoir,
      SOURCES_SUBARU_SAMPLE,
      SOURCES_TEARS_OF_STEEL,
      [
        {
          seasonNumber: 1,
          year: '2025',
          overview: 'A routine coastal salvage claim spirals into an international chase across the North Atlantic.',
          episodes: [
            {
              name: 'Low Visibility',
              overview: 'An abandoned coupe found idling on the cliff highway leads Freja to a scrambled marine beacon.',
              runtime: 54,
              rating: 8.8,
            },
            {
              name: 'Dead Reckoning',
              overview: 'In a rain-drenched port town, Kenji decrypts a shipping ledger erased from customs archives.',
              runtime: 51,
              rating: 8.7,
            },
            {
              name: 'The Third Buoy',
              overview: 'A midnight rendezvous at the outer lighthouse exposes who inside the ministry ordered the blackout.',
              runtime: 56,
              rating: 9.1,
            },
            {
              name: 'Meridian Line',
              overview: 'With coastal roads sealed, Freja races the incoming storm to intercept the last ferry out.',
              runtime: 58,
              rating: 9.2,
            },
          ],
        },
        {
          seasonNumber: 2,
          year: '2026',
          overview: 'Six months later, a new signal surfaces from a decommissioned observatory in the Faroe Islands.',
          episodes: [
            {
              name: 'Cold Latitude',
              overview: 'A coded distress broadcast draws the team back to the northern archipelago.',
              runtime: 52,
              rating: 8.9,
            },
            {
              name: 'Glass Harbour',
              overview: 'Old alliances fracture when an unscheduled tanker docks before dawn.',
              runtime: 55,
              rating: 9.0,
            },
            {
              name: 'Whiteout',
              overview: 'Trapped inside the relay station, Freja must decide which ledger to burn.',
              runtime: 57,
              rating: 9.3,
            },
          ],
        },
      ]
    ),
  },
  {
    id: 103,
    mediaType: 'movie',
    title: 'Sintel',
    tagline: 'Some bonds outlast the winter.',
    overview:
      'A lonely young woman named Sintel searches across harsh mountain wastes for Scales, the baby dragon she once rescued and raised—only to confront a devastating truth at the journey’s end.',
    posterPath: ASSETS.posterFantasy,
    backdropPath: ASSETS.posterFantasy,
    releaseDate: '2010-09-30',
    voteAverage: 8.6,
    voteCount: 2940,
    genreIds: [14, 16, 28],
    genres: ['Fantasy', 'Animation', 'Action'],
    runtime: 15,
    trailerKey: 'eRsGyueVLvQ',
    sources: SOURCES_SINTEL,
    subtitles: SUBS_SINTEL,
    licenseBadge: 'CC BY 3.0 · Blender Foundation',
    director: 'Colin Levy',
    palette: ['#13241D', '#B45309'],
    status: 'Released',
    originalLanguage: 'en',
    cast: makeCast([
      [502, 'Sintel (Voice)'],
      [501, 'Shaman (Voice)'],
    ]),
  },
  {
    id: 104,
    mediaType: 'movie',
    title: 'Night of the Living Dead',
    tagline: 'They won’t stay dead.',
    overview:
      'Seven strangers barricade themselves inside a remote Pennsylvania farmhouse as an inexplicable phenomenon brings the recently deceased back to life. George A. Romero’s landmark 1968 independent classic, preserved in the public domain.',
    posterPath: null,
    backdropPath: ASSETS.heroNoir,
    releaseDate: '1968-10-01',
    voteAverage: 8.1,
    voteCount: 3890,
    genreIds: [27, 53],
    genres: ['Horror', 'Thriller'],
    runtime: 96,
    trailerKey: 'H91BxkBXttE',
    sources: SOURCES_NIGHT_LIVING_DEAD,
    subtitles: SUBS_TEARS,
    licenseBadge: 'Public Domain · Internet Archive',
    director: 'George A. Romero',
    palette: ['#17171B', '#52525B'],
    status: 'Released',
    originalLanguage: 'en',
    cast: makeCast([[503, 'Ben']]),
  },
  {
    id: 105,
    mediaType: 'movie',
    title: 'Charade',
    tagline: 'How do you shave a man who has four names?',
    overview:
      'Romance, espionage, and razor-sharp wit collide in Paris when Reggie Lampert returns from holiday to discover her husband murdered and a missing quarter-million dollars coveted by three relentless strangers.',
    posterPath: null,
    backdropPath: ASSETS.heroAction,
    releaseDate: '1963-12-05',
    voteAverage: 8.3,
    voteCount: 2680,
    genreIds: [53, 35, 9648],
    genres: ['Thriller', 'Comedy', 'Mystery'],
    runtime: 113,
    trailerKey: '1G14F8n9-lY',
    sources: SOURCES_CHARADE,
    subtitles: SUBS_BUNNY,
    licenseBadge: 'Public Domain · Internet Archive',
    director: 'Stanley Donen',
    palette: ['#24131E', '#BE123C'],
    status: 'Released',
    originalLanguage: 'en',
    cast: makeCast([
      [504, 'Regina Lampert'],
      [505, 'Peter Joshua'],
    ]),
  },
  {
    id: 106,
    mediaType: 'movie',
    title: 'Big Buck Bunny',
    tagline: 'Big heart. Bigger payback.',
    overview:
      'A gentle, oversized forest rabbit tries to enjoy a quiet spring morning until three relentless woodland pranksters push his patience past the breaking point.',
    posterPath: null,
    backdropPath: ASSETS.posterFantasy,
    releaseDate: '2008-04-10',
    voteAverage: 7.9,
    voteCount: 2150,
    genreIds: [35, 16],
    genres: ['Comedy', 'Animation'],
    runtime: 10,
    trailerKey: 'YE7VzlLtp-4',
    sources: SOURCES_BIG_BUCK_BUNNY,
    subtitles: SUBS_BUNNY,
    licenseBadge: 'CC BY 3.0 · Blender Foundation',
    director: 'Sacha Goedegebure',
    palette: ['#12261F', '#059669'],
    status: 'Released',
    originalLanguage: 'en',
    cast: makeCast([[502, 'Narrator']]),
  },
  {
    id: 202,
    mediaType: 'tv',
    title: 'Glacial Basalt',
    tagline: 'Where fire meets the oldest ice on Earth.',
    overview:
      'An intimate four-part natural history documentary tracing meltwater rivers across Iceland’s black volcanic sandurs, following glaciologists and sound recordists through the Arctic polar night.',
    posterPath: ASSETS.posterArctic,
    backdropPath: ASSETS.posterArctic,
    releaseDate: '2025-11-04',
    voteAverage: 9.0,
    voteCount: 1540,
    genreIds: [99],
    genres: ['Documentary'],
    runtime: 48,
    numberOfSeasons: 1,
    trailerKey: 'YE7VzlLtp-4',
    sources: SOURCES_DOC_SAMPLE,
    subtitles: SUBS_BUNNY,
    licenseBadge: 'Open Documentary Series',
    director: 'Nora Lind',
    palette: ['#0E1C22', '#0284C7'],
    status: 'Ended',
    originalLanguage: 'en',
    cast: makeCast([[507, 'Narrator']]),
    seasons: makeSeriesSeasons(
      202,
      ASSETS.posterArctic,
      ASSETS.posterLighthouse,
      SOURCES_DOC_SAMPLE,
      SOURCES_BIG_BUCK_BUNNY,
      [
        {
          seasonNumber: 1,
          year: '2025',
          overview: 'Four luminous chapters filmed over eighteen months along the Vatnajökull ice cap.',
          episodes: [
            {
              name: 'Braided Rivers',
              overview: 'Aerial cinematography maps how mineral-rich glacial melt reshapes volcanic plains daily.',
              runtime: 47,
              rating: 9.0,
            },
            {
              name: 'Sub-Zero Acoustics',
              overview: 'Hydrophones lowered beneath blue ice capture the resonant symphony of shifting glaciers.',
              runtime: 49,
              rating: 9.1,
            },
            {
              name: 'The Black Coast',
              overview: 'Storm surges meet basalt sea stacks where migratory seabirds claim shelter.',
              runtime: 46,
              rating: 8.8,
            },
            {
              name: 'First Light',
              overview: 'As the winter solstice fades, field researchers compare fifty years of core samples.',
              runtime: 51,
              rating: 9.2,
            },
          ],
        },
      ]
    ),
  },
  {
    id: 203,
    mediaType: 'tv',
    title: 'Signal at Cape Finisterre',
    tagline: 'The lighthouse hasn’t been manned since 1998.',
    overview:
      'When automated weather stations along the rocky coast begin transmitting Morse coordinates from a decommissioned stone lighthouse, two acoustic engineers spend a winter storm unraveling the signal.',
    posterPath: ASSETS.posterLighthouse,
    backdropPath: ASSETS.posterLighthouse,
    releaseDate: '2024-09-20',
    voteAverage: 8.8,
    voteCount: 2290,
    genreIds: [9648, 878, 53],
    genres: ['Mystery', 'Sci-Fi', 'Thriller'],
    runtime: 50,
    numberOfSeasons: 2,
    trailerKey: 'R6MlUcmOul8',
    sources: SOURCES_TEARS_OF_STEEL,
    subtitles: SUBS_TEARS,
    licenseBadge: 'Open Series Demo · Playable Episodes',
    director: 'Lukas Meyer',
    palette: ['#0F1F21', '#0D9488'],
    status: 'Returning Series',
    originalLanguage: 'en',
    cast: makeCast([
      [507, 'Dr. Astrid Holm'],
      [502, 'Mira Vermeer'],
      [501, 'Keeper Vance'],
    ]),
    seasons: makeSeriesSeasons(
      203,
      ASSETS.posterLighthouse,
      ASSETS.heroSciFi,
      SOURCES_TEARS_OF_STEEL,
      SOURCES_ELEPHANTS_DREAM,
      [
        {
          seasonNumber: 1,
          year: '2024',
          overview: 'A routine beacon inspection turns into an investigation of an atmospheric anomaly.',
          episodes: [
            {
              name: '42°52′ North',
              overview: 'Astrid arrives at the cliffside station as the aurora turns an unnatural shade of crimson.',
              runtime: 52,
              rating: 8.7,
            },
            {
              name: 'Harmonic Drift',
              overview: 'Tape logs from 1998 reveal the exact same signal recorded minutes before the evacuation.',
              runtime: 49,
              rating: 8.9,
            },
            {
              name: 'Lantern Room',
              overview: 'Mira decodes the repeating cadence inside the Fresnel lens housing.',
              runtime: 54,
              rating: 9.1,
            },
          ],
        },
        {
          seasonNumber: 2,
          year: '2026',
          overview: 'The transmission expands to three North Sea buoys.',
          episodes: [
            {
              name: 'Echo Bearing',
              overview: 'A deep-water cable survey discovers an unmapped acoustic trench.',
              runtime: 51,
              rating: 8.8,
            },
            {
              name: 'Still Water',
              overview: 'The team faces a choice between shutting down the array or answering back.',
              runtime: 55,
              rating: 9.0,
            },
          ],
        },
      ]
    ),
  },
  {
    id: 107,
    mediaType: 'movie',
    title: 'His Girl Friday',
    tagline: 'Headline romance at 240 words a minute.',
    overview:
      'Cynical newspaper editor Walter Burns tries every trick in the pressroom to keep his star reporter—and ex-wife—Hildy Johnson from remarrying and leaving journalism behind on the eve of a major political scandal.',
    posterPath: null,
    backdropPath: ASSETS.heroNoir,
    releaseDate: '1940-01-11',
    voteAverage: 8.2,
    voteCount: 1920,
    genreIds: [35, 18],
    genres: ['Comedy', 'Drama'],
    runtime: 92,
    trailerKey: '1G14F8n9-lY',
    sources: SOURCES_HIS_GIRL_FRIDAY,
    subtitles: SUBS_BUNNY,
    licenseBadge: 'Public Domain · Internet Archive',
    director: 'Howard Hawks',
    palette: ['#221A14', '#D97706'],
    status: 'Released',
    originalLanguage: 'en',
    cast: makeCast([
      [505, 'Walter Burns'],
      [506, 'Hildy Johnson'],
    ]),
  },
  {
    id: 108,
    mediaType: 'movie',
    title: 'Elephants Dream',
    tagline: 'Inside the machine, perception bends.',
    overview:
      'Two travelers, Proog and Emo, navigate the surreal, shifting interior of an infinite mechanical world—each perceiving the architecture in irreconcilably different ways.',
    posterPath: null,
    backdropPath: ASSETS.heroSciFi,
    releaseDate: '2006-03-24',
    voteAverage: 7.5,
    voteCount: 1120,
    genreIds: [878, 16, 14],
    genres: ['Sci-Fi', 'Animation', 'Fantasy'],
    runtime: 11,
    trailerKey: 'TLkA0RELQ1g',
    sources: SOURCES_ELEPHANTS_DREAM,
    subtitles: SUBS_TEARS,
    licenseBadge: 'CC BY 2.5 · Orange Open Movie',
    director: 'Bassam Kurdali',
    palette: ['#1A1626', '#7C3AED'],
    status: 'Released',
    originalLanguage: 'en',
    cast: makeCast([[508, 'Emo (Voice)']]),
  },
  {
    id: 109,
    mediaType: 'movie',
    title: 'Meridian Drift',
    tagline: 'Beyond Saturn’s rings, silence carries further.',
    overview:
      'A deep-space cartographer stranded on an uncharted basalt moon restores a damaged orbital relay before the sixty-day twilight plunges the canyon into absolute freeze.',
    posterPath: null,
    backdropPath: ASSETS.heroSciFi,
    releaseDate: '2027-02-19',
    voteAverage: 8.5,
    voteCount: 980,
    genreIds: [878, 18, 28],
    genres: ['Sci-Fi', 'Drama', 'Action'],
    runtime: 134,
    trailerKey: 'R6MlUcmOul8',
    sources: SOURCES_TEARS_OF_STEEL,
    subtitles: SUBS_TEARS,
    licenseBadge: 'Upcoming · Preview Stream',
    director: 'claire Delacroix',
    palette: ['#101828', '#3B82F6'],
    status: 'Upcoming',
    originalLanguage: 'en',
    cast: makeCast([
      [501, 'Commander Voss'],
      [507, 'Dr. Linnea Sol'],
    ]),
  },
  {
    id: 110,
    mediaType: 'movie',
    title: 'Last Ferry to Trieste',
    tagline: 'Two couriers. One coastal road.',
    overview:
      'Set over a single misty dusk along the Adriatic cliffside, a retired getaway driver agrees to deliver an unmarked film canister across three border checkpoints before midnight.',
    posterPath: null,
    backdropPath: ASSETS.heroAction,
    releaseDate: '2027-04-09',
    voteAverage: 8.3,
    voteCount: 740,
    genreIds: [28, 53],
    genres: ['Action', 'Thriller'],
    runtime: 109,
    trailerKey: 'eRsGyueVLvQ',
    sources: SOURCES_SUBARU_SAMPLE,
    subtitles: SUBS_SINTEL,
    licenseBadge: 'Upcoming · Preview Stream',
    director: 'Matteo Conti',
    palette: ['#131B22', '#0EA5E9'],
    status: 'Upcoming',
    originalLanguage: 'en',
    cast: makeCast([
      [508, 'Marco'],
      [502, 'Elena'],
    ]),
  },
  {
    id: 111,
    mediaType: 'movie',
    title: 'The Quiet Archive',
    tagline: 'Every lost frame leaves an echo.',
    overview:
      'Filmed across nitrate vaults in Bologna, Oslo, and Kyoto, this documentary celebrates the preservationists rescuing century-old silent reels from vinegar syndrome before they vanish forever.',
    posterPath: null,
    backdropPath: ASSETS.posterArctic,
    releaseDate: '2026-08-28',
    voteAverage: 8.6,
    voteCount: 830,
    genreIds: [99],
    genres: ['Documentary'],
    runtime: 94,
    trailerKey: 'YE7VzlLtp-4',
    sources: SOURCES_DOC_SAMPLE,
    subtitles: SUBS_BUNNY,
    licenseBadge: 'Open Documentary Sample',
    director: 'Hana Kurosawa',
    palette: ['#191714', '#A16207'],
    status: 'Released',
    originalLanguage: 'en',
    cast: makeCast([
      [501, 'Self — Film Historian'],
      [507, 'Narrator'],
    ]),
  },
  {
    id: 204,
    mediaType: 'tv',
    title: 'Night Desk',
    tagline: 'The city prints its secrets at 3 a.m.',
    overview:
      'A whip-smart ensemble workplace comedy set in the basement copy desk of a fiercely independent metropolitan newspaper fighting to stay print-first in the digital era.',
    posterPath: null,
    backdropPath: ASSETS.heroNoir,
    releaseDate: '2025-05-12',
    voteAverage: 8.4,
    voteCount: 1620,
    genreIds: [35, 18],
    genres: ['Comedy', 'Drama'],
    runtime: 32,
    numberOfSeasons: 1,
    trailerKey: '1G14F8n9-lY',
    sources: SOURCES_BIG_BUCK_BUNNY,
    subtitles: SUBS_BUNNY,
    licenseBadge: 'Open Series Demo · Playable Episodes',
    director: 'Samir Patel',
    palette: ['#21151B', '#E11D48'],
    status: 'Returning Series',
    originalLanguage: 'en',
    cast: makeCast([
      [506, 'Chief Editor Clara'],
      [505, 'Managing Desk Lou'],
    ]),
    seasons: makeSeriesSeasons(
      204,
      ASSETS.heroNoir,
      ASSETS.heroAction,
      SOURCES_BIG_BUCK_BUNNY,
      SOURCES_HIS_GIRL_FRIDAY,
      [
        {
          seasonNumber: 1,
          year: '2025',
          overview: 'Late deadlines, broken espresso machines, and accidental front-page scoops.',
          episodes: [
            {
              name: 'Stop the Press (Again)',
              overview: 'A typo on the municipal budget forces the midnight team to rewrite page one in twenty minutes.',
              runtime: 31,
              rating: 8.3,
            },
            {
              name: 'Off the Record',
              overview: 'An anonymous tip arrives via pneumatic tube nobody knew still worked.',
              runtime: 33,
              rating: 8.6,
            },
            {
              name: 'Sunday Edition',
              overview: 'The crossword editor hides a resignation letter inside 14-Across.',
              runtime: 34,
              rating: 8.8,
            },
          ],
        },
      ]
    ),
  },
];

// Wire up actor filmographies automatically from DEMO_CATALOG
for (const actor of Object.values(DEMO_ACTORS)) {
  actor.filmography = DEMO_CATALOG.filter((item) =>
    item.cast.some((c) => c.id === actor.id)
  );
}

// Wire up similar items
for (const item of DEMO_CATALOG) {
  item.similar = DEMO_CATALOG.filter(
    (other) =>
      other.id !== item.id &&
      other.genreIds.some((g) => item.genreIds.includes(g))
  ).slice(0, 6);
}

export const HERO_FEATURED_IDS = [101, 201, 102, 103];

export function getDemoHomeCollections(): {
  hero: MediaItem[];
  trending: MediaItem[];
  popularMovies: MediaItem[];
  topRatedSeries: MediaItem[];
  upcoming: MediaItem[];
  byGenre: Record<number, MediaItem[]>;
} {
  const hero = HERO_FEATURED_IDS.map((id) =>
    DEMO_CATALOG.find((m) => m.id === id)
  ).filter((m): m is MediaDetail => Boolean(m));

  const trending = [
    DEMO_CATALOG.find((m) => m.id === 101)!,
    DEMO_CATALOG.find((m) => m.id === 201)!,
    DEMO_CATALOG.find((m) => m.id === 103)!,
    DEMO_CATALOG.find((m) => m.id === 202)!,
    DEMO_CATALOG.find((m) => m.id === 102)!,
    DEMO_CATALOG.find((m) => m.id === 203)!,
    DEMO_CATALOG.find((m) => m.id === 105)!,
    DEMO_CATALOG.find((m) => m.id === 104)!,
  ];

  const popularMovies = DEMO_CATALOG.filter((m) => m.mediaType === 'movie');
  const topRatedSeries = DEMO_CATALOG.filter((m) => m.mediaType === 'tv').sort(
    (a, b) => b.voteAverage - a.voteAverage
  );
  const upcoming = DEMO_CATALOG.filter(
    (m) => m.status === 'Upcoming' || m.releaseDate >= '2026-01-01'
  );

  const byGenre: Record<number, MediaItem[]> = {
    28: DEMO_CATALOG.filter((m) => m.genreIds.includes(28)),
    878: DEMO_CATALOG.filter((m) => m.genreIds.includes(878)),
    53: DEMO_CATALOG.filter((m) => m.genreIds.includes(53)),
    35: DEMO_CATALOG.filter((m) => m.genreIds.includes(35)),
    99: DEMO_CATALOG.filter((m) => m.genreIds.includes(99)),
  };

  return { hero, trending, popularMovies, topRatedSeries, upcoming, byGenre };
}

export function getDemoActorsList(): ActorSummary[] {
  return Object.values(DEMO_ACTORS);
}

/** Public-domain / Creative Commons legal sample streams available for instant one-click play or offline download */
export const PUBLIC_DOMAIN_LIBRARY = DEMO_CATALOG.filter(
  (m) => m.sources && m.sources.some((s) => s.downloadable)
);

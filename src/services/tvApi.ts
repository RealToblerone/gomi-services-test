// TV Section API Services - AniList GraphQL & AniSkip
import type { TVMediaItem, AniListMedia, AniSkipResponse, AniSkipEntry } from '@/types'

// CORS proxy for images - using images.weserv.nl which supports CORS
function proxyImageUrl(url: string): string {
  if (!url) return ''
  // Remove protocol for weserv
  const cleanUrl = url.replace(/^https?:\/\//, '')
  return `https://images.weserv.nl/?url=${cleanUrl}&w=300&h=450&fit=cover&output=webp`
}

function proxyBackdropUrl(url: string): string {
  if (!url) return ''
  const cleanUrl = url.replace(/^https?:\/\//, '')
  return `https://images.weserv.nl/?url=${cleanUrl}&w=1280&h=720&fit=cover&output=webp`
}

// ============================================================================
// AniList GraphQL API
// ============================================================================

const ANILIST_URL = 'https://graphql.anilist.co'

const ANILIST_QUERY = `
  query ($search: String, $page: Int, $perPage: Int, $type: MediaType, $format: MediaFormat, $status: MediaStatus, $season: MediaSeason, $seasonYear: Int, $genre: String, $sort: [MediaSort]) {
    Page(page: $page, perPage: $perPage) {
      pageInfo { total, currentPage, lastPage, hasNextPage, perPage }
      media(search: $search, type: $type, format: $format, status: $status, season: $season, seasonYear: $seasonYear, genre: $genre, sort: $sort) {
        id
        idMal
        title { romaji english native userPreferred }
        description
        coverImage { extraLarge large medium color }
        bannerImage
        type
        format
        status
        episodes
        duration
        chapters
        volumes
        countryOfOrigin
        source
        genres
        tags { id name description category rank isGeneralSpoiler isMediaSpoiler isAdult }
        averageScore
        meanScore
        popularity
        favourites
        startDate { year month day }
        endDate { year month day }
        season
        seasonYear
        studios { edges { node { id name isAnimationStudio siteUrl } isMain } nodes { id name isAnimationStudio siteUrl } }
        trailer { id site thumbnail }
        externalLinks { id url site type language color icon notes isDisabled }
        relations { edges { node { id title { romaji english native } type format status episodes coverImage { large } } relationType } }
        characters { edges { node { id name { romaji english native } image { large medium } description } role voiceActors { id name { romaji english native } image { large } language } } }
        staff { edges { node { id name { romaji english native } image { large } description } role } }
        streamingEpisodes { title thumbnail url site }
        nextAiringEpisode { id airingAt timeUntilAiring episode }
      }
    }
  }
`

const ANILIST_DETAIL_QUERY = `
  query ($id: Int) {
    Media(id: $id) {
      id
      idMal
      title { romaji english native userPreferred }
      description
      coverImage { extraLarge large medium color }
      bannerImage
      type
      format
      status
      episodes
      duration
      chapters
      volumes
      countryOfOrigin
      source
      genres
      tags { id name description category rank isGeneralSpoiler isMediaSpoiler isAdult }
      averageScore
      meanScore
      popularity
      favourites
      startDate { year month day }
      endDate { year month day }
      season
      seasonYear
      studios { edges { node { id name isAnimationStudio siteUrl } isMain } nodes { id name isAnimationStudio siteUrl } }
      trailer { id site thumbnail }
      externalLinks { id url site type language color icon notes isDisabled }
      relations { edges { node { id title { romaji english native } type format status episodes coverImage { large } } relationType } }
      characters { edges { node { id name { romaji english native } image { large medium } description } role voiceActors { id name { romaji english native } image { large } language } } }
      staff { edges { node { id name { romaji english native } image { large } description } role } }
      streamingEpisodes { title thumbnail url site }
      nextAiringEpisode { id airingAt timeUntilAiring episode }
    }
  }
`

interface AniListPageInfo {
  total: number
  currentPage: number
  lastPage: number
  hasNextPage: boolean
  perPage: number
}

interface AniListPageResponse {
  Page: {
    pageInfo: AniListPageInfo
    media: AniListMedia[]
  }
}

interface AniListSingleResponse {
  Media: AniListMedia
}

async function anilistFetch(query: string, variables: Record<string, unknown>): Promise<AniListPageResponse | AniListSingleResponse> {
  const res = await fetch(ANILIST_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
    body: JSON.stringify({ query, variables }),
  })
  if (!res.ok) throw new Error('AniList API error: ' + res.statusText)
  const data = await res.json()
  if (data.errors) throw new Error(data.errors.map((e: { message: string }) => e.message).join(', '))
  return data
}

export async function searchAniList(params: {
  search?: string
  page?: number
  perPage?: number
  type?: 'ANIME' | 'MANGA'
  format?: string
  status?: string
  season?: string
  seasonYear?: number
  genre?: string
  sort?: string[]
}): Promise<{ results: TVMediaItem[]; total: number; page: number; totalPages: number }> {
  const variables = {
    search: params.search,
    page: params.page || 1,
    perPage: params.perPage || 20,
    type: params.type,
    format: params.format,
    status: params.status,
    season: params.season,
    seasonYear: params.seasonYear,
    genre: params.genre,
    sort: params.sort || ['POPULARITY_DESC'],
  }
  const data = await anilistFetch(ANILIST_QUERY, variables) as AniListPageResponse
  const media = data.Page.media
  return {
    results: media.map(mapAniListToTVMedia),
    total: data.Page.pageInfo.total,
    page: data.Page.pageInfo.currentPage,
    totalPages: data.Page.pageInfo.lastPage,
  }
}

export async function getAniListDetail(id: number): Promise<TVMediaItem | null> {
  try {
    const data = await anilistFetch(ANILIST_DETAIL_QUERY, { id }) as AniListSingleResponse
    return mapAniListToTVMedia(data.Media)
  } catch {
    return null
  }
}

function mapAniListToTVMedia(media: AniListMedia): TVMediaItem {
  const title = media.title.userPreferred || media.title.english || media.title.romaji || media.title.native
  const rawPosterPath = media.coverImage.extraLarge || media.coverImage.large || media.coverImage.medium
  const rawBackdropPath = media.bannerImage || media.coverImage.extraLarge
  const posterPath = rawPosterPath ? proxyImageUrl(rawPosterPath) : ''
  const backdropPath = rawBackdropPath ? proxyBackdropUrl(rawBackdropPath) : ''
  const releaseDate = media.startDate?.year ? `${media.startDate.year}-${String(media.startDate.month || 1).padStart(2, '0')}-${String(media.startDate.day || 1).padStart(2, '0')}` : undefined
  const firstAirDate = releaseDate
  const genres = media.genres.map((g, i) => ({ id: i, name: g }))
  const tags = media.tags?.map(t => ({ id: t.id, name: t.name })) || []

  return {
    id: 'anilist-' + media.id,
    type: media.type === 'ANIME' ? 'anime' : 'tv',
    title,
    originalTitle: media.title.native,
    overview: media.description?.replace(/<[^>]*>/g, '').slice(0, 500) || 'No description available.',
    posterPath,
    backdropPath,
    releaseDate,
    firstAirDate,
    voteAverage: (media.averageScore || media.meanScore || 0) / 10,
    voteCount: media.favourites || 0,
    genreIds: media.genres.map((_, i) => i),
    genres: [...genres, ...tags.slice(0, 5)],
    runtime: media.duration,
    episodeCount: media.episodes,
    status: media.status,
    externalIds: {
      imdbId: media.externalLinks?.find(l => l.site === 'IMDb')?.url.split('/').pop(),
      tvdbId: undefined,
      tmdbId: undefined,
    },
  }
}

// ============================================================================
// AniSkip API
// ============================================================================

const ANISKIP_BASE = 'https://api.aniskip.com/v1'

export async function getAniSkipTimes(anilistId: number): Promise<AniSkipEntry[]> {
  try {
    const res = await fetch(`${ANISKIP_BASE}/skip-times/${anilistId}`)
    if (!res.ok) return []
    const data = await res.json() as AniSkipResponse
    return data.results || []
  } catch {
    return []
  }
}

// ============================================================================
// Fallback Catalog Data (works offline, no API keys needed)
// ============================================================================

export const FALLBACK_ANIME_CATALOG: TVMediaItem[] = [
  {
    id: 'fallback-1',
    type: 'anime',
    title: 'Attack on Titan',
    originalTitle: '進撃の巨人',
    overview: 'Humanity lives behind walls protecting them from giant humanoid Titans. When the walls are breached, Eren Yeager vows to eradicate every Titan.',
    posterPath: proxyImageUrl('https://img.anili.st/media/16498'),
    backdropPath: proxyBackdropUrl('https://img.anili.st/media/16498/banner'),
    firstAirDate: '2013-04-07',
    voteAverage: 9.1,
    voteCount: 2500000,
    genreIds: [1, 2, 3],
    genres: [{ id: 1, name: 'Action' }, { id: 2, name: 'Drama' }, { id: 3, name: 'Fantasy' }],
    episodeCount: 87,
    seasonCount: 4,
    status: 'FINISHED',
    runtime: 24,
    externalIds: { imdbId: 'tt2560140' },
  },
  {
    id: 'fallback-2',
    type: 'anime',
    title: 'Fullmetal Alchemist: Brotherhood',
    originalTitle: '鋼の錬金術師 FULLMETAL ALCHEMIST',
    overview: 'Two brothers search for the Philosopher\'s Stone to restore their bodies after a failed alchemical experiment.',
    posterPath: proxyImageUrl('https://img.anili.st/media/5114'),
    backdropPath: proxyBackdropUrl('https://img.anili.st/media/5114/banner'),
    firstAirDate: '2009-04-05',
    voteAverage: 9.2,
    voteCount: 2200000,
    genreIds: [1, 3, 4],
    genres: [{ id: 1, name: 'Action' }, { id: 3, name: 'Fantasy' }, { id: 4, name: 'Adventure' }],
    episodeCount: 64,
    seasonCount: 1,
    status: 'FINISHED',
    runtime: 24,
    externalIds: { imdbId: 'tt1355642' },
  },
  {
    id: 'fallback-3',
    type: 'anime',
    title: 'Steins;Gate',
    originalTitle: 'シュタインズ・ゲート',
    overview: 'A self-proclaimed mad scientist accidentally discovers time travel, leading to a conspiracy that threatens reality itself.',
    posterPath: proxyImageUrl('https://img.anili.st/media/9253'),
    backdropPath: proxyBackdropUrl('https://img.anili.st/media/9253/banner'),
    firstAirDate: '2011-04-06',
    voteAverage: 9.1,
    voteCount: 1500000,
    genreIds: [5, 6, 7],
    genres: [{ id: 5, name: 'Sci-Fi' }, { id: 6, name: 'Thriller' }, { id: 7, name: 'Mystery' }],
    episodeCount: 24,
    seasonCount: 1,
    status: 'FINISHED',
    runtime: 24,
    externalIds: { imdbId: 'tt1825683' },
  },
  {
    id: 'fallback-4',
    type: 'anime',
    title: 'Demon Slayer: Kimetsu no Yaiba',
    originalTitle: '鬼滅の刃',
    overview: 'A young boy becomes a demon slayer to avenge his family and cure his sister, who has been turned into a demon.',
    posterPath: proxyImageUrl('https://img.anili.st/media/101922'),
    backdropPath: proxyBackdropUrl('https://img.anili.st/media/101922/banner'),
    firstAirDate: '2019-04-06',
    voteAverage: 8.7,
    voteCount: 1800000,
    genreIds: [1, 3, 8],
    genres: [{ id: 1, name: 'Action' }, { id: 3, name: 'Fantasy' }, { id: 8, name: 'Historical' }],
    episodeCount: 44,
    seasonCount: 2,
    status: 'FINISHED',
    runtime: 24,
    externalIds: { imdbId: 'tt10192844' },
  },
  {
    id: 'fallback-5',
    type: 'anime',
    title: 'Jujutsu Kaisen',
    originalTitle: '呪術廻戦',
    overview: 'A high school student swallows a cursed object and becomes the host of a powerful curse, joining a secret organization of sorcerers.',
    posterPath: proxyImageUrl('https://img.anili.st/media/116774'),
    backdropPath: proxyBackdropUrl('https://img.anili.st/media/116774/banner'),
    firstAirDate: '2020-10-03',
    voteAverage: 8.6,
    voteCount: 1200000,
    genreIds: [1, 9, 10],
    genres: [{ id: 1, name: 'Action' }, { id: 9, name: 'Supernatural' }, { id: 10, name: 'School' }],
    episodeCount: 24,
    seasonCount: 1,
    status: 'FINISHED',
    runtime: 24,
    externalIds: { imdbId: 'tt12891462' },
  },
  {
    id: 'fallback-6',
    type: 'anime',
    title: 'Spy × Family',
    originalTitle: 'SPY×FAMILY',
    overview: 'A spy must form a fake family for a mission, unaware his wife is an assassin and his adopted daughter is a telepath.',
    posterPath: proxyImageUrl('https://img.anili.st/media/124260'),
    backdropPath: proxyBackdropUrl('https://img.anili.st/media/124260/banner'),
    firstAirDate: '2022-04-09',
    voteAverage: 8.5,
    voteCount: 900000,
    genreIds: [1, 11, 12],
    genres: [{ id: 1, name: 'Action' }, { id: 11, name: 'Comedy' }, { id: 12, name: 'Slice of Life' }],
    episodeCount: 37,
    seasonCount: 2,
    status: 'RELEASING',
    runtime: 24,
    externalIds: { imdbId: 'tt14813608' },
  },
  {
    id: 'fallback-7',
    type: 'anime',
    title: 'Cyberpunk: Edgerunners',
    originalTitle: 'サイバーパンク エッジランナーズ',
    overview: 'A street kid tries to survive in a technology-obsessed city by becoming an edgerunner—a mercenary outlaw.',
    posterPath: proxyImageUrl('https://img.anili.st/media/148348'),
    backdropPath: proxyBackdropUrl('https://img.anili.st/media/148348/banner'),
    firstAirDate: '2022-09-13',
    voteAverage: 8.8,
    voteCount: 800000,
    genreIds: [5, 1, 9],
    genres: [{ id: 5, name: 'Sci-Fi' }, { id: 1, name: 'Action' }, { id: 9, name: 'Supernatural' }],
    episodeCount: 10,
    seasonCount: 1,
    status: 'FINISHED',
    runtime: 24,
    externalIds: { imdbId: 'tt14228824' },
  },
  {
    id: 'fallback-8',
    type: 'anime',
    title: 'Frieren: Beyond Journey\'s End',
    originalTitle: '葬送のフリーレン',
    overview: 'After defeating the Demon King, an elven mage reflects on her journey and the fleeting nature of human life.',
    posterPath: proxyImageUrl('https://img.anili.st/media/163549'),
    backdropPath: proxyBackdropUrl('https://img.anili.st/media/163549/banner'),
    firstAirDate: '2023-09-29',
    voteAverage: 9.0,
    voteCount: 700000,
    genreIds: [3, 13, 12],
    genres: [{ id: 3, name: 'Fantasy' }, { id: 13, name: 'Adventure' }, { id: 12, name: 'Slice of Life' }],
    episodeCount: 28,
    seasonCount: 1,
    status: 'FINISHED',
    runtime: 24,
    externalIds: { imdbId: 'tt21241696' },
  },
]

export const FALLBACK_MOVIES_CATALOG: TVMediaItem[] = [
  {
    id: 'fallback-movie-1',
    type: 'movie',
    title: 'The Shawshank Redemption',
    overview: 'Two imprisoned men bond over a number of years, finding solace and eventual redemption through acts of common decency.',
    posterPath: proxyImageUrl('https://image.tmdb.org/t/p/w500/q6y0Go1tsGEsmtFryDOJo3dEmqu.jpg'),
    backdropPath: proxyBackdropUrl('https://image.tmdb.org/t/p/w1280/kXfqcdQKsToO0OUXHcrrNCHDBzO.jpg'),
    releaseDate: '1994-09-23',
    voteAverage: 9.3,
    voteCount: 2500000,
    genreIds: [18, 80],
    genres: [{ id: 18, name: 'Drama' }, { id: 80, name: 'Crime' }],
    runtime: 142,
    status: 'Released',
    externalIds: { imdbId: 'tt0111161' },
  },
  {
    id: 'fallback-movie-2',
    type: 'movie',
    title: 'The Godfather',
    overview: 'The aging patriarch of an organized crime dynasty transfers control of his clandestine empire to his reluctant youngest son.',
    posterPath: proxyImageUrl('https://image.tmdb.org/t/p/w500/3bhkrj58Vtu7enYsRolD1fZdja1.jpg'),
    backdropPath: proxyBackdropUrl('https://image.tmdb.org/t/p/w1280/tmU7GeKVybMWFButWEGl2M4GeiP.jpg'),
    releaseDate: '1972-03-24',
    voteAverage: 9.2,
    voteCount: 2000000,
    genreIds: [18, 80],
    genres: [{ id: 18, name: 'Drma' }, { id: 80, name: 'Crime' }],
    runtime: 175,
    status: 'Released',
    externalIds: { imdbId: 'tt0068646' },
  },
  {
    id: 'fallback-movie-3',
    type: 'movie',
    title: 'The Dark Knight',
    overview: 'When the menace known as the Joker wreaks havoc and chaos on the people of Gotham, Batman must accept one of the greatest psychological and physical tests.',
    posterPath: proxyImageUrl('https://image.tmdb.org/t/p/w500/qJ2tW6WMUDux911r6m7haRef0WH.jpg'),
    backdropPath: proxyBackdropUrl('https://image.tmdb.org/t/p/w1280/hqkIcbrOHL86UncnHIsHVcVmzue.jpg'),
    releaseDate: '2008-07-18',
    voteAverage: 9.0,
    voteCount: 3000000,
    genreIds: [28, 80, 18],
    genres: [{ id: 28, name: 'Action' }, { id: 80, name: 'Crime' }, { id: 18, name: 'Drama' }],
    runtime: 152,
    status: 'Released',
    externalIds: { imdbId: 'tt0468569' },
  },
  {
    id: 'fallback-movie-4',
    type: 'movie',
    title: 'Pulp Fiction',
    overview: 'The lives of two mob hitmen, a boxer, a gangster and his wife, and a pair of diner bandits intertwine in four tales of violence and redemption.',
    posterPath: proxyImageUrl('https://image.tmdb.org/t/p/w500/d5iIlFn5s0ImszYzBPb8JPIfbXD.jpg'),
    backdropPath: proxyBackdropUrl('https://image.tmdb.org/t/p/w1280/suaEOtk1N1sgg2MTM7oZ42cfVp4.jpg'),
    releaseDate: '1994-10-14',
    voteAverage: 8.9,
    voteCount: 2200000,
    genreIds: [18, 80],
    genres: [{ id: 18, name: 'Drama' }, { id: 80, name: 'Crime' }],
    runtime: 154,
    status: 'Released',
    externalIds: { imdbId: 'tt0110912' },
  },
  {
    id: 'fallback-movie-5',
    type: 'movie',
    title: 'Inception',
    overview: 'A thief who steals corporate secrets through dream-sharing technology is given the inverse task of planting an idea into the mind of a CEO.',
    posterPath: proxyImageUrl('https://image.tmdb.org/t/p/w500/9gk7adHYeDvHkCSEqAvQNLV5Uge.jpg'),
    backdropPath: proxyBackdropUrl('https://image.tmdb.org/t/p/w1280/s3TBrRGB1iAv7gFOCNx3H31MoES.jpg'),
    releaseDate: '2010-07-16',
    voteAverage: 8.8,
    voteCount: 2800000,
    genreIds: [28, 878, 12],
    genres: [{ id: 28, name: 'Action' }, { id: 878, name: 'Sci-Fi' }, { id: 12, name: 'Adventure' }],
    runtime: 148,
    status: 'Released',
    externalIds: { imdbId: 'tt1375666' },
  },
]

// Combined fallback for general browsing
export const FALLBACK_CATALOG: TVMediaItem[] = [
  ...FALLBACK_ANIME_CATALOG,
  ...FALLBACK_MOVIES_CATALOG,
]

// ============================================================================
// Public HLS/MP4 Test Streams for Screening Room
// ============================================================================

export const TEST_STREAMS: Record<string, { hls: string; mp4?: string; title: string }> = {
  'big-buck-bunny': {
    hls: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    mp4: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
    title: 'Big Buck Bunny (Test)',
  },
  'elephants-dream': {
    hls: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    mp4: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
    title: 'Elephants Dream (Test)',
  },
  'for-bigger-blazes': {
    hls: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    mp4: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    title: 'For Bigger Blazes (Test)',
  },
  'for-bigger-escape': {
    hls: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    mp4: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
    title: 'For Bigger Escape (Test)',
  },
  'for-bigger-fun': {
    hls: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    mp4: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4',
    title: 'For Bigger Fun (Test)',
  },
  'for-bigger-joyrides': {
    hls: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    mp4: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4',
    title: 'For Bigger Joyrides (Test)',
  },
  'for-bigger-meltdowns': {
    hls: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    mp4: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4',
    title: 'For Bigger Meltdowns (Test)',
  },
  'sintel': {
    hls: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    mp4: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4',
    title: 'Sintel (Test)',
  },
  'tears-of-steel': {
    hls: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    mp4: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4',
    title: 'Tears of Steel (Test)',
  },
  'subaru-outback': {
    hls: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    mp4: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/SubaruOutbackOnStreetAndDirt.mp4',
    title: 'Subaru Outback (Test)',
  },
}

export function getTestStream(key: string = 'big-buck-bunny') {
  // Hash the key to consistently pick a stream
  const keys = Object.keys(TEST_STREAMS)
  const hash = key.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0)
  const streamKey = keys[hash % keys.length]
  return TEST_STREAMS[streamKey] || TEST_STREAMS['big-buck-bunny']
}

export function getAllTestStreams() {
  return Object.entries(TEST_STREAMS).map(([key, value]) => ({ key, ...value }))
}
// Type declarations for tmdb.js
export interface TMDBMovie {
  id: number
  title: string
  original_title: string
  overview: string
  poster_path: string | null
  backdrop_path: string | null
  release_date: string
  vote_average: number
  vote_count: number
  genre_ids: number[]
  genres?: Array<{ id: number; name: string }>
  runtime?: number
  status?: string
  production_companies?: Array<{ id: number; name: string; logo_path?: string; origin_country: string }>
  external_ids?: { imdb_id?: string; tvdb_id?: number }
  origin_country?: string[]
  original_language?: string
  video?: boolean
}

export interface TMDBTV {
  id: number
  name: string
  original_name: string
  overview: string
  poster_path: string | null
  backdrop_path: string | null
  first_air_date: string
  vote_average: number
  vote_count: number
  genre_ids: number[]
  genres?: Array<{ id: number; name: string }>
  episode_run_time?: number[]
  number_of_episodes?: number
  number_of_seasons?: number
  status?: string
  production_companies?: Array<{ id: number; name: string; logo_path?: string; origin_country: string }>
  external_ids?: { imdb_id?: string; tvdb_id?: number }
  origin_country?: string[]
  original_language?: string
  seasons?: Array<{ id: number; season_number: number; name: string; overview: string; poster_path?: string; air_date?: string; episode_count: number }>
}

export interface TMDBResponse<T> {
  page: number
  results: T[]
  total_pages: number
  total_results: number
}

export interface TMDBSeason {
  id: number
  season_number: number
  name: string
  overview: string
  poster_path: string | null
  air_date: string | null
  episode_count: number
  episodes: TMDBEpisode[]
}

export interface TMDBEpisode {
  id: number
  episode_number: number
  name: string
  overview: string
  still_path: string | null
  air_date: string | null
  runtime: number | null
  vote_average: number
  vote_count: number
}

export interface TMDBPerson {
  id: number
  name: string
  profile_path: string | null
  known_for_department: string
}

export interface TMDBCreditCast {
  id: number
  name: string
  character: string
  profile_path: string | null
  order: number
}

export interface TMDBCreditCrew {
  id: number
  name: string
  job: string
  department: string
  profile_path: string | null
}

export interface TMDBCredits {
  cast: TMDBCreditCast[]
  crew: TMDBCreditCrew[]
}

export interface TMDBVideo {
  id: string
  key: string
  name: string
  site: string
  type: string
  official: boolean
  published_at: string
}

export interface TMDBVideosResponse {
  id: number
  results: TMDBVideo[]
}

export interface TMDBGenre {
  id: number
  name: string
}

export interface TMDBGenresResponse {
  genres: TMDBGenre[]
}

export interface TMDBRecommendationsResponse {
  page: number
  results: (TMDBMovie | TMDBTV)[]
  total_pages: number
  total_results: number
}

// Service exports
export const GENRES: {
  movie: TMDBGenre[]
  tv: TMDBGenre[]
}

export const SPECIAL_CATEGORIES: {
  movie: Array<{ id: number; name: string }>
  tv: Array<{ id: number; name: string }>
}

export const SPECIAL_PARAMS: Record<string, Record<string, string>>

export const EMBED_SOURCES: Array<{
  name: string
  url: (id: number, season: number, episode: number) => string
  type: string
}>

export function getApiKey(): string
export function buildUrl(endpoint: string, params: Record<string, any>): URL
export function fetchWithCache(url: URL, cacheKey: string, ttlMs: number, signal?: AbortSignal): Promise<any>
export function fetchTrending(type: string, timeWindow: string, page: number, signal?: AbortSignal): Promise<TMDBResponse<TMDBMovie | TMDBTV>>
export function fetchDiscover(type: string, options: { genreId?: number; sortBy?: string; [key: string]: any }, page: number, signal?: AbortSignal): Promise<TMDBResponse<TMDBMovie | TMDBTV>>
export function fetchMovieDetails(movieId: number, signal?: AbortSignal): Promise<TMDBMovie & { credits?: TMDBCredits; recommendations?: TMDBRecommendationsResponse; videos?: TMDBVideosResponse }>
export function fetchSeriesDetails(tvId: number, signal?: AbortSignal): Promise<TMDBTV & { credits?: TMDBCredits; recommendations?: TMDBRecommendationsResponse; videos?: TMDBVideosResponse }>
export function fetchSeasonDetails(tvId: number, seasonNumber: number, signal?: AbortSignal): Promise<TMDBSeason>
export function fetchAllEpisodes(tvId: number, signal?: AbortSignal): Promise<TMDBSeason[]>
export function fetchSearch(query: string, type: string, page: number, signal?: AbortSignal): Promise<TMDBResponse<TMDBMovie | TMDBTV>>
export function fetchRecommendations(type: string, id: number, signal?: AbortSignal): Promise<TMDBRecommendationsResponse>
export function fetchPersonDetails(personId: number, signal?: AbortSignal): Promise<any>
export function getEmbedUrl(sourceName: string, tmdbId: number, season: number, episode: number): string
export function normalizeMediaItem(item: TMDBMovie | TMDBTV, type?: 'movie' | 'tv'): any
export function normalizeEpisode(ep: TMDBEpisode, seasonNum: number): any
export function formatDuration(minutes: number): string
export function formatNumber(num: number): string
export function getImageUrl(path: string | null, size: string, useProxy: boolean): string
export function getBackdropUrl(path: string | null, size: string, useProxy: boolean): string
export function getPosterUrl(path: string | null, size: string, useProxy: boolean): string
export function getProfileUrl(path: string | null, size: string, useProxy: boolean): string
export function getPlaceholderSvg(title: string, width: number, height: number): string
export function getPlaceholderSvg(title?: string, width?: number, height?: number): string
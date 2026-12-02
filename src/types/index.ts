// ============================================================================
// TV Section Types (Watchlo-inspired)
// ============================================================================

export interface TVMediaItem {
  id: string
  tmdbId: number
  type: 'movie' | 'tv' | 'anime'
  title: string
  originalTitle?: string
  overview: string
  posterPath: string
  backdropPath?: string
  releaseDate?: string
  firstAirDate?: string
  voteAverage: number
  voteCount: number
  genreIds: number[]
  genres?: TVGenre[]
  runtime?: number
  episodeCount?: number
  seasonCount?: number
  status?: string
  tagline?: string
  productionCompanies?: TVProductionCompany[]
  credits?: TVCredits
  videos?: TVVideo[]
  externalIds?: TVExternalIds
  originCountry?: string[]
  originalLanguage?: string
}

export interface TVGenre {
  id: number
  name: string
}

export interface TVProductionCompany {
  id: number
  name: string
  logoPath?: string
  originCountry: string
}

export interface TVCredits {
  cast: TVCastMember[]
  crew: TVCrewMember[]
}

export interface TVCastMember {
  id: number
  name: string
  character: string
  profilePath?: string
  order: number
}

export interface TVCrewMember {
  id: number
  name: string
  job: string
  department: string
  profilePath?: string
}

export interface TVVideo {
  id: string
  key: string
  name: string
  site: string
  type: string
  official: boolean
  publishedAt: string
}

export interface TVExternalIds {
  imdbId?: string
  tvdbId?: number
  tmdbId?: number
}

export interface TVSeason {
  id: number
  seasonNumber: number
  name: string
  overview: string
  posterPath?: string
  airDate?: string
  episodeCount: number
  episodes: TVEpisode[]
}

export interface TVEpisode {
  id: number
  episodeNumber: number
  name: string
  overview: string
  stillPath?: string
  airDate?: string
  runtime?: number
  voteAverage: number
  voteCount: number
}

export interface TVSearchResult {
  page: number
  results: TVMediaItem[]
  totalPages: number
  totalResults: number
}

// AniList specific types
export interface AniListMedia {
  id: number
  idMal?: number
  title: AniListTitle
  description?: string
  coverImage: AniListCoverImage
  bannerImage?: string
  type: 'ANIME' | 'MANGA'
  format?: string
  status: string
  episodes?: number
  duration?: number
  chapters?: number
  volumes?: number
  countryOfOrigin?: string
  source?: string
  genres: string[]
  tags: AniListTag[]
  averageScore?: number
  meanScore?: number
  popularity?: number
  favourites?: number
  startDate?: AniListDate
  endDate?: AniListDate
  season?: string
  seasonYear?: number
  studios?: AniListStudioConnection
  trailer?: AniListTrailer
  externalLinks?: AniListExternalLink[]
  relations?: AniListRelationConnection
  characters?: AniListCharacterConnection
  staff?: AniListStaffConnection
  streamingEpisodes?: AniListStreamingEpisode[]
  nextAiringEpisode?: AniListAiringSchedule
}

export interface AniListTitle {
  romaji: string
  english?: string
  native: string
  userPreferred?: string
}

export interface AniListCoverImage {
  extraLarge?: string
  large: string
  medium: string
  color?: string
}

export interface AniListTag {
  id: number
  name: string
  description?: string
  category?: string
  rank?: number
  isGeneralSpoiler?: boolean
  isMediaSpoiler?: boolean
  isAdult?: boolean
}

export interface AniListStudioConnection {
  edges: AniListStudioEdge[]
  nodes: AniListStudio[]
}

export interface AniListStudioEdge {
  node: AniListStudio
  isMain: boolean
}

export interface AniListStudio {
  id: number
  name: string
  isAnimationStudio?: boolean
  siteUrl?: string
}

export interface AniListTrailer {
  id: string
  site: string
  thumbnail?: string
}

export interface AniListExternalLink {
  id: number
  url: string
  site: string
  type?: string
  language?: string
  color?: string
  icon?: string
  notes?: string
  isDisabled?: boolean
}

export interface AniListRelationConnection {
  edges: AniListRelationEdge[]
}

export interface AniListRelationEdge {
  node: AniListMedia
  relationType: string
}

export interface AniListCharacterConnection {
  edges: AniListCharacterEdge[]
}

export interface AniListCharacterEdge {
  node: AniListCharacter
  role?: string
  voiceActors?: AniListVoiceActor[]
}

export interface AniListCharacter {
  id: number
  name: AniListTitle
  image?: AniListCoverImage
  description?: string
}

export interface AniListVoiceActor {
  id: number
  name: AniListTitle
  image?: AniListCoverImage
  language?: string
}

export interface AniListStaffConnection {
  edges: AniListStaffEdge[]
}

export interface AniListStaffEdge {
  node: AniListStaff
  role?: string
}

export interface AniListStaff {
  id: number
  name: AniListTitle
  image?: AniListCoverImage
  description?: string
}

export interface AniListStreamingEpisode {
  title: string
  thumbnail?: string
  url: string
  site: string
}

export interface AniListAiringSchedule {
  id: number
  airingAt: number
  timeUntilAiring: number
  episode: number
}

export interface AniListDate {
  year?: number
  month?: number
  day?: number
}

// AniSkip types
export interface AniSkipResponse {
  results: AniSkipEntry[]
}

export interface AniSkipEntry {
  skipType: 'op' | 'ed'
  skipTimes: AniSkipTime[]
  episodeLength: number
}

export interface AniSkipTime {
  start: number
  end: number
  episode: number
  version?: string
}

// ============================================================================
// Music Section Types (Pawtify-inspired)
// ============================================================================

export interface MusicTrack {
  id: string
  title: string
  artist: string
  artistId?: string
  album: string
  albumId?: string
  coverUrl: string
  audioUrl?: string
  durationSec: number
  duration: string
  releaseDate?: string
  genre?: string
  explicit?: boolean
  isLiked?: boolean
  source: 'itunes' | 'jamendo' | 'piped' | 'local' | 'fallback' | 'youtube-music'
  externalUrl?: string
  previewUrl?: string
  videoId?: string
  isVerified?: boolean
  isOfficialArtist?: boolean
  isTopic?: boolean
}

export interface MusicArtist {
  id: string
  name: string
  imageUrl: string
  genres?: string[]
  followers?: number
  popularity?: number
  externalUrl?: string
}

export interface MusicAlbum {
  id: string
  name: string
  artist: string
  artistId?: string
  coverUrl: string
  releaseDate: string
  totalTracks: number
  tracks?: MusicTrack[]
  externalUrl?: string
}

export interface MusicPlaylist {
  id: string
  name: string
  description?: string
  coverUrl: string
  tracks: MusicTrack[]
  trackCount: number
  durationSec: number
  isPublic: boolean
  isOwner: boolean
  ownerName?: string
  createdAt: string
  updatedAt: string
  externalUrl?: string
}

export interface MusicSearchResult {
  tracks: MusicTrack[]
  artists: MusicArtist[]
  albums: MusicAlbum[]
  playlists: MusicPlaylist[]
}

export interface PlayerState {
  currentTrack: MusicTrack | null
  queue: MusicTrack[]
  currentIndex: number
  isPlaying: boolean
  progress: number
  duration: number
  volume: number
  repeatMode: 'none' | 'one' | 'all'
  shuffleMode: boolean
  isLoading: boolean
}

// ============================================================================
// Shared Types
// ============================================================================

export type Section = 'tv' | 'music'

export interface AppState {
  activeSection: Section
  isSidebarOpen: boolean
  isSearchOpen: boolean
  searchQuery: string
}

export interface ThemeConfig {
  name: string
  colors: Record<string, string>
  fonts: Record<string, string>
}

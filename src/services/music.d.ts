// Type declarations for music.js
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
  source: 'itunes' | 'piped' | 'fallback'
  externalUrl?: string
  previewUrl?: string
  videoId?: string
}

export interface MusicArtist {
  id: string
  name: string
  imageUrl: string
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
  externalUrl?: string
}

export interface MusicPlaylist {
  id: string
  name: string
  songs: MusicTrack[]
  createdAt: number
}

export interface MusicSearchResult {
  tracks: MusicTrack[]
  artists: MusicArtist[]
  albums: MusicAlbum[]
  playlists: MusicPlaylist[]
}

export interface MusicState {
  currentSong: MusicTrack | null
  progress: number
  duration: number
  volume: number
  isPlaying: boolean
  queue: MusicTrack[]
  currentSongIndex: number
  repeatMode: 'none' | 'all' | 'one'
  shuffleMode: boolean
  favorites: MusicTrack[]
  playlists: MusicPlaylist[]
  recentlyPlayed: MusicTrack[]
  followedArtists: any[]
  savedAlbums: any[]
  savedPlaylists: any[]
  fullscreenPlayer: boolean
  miniPlayer: boolean
  trendingSongs: MusicTrack[]
  feedCategories: any[]
}

export const FALLBACK_TRACKS: MusicTrack[]
export const PIPED_INSTANCES: string[]
export const ITUNES_BASE: string
export const YOUTUBE_BASE: string
export const STORAGE_KEYS: Record<string, string>

export function subscribe(cb: (state: MusicState) => void): () => void
export function getState(): MusicState
export function initMusicState(): Promise<MusicState>
export function formatDuration(seconds: number): string

export function searchPiped(query: string, limit: number): Promise<MusicTrack[]>
export function searchITunesTracks(query: string, limit: number): Promise<MusicTrack[]>
export function searchITunesArtists(query: string, limit: number): Promise<MusicArtist[]>
export function searchITunesAlbums(query: string, limit: number): Promise<MusicAlbum[]>
export function searchAllMusic(query: string): Promise<MusicSearchResult>

export function play(song: MusicTrack, queue?: MusicTrack[] | null, autoplay?: boolean): Promise<void>
export function pause(): void
export function togglePlay(): Promise<void>
export function nextTrack(): Promise<void>
export function previousTrack(): void
export function seekTo(seconds: number): void
export function setVolume(value: number): void
export function toggleFavorite(song: MusicTrack): void
export function isLiked(songId: string): boolean
export function addToQueue(song: MusicTrack): void
export function playNext(song: MusicTrack): void
export function toggleRepeat(): void
export function toggleShuffle(): void

export function createPlaylist(name: string): MusicPlaylist
export function deletePlaylist(playlistId: string): void
export function addToPlaylist(song: MusicTrack, playlistId: string): void
export function removeFromPlaylist(songId: string, playlistId: string): void
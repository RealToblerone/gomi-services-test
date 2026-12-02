import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import type { Section } from '@/types'
import {
  getState as getMusicState,
  initMusicState,
  play as musicPlay,
  pause as musicPause,
  togglePlay as musicTogglePlay,
  nextTrack as musicNext,
  previousTrack as musicPrevious,
  seekTo as musicSeek,
  setVolume as musicSetVolume,
  toggleRepeat as musicToggleRepeat,
  toggleShuffle as musicToggleShuffle,
  toggleFavorite as musicToggleFavorite,
  isLiked as musicIsLiked,
  addToQueue as musicAddToQueue,
  createPlaylist as musicCreatePlaylist,
  deletePlaylist as musicDeletePlaylist,
} from '@/services/music.js'

// ============================================================
// App Store (UI state)
// ============================================================

interface AppStore {
  activeSection: Section
  setActiveSection: (section: Section) => void
  isSidebarOpen: boolean
  toggleSidebar: () => void
  closeSidebar: () => void
  isSearchOpen: boolean
  toggleSearch: () => void
  closeSearch: () => void
  searchQuery: string
  setSearchQuery: (query: string) => void
}

export const useAppStore = create<AppStore>()(
  persist(
    (set) => ({
      activeSection: 'tv',
      setActiveSection: (section) => set({ activeSection: section }),
      isSidebarOpen: false,
      toggleSidebar: () => set((state) => ({ isSidebarOpen: !state.isSidebarOpen })),
      closeSidebar: () => set({ isSidebarOpen: false }),
      isSearchOpen: false,
      toggleSearch: () => set((state) => ({ isSearchOpen: !state.isSearchOpen })),
      closeSearch: () => set({ isSearchOpen: false }),
      searchQuery: '',
      setSearchQuery: (query) => set({ searchQuery: query }),
    }),
    {
      name: 'gomi-app-store',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ activeSection: state.activeSection }),
    }
  )
)

// ============================================================
// Music Store (bridges to music.js service)
// ============================================================

interface MusicPlaylist {
  id: string
  name: string
  songs: any[]
  trackCount: number
  durationSec: number
  coverUrl: string
  description: string
  isPublic: boolean
  isOwner: boolean
  ownerName: string
  createdAt: number
}

interface PlayerState {
  currentTrack: any | null
  queue: any[]
  currentIndex: number
  isPlaying: boolean
  progress: number
  duration: number
  volume: number
  repeatMode: 'none' | 'all' | 'one'
  shuffleMode: boolean
  isLoading: boolean
}

function mapMusicState(s: any) {
  return {
    currentTrack: s.currentSong,
    queue: s.queue,
    currentIndex: s.currentSongIndex,
    isPlaying: s.isPlaying,
    progress: s.progress,
    duration: s.duration,
    volume: s.volume,
    repeatMode: s.repeatMode,
    shuffleMode: s.shuffleMode,
    isLoading: false,
  }
}

interface MusicStore {
  playlists: MusicPlaylist[]
  likedSongs: any[]
  player: PlayerState
  // Actions
  addPlaylist: (name: string) => string
  deletePlaylist: (id: string) => void
  getPlaylist: (id: string) => MusicPlaylist | undefined
  toggleLike: (track: any) => void
  isLiked: (trackId: string) => boolean
  // Player actions
  setCurrentTrack: (track: any, queue?: any[], index?: number) => void
  play: () => void
  pause: () => void
  togglePlay: () => void
  next: () => void
  previous: () => void
  seek: (progress: number) => void
  setVolume: (volume: number) => void
  setRepeatMode: (mode: PlayerState['repeatMode']) => void
  toggleShuffle: () => void
  addToQueue: (track: any) => void
  removeFromQueue: (index: number) => void
  clearQueue: () => void
  setQueue: (tracks: any[], startIndex?: number) => void
  setLoading: (loading: boolean) => void
  // Import/Export
  exportData: () => string
  importData: (json: string) => boolean
  clearAllData: () => void
  // Internal: sync from service
  _syncFromService: () => void
}

export const useMusicStore = create<MusicStore>()(
  persist(
    (set, get) => ({
      playlists: [{ id: 'liked', name: 'Liked Songs', songs: [], trackCount: 0, durationSec: 0, coverUrl: '', description: '', isPublic: false, isOwner: true, ownerName: 'You', createdAt: Date.now() }],
      likedSongs: [],
      player: {
        currentTrack: null,
        queue: [],
        currentIndex: 0,
        isPlaying: false,
        progress: 0,
        duration: 0,
        volume: 0.8,
        repeatMode: 'none',
        shuffleMode: false,
        isLoading: false,
      },

      // Initialize and sync from service
      _syncFromService: () => {
        const s = getMusicState()
        set({
          playlists: [
            { id: 'liked', name: 'Liked Songs', songs: s.favorites, trackCount: s.favorites.length, durationSec: s.favorites.reduce((a: number, t: any) => a + (t.durationSec || 0), 0), coverUrl: '', description: '', isPublic: false, isOwner: true, ownerName: 'You', createdAt: Date.now() },
            ...s.playlists.map((p: any) => ({
              id: p.id,
              name: p.name,
              songs: p.songs || [],
              trackCount: (p.songs || []).length,
              durationSec: (p.songs || []).reduce((a: number, t: any) => a + (t.durationSec || 0), 0),
              coverUrl: p.coverUrl || '',
              description: p.description || '',
              isPublic: p.isPublic || false,
              isOwner: p.isOwner !== false,
              ownerName: p.ownerName || 'You',
              createdAt: p.createdAt || Date.now()
            }))
          ],
          likedSongs: s.favorites,
          player: mapMusicState(s),
        })
      },

      // Playlist actions (delegate to service)
      addPlaylist: (name) => {
        const pl = musicCreatePlaylist(name)
        get()._syncFromService()
        return pl.id
      },
      deletePlaylist: (id) => {
        musicDeletePlaylist(id)
        get()._syncFromService()
      },
      getPlaylist: (id) => get().playlists.find(p => p.id === id),

      // Like actions
      toggleLike: (track) => {
        musicToggleFavorite(track)
        get()._syncFromService()
      },
      isLiked: (trackId) => musicIsLiked(trackId),

      // Player actions (delegate to service)
      setCurrentTrack: (track, queue = []) => {
        musicPlay(track, queue.length > 0 ? queue : undefined, true)
        get()._syncFromService()
      },
      play: () => { musicPlay(get().player.currentTrack); get()._syncFromService() },
      pause: () => { musicPause(); get()._syncFromService() },
      togglePlay: () => { musicTogglePlay(); get()._syncFromService() },
      next: () => { musicNext(); get()._syncFromService() },
      previous: () => { musicPrevious(); get()._syncFromService() },
      seek: (progress) => { musicSeek(progress); get()._syncFromService() },
      setVolume: (volume) => { musicSetVolume(volume); get()._syncFromService() },
      setRepeatMode: (mode) => {
        const s = getMusicState()
        if (s.repeatMode !== mode) musicToggleRepeat()
        get()._syncFromService()
      },
      toggleShuffle: () => { musicToggleShuffle(); get()._syncFromService() },
      addToQueue: (track) => { musicAddToQueue(track); get()._syncFromService() },
      removeFromQueue: (index) => {
        const { player } = get()
        const newQueue = player.queue.filter((_: any, i: number) => i !== index)
        let newIndex = player.currentIndex
        if (index < player.currentIndex) newIndex--
        else if (index === player.currentIndex && newQueue.length > 0) newIndex = Math.min(newIndex, newQueue.length - 1)
        set({ player: { ...player, queue: newQueue, currentIndex: newIndex } })
      },
      clearQueue: () => set((state) => ({ player: { ...state.player, queue: [], currentIndex: 0 } })),
      setQueue: (tracks, startIndex = 0) => {
        if (tracks.length === 0) return
        musicPlay(tracks[startIndex], tracks, true)
        get()._syncFromService()
      },
      setLoading: (loading) => set((state) => ({ player: { ...state.player, isLoading: loading } })),

      // Import/Export
      exportData: () => {
        const s = getMusicState()
        return JSON.stringify({
          playlists: s.playlists,
          likedSongs: s.favorites,
          player: { volume: s.volume, repeatMode: s.repeatMode, shuffleMode: s.shuffleMode }
        }, null, 2)
      },
      importData: (json) => {
        try {
          JSON.parse(json)
          // Import would need service integration - simplified for now
          return true
        } catch { return false }
      },
      clearAllData: () => {
        set({ playlists: [{ id: 'liked', name: 'Liked Songs', songs: [], trackCount: 0, durationSec: 0, coverUrl: '', description: '', isPublic: false, isOwner: true, ownerName: 'You', createdAt: Date.now() }], likedSongs: [], player: get().player })
        localStorage.removeItem('gomi-music-store')
      },
    }),
    {
      name: 'gomi-music-store',
      storage: createJSONStorage(() => localStorage),
      version: 1,
      onRehydrateStorage: () => (state) => {
        if (state) {
          // Initialize music service and sync
          initMusicState().then(() => state._syncFromService())
        }
      }
    }
  )
)

// ============================================================
// TV Store (Watchlist, Continue Watching, VidLink sync)
// ============================================================

interface TVWatchEntry {
  mediaId: string
  tmdbId: number
  mediaType: 'movie' | 'tv'
  title: string
  posterPath: string
  backdropPath: string
  progress: number
  duration: number
  episode?: number
  season?: number
  timestamp: number
}

interface TVFavorite {
  mediaId: string
  tmdbId: number
  mediaType: 'movie' | 'tv'
  title: string
  posterPath: string
  addedAt: number
}

interface TVStore {
  watchHistory: TVWatchEntry[]
  favorites: TVFavorite[]
  // Actions
  addToHistory: (entry: Omit<TVWatchEntry, 'timestamp'>) => void
  removeFromHistory: (mediaId: string) => void
  clearHistory: () => void
  toggleFavorite: (entry: Omit<TVFavorite, 'addedAt'>) => void
  isFavorite: (mediaId: string) => boolean
  getContinueWatching: () => TVWatchEntry[]
  getWatchlist: () => TVFavorite[]
  // VidLink message handling
  handleVidLinkMessage: (event: MessageEvent) => void
  registerVidLinkListener: () => void
  unregisterVidLinkListener: () => void
}

const VIDLINK_ORIGIN = 'https://vidlink.pro'

function normalizeMediaId(entry: TVWatchEntry | TVFavorite): string {
  if ('season' in entry && entry.season && entry.episode) {
    return `${entry.mediaType}-${entry.tmdbId}-s${entry.season}e${entry.episode}`
  }
  return `${entry.mediaType}-${entry.tmdbId}`
}

export const useTVStore = create<TVStore>()(
  persist(
    (set, get) => ({
      watchHistory: [],
      favorites: [],

      addToHistory: (entry) => set((state) => {
        const mediaId = normalizeMediaId({ ...entry, timestamp: 0 })
        const filtered = state.watchHistory.filter((e) => normalizeMediaId(e) !== mediaId)
        const newEntry = { ...entry, timestamp: Date.now() }
        return { watchHistory: [newEntry, ...filtered].slice(0, 50) }
      }),

      removeFromHistory: (mediaId) => set((state) => ({
        watchHistory: state.watchHistory.filter((e) => normalizeMediaId(e) !== mediaId)
      })),

      clearHistory: () => set({ watchHistory: [] }),

      toggleFavorite: (entry) => set((state) => {
        const mediaId = normalizeMediaId({ ...entry, addedAt: 0 })
        const exists = state.favorites.some(f => normalizeMediaId(f) === mediaId)
        if (exists) {
          return { favorites: state.favorites.filter(f => normalizeMediaId(f) !== mediaId) }
        } else {
          return { favorites: [{ ...entry, addedAt: Date.now() }, ...state.favorites] }
        }
      }),

      isFavorite: (mediaId) => get().favorites.some(f => normalizeMediaId(f) === mediaId),

      getContinueWatching: () => get().watchHistory
        .filter((e) => e.progress > 0 && e.progress < e.duration * 0.95)
        .slice(0, 10),

      getWatchlist: () => get().favorites,

      // VidLink postMessage handling
      handleVidLinkMessage: (event) => {
        if (event.origin !== VIDLINK_ORIGIN) return
        const data = event.data

        // VidLink sends: { type: 'MEDIA_DATA', payload: { tmdbId, season, episode, duration } }
        //              { type: 'PLAYER_EVENT', event: 'play'|'pause'|'seeked'|'ended'|'timeupdate', currentTime, duration }

        if (data.type === 'MEDIA_DATA' && data.payload) {
          const { tmdbId, season, episode, duration, title, posterPath, backdropPath, mediaType } = data.payload
          const mediaId = `${mediaType || 'tv'}-${tmdbId}${season ? `-s${season}e${episode}` : ''}`

          // Store duration for progress calculation
          const existing = get().watchHistory.find(e => normalizeMediaId(e) === mediaId)
          if (existing) {
            // Update duration if we have it
            if (duration && !existing.duration) {
              get().addToHistory({ ...existing, duration })
            }
          } else if (title) {
            // New entry
            get().addToHistory({
              mediaId,
              tmdbId,
              mediaType: mediaType || 'tv',
              title,
              posterPath: posterPath || '',
              backdropPath: backdropPath || '',
              progress: 0,
              duration: duration || 0,
              episode,
              season,
            })
          }
        } else if (data.type === 'PLAYER_EVENT') {
          const { event: playerEvent, currentTime, duration, tmdbId, season, episode, mediaType } = data
          if (!tmdbId) return

          const mediaId = `${mediaType || 'tv'}-${tmdbId}${season ? `-s${season}e${episode}` : ''}`

          if (playerEvent === 'timeupdate' && typeof currentTime === 'number') {
            // Throttle updates to avoid excessive writes
            const existing = get().watchHistory.find(e => normalizeMediaId(e) === mediaId)
            if (existing && Math.abs(currentTime - existing.progress) > 5) {
              get().addToHistory({
                ...existing,
                progress: currentTime,
                duration: duration || existing.duration
              })
            }
          } else if (playerEvent === 'ended') {
            // Mark as completed
            const existing = get().watchHistory.find(e => normalizeMediaId(e) === mediaId)
            if (existing) {
              get().addToHistory({ ...existing, progress: existing.duration })
            }
          }
        }
      },

      registerVidLinkListener: () => {
        if (typeof window !== 'undefined') {
          window.addEventListener('message', get().handleVidLinkMessage)
        }
      },

      unregisterVidLinkListener: () => {
        if (typeof window !== 'undefined') {
          window.removeEventListener('message', get().handleVidLinkMessage)
        }
      },
    }),
    { name: 'gomi-tv-store', storage: createJSONStorage(() => localStorage) }
  )
)
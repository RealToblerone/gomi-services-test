import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import type { Section, MusicTrack, MusicPlaylist, PlayerState } from '@/types'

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

const DEFAULT_PLAYLISTS: MusicPlaylist[] = [
  {
    id: 'liked',
    name: 'Liked Songs',
    description: 'Your favorite tracks',
    coverUrl: '',
    tracks: [],
    trackCount: 0,
    durationSec: 0,
    isPublic: false,
    isOwner: true,
    ownerName: 'You',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'default',
    name: 'My Playlist',
    description: '',
    coverUrl: '',
    tracks: [],
    trackCount: 0,
    durationSec: 0,
    isPublic: false,
    isOwner: true,
    ownerName: 'You',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
]

const INITIAL_PLAYER_STATE: PlayerState = {
  currentTrack: null,
  queue: [],
  currentIndex: 0,
  isPlaying: false,
  progress: 0,
  duration: 0,
  volume: 0.7,
  repeatMode: 'none',
  shuffleMode: false,
  isLoading: false,
}

interface MusicStore {
  playlists: MusicPlaylist[]
  likedSongs: MusicTrack[]
  addPlaylist: (playlist: Omit<MusicPlaylist, 'id' | 'createdAt' | 'updatedAt'>) => string
  updatePlaylist: (id: string, updates: Partial<MusicPlaylist>) => void
  deletePlaylist: (id: string) => void
  getPlaylist: (id: string) => MusicPlaylist | undefined
  toggleLike: (track: MusicTrack) => void
  isLiked: (trackId: string) => boolean
  player: PlayerState
  setCurrentTrack: (track: MusicTrack, queue?: MusicTrack[], index?: number) => void
  play: () => void
  pause: () => void
  togglePlay: () => void
  next: () => void
  previous: () => void
  seek: (progress: number) => void
  setVolume: (volume: number) => void
  setRepeatMode: (mode: PlayerState['repeatMode']) => void
  toggleShuffle: () => void
  addToQueue: (track: MusicTrack) => void
  removeFromQueue: (index: number) => void
  clearQueue: () => void
  setQueue: (tracks: MusicTrack[], startIndex?: number) => void
  setLoading: (loading: boolean) => void
  exportData: () => string
  importData: (json: string) => boolean
  clearAllData: () => void
}

export const useMusicStore = create<MusicStore>()(
  persist(
    (set, get) => ({
      playlists: DEFAULT_PLAYLISTS,
      likedSongs: [],
      addPlaylist: (playlist) => {
        const id = 'playlist-' + Date.now() + '-' + Math.random().toString(36).slice(2, 9)
        const newPlaylist: MusicPlaylist = {
          ...playlist,
          id,
          trackCount: playlist.tracks.length,
          durationSec: playlist.tracks.reduce((sum, t) => sum + t.durationSec, 0),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        }
        set((state) => ({ playlists: [...state.playlists, newPlaylist] }))
        return id
      },
      updatePlaylist: (id, updates) => {
        set((state) => ({
          playlists: state.playlists.map((p) =>
            p.id === id
              ? { ...p, ...updates, trackCount: p.tracks.length, durationSec: p.tracks.reduce((sum, t) => sum + t.durationSec, 0), updatedAt: new Date().toISOString() }
              : p
          ),
        }))
        if (id === 'liked' && updates.tracks) {
          set({ likedSongs: updates.tracks })
        }
      },
      deletePlaylist: (id) => {
        if (id === 'liked' || id === 'default') return
        set((state) => ({ playlists: state.playlists.filter((p) => p.id !== id) }))
      },
      getPlaylist: (id) => get().playlists.find((p) => p.id === id),
      toggleLike: (track) => {
        set((state) => {
          const isCurrentlyLiked = state.likedSongs.some((t) => t.id === track.id)
          const newLikedSongs = isCurrentlyLiked
            ? state.likedSongs.filter((t) => t.id !== track.id)
            : [{ ...track, isLiked: true }, ...state.likedSongs]
          const likedPlaylist = state.playlists.find((p) => p.id === 'liked')
          if (likedPlaylist) {
            likedPlaylist.tracks = newLikedSongs
            likedPlaylist.trackCount = newLikedSongs.length
            likedPlaylist.durationSec = newLikedSongs.reduce((sum, t) => sum + t.durationSec, 0)
            likedPlaylist.updatedAt = new Date().toISOString()
          }
          return {
            likedSongs: newLikedSongs,
            playlists: state.playlists.map((p) => (p.id === 'liked' ? likedPlaylist! : p)),
          }
        })
      },
      isLiked: (trackId) => get().likedSongs.some((t) => t.id === trackId),
      player: INITIAL_PLAYER_STATE,
      setCurrentTrack: (track, queue = [], index = 0) => {
        const newQueue = queue.length > 0 ? queue : [track]
        const startIndex = queue.length > 0 ? index : 0
        set({
          player: {
            ...get().player,
            currentTrack: track,
            queue: newQueue,
            currentIndex: startIndex,
            isPlaying: true,
            isLoading: true,
            progress: 0,
            duration: track.durationSec,
          },
        })
      },
      play: () => set((state) => ({ player: { ...state.player, isPlaying: true, isLoading: false } })),
      pause: () => set((state) => ({ player: { ...state.player, isPlaying: false } })),
      togglePlay: () => set((state) => ({ player: { ...state.player, isPlaying: !state.player.isPlaying } })),
      next: () => {
        const { player } = get()
        if (player.queue.length === 0) return
        let nextIndex = player.currentIndex + 1
        if (player.repeatMode === 'one') nextIndex = player.currentIndex
        else if (nextIndex >= player.queue.length) {
          if (player.repeatMode === 'all') nextIndex = 0
          else return
        }
        if (player.shuffleMode && player.queue.length > 1) {
          const candidates = player.queue.filter((_, i) => i !== player.currentIndex)
          const randomTrack = candidates[Math.floor(Math.random() * candidates.length)]
          nextIndex = player.queue.findIndex((t) => t.id === randomTrack.id)
        }
        const nextTrack = player.queue[nextIndex]
        set({ player: { ...player, currentTrack: nextTrack, currentIndex: nextIndex, isPlaying: true, isLoading: true, progress: 0, duration: nextTrack.durationSec } })
      },
      previous: () => {
        const { player } = get()
        if (player.queue.length === 0) return
        let prevIndex = player.currentIndex - 1
        if (prevIndex < 0) {
          if (player.repeatMode === 'all') prevIndex = player.queue.length - 1
          else prevIndex = 0
        }
        const prevTrack = player.queue[prevIndex]
        set({ player: { ...player, currentTrack: prevTrack, currentIndex: prevIndex, isPlaying: true, isLoading: true, progress: 0, duration: prevTrack.durationSec } })
      },
      seek: (progress) => set((state) => ({ player: { ...state.player, progress } })),
      setVolume: (volume) => set((state) => ({ player: { ...state.player, volume: Math.max(0, Math.min(1, volume)) } })),
      setRepeatMode: (mode) => set((state) => ({ player: { ...state.player, repeatMode: mode } })),
      toggleShuffle: () => set((state) => ({ player: { ...state.player, shuffleMode: !state.player.shuffleMode } })),
      addToQueue: (track) => set((state) => ({ player: { ...state.player, queue: [...state.player.queue, track] } })),
      removeFromQueue: (index) => set((state) => {
        const newQueue = state.player.queue.filter((_, i) => i !== index)
        let newIndex = state.player.currentIndex
        if (index < state.player.currentIndex) newIndex--
        else if (index === state.player.currentIndex && newQueue.length > 0) newIndex = Math.min(newIndex, newQueue.length - 1)
        return { player: { ...state.player, queue: newQueue, currentIndex: newIndex } }
      }),
      clearQueue: () => set((state) => ({ player: { ...state.player, queue: [], currentIndex: 0 } })),
      setQueue: (tracks, startIndex = 0) => {
        if (tracks.length === 0) return
        const track = tracks[startIndex]
        set({ player: { ...get().player, currentTrack: track, queue: tracks, currentIndex: startIndex, isPlaying: true, isLoading: true, progress: 0, duration: track.durationSec } })
      },
      setLoading: (loading) => set((state) => ({ player: { ...state.player, isLoading: loading } })),
      exportData: () => {
        const state = get()
        return JSON.stringify({ playlists: state.playlists, likedSongs: state.likedSongs, player: { volume: state.player.volume, repeatMode: state.player.repeatMode, shuffleMode: state.player.shuffleMode } }, null, 2)
      },
      importData: (json) => {
        try {
          const data = JSON.parse(json)
          if (data.playlists) set({ playlists: data.playlists })
          if (data.likedSongs) set({ likedSongs: data.likedSongs })
          if (data.player) set((state) => ({ player: { ...state.player, ...data.player } }))
          return true
        } catch { return false }
      },
      clearAllData: () => {
        set({ playlists: DEFAULT_PLAYLISTS, likedSongs: [], player: INITIAL_PLAYER_STATE })
        localStorage.removeItem('gomi-music-store')
      },
    }),
    { name: 'gomi-music-store', storage: createJSONStorage(() => localStorage), version: 1 }
  )
)

interface TVWatchEntry {
  mediaId: string
  mediaType: 'movie' | 'tv' | 'anime'
  title: string
  posterPath: string
  progress: number
  duration: number
  episode?: number
  season?: number
  timestamp: number
}

interface TVStore {
  watchHistory: TVWatchEntry[]
  favorites: string[]
  addToHistory: (entry: Omit<TVWatchEntry, 'timestamp'>) => void
  removeFromHistory: (mediaId: string) => void
  clearHistory: () => void
  toggleFavorite: (mediaId: string) => void
  isFavorite: (mediaId: string) => boolean
  getContinueWatching: () => TVWatchEntry[]
}

export const useTVStore = create<TVStore>()(
  persist(
    (set, get) => ({
      watchHistory: [],
      favorites: [],
      addToHistory: (entry) => set((state) => {
        const filtered = state.watchHistory.filter((e) => e.mediaId !== entry.mediaId)
        const newEntry = { ...entry, timestamp: Date.now() }
        return { watchHistory: [newEntry, ...filtered].slice(0, 50) }
      }),
      removeFromHistory: (mediaId) => set((state) => ({ watchHistory: state.watchHistory.filter((e) => e.mediaId !== mediaId) })),
      clearHistory: () => set({ watchHistory: [] }),
      toggleFavorite: (mediaId) => set((state) => ({ favorites: state.favorites.includes(mediaId) ? state.favorites.filter((id) => id !== mediaId) : [...state.favorites, mediaId] })),
      isFavorite: (mediaId) => get().favorites.includes(mediaId),
      getContinueWatching: () => get().watchHistory.filter((e) => e.progress > 0 && e.progress < e.duration * 0.95).slice(0, 10),
    }),
    { name: 'gomi-tv-store', storage: createJSONStorage(() => localStorage) }
  )
)
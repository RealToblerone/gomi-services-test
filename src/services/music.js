// Music Service - Uses Pawtify Backend API (deployed on Render)
// Backend: ytmusic-api for YouTube Music search/streaming
// Frontend: React with IndexedDB/localStorage persistence

import { openDB, idbGet, idbSet } from './idb.js';

// ============================================================
// Constants & Configuration
// ============================================================

const STORAGE_KEYS = {
  CURRENT_SONG: 'music_current_song',
  CURRENT_TIME: 'music_current_time',
  VOLUME: 'music_volume',
  QUEUE: 'music_queue',
  CURRENT_INDEX: 'music_current_index',
  REPEAT: 'music_repeat',
  SHUFFLE: 'music_shuffle',
  FAVORITES: 'music_favorites',
  PLAYLISTS: 'music_playlists',
  RECENTLY_PLAYED: 'music_recently_played',
  FOLLOWED_ARTISTS: 'music_followed_artists',
  SAVED_ALBUMS: 'music_saved_albums',
  SAVED_PLAYLISTS: 'music_saved_playlists',
};

// Backend API URL - Set via VITE_MUSIC_API_URL or defaults to Render deployment
const MUSIC_API_BASE = import.meta.env?.VITE_MUSIC_API_URL || 'https://gomi-music-backend.onrender.com';

// YouTube embed base for playback
const YOUTUBE_EMBED_BASE = 'https://www.youtube.com/embed';

// ============================================================
// IndexedDB Wrapper
// ============================================================

async function idbGetMusic(key) {
  try {
    return await idbGet(key);
  } catch {
    const local = localStorage.getItem(key);
    return local ? JSON.parse(local) : null;
  }
}

async function idbSetMusic(key, value) {
  try {
    await idbSet(key, value);
  } catch {
    localStorage.setItem(key, JSON.stringify(value));
  }
}

// ============================================================
// State Management (mirrors Pawtify's config.js pattern)
// ============================================================

const defaultState = {
  currentSong: null,
  progress: 0,
  duration: 0,
  volume: 0.8,
  isPlaying: false,
  queue: [],
  currentSongIndex: -1,
  repeatMode: 'none', // 'none', 'all', 'one'
  shuffleMode: false,
  favorites: [],
  playlists: [{ id: 'default', name: 'My Playlist', songs: [] }],
  recentlyPlayed: [],
  followedArtists: [],
  savedAlbums: [],
  savedPlaylists: [],
  fullscreenPlayer: false,
  miniPlayer: false,
  trendingSongs: [],
  feedCategories: [],
};

let state = { ...defaultState };
let listeners = new Set();

function notify() {
  listeners.forEach(cb => cb(state));
}

export function subscribe(cb) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function getState() {
  return { ...state };
}

// Initialize from storage
export async function initMusicState() {
  const [
    currentSong, progress, volume, queue, currentIndex,
    repeatMode, shuffleMode, favorites, playlists,
    recentlyPlayed, followedArtists, savedAlbums, savedPlaylists
  ] = await Promise.all([
    idbGetMusic(STORAGE_KEYS.CURRENT_SONG),
    idbGetMusic(STORAGE_KEYS.CURRENT_TIME),
    idbGetMusic(STORAGE_KEYS.VOLUME),
    idbGetMusic(STORAGE_KEYS.QUEUE),
    idbGetMusic(STORAGE_KEYS.CURRENT_INDEX),
    idbGetMusic(STORAGE_KEYS.REPEAT),
    idbGetMusic(STORAGE_KEYS.SHUFFLE),
    idbGetMusic(STORAGE_KEYS.FAVORITES),
    idbGetMusic(STORAGE_KEYS.PLAYLISTS),
    idbGetMusic(STORAGE_KEYS.RECENTLY_PLAYED),
    idbGetMusic(STORAGE_KEYS.FOLLOWED_ARTISTS),
    idbGetMusic(STORAGE_KEYS.SAVED_ALBUMS),
    idbGetMusic(STORAGE_KEYS.SAVED_PLAYLISTS),
  ]);

  state = {
    ...state,
    currentSong,
    progress: progress || 0,
    volume: volume ?? 0.8,
    queue: queue || [],
    currentSongIndex: currentIndex ?? -1,
    repeatMode: repeatMode || 'none',
    shuffleMode: shuffleMode || false,
    favorites: favorites || [],
    playlists: playlists || [{ id: 'default', name: 'My Playlist', songs: [] }],
    recentlyPlayed: recentlyPlayed || [],
    followedArtists: followedArtists || [],
    savedAlbums: savedAlbums || [],
    savedPlaylists: savedPlaylists || [],
  };
  notify();
  return state;
}

// Persist helpers
function persist(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
  idbSetMusic(key, value).catch(() => {});
}

function persistPlayer() {
  persist(STORAGE_KEYS.CURRENT_SONG, state.currentSong);
  persist(STORAGE_KEYS.CURRENT_TIME, state.progress);
  persist(STORAGE_KEYS.VOLUME, state.volume);
  persist(STORAGE_KEYS.QUEUE, state.queue);
  persist(STORAGE_KEYS.CURRENT_INDEX, state.currentSongIndex);
  persist(STORAGE_KEYS.REPEAT, state.repeatMode);
  persist(STORAGE_KEYS.SHUFFLE, state.shuffleMode);
}

// ============================================================
// Pawtify Backend API
// ============================================================

async function apiFetch(endpoint, params = {}) {
  const url = new URL(`${MUSIC_API_BASE}${endpoint}`);
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null) url.searchParams.set(k, String(v));
  });

  const res = await fetch(url, {
    headers: { 'Accept': 'application/json' },
    signal: AbortSignal.timeout(15000)
  });

  if (!res.ok) {
    throw new Error(`API ${res.status}: ${await res.text()}`);
  }
  return res.json();
}

function mapServerSong(x) {
  if (!x || !x.id) return null;

  let artistName = 'Unknown Artist';
  if (typeof x.uploaderName === 'string') {
    artistName = x.uploaderName;
  } else if (Array.isArray(x.uploaderName)) {
    artistName = x.uploaderName.map(a => (typeof a === 'string' ? a : a?.name || '')).filter(Boolean).join(', ');
  } else if (x.uploaderName && typeof x.uploaderName === 'object') {
    artistName = x.uploaderName.name || 'Unknown Artist';
  } else if (x.artist) {
    if (typeof x.artist === 'string') artistName = x.artist;
    else if (Array.isArray(x.artist)) artistName = x.artist.map(a => (typeof a === 'string' ? a : a?.name || '')).filter(Boolean).join(', ');
    else if (typeof x.artist === 'object') artistName = x.artist.name || 'Unknown Artist';
  }

  artistName = (artistName || 'Unknown Artist').trim();
  if (artistName === 'undefined' || artistName === 'null' || artistName.startsWith('[object')) {
    artistName = 'Unknown Artist';
  }

  let cleanTitle = (x.title || x.name || 'Unknown Track').trim();
  if (cleanTitle === 'undefined' || cleanTitle === 'null' || cleanTitle.startsWith('[object')) {
    cleanTitle = 'Unknown Track';
  }

  const durationSec = typeof x.duration === 'number' ? x.duration : (x.durationSec || 0);
  let durationStr = x.durationString || '';
  if (!durationStr && durationSec > 0) {
    const m = Math.floor(durationSec / 60);
    const s = durationSec % 60;
    durationStr = m + ':' + s.toString().padStart(2, '0');
  }

  const rawCover = x.thumbnail || x.coverUrl || `https://i.ytimg.com/vi/${x.id}/hqdefault.jpg`;
  const cleanCover = (typeof rawCover === 'string' && !rawCover.startsWith('[object') && rawCover !== 'undefined')
    ? rawCover
    : `https://i.ytimg.com/vi/${x.id}/hqdefault.jpg`;

  return {
    id: String(x.id),
    title: cleanTitle,
    artist: artistName,
    album: (typeof x.album === 'string' && x.album.trim()) ? x.album.trim() : 'Single',
    coverUrl: cleanCover,
    audioUrl: `${YOUTUBE_EMBED_BASE}/${x.id}?autoplay=1&controls=1&modestbranding=1&rel=0&iv_load_policy=3&fs=1`,
    durationSec: durationSec,
    duration: durationStr || '0:00',
    releaseDate: x.releaseDate || '',
    genre: 'Music',
    source: 'youtube-music',
    externalUrl: `https://music.youtube.com/watch?v=${x.id}`,
    videoId: String(x.id),
    isVerified: x.isVerified || false,
    isOfficialArtist: x.isOfficialArtist || false,
    isTopic: x.isTopic || false,
  };
}

function mapServerArtist(x) {
  return {
    id: x.artistId || x.id,
    name: x.title || x.name || 'Unknown Artist',
    imageUrl: x.thumbnail || '',
    externalUrl: x.externalUrl || `https://music.youtube.com/channel/${x.artistId || x.id}`,
  };
}

function mapServerAlbum(x) {
  return {
    id: x.albumId || x.id,
    name: x.title || x.name || 'Unknown Album',
    artist: x.uploaderName || x.artist || 'Unknown Artist',
    artistId: x.artistId || '',
    coverUrl: x.thumbnail || '',
    releaseDate: x.year || x.releaseDate || '',
    totalTracks: x.songCount || x.totalTracks || 0,
    externalUrl: x.externalUrl || `https://music.youtube.com/playlist?id=${x.playlistId || x.albumId || x.id}`,
  };
}

function mapServerPlaylist(x) {
  return {
    id: x.playlistId || x.id,
    name: x.title || x.name || 'Unknown Playlist',
    songs: (x.items || []).map(mapServerSong).filter(Boolean),
    createdAt: Date.now(),
    ownerName: x.uploaderName || 'Various Artists',
    coverUrl: x.thumbnail || '',
    trackCount: x.songCount || (x.items?.length || 0),
    externalUrl: x.externalUrl || `https://music.youtube.com/playlist?id=${x.playlistId || x.id}`,
  };
}

// ============================================================
// Search Functions (using Pawtify Backend)
// ============================================================

export async function searchAllMusic(query) {
  if (!query.trim()) return { tracks: [], artists: [], albums: [], playlists: [] };

  try {
    // Use 'all' type for comprehensive search
    const data = await apiFetch('/api/search', { q: query, type: 'all' });

    return {
      tracks: (data.songs || []).map(mapServerSong).filter(Boolean),
      artists: (data.artists || []).map(mapServerArtist).filter(Boolean),
      albums: (data.albums || []).map(mapServerAlbum).filter(Boolean),
      playlists: (data.playlists || []).map(mapServerPlaylist).filter(Boolean),
    };
  } catch (e) {
    console.error('Search failed:', e);
    // Fallback to empty
    return { tracks: [], artists: [], albums: [], playlists: [] };
  }
}

export async function searchSongs(query, limit = 20) {
  try {
    const data = await apiFetch('/api/search', { q: query, type: 'songs' });
    return (data.items || []).map(mapServerSong).filter(Boolean).slice(0, limit);
  } catch {
    return [];
  }
}

export async function searchArtists(query, limit = 10) {
  try {
    const data = await apiFetch('/api/search', { q: query, type: 'artists' });
    return (data.items || []).map(mapServerArtist).filter(Boolean).slice(0, limit);
  } catch {
    return [];
  }
}

export async function searchAlbums(query, limit = 10) {
  try {
    const data = await apiFetch('/api/search', { q: query, type: 'albums' });
    return (data.items || []).map(mapServerAlbum).filter(Boolean).slice(0, limit);
  } catch {
    return [];
  }
}

export async function searchPlaylists(query, limit = 10) {
  try {
    const data = await apiFetch('/api/search', { q: query, type: 'playlists' });
    return (data.items || []).map(mapServerPlaylist).filter(Boolean).slice(0, limit);
  } catch {
    return [];
  }
}

export async function getSongDetails(videoId) {
  try {
    const data = await apiFetch('/api/search', { q: videoId, type: 'song_details' });
    if (data.item) return mapServerSong(data.item);
    if (data.items?.length) return mapServerSong(data.items[0]);
    return null;
  } catch {
    return null;
  }
}

export async function getRecommendations(videoId, limit = 20) {
  try {
    const data = await apiFetch('/api/search', { q: videoId, type: 'recommendations' });
    return (data.items || []).map(mapServerSong).filter(Boolean).slice(0, limit);
  } catch {
    return [];
  }
}

export async function getPlaylistDetails(playlistId) {
  try {
    const data = await apiFetch('/api/search', { q: playlistId, type: 'playlist_details' });
    return {
      playlist: data.playlist ? {
        id: data.playlist.id,
        name: data.playlist.name,
        artist: data.playlist.artist,
        coverUrl: data.playlist.thumbnail,
        trackCount: data.playlist.songCount,
        isAlbum: data.playlist.isAlbum,
      } : null,
      songs: (data.items || []).map(mapServerSong).filter(Boolean),
    };
  } catch {
    return { playlist: null, songs: [] };
  }
}

// ============================================================
// Fallback Tracks (offline support)
// ============================================================

export const FALLBACK_TRACKS = [
  {
    id: 'fallback-1',
    title: 'Big Buck Bunny Theme',
    artist: 'Blender Foundation',
    album: 'Big Buck Bunny Soundtrack',
    coverUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c5/Big_buck_bunny_poster_big.jpg/600px-Big_buck_bunny_poster_big.jpg',
    audioUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
    durationSec: 596,
    duration: '9:56',
    releaseDate: '2008-04-10',
    genre: 'Instrumental',
    source: 'fallback',
  },
  {
    id: 'fallback-2',
    title: 'Elephants Dream',
    artist: 'Blender Foundation',
    album: 'Elephants Dream Soundtrack',
    coverUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/63/Elephants_Dream_poster.jpg/600px-Elephants_Dream_poster.jpg',
    audioUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
    durationSec: 653,
    duration: '10:53',
    releaseDate: '2006-03-24',
    genre: 'Instrumental',
    source: 'fallback',
  },
  {
    id: 'fallback-3',
    title: 'Sintel Theme',
    artist: 'Blender Foundation',
    album: 'Sintel Soundtrack',
    coverUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/57/Sintel_poster.jpg/600px-Sintel_poster.jpg',
    audioUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4',
    durationSec: 888,
    duration: '14:48',
    releaseDate: '2010-09-27',
    genre: 'Instrumental',
    source: 'fallback',
  },
  {
    id: 'fallback-4',
    title: 'Tears of Steel',
    artist: 'Blender Foundation',
    album: 'Tears of Steel Soundtrack',
    coverUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/8d/Tears_of_Steel_poster.jpg/600px-Tears_of_Steel_poster.jpg',
    audioUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4',
    durationSec: 720,
    duration: '12:00',
    releaseDate: '2012-09-26',
    genre: 'Instrumental',
    source: 'fallback',
  },
];

// ============================================================
// Player Controls (Pawtify-style)
// ============================================================

function dedupeSongs(songs) {
  const seen = new Set();
  return songs.filter(s => {
    const key = s.id;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function rememberSongs(songs) {
  const recent = [...state.recentlyPlayed];
  for (const song of songs) {
    const idx = recent.findIndex(s => s.id === song.id);
    if (idx >= 0) recent.splice(idx, 1);
    recent.unshift({ ...song, playedAt: Date.now() });
  }
  state.recentlyPlayed = recent.slice(0, 100);
  persist(STORAGE_KEYS.RECENTLY_PLAYED, state.recentlyPlayed);
}

export async function play(song, queue = null, autoplay = true) {
  if (!song) return;

  rememberSongs([song]);
  state.currentSong = song;
  state.isPlaying = autoplay;
  state.progress = 0;
  state.duration = song.durationSec || 0;

  if (queue?.length) {
    state.queue = dedupeSongs(queue);
    const idx = state.queue.findIndex(s => s.id === song.id);
    state.currentSongIndex = idx >= 0 ? idx : 0;
  } else if (state.queue.length) {
    const idx = state.queue.findIndex(s => s.id === song.id);
    if (idx >= 0) {
      state.currentSongIndex = idx;
    } else {
      state.queue = dedupeSongs([song, ...state.queue]);
      state.currentSongIndex = 0;
    }
  } else {
    state.queue = [song];
    state.currentSongIndex = 0;
  }

  persistPlayer();
  notify();
}

export function pause() {
  state.isPlaying = false;
  persistPlayer();
  notify();
}

export async function togglePlay() {
  if (!state.currentSong) {
    await playSomething();
    return;
  }
  if (state.isPlaying) pause();
  else {
    state.isPlaying = true;
    persistPlayer();
    notify();
  }
}

export async function nextTrack() {
  if (!state.currentSong) {
    await playSomething();
    return;
  }

  let nextIndex;
  if (state.shuffleMode && state.queue.length > 1) {
    const remaining = state.queue.filter((_, i) => i !== state.currentSongIndex);
    const next = remaining[Math.floor(Math.random() * remaining.length)];
    nextIndex = state.queue.findIndex(s => s.id === next.id);
  } else {
    nextIndex = state.currentSongIndex + 1;
    if (nextIndex >= state.queue.length) {
      if (state.repeatMode === 'all' && state.queue.length > 1) {
        nextIndex = 0;
      } else {
        // Try to get recommendation from backend
        if (state.currentSong.videoId) {
          const recs = await getRecommendations(state.currentSong.videoId);
          if (recs.length > 0) {
            await play(recs[0], [...state.queue, ...recs], true);
            return;
          }
        }
        return;
      }
    }
  }

  if (nextIndex >= 0 && nextIndex < state.queue.length) {
    await play(state.queue[nextIndex], state.queue, true);
  }
}

export function previousTrack() {
  if (!state.currentSong) return;
  if (state.progress > 3) {
    seekTo(0);
    return;
  }
  if (!state.queue.length) return;

  const prevIndex = (state.currentSongIndex - 1 + state.queue.length) % state.queue.length;
  play(state.queue[prevIndex], state.queue, state.isPlaying);
}

export function seekTo(seconds) {
  if (!Number.isFinite(seconds)) return;
  state.progress = Math.max(0, Math.min(seconds, state.duration));
  persist(STORAGE_KEYS.CURRENT_TIME, state.progress);
  notify();
}

export function setVolume(value) {
  const clamped = Math.max(0, Math.min(1, value));
  state.volume = clamped;
  persist(STORAGE_KEYS.VOLUME, clamped);
  notify();
}

export function toggleFavorite(song) {
  const exists = state.favorites.some(s => s.id === song.id);
  if (exists) {
    state.favorites = state.favorites.filter(s => s.id !== song.id);
  } else {
    state.favorites = dedupeSongs([{ ...song, addedAt: Date.now() }, ...state.favorites]);
    rememberSongs([song]);
  }
  persist(STORAGE_KEYS.FAVORITES, state.favorites);
  notify();
}

export function isLiked(songId) {
  return state.favorites.some(s => s.id === songId);
}

export function addToQueue(song) {
  if (!song) return;
  state.queue = dedupeSongs([...state.queue, song]);
  persist(STORAGE_KEYS.QUEUE, state.queue);
  notify();
}

export function playNext(song) {
  if (!song) return;
  const currentIdx = state.currentSongIndex;
  const filtered = state.queue.filter(s => s.id !== song.id);
  const insertAt = Math.max(0, currentIdx + 1);
  filtered.splice(insertAt, 0, song);
  state.queue = filtered;
  persist(STORAGE_KEYS.QUEUE, state.queue);
  notify();
}

export function toggleRepeat() {
  const modes = ['none', 'all', 'one'];
  const currentIdx = modes.indexOf(state.repeatMode);
  state.repeatMode = modes[(currentIdx + 1) % modes.length];
  persist(STORAGE_KEYS.REPEAT, state.repeatMode);
  notify();
}

export function toggleShuffle() {
  state.shuffleMode = !state.shuffleMode;
  persist(STORAGE_KEYS.SHUFFLE, state.shuffleMode);
  if (state.shuffleMode && state.queue.length > 1) {
    const current = state.queue[state.currentSongIndex];
    const rest = state.queue.filter((_, i) => i !== state.currentSongIndex);
    const shuffled = rest.sort(() => Math.random() - 0.5);
    state.queue = [current, ...shuffled];
    state.currentSongIndex = 0;
    persist(STORAGE_KEYS.QUEUE, state.queue);
  }
  notify();
}

// Playlist management
export function createPlaylist(name) {
  const playlist = {
    id: `playlist-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    name,
    songs: [],
    createdAt: Date.now(),
  };
  state.playlists = [...state.playlists, playlist];
  persist(STORAGE_KEYS.PLAYLISTS, state.playlists);
  notify();
  return playlist;
}

export function deletePlaylist(playlistId) {
  state.playlists = state.playlists.filter(p => p.id !== playlistId);
  if (!state.playlists.length) {
    state.playlists = [{ id: 'default', name: 'My Playlist', songs: [] }];
  }
  persist(STORAGE_KEYS.PLAYLISTS, state.playlists);
  notify();
}

export function addToPlaylist(song, playlistId) {
  state.playlists = state.playlists.map(pl => {
    if (pl.id !== playlistId) return pl;
    if (pl.songs.some(s => s.id === song.id)) return pl;
    return { ...pl, songs: dedupeSongs([...pl.songs, { ...song, addedAt: Date.now() }]) };
  });
  persist(STORAGE_KEYS.PLAYLISTS, state.playlists);
  notify();
}

export function removeFromPlaylist(songId, playlistId) {
  state.playlists = state.playlists.map(pl => {
    if (pl.id !== playlistId) return pl;
    return { ...pl, songs: pl.songs.filter(s => s.id !== songId) };
  });
  persist(STORAGE_KEYS.PLAYLISTS, state.playlists);
  notify();
}

// ============================================================
// Utility
// ============================================================

export function formatDuration(seconds) {
  if (!seconds || seconds < 0) return '--:--';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

async function playSomething() {
  if (state.queue.length > 0) {
    await play(state.queue[0], state.queue, true);
    return;
  }
  if (state.favorites.length > 0) {
    await play(state.favorites[0], state.favorites, true);
    return;
  }
  if (state.recentlyPlayed.length > 0) {
    await play(state.recentlyPlayed[0], state.recentlyPlayed, true);
    return;
  }
  // Fallback
  await play(FALLBACK_TRACKS[0], FALLBACK_TRACKS, true);
}
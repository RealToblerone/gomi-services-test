// Music Service - Pawtify-inspired, self-contained client-side only
// Uses YouTube (Piped instances), iTunes Search, and local fallbacks
// All state persisted in localStorage/IndexedDB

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

const PIPED_INSTANCES = [
  'https://pipedapi.kavin.rocks',
  'https://piped.mha.fi',
  'https://piped.projectsegfau.lt',
  'https://piped-api.zelec.io',
];

const ITUNES_BASE = 'https://itunes.apple.com/search';
const YOUTUBE_BASE = 'https://www.youtube.com';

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
  playlists: [],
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
// YouTube / Piped API
// ============================================================

let currentPipedInstance = 0;

async function pipedFetch(endpoint, params) {
  for (let i = 0; i < PIPED_INSTANCES.length; i++) {
    const instance = PIPED_INSTANCES[(currentPipedInstance + i) % PIPED_INSTANCES.length];
    try {
      const url = new URL(`${instance}${endpoint}`);
      Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));
      const res = await fetch(url, {
        headers: { 'Accept': 'application/json' },
        signal: AbortSignal.timeout(10000)
      });
      if (res.ok) {
        currentPipedInstance = (currentPipedInstance + i) % PIPED_INSTANCES.length;
        return await res.json();
      }
    } catch {
      continue;
    }
  }
  throw new Error('All Piped instances failed');
}

function mapPipedVideo(v) {
  const thumbnails = (v.thumbnails || []).sort((a, b) => (b.width || 0) - (a.width || 0));
  const videoId = v.url?.split('v=')[1]?.split('&')[0] || v.id;
  return {
    id: `piped-${videoId}`,
    title: v.title,
    artist: v.channelName,
    artistId: `piped-channel-${v.channelUrl}`,
    album: 'YouTube Music',
    albumId: 'piped-album-youtube',
    coverUrl: thumbnails[0]?.url || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
    audioUrl: undefined,
    durationSec: v.duration || 0,
    duration: formatDuration(v.duration || 0),
    releaseDate: v.uploadedDate || new Date().toISOString().split('T')[0],
    genre: 'Music',
    source: 'piped',
    externalUrl: `https://youtube.com${v.url}`,
    previewUrl: undefined,
    videoId,
  };
}

export async function searchPiped(query, limit = 20) {
  try {
    const data = await pipedFetch('/search', { q: query, filter: 'music', limit: String(limit) });
    return (data.items || [])
      .filter(v => v.type === 'video')
      .map(mapPipedVideo);
  } catch {
    return [];
  }
}

// ============================================================
// iTunes Search API
// ============================================================

async function searchITunes(query, entity = 'musicTrack', limit = 20) {
  try {
    const params = new URLSearchParams({ term: query, media: 'music', entity, limit: String(limit) });
    const res = await fetch(`${ITUNES_BASE}?${params}`, { signal: AbortSignal.timeout(10000) });
    if (!res.ok) return [];
    const data = await res.json();
    return data.results || [];
  } catch {
    return [];
  }
}

function mapITunesTrack(t) {
  return {
    id: `itunes-${t.trackId}`,
    title: t.trackName,
    artist: t.artistName,
    artistId: `itunes-artist-${t.artistId}`,
    album: t.collectionName,
    albumId: `itunes-album-${t.collectionId}`,
    coverUrl: t.artworkUrl100?.replace('100x100', '600x600') || '',
    audioUrl: t.previewUrl,
    durationSec: Math.floor((t.trackTimeMillis || 0) / 1000),
    duration: formatDuration(Math.floor((t.trackTimeMillis || 0) / 1000)),
    releaseDate: t.releaseDate?.split('T')[0] || '',
    genre: t.primaryGenreName || '',
    explicit: t.trackExplicitness === 'explicit',
    source: 'itunes',
    externalUrl: t.trackViewUrl,
    previewUrl: t.previewUrl,
  };
}

export async function searchITunesTracks(query, limit = 15) {
  const results = await searchITunes(query, 'musicTrack', limit);
  return results.filter(t => t.kind === 'song' && t.previewUrl).map(mapITunesTrack);
}

export async function searchITunesArtists(query, limit = 10) {
  const results = await searchITunes(query, 'musicArtist', limit);
  return results.filter(t => t.wrapperType === 'artist').map(t => ({
    id: `itunes-artist-${t.artistId}`,
    name: t.artistName,
    imageUrl: t.artworkUrl100?.replace('100x100', '600x600') || '',
    externalUrl: t.artistViewUrl,
  }));
}

export async function searchITunesAlbums(query, limit = 10) {
  const results = await searchITunes(query, 'album', limit);
  return results.filter(t => t.wrapperType === 'collection').map(t => ({
    id: `itunes-album-${t.collectionId}`,
    name: t.collectionName,
    artist: t.artistName,
    artistId: `itunes-artist-${t.artistId}`,
    coverUrl: t.artworkUrl100?.replace('100x100', '600x600') || '',
    releaseDate: t.releaseDate?.split('T')[0] || '',
    totalTracks: t.trackCount || 0,
    externalUrl: t.collectionViewUrl,
  }));
}

// ============================================================
// Unified Search
// ============================================================

export async function searchAllMusic(query) {
  if (!query.trim()) return { tracks: [], artists: [], albums: [], playlists: [] };

  const [tracks, artists, albums, pipedTracks] = await Promise.allSettled([
    searchITunesTracks(query, 15),
    searchITunesArtists(query, 8),
    searchITunesAlbums(query, 8),
    searchPiped(query, 10),
  ]);

  const allTracks = [
    ...(tracks.status === 'fulfilled' ? tracks.value : []),
    ...(pipedTracks.status === 'fulfilled' ? pipedTracks.value : []),
  ];

  // Deduplicate by title+artist
  const seen = new Set();
  const uniqueTracks = allTracks.filter(t => {
    const key = `${t.title.toLowerCase()}|${t.artist.toLowerCase()}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  return {
    tracks: uniqueTracks.slice(0, 20),
    artists: artists.status === 'fulfilled' ? artists.value : [],
    albums: albums.status === 'fulfilled' ? albums.value : [],
    playlists: [],
  };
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
        // Try to get recommendation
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
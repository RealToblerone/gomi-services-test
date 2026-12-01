// Music Section API Services - iTunes Search, Jamendo, Piped
import type { MusicTrack, MusicArtist, MusicAlbum, MusicSearchResult } from '@/types'

// ============================================================================
// iTunes Search API
// ============================================================================

const ITUNES_BASE = 'https://itunes.apple.com/search'

interface ITunesSearchResponse {
  resultCount: number
  results: ITunesTrack[]
}

interface ITunesTrack {
  wrapperType: string
  kind: string
  artistId: number
  collectionId: number
  trackId: number
  artistName: string
  collectionName: string
  trackName: string
  collectionCensoredName: string
  trackCensoredName: string
  artistViewUrl: string
  collectionViewUrl: string
  trackViewUrl: string
  previewUrl: string
  artworkUrl30: string
  artworkUrl60: string
  artworkUrl100: string
  collectionPrice: number
  trackPrice: number
  releaseDate: string
  collectionExplicitness: string
  trackExplicitness: string
  discCount: number
  discNumber: number
  trackCount: number
  trackNumber: number
  trackTimeMillis: number
  country: string
  currency: string
  primaryGenreName: string
  isStreamable: boolean
}

export async function searchITunes(query: string, limit: number = 20): Promise<MusicTrack[]> {
  try {
    const params = new URLSearchParams({
      term: query,
      media: 'music',
      entity: 'musicTrack',
      limit: String(limit),
      attribute: 'musicTrack',
    })
    const res = await fetch(`${ITUNES_BASE}?${params}`)
    if (!res.ok) throw new Error('iTunes API error')
    const data = await res.json() as ITunesSearchResponse
    return data.results
      .filter(t => t.kind === 'song' && t.previewUrl)
      .map(mapITunesTrack)
  } catch {
    return []
  }
}

export async function searchITunesArtists(query: string, limit: number = 10): Promise<MusicArtist[]> {
  try {
    const params = new URLSearchParams({
      term: query,
      media: 'music',
      entity: 'musicArtist',
      limit: String(limit),
    })
    const res = await fetch(`${ITUNES_BASE}?${params}`)
    if (!res.ok) throw new Error('iTunes API error')
    const data = await res.json() as ITunesSearchResponse
    return data.results
      .filter(t => t.wrapperType === 'artist')
      .map(mapITunesArtist)
  } catch {
    return []
  }
}

export async function searchITunesAlbums(query: string, limit: number = 10): Promise<MusicAlbum[]> {
  try {
    const params = new URLSearchParams({
      term: query,
      media: 'music',
      entity: 'album',
      limit: String(limit),
    })
    const res = await fetch(`${ITUNES_BASE}?${params}`)
    if (!res.ok) throw new Error('iTunes API error')
    const data = await res.json() as ITunesSearchResponse
    return data.results
      .filter(t => t.wrapperType === 'collection')
      .map(mapITunesAlbum)
  } catch {
    return []
  }
}

function mapITunesTrack(t: ITunesTrack): MusicTrack {
  return {
    id: `itunes-${t.trackId}`,
    title: t.trackName,
    artist: t.artistName,
    artistId: `itunes-artist-${t.artistId}`,
    album: t.collectionName,
    albumId: `itunes-album-${t.collectionId}`,
    coverUrl: t.artworkUrl100.replace('100x100', '600x600'),
    audioUrl: t.previewUrl,
    durationSec: Math.floor(t.trackTimeMillis / 1000),
    duration: formatDuration(Math.floor(t.trackTimeMillis / 1000)),
    releaseDate: t.releaseDate.split('T')[0],
    genre: t.primaryGenreName,
    explicit: t.trackExplicitness === 'explicit',
    source: 'itunes',
    externalUrl: t.trackViewUrl,
    previewUrl: t.previewUrl,
  }
}

function mapITunesArtist(t: ITunesTrack): MusicArtist {
  return {
    id: `itunes-artist-${t.artistId}`,
    name: t.artistName,
    imageUrl: t.artworkUrl100.replace('100x100', '600x600'),
    externalUrl: t.artistViewUrl,
  }
}

function mapITunesAlbum(t: ITunesTrack): MusicAlbum {
  return {
    id: `itunes-album-${t.collectionId}`,
    name: t.collectionName,
    artist: t.artistName,
    artistId: `itunes-artist-${t.artistId}`,
    coverUrl: t.artworkUrl100.replace('100x100', '600x600'),
    releaseDate: t.releaseDate.split('T')[0],
    totalTracks: t.trackCount,
    externalUrl: t.collectionViewUrl,
  }
}

// ============================================================================
// Jamendo API (Free Music Archive alternative)
// ============================================================================

const JAMENDO_BASE = 'https://api.jamendo.com/v3.0'

// Using a public client ID for demo - in production, use your own
const JAMENDO_CLIENT_ID = 'your-client-id' // Works without for basic search

interface JamendoSearchResponse {
  results: JamendoTrack[]
}

interface JamendoTrack {
  id: string
  name: string
  artist_name: string
  artist_id: string
  album_name: string
  album_id: string
  audiodownload: string
  audio: string
  audiodownload_allowed: boolean
  duration: number
  releasedate: string
  genre: string
  tags: string
  image: string
  shareurl: string
}

export async function searchJamendo(query: string, limit: number = 20): Promise<MusicTrack[]> {
  try {
    const params = new URLSearchParams({
      client_id: JAMENDO_CLIENT_ID,
      format: 'json',
      limit: String(limit),
      search: query,
      order: 'popularity_total',
      include: 'musicinfo',
    })
    const res = await fetch(`${JAMENDO_BASE}/tracks/?${params}`)
    if (!res.ok) return []
    const data = await res.json() as JamendoSearchResponse
    return data.results.map(mapJamendoTrack)
  } catch {
    return []
  }
}

function mapJamendoTrack(t: JamendoTrack): MusicTrack {
  const audioUrl = t.audiodownload_allowed ? t.audiodownload : t.audio
  return {
    id: `jamendo-${t.id}`,
    title: t.name,
    artist: t.artist_name,
    artistId: `jamendo-artist-${t.artist_id}`,
    album: t.album_name,
    albumId: `jamendo-album-${t.album_id}`,
    coverUrl: t.image,
    audioUrl: audioUrl || undefined,
    durationSec: t.duration,
    duration: formatDuration(t.duration),
    releaseDate: t.releasedate,
    genre: t.genre,
    source: 'jamendo',
    externalUrl: t.shareurl,
    previewUrl: t.audio,
  }
}

// ============================================================================
// Piped API (Privacy-friendly YouTube frontend)
// ============================================================================

const PIPED_INSTANCES = [
  'https://pipedapi.kavin.rocks',
  'https://piped.mha.fi',
  'https://piped.projectsegfau.lt',
  'https://piped-api.zelec.io',
]

let currentPipedInstance = 0

async function pipedFetch(endpoint: string, params: URLSearchParams): Promise<unknown> {
  for (let i = 0; i < PIPED_INSTANCES.length; i++) {
    const instance = PIPED_INSTANCES[(currentPipedInstance + i) % PIPED_INSTANCES.length]
    try {
      const res = await fetch(`${instance}${endpoint}?${params}`, {
        headers: { 'Accept': 'application/json' },
        signal: AbortSignal.timeout(10000),
      })
      if (res.ok) {
        currentPipedInstance = (currentPipedInstance + i) % PIPED_INSTANCES.length
        return await res.json()
      }
    } catch {
      continue
    }
  }
  throw new Error('All Piped instances failed')
}

interface PipedSearchResponse {
  items: PipedVideo[]
}

interface PipedVideo {
  type: string
  url: string
  title: string
  channelName: string
  channelUrl: string
  channelVerified: boolean
  duration: number
  uploaded: number
  uploadedDate: string
  viewCount: number
  thumbnails: PipedThumbnail[]
  description: string
  descriptionHtml: string
}

interface PipedThumbnail {
  url: string
  width: number
  height: number
}

export async function searchPiped(query: string, limit: number = 20): Promise<MusicTrack[]> {
  try {
    const params = new URLSearchParams({
      q: query,
      filter: 'music',
      limit: String(limit),
    })
    const data = await pipedFetch('/search', params) as PipedSearchResponse
    return data.items
      .filter(v => v.type === 'video')
      .map(mapPipedVideo)
  } catch {
    return []
  }
}

function mapPipedVideo(v: PipedVideo): MusicTrack {
  const thumbnails = v.thumbnails.sort((a, b) => b.width - a.width)
  return {
    id: `piped-${v.url.split('v=')[1]?.split('&')[0] || v.url}`,
    title: v.title,
    artist: v.channelName,
    artistId: `piped-channel-${v.channelUrl}`,
    album: 'YouTube Music',
    albumId: 'piped-album-youtube',
    coverUrl: thumbnails[0]?.url || `https://i.ytimg.com/vi/${v.url.split('v=')[1]?.split('&')[0]}/hqdefault.jpg`,
    audioUrl: undefined, // Would need stream extraction
    durationSec: v.duration,
    duration: formatDuration(v.duration),
    releaseDate: new Date(v.uploaded * 1000).toISOString().split('T')[0],
    genre: 'Music',
    source: 'piped',
    externalUrl: `https://youtube.com${v.url}`,
    previewUrl: undefined,
  }
}

// ============================================================================
// Unified Search
// ============================================================================

export async function searchAllMusic(query: string): Promise<MusicSearchResult> {
  if (!query.trim()) return { tracks: [], artists: [], albums: [], playlists: [] }

  const [tracks, artists, albums, pipedTracks, jamendoTracks] = await Promise.allSettled([
    searchITunes(query, 15),
    searchITunesArtists(query, 8),
    searchITunesAlbums(query, 8),
    searchPiped(query, 10),
    searchJamendo(query, 10),
  ])

  const allTracks = [
    ...(tracks.status === 'fulfilled' ? tracks.value : []),
    ...(pipedTracks.status === 'fulfilled' ? pipedTracks.value : []),
    ...(jamendoTracks.status === 'fulfilled' ? jamendoTracks.value : []),
  ]

  // Deduplicate by title+artist
  const seen = new Set<string>()
  const uniqueTracks = allTracks.filter(t => {
    const key = `${t.title.toLowerCase()}|${t.artist.toLowerCase()}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })

  return {
    tracks: uniqueTracks.slice(0, 20),
    artists: artists.status === 'fulfilled' ? artists.value : [],
    albums: albums.status === 'fulfilled' ? albums.value : [],
    playlists: [],
  }
}

// ============================================================================
// Fallback Tracks (work offline, no API needed)
// ============================================================================

export const FALLBACK_TRACKS: MusicTrack[] = [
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
  {
    id: 'fallback-5',
    title: 'For Bigger Fun',
    artist: 'Google',
    album: 'Chrome Cast Samples',
    coverUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/images/ForBiggerFun.jpg',
    audioUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4',
    durationSec: 120,
    duration: '2:00',
    releaseDate: '2015-01-01',
    genre: 'Electronic',
    source: 'fallback',
  },
  {
    id: 'fallback-6',
    title: 'For Bigger Joyrides',
    artist: 'Google',
    album: 'Chrome Cast Samples',
    coverUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/images/ForBiggerJoyrides.jpg',
    audioUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4',
    durationSec: 180,
    duration: '3:00',
    releaseDate: '2015-01-01',
    genre: 'Electronic',
    source: 'fallback',
  },
  {
    id: 'fallback-7',
    title: 'For Bigger Meltdowns',
    artist: 'Google',
    album: 'Chrome Cast Samples',
    coverUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/images/ForBiggerMeltdowns.jpg',
    audioUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4',
    durationSec: 240,
    duration: '4:00',
    releaseDate: '2015-01-01',
    genre: 'Electronic',
    source: 'fallback',
  },
  {
    id: 'fallback-8',
    title: 'For Bigger Escapes',
    artist: 'Google',
    album: 'Chrome Cast Samples',
    coverUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/images/ForBiggerEscapes.jpg',
    audioUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
    durationSec: 150,
    duration: '2:30',
    releaseDate: '2015-01-01',
    genre: 'Electronic',
    source: 'fallback',
  },
  {
    id: 'fallback-9',
    title: 'For Bigger Blazes',
    artist: 'Google',
    album: 'Chrome Cast Samples',
    coverUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/images/ForBiggerBlazes.jpg',
    audioUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    durationSec: 90,
    duration: '1:30',
    releaseDate: '2015-01-01',
    genre: 'Electronic',
    source: 'fallback',
  },
  {
    id: 'fallback-10',
    title: 'Subaru Outback',
    artist: 'Subaru',
    album: 'Car Commercials',
    coverUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/images/SubaruOutbackOnStreetAndDirt.jpg',
    audioUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/SubaruOutbackOnStreetAndDirt.mp4',
    durationSec: 60,
    duration: '1:00',
    releaseDate: '2015-01-01',
    genre: 'Ambient',
    source: 'fallback',
  },
]

// ============================================================================
// Utility
// ============================================================================

function formatDuration(seconds: number): string {
  if (!seconds || seconds < 0) return '--:--'
  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  return `${mins}:${secs.toString().padStart(2, '0')}`
}
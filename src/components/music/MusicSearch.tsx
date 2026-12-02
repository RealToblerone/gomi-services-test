import { useState, useEffect, useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Search, X, Music, Users, Layout, Play } from 'lucide-react'
import type { MusicTrack } from '@/types'
import { MusicTrackRow } from './MusicTrackRow'
import { searchAllMusic, FALLBACK_TRACKS } from '@/services/music.js'
import { useMusicStore } from '@/store'
import { cn } from '@/lib/utils'

interface SearchResult {
  tracks: MusicTrack[]
  artists: { id: string; name: string; imageUrl: string; externalUrl?: string }[]
  albums: { id: string; name: string; artist: string; artistId?: string; coverUrl: string; releaseDate: string; totalTracks: number; externalUrl?: string }[]
  playlists: { id: string; name: string; songs: MusicTrack[]; createdAt: number }[]
}

export function MusicSearch() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SearchResult>({ tracks: [], artists: [], albums: [], playlists: [] })
  const [loading, setLoading] = useState(false)
  const [activeTab, setActiveTab] = useState<'tracks' | 'artists' | 'albums' | 'playlists'>('tracks')
  const { setCurrentTrack, play, addToQueue } = useMusicStore()

  // Initialize query from URL on mount
  useEffect(() => {
    const initialQuery = searchParams.get('q') || ''
    setQuery(initialQuery)
  }, [searchParams])

  const search = useCallback(async () => {
    if (!query.trim()) {
      setResults({ tracks: [], artists: [], albums: [], playlists: [] })
      return
    }

    setLoading(true)
    try {
      const data = await searchAllMusic(query)
      setResults(data)

      // Update URL without triggering re-render
      const params = new URLSearchParams()
      params.set('q', query)
      setSearchParams(params, { replace: true })
    } catch {
      // Fallback
      const q = query.toLowerCase()
      const filtered = FALLBACK_TRACKS.filter(t =>
        t.title.toLowerCase().includes(q) || t.artist.toLowerCase().includes(q)
      )
      setResults({ tracks: filtered, artists: [], albums: [], playlists: [] })
    } finally {
      setLoading(false)
    }
  }, [query, setSearchParams])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    search()
  }

  const handleQueryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setQuery(e.target.value)
  }

  const handlePlayTrack = useCallback((track: MusicTrack) => {
    setCurrentTrack(track)
    play()
    addToQueue(track)
  }, [setCurrentTrack, play, addToQueue])

  const handleAlbumClick = useCallback(async (album: SearchResult['albums'][0]) => {
    // Search for tracks from this album and play the first one
    try {
      const data = await searchAllMusic(`${album.artist} ${album.name}`)
      if (data.tracks.length > 0) {
        const track = data.tracks[0]
        setCurrentTrack(track)
        play()
        addToQueue(track)
      }
    } catch {
      // Ignore errors
    }
  }, [setCurrentTrack, play, addToQueue])

  const handleArtistClick = useCallback(async (artist: SearchResult['artists'][0]) => {
    // Search for tracks by this artist and play the first one
    try {
      const data = await searchAllMusic(artist.name)
      if (data.tracks.length > 0) {
        const track = data.tracks[0]
        setCurrentTrack(track)
        play()
        addToQueue(track)
      }
    } catch {
      // Ignore errors
    }
  }, [setCurrentTrack, play, addToQueue])

  const renderTracks = () => (
    <div className="space-y-1" role="list" aria-label="Tracks">
      {results.tracks.map((track, index) => (
        <MusicTrackRow
          key={track.id}
          track={track}
          index={index}
          showArtist={true}
          showAlbum={true}
          onPlay={handlePlayTrack}
        />
      ))}
    </div>
  )

  const renderArtists = () => (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5" role="list" aria-label="Artists">
      {results.artists.map((artist) => (
        <article
          key={artist.id}
          className="card-base p-4 group hover:border-primary/50 hover:shadow-sleeve transition-all text-center cursor-pointer"
          role="listitem"
          onClick={() => handleArtistClick(artist)}
          tabIndex={0}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleArtistClick(artist) } }}
        >
          <img
            src={artist.imageUrl}
            alt=""
            className="w-24 h-24 rounded-full mx-auto mb-3 object-cover border-2 border-border group-hover:border-primary/50 transition-colors"
            loading="lazy"
          />
          <h3 className="font-medium text-foreground truncate">{artist.name}</h3>
          <p className="text-sm text-muted-foreground">Artist</p>
        </article>
      ))}
    </div>
  )

  const renderAlbums = () => (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" role="list" aria-label="Albums">
      {results.albums.map((album) => (
        <article
          key={album.id}
          className="card-base p-4 group hover:border-primary/50 hover:shadow-sleeve transition-all cursor-pointer"
          role="listitem"
          onClick={() => handleAlbumClick(album)}
          tabIndex={0}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleAlbumClick(album) } }}
        >
          <div className="aspect-square overflow-hidden rounded-sm mb-3 relative">
            <img src={album.coverUrl} alt="" className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" loading="lazy" />
            <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
              <Play className="w-10 h-10 text-white" aria-hidden="true" />
            </div>
          </div>
          <h3 className="font-medium text-foreground truncate mb-1">{album.name}</h3>
          <p className="text-sm text-muted-foreground truncate">{album.artist}</p>
          <p className="text-xs text-muted-foreground mt-1">{album.totalTracks} tracks • {album.releaseDate}</p>
        </article>
      ))}
    </div>
  )

  const renderPlaylists = () => (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" role="list" aria-label="Playlists">
      {results.playlists.map((playlist) => (
        <article key={playlist.id} className="card-base p-4 group hover:border-primary/50 hover:shadow-sleeve transition-all" role="listitem">
          <div className="aspect-square overflow-hidden rounded-sm mb-3 relative bg-surface-elevated">
            <Music className="w-12 h-12 text-muted-foreground mx-auto my-auto" />
          </div>
          <h3 className="font-medium text-foreground truncate mb-1">{playlist.name}</h3>
          <p className="text-sm text-muted-foreground truncate">{playlist.songs.length} songs</p>
          <p className="text-xs text-muted-foreground mt-1">Created: {new Date(playlist.createdAt).toLocaleDateString()}</p>
        </article>
      ))}
    </div>
  )

  return (
    <div className="section-container">
      {/* Search Bar */}
      <form onSubmit={handleSubmit} className="relative max-w-3xl mb-8">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-6 h-6 text-muted-foreground" aria-hidden="true" />
        <input
          type="search"
          value={query}
          onChange={handleQueryChange}
          placeholder="Search songs, artists, albums, playlists..."
          className="w-full pl-14 pr-4 py-4 bg-surface-elevated border border-border text-foreground placeholder:text-muted-foreground rounded-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-colors text-lg"
          autoComplete="off"
          autoFocus
        />
        {query && (
          <button
            type="button"
            onClick={() => { handleQueryChange({ target: { value: '' } } as any); setResults({ tracks: [], artists: [], albums: [], playlists: [] }); }}
            className="absolute right-4 top-1/2 -translate-y-1/2 p-2 text-muted-foreground hover:text-foreground"
            aria-label="Clear search"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </form>

      {query && (
        <>
          {/* Tab Navigation */}
          <div className="border-b border-border mb-6">
            <nav className="flex gap-1" role="tablist" aria-label="Search result types">
              {[
                { id: 'tracks', label: 'Songs', icon: <Music className="w-4 h-4" />, count: results.tracks.length },
                { id: 'artists', label: 'Artists', icon: <Users className="w-4 h-4" />, count: results.artists.length },
                { id: 'albums', label: 'Albums', icon: <Layout className="w-4 h-4" />, count: results.albums.length },
                { id: 'playlists', label: 'Playlists', icon: <Layout className="w-4 h-4" />, count: results.playlists.length },
              ].map((tab) => (
                <button
                  key={tab.id}
                  role="tab"
                  aria-selected={activeTab === tab.id}
                  aria-controls={`${tab.id}-panel`}
                  id={`${tab.id}-tab`}
                  onClick={() => setActiveTab(tab.id as typeof activeTab)}
                  className={cn(
                    'flex items-center gap-2 px-4 py-3 text-sm font-medium rounded-t-sm transition-all',
                    'border-b-2 -mb-px',
                    activeTab === tab.id
                      ? 'border-primary text-primary'
                      : 'text-muted-foreground hover:text-foreground hover:border-border-hairline'
                  )}
                >
                  {tab.icon}
                  {tab.label}
                  {tab.count > 0 && (
                    <span className="px-2 py-0.5 bg-surface-elevated text-xs font-mono rounded-full">
                      {tab.count}
                    </span>
                  )}
                </button>
              ))}
            </nav>
          </div>

          {/* Results */}
          {loading ? (
            <div className="space-y-3" role="status" aria-label="Loading results">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="h-14 bg-surface-elevated rounded animate-pulse" />
              ))}
            </div>
          ) : (
            <>
              {activeTab === 'tracks' && (
                <div id="tracks-panel" role="tabpanel" aria-labelledby="tracks-tab" hidden={activeTab !== 'tracks'} className="animate-fade-in">
                  {results.tracks.length === 0 ? (
                    <div className="text-center py-12">
                      <Music className="w-12 h-12 mx-auto text-muted-foreground/50 mb-4" />
                      <p className="text-muted-foreground">No songs found for "{query}"</p>
                    </div>
                  ) : (
                    renderTracks()
                  )}
                </div>
              )}

              {activeTab === 'artists' && (
                <div id="artists-panel" role="tabpanel" aria-labelledby="artists-tab" hidden={activeTab !== 'artists'} className="animate-fade-in">
                  {results.artists.length === 0 ? (
                    <div className="text-center py-12">
                      <Users className="w-12 h-12 mx-auto text-muted-foreground/50 mb-4" />
                      <p className="text-muted-foreground">No artists found for "{query}"</p>
                    </div>
                  ) : (
                    renderArtists()
                  )}
                </div>
              )}

              {activeTab === 'albums' && (
                <div id="albums-panel" role="tabpanel" aria-labelledby="albums-tab" hidden={activeTab !== 'albums'} className="animate-fade-in">
                  {results.albums.length === 0 ? (
                    <div className="text-center py-12">
                      <Layout className="w-12 h-12 mx-auto text-muted-foreground/50 mb-4" />
                      <p className="text-muted-foreground">No albums found for "{query}"</p>
                    </div>
                  ) : (
                    renderAlbums()
                  )}
                </div>
              )}

              {activeTab === 'playlists' && (
                <div id="playlists-panel" role="tabpanel" aria-labelledby="playlists-tab" hidden={activeTab !== 'playlists'} className="animate-fade-in">
                  {results.playlists.length === 0 ? (
                    <div className="text-center py-12">
                      <Layout className="w-12 h-12 mx-auto text-muted-foreground/50 mb-4" />
                      <p className="text-muted-foreground">No playlists found for "{query}"</p>
                    </div>
                  ) : (
                    renderPlaylists()
                  )}
                </div>
              )}
            </>
          )}
        </>
      )}

      {!query && !loading && (
        <div className="text-center py-16">
          <Search className="w-16 h-16 mx-auto text-muted-foreground/50 mb-4" />
          <h2 className="font-display text-xl font-bold mb-2">Search for music</h2>
          <p className="text-muted-foreground">Enter a song, artist, album, or playlist name to get started.</p>
        </div>
      )}
    </div>
  )
}
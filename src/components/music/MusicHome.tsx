import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Play, Heart, Clock, Music, Compass, ChevronRight } from 'lucide-react'
import type { MusicTrack } from '@/types'
import { MusicTrackRow } from './MusicTrackRow'
import { searchAllMusic, FALLBACK_TRACKS } from '@/services/music.js'
import { useMusicStore } from '@/store'
import { formatDuration } from '@/lib/utils'

export function MusicHome() {
  const { playlists, likedSongs } = useMusicStore()
  const [recentlyPlayed, setRecentlyPlayed] = useState<MusicTrack[]>([])
  const [recommendations, setRecommendations] = useState<MusicTrack[]>([])
  const [madeForYou, setMadeForYou] = useState<MusicTrack[]>([])
  const [loading, setLoading] = useState(true)
  const [heroTrack, setHeroTrack] = useState<MusicTrack | null>(null)

  useEffect(() => {
    async function loadData() {
      setLoading(true)
      try {
        // Try API first
        const data = await searchAllMusic('popular')
        setMadeForYou(data.tracks.slice(0, 8))
        setRecommendations(data.tracks.slice(8, 16))
        setHeroTrack(data.tracks[0] || null)
      } catch {
        // Fallback
        setMadeForYou(FALLBACK_TRACKS.slice(0, 8))
        setRecommendations(FALLBACK_TRACKS.slice(8, 16))
        setHeroTrack(FALLBACK_TRACKS[0] || null)
      }

      if (likedSongs.length > 0) {
        setRecentlyPlayed(likedSongs.slice(0, 6))
      } else {
        setRecentlyPlayed(FALLBACK_TRACKS.slice(0, 6))
      }
      setLoading(false)
    }
    loadData()
  }, [likedSongs])

  const handlePlayTrack = (track: MusicTrack, queue?: MusicTrack[], startIndex = 0) => {
    const { setCurrentTrack } = useMusicStore.getState()
    const tracks = queue || [track]
    setCurrentTrack(track, tracks, startIndex)
  }

  const handlePlayPlaylist = (playlist: any) => {
    if (playlist.songs?.length > 0) {
      const { setCurrentTrack } = useMusicStore.getState()
      setCurrentTrack(playlist.songs[0], playlist.songs, 0)
    }
  }

  const renderTrackGrid = (tracks: MusicTrack[], title: string, showViewAll = true, onPlay?: (track: MusicTrack) => void) => {
    if (tracks.length === 0) return null
    return (
      <section className="mb-12" aria-labelledby={title.toLowerCase().replace(/\s+/g, '-')}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-xl font-bold text-foreground">{title}</h2>
          {showViewAll && (
            <Link to={`/music/search?q=${encodeURIComponent(title.toLowerCase())}`} className="btn-ghost text-sm">
              View all <ChevronRight className="w-4 h-4" />
            </Link>
          )}
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6" role="list">
          {tracks.slice(0, 20).map((track, index) => (
            <MusicTrackRow key={track.id} track={track} index={index} onPlay={onPlay} />
          ))}
        </div>
      </section>
    )
  }

  const renderPlaylistGrid = (playlists: any[], title: string) => {
    if (playlists.length === 0) return null
    return (
      <section className="mb-12" aria-labelledby={title.toLowerCase().replace(/\s+/g, '-')}>
        <h2 className="font-display text-xl font-bold text-foreground mb-4">{title}</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" role="list">
          {playlists.slice(0, 8).map((playlist) => (
            <article key={playlist.id} className="card-base p-4 group hover:border-primary/50 hover:shadow-sleeve transition-all" role="listitem">
              <div className="aspect-square overflow-hidden rounded-sm mb-3 relative">
                {playlist.coverUrl ? (
                  <img src={playlist.coverUrl} alt="" className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" loading="lazy" />
                ) : (
                  <div className="w-full h-full bg-surface-elevated flex items-center justify-center">
                    <Music className="w-12 h-12 text-muted-foreground" />
                  </div>
                )}
                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <button onClick={() => handlePlayPlaylist(playlist)} className="p-3 rounded-full bg-primary text-on-primary hover:bg-primary-hover transition-colors">
                    <Play className="w-6 h-6" />
                  </button>
                </div>
              </div>
              <h3 className="font-medium text-foreground truncate mb-1">{playlist.name}</h3>
              <p className="text-sm text-muted-foreground">{playlist.trackCount} songs • {formatDuration(playlist.durationSec)}</p>
            </article>
          ))}
        </div>
      </section>
    )
  }

  return (
    <div className="section-container">
      {/* Hero Section */}
      <section className="mb-12" aria-label="Featured">
        {heroTrack && (
          <div className="relative aspect-[21/9] max-w-4xl rounded-sm overflow-hidden obi-frame group">
            <img
              src={heroTrack.coverUrl}
              alt=""
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.02]"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-black via-black/30 to-transparent" />
            <div className="absolute bottom-0 left-0 right-0 p-6 md:p-10">
              <div className="max-w-xl">
                <div className="flex items-center gap-3 mb-3">
                  <span className="px-3 py-1 bg-primary/90 text-on-primary text-sm font-medium rounded">
                    RECOMMENDED FOR YOU
                  </span>
                  <span className="px-3 py-1 bg-surface/80 backdrop-blur-sm text-foreground text-sm font-mono rounded">
                    Based on your listening
                  </span>
                </div>
                <h1 className="font-display text-3xl md:text-4xl lg:text-5xl font-extrabold tracking-tight text-foreground mb-3">
                  {heroTrack.title}
                </h1>
                <p className="text-lg text-muted-foreground/90 mb-4">{heroTrack.artist}</p>
                <div className="flex flex-wrap gap-3">
                  <button onClick={() => handlePlayTrack(heroTrack)} className="btn-primary px-6 py-3 text-lg gap-2">
                    <Play className="w-5 h-5" />
                    Play
                  </button>
                  <button className="btn-secondary px-6 py-3 text-lg gap-2">
                    <Heart className="w-5 h-5" />
                    Save
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Quick Access */}
      <section className="mb-12" aria-label="Quick access">
        <h2 className="font-display text-xl font-bold text-foreground mb-4">Quick Access</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Link to="/music/library/liked" className="card-base p-6 group hover:border-primary/50 hover:shadow-sleeve transition-all">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-sm bg-red-500/20 text-red-500">
                <Heart className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-medium text-foreground">Liked Songs</h3>
                <p className="text-sm text-muted-foreground">{likedSongs.length} songs</p>
              </div>
            </div>
            <button onClick={() => { if (likedSongs.length) handlePlayTrack(likedSongs[0], likedSongs) }} className="mt-4 w-full btn-primary">
              <Play className="w-4 h-4 mr-2" />
              Play Liked Songs
            </button>
          </Link>

          <Link to="/music/library/recent" className="card-base p-6 group hover:border-primary/50 hover:shadow-sleeve transition-all">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-sm bg-primary/20 text-primary">
                <Clock className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-medium text-foreground">Recently Played</h3>
                <p className="text-sm text-muted-foreground">Pick up where you left off</p>
              </div>
            </div>
          </Link>

          <Link to="/music/library/playlists" className="card-base p-6 group hover:border-primary/50 hover:shadow-sleeve transition-all">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-sm bg-green-500/20 text-green-500">
                <Music className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-medium text-foreground">Your Playlists</h3>
                <p className="text-sm text-muted-foreground">{playlists.length} playlists</p>
              </div>
            </div>
          </Link>

          <Link to="/music/explore" className="card-base p-6 group hover:border-primary/50 hover:shadow-sleeve transition-all">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-sm bg-purple-500/20 text-purple-500">
                <Compass className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-medium text-foreground">Explore</h3>
                <p className="text-sm text-muted-foreground">Discover new music</p>
              </div>
            </div>
          </Link>
        </div>
      </section>

      {/* Main Content Rails */}
      {loading ? (
        <div className="space-y-12">
          {[...Array(3)].map((_, i) => (
            <section key={i} className="animate-pulse">
              <div className="h-6 bg-surface-elevated rounded w-48 mb-4" />
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {[...Array(4)].map((_, j) => (
                  <div key={j} className="aspect-square bg-surface-elevated rounded" />
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <>
          {recentlyPlayed.length > 0 && renderTrackGrid(recentlyPlayed, 'Recently Played', false, handlePlayTrack)}
          {recommendations.length > 0 && renderTrackGrid(recommendations, 'Recommended For You', true, handlePlayTrack)}
          {madeForYou.length > 0 && renderTrackGrid(madeForYou, 'Made For You', true, handlePlayTrack)}
          {renderPlaylistGrid(playlists.filter(p => p.id !== 'liked'), 'Your Playlists')}
        </>
      )}
    </div>
  )
}
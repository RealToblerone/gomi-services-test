import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { Play, Star, Bookmark, Share2, Clock, Calendar, Award, Tag, Users, Film, Tv, BookOpen, ExternalLink } from 'lucide-react'
import type { TVMediaItem, TVEpisode } from '@/types'
import { getAniListDetail, FALLBACK_CATALOG, getAniSkipTimes } from '@/services/tvApi'
import { formatDuration } from '@/lib/utils'
import { cn } from '@/lib/utils'
import { ScreeningRoom } from './ScreeningRoom'

export function TVDetail() {
  const { type, id } = useParams<{ type: string; id: string }>()
  const [media, setMedia] = useState<TVMediaItem | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<'info' | 'episodes' | 'relations'>('info')
  const [showPlayer, setShowPlayer] = useState(false)
  const [selectedEpisode, setSelectedEpisode] = useState<TVEpisode | null>(null)
  const [selectedSeason, setSelectedSeason] = useState<number>(1)
  const [skipTimes, setSkipTimes] = useState<{ start: number; end: number }[]>([])

  useEffect(() => {
    async function loadDetail() {
      if (!id || !type) return
      setLoading(true)
      setError(null)

      try {
        // Try AniList first for anime
        if (type === 'anime' && id.startsWith('anilist-')) {
          const anilistId = parseInt(id.replace('anilist-', ''), 10)
          const detail = await getAniListDetail(anilistId)
          if (detail) {
            setMedia(detail)
            // Get skip times
            const skips = await getAniSkipTimes(anilistId)
            const opEdSkips = skips.filter(s => s.skipType === 'op' || s.skipType === 'ed')
            const allSkips = opEdSkips.flatMap(s => s.skipTimes.map(st => ({ start: st.start, end: st.end })))
            setSkipTimes(allSkips)
          } else {
            throw new Error('Not found')
          }
        } else {
          // Fallback to catalog
          const fallback = FALLBACK_CATALOG.find(m => m.id === id)
          if (fallback) {
            setMedia(fallback)
          } else {
            throw new Error('Not found')
          }
        }
      } catch {
        setError('Failed to load details')
      } finally {
        setLoading(false)
      }
    }
    loadDetail()
  }, [id, type])

  if (loading) {
    return (
      <div className="section-container py-12">
        <div className="animate-pulse space-y-8">
          <div className="aspect-video bg-surface-elevated rounded-sm" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="h-8 bg-surface-elevated rounded w-1/2" />
            <div className="h-8 bg-surface-elevated rounded w-1/3" />
            <div className="h-8 bg-surface-elevated rounded w-1/4" />
          </div>
          <div className="space-y-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-4 bg-surface-elevated rounded" />
            ))}
          </div>
        </div>
      </div>
    )
  }

  if (error || !media) {
    return (
      <div className="section-container py-12 text-center">
        <Film className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
        <h1 className="font-display text-2xl font-bold mb-2">Not Found</h1>
        <p className="text-muted-foreground mb-6">The media you're looking for doesn't exist.</p>
        <Link to="/tv" className="px-4 py-2 bg-primary text-on-primary hover:bg-primary-hover transition-colors rounded-sm font-medium">
          Back to TV
        </Link>
      </div>
    )
  }

  const handlePlay = () => {
    if (media.type === 'anime' || media.type === 'tv') {
      setShowPlayer(true)
      setSelectedSeason(1)
    } else {
      setShowPlayer(true)
    }
  }

  const year = media.releaseDate?.split('-')[0] || media.firstAirDate?.split('-')[0] || ''
  const rating = media.voteAverage ? (media.voteAverage * 10).toFixed(1) : 'N/A'
  const genres = media.genres?.slice(0, 5).map(g => g.name).join(', ') || '—'

  return (
    <>
      <div className="section-container">
        {/* Backdrop / Hero */}
        <div className="relative mb-8">
          {media.backdropPath && (
            <div className="aspect-video w-full overflow-hidden rounded-sm obi-frame">
              <img
                src={media.backdropPath}
                alt=""
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-6 md:p-10">
                <div className="max-w-3xl">
                  <div className="flex items-center gap-3 mb-4 flex-wrap">
                    <span className="px-3 py-1 bg-primary/90 text-on-primary text-sm font-medium rounded">
                      {media.type === 'anime' ? 'ANIME' : media.type.toUpperCase()}
                    </span>
                    {year && (
                      <span className="px-3 py-1 bg-surface/80 backdrop-blur-sm text-foreground text-sm font-mono rounded">
                        {year}
                      </span>
                    )}
                    {media.runtime && (
                      <span className="px-3 py-1 bg-surface/80 backdrop-blur-sm text-foreground text-sm font-mono rounded flex items-center gap-1">
                        <Clock className="w-4 h-4" />
                        {formatDuration(media.runtime * 60)}
                      </span>
                    )}
                    {media.status && (
                      <span className="px-3 py-1 bg-surface/80 backdrop-blur-sm text-foreground text-sm font-mono rounded">
                        {media.status}
                      </span>
                    )}
                  </div>
                  <h1 className="font-display text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tight text-foreground mb-4">
                    {media.title}
                  </h1>
                  {media.originalTitle && media.originalTitle !== media.title && (
                    <p className="text-muted-foreground text-lg mb-6 font-medium">{media.originalTitle}</p>
                  )}
                  <div className="flex flex-wrap gap-3">
                    <button onClick={handlePlay} className="px-6 py-3 text-lg gap-2 bg-primary text-on-primary hover:bg-primary-hover transition-colors rounded-sm font-medium flex items-center">
                      <Play className="w-5 h-5" />
                      {media.type === 'movie' ? 'Enter Screening Room' : 'Play from Start'}
                    </button>
                    <button className="px-6 py-3 text-lg bg-surface-elevated text-foreground hover:bg-surface-hover transition-colors rounded-sm font-medium">
                      Details
                    </button>
                    <button className="p-3 rounded-sm bg-surface-elevated text-foreground hover:bg-surface-hover transition-colors" aria-label="Add to favorites">
                      <Bookmark className="w-5 h-5" />
                    </button>
                    <button className="p-3 rounded-sm bg-surface-elevated text-foreground hover:bg-surface-hover transition-colors" aria-label="Share">
                      <Share2 className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Fallback if no backdrop */}
          {!media.backdropPath && (
            <div className="aspect-video w-full overflow-hidden rounded-sm obi-frame bg-surface-elevated flex items-center justify-center">
              <div className="text-center p-8">
                <Film className="w-24 h-24 mx-auto text-muted-foreground/50 mb-4" />
                <h1 className="font-display text-3xl font-bold mb-2">{media.title}</h1>
                <p className="text-muted-foreground mb-6">{media.overview}</p>
                <button onClick={handlePlay} className="px-6 py-3 text-lg gap-2 bg-primary text-on-primary hover:bg-primary-hover transition-colors rounded-sm font-medium flex items-center">
                  <Play className="w-5 h-5" />
                  {media.type === 'movie' ? 'Enter Screening Room' : 'Play from Start'}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Left Column - Info & Tabs */}
          <div className="lg:col-span-3 space-y-8">
            {/* Quick Info Bar */}
            <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
              <div className="flex items-center gap-1">
                <Star className="w-4 h-4 text-yellow-400" />
                <span className="font-bold text-foreground">{rating}</span>
                <span>/10</span>
              </div>
              {media.voteCount && (
                <span className="flex items-center gap-1">
                  <Users className="w-4 h-4" />
                  <span>{media.voteCount.toLocaleString()} votes</span>
                </span>
              )}
              {year && (
                <span className="flex items-center gap-1">
                  <Calendar className="w-4 h-4" />
                  <span>{year}</span>
                </span>
              )}
              {media.runtime && (
                <span className="flex items-center gap-1">
                  <Clock className="w-4 h-4" />
                  <span>{formatDuration(media.runtime * 60)}</span>
                </span>
              )}
              {media.episodeCount && (
                <span className="flex items-center gap-1">
                  <Tv className="w-4 h-4" />
                  <span>{media.episodeCount} episodes</span>
                </span>
              )}
            </div>

            {/* Tabs */}
            <div className="border-b border-border">
              <nav className="flex gap-1" role="tablist" aria-label="Detail sections">
                {[
                  { id: 'info', label: 'Information', icon: <Film className="w-4 h-4" /> },
                  { id: 'episodes', label: media.type !== 'movie' ? 'Episodes' : 'Chapters', icon: <BookOpen className="w-4 h-4" /> },
                  { id: 'relations', label: 'Relations', icon: <Share2 className="w-4 h-4" /> },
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
                  </button>
                ))}
              </nav>
            </div>

            {/* Tab Panels */}
            <div id="info-panel" role="tabpanel" aria-labelledby="info-tab" hidden={activeTab !== 'info'} className="animate-fade-in">
              <div className="prose prose-invert max-w-none">
                <h3 className="font-display text-xl font-bold mb-3">Synopsis</h3>
                <p className="text-muted-foreground/90 leading-relaxed whitespace-pre-wrap">
                  {media.overview || 'No description available.'}
                </p>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-8 pt-8 border-t border-border">
                  <InfoItem label="Type" value={media.type.toUpperCase()} icon={<Film className="w-5 h-5" />} />
                  <InfoItem label="Status" value={media.status || '—'} icon={<Award className="w-5 h-5" />} />
                  <InfoItem label="Genres" value={genres} icon={<Tag className="w-5 h-5" />} />
                  {media.productionCompanies && media.productionCompanies.length > 0 && (
                    <InfoItem
                      label="Studios"
                      value={media.productionCompanies.slice(0, 3).map(c => c.name).join(', ')}
                      icon={<Users className="w-5 h-5" />}
                    />
                  )}
                </div>

                {media.externalIds?.imdbId && (
                  <div className="mt-6 flex items-center gap-3">
                    <a
                      href={`https://imdb.com/title/${media.externalIds.imdbId}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-2 bg-surface-elevated text-foreground hover:bg-surface-hover transition-colors rounded-sm font-medium flex items-center gap-2"
                    >
                      <ExternalLink className="w-4 h-4" />
                      View on IMDb
                    </a>
                  </div>
                )}
              </div>
            </div>

            <div id="episodes-panel" role="tabpanel" aria-labelledby="episodes-tab" hidden={activeTab !== 'episodes'} className="animate-fade-in">
              {media.type === 'movie' ? (
                <div className="text-center py-12">
                  <Film className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                  <h3 className="font-display text-xl font-bold mb-2">Movie Chapters</h3>
                  <p className="text-muted-foreground">Chapter markers will appear here during playback.</p>
                </div>
              ) : (
                <EpisodeList
                  media={media}
                  selectedSeason={selectedSeason}
                  setSelectedSeason={setSelectedSeason}
                  onPlayEpisode={(ep) => {
                    setSelectedEpisode(ep)
                    setShowPlayer(true)
                  }}
                />
              )}
            </div>

            <div id="relations-panel" role="tabpanel" aria-labelledby="relations-tab" hidden={activeTab !== 'relations'} className="animate-fade-in">
              <div className="text-center py-12">
                <Share2 className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="font-display text-xl font-bold mb-2">Related Media</h3>
                <p className="text-muted-foreground">Sequels, prequels, spin-offs, and adaptations will appear here.</p>
              </div>
            </div>
          </div>

          {/* Right Column - Sidebar */}
          <div className="lg:col-span-1 space-y-6">
            {/* Poster */}
            <div className="sticky top-24">
              <div className="aspect-[2/3] overflow-hidden rounded-sm obi-frame">
                <img
                  src={media.posterPath || `https://via.placeholder.com/300x450/1c1915/2b2620?text=${encodeURIComponent(media.title)}`}
                  alt={media.title}
                  className="w-full h-full object-cover"
                />
              </div>

              {/* Quick Actions */}
              <div className="mt-4 space-y-2">
                <button onClick={handlePlay} className="w-full px-4 py-3 bg-primary text-on-primary hover:bg-primary-hover transition-colors rounded-sm font-medium flex items-center justify-center gap-2">
                  <Play className="w-5 h-5" />
                  {media.type === 'movie' ? 'Enter Screening Room' : 'Play from Start'}
                </button>
                <button className="w-full px-4 py-3 bg-surface-elevated text-foreground hover:bg-surface-hover transition-colors rounded-sm font-medium flex items-center justify-center gap-2">
                  <Bookmark className="w-5 h-5" />
                  Add to List
                </button>
                <button className="w-full px-4 py-3 bg-transparent text-foreground hover:bg-surface-hover transition-colors rounded-sm font-medium flex items-center justify-center gap-2">
                  <Share2 className="w-5 h-5" />
                  Share
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Screening Room Modal */}
      {showPlayer && (
        <ScreeningRoom
          media={media}
          episode={selectedEpisode}
          season={selectedSeason}
          skipTimes={skipTimes}
          onClose={() => { setShowPlayer(false); setSelectedEpisode(null) }}
        />
      )}
    </>
  )
}

function InfoItem({ label, value, icon }: { label: string; value: string; icon: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3">
      <div className="p-2 bg-surface-elevated rounded-sm text-primary">{icon}</div>
      <div>
        <p className="text-xs text-muted-foreground uppercase tracking-wide">{label}</p>
        <p className="text-foreground font-medium">{value}</p>
      </div>
    </div>
  )
}

function EpisodeList({
  media,
  selectedSeason,
  setSelectedSeason,
  onPlayEpisode
}: {
  media: TVMediaItem
  selectedSeason: number
  setSelectedSeason: (n: number) => void
  onPlayEpisode: (ep: TVEpisode) => void
}) {
  // Mock seasons/episodes for demo
  const seasons = media.seasonCount ? Array.from({ length: media.seasonCount }, (_, i) => i + 1) : [1]
  const episodes: TVEpisode[] = Array.from({ length: Math.min(media.episodeCount || 12, 24) }, (_, i) => ({
    id: i + 1,
    episodeNumber: i + 1,
    name: `Episode ${i + 1}`,
    overview: `Description for episode ${i + 1}.`,
    airDate: undefined,
    runtime: media.runtime || 24,
    voteAverage: 8.5,
    voteCount: 1000,
  }))

  return (
    <div className="space-y-4">
      {/* Season Selector */}
      {seasons.length > 1 && (
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm text-muted-foreground">Season:</span>
          {seasons.map(s => (
            <button
              key={s}
              onClick={() => setSelectedSeason(s)}
              className={cn(
                'px-3 py-1.5 rounded-sm text-sm font-medium transition-all',
                selectedSeason === s
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-elevated text-foreground hover:bg-surface-hover'
              )}
              aria-current={selectedSeason === s ? 'true' : 'false'}
            >
              {s}
            </button>
          ))}
        </div>
      )}

      {/* Episodes Grid */}
      <div className="grid gap-3 sm:grid-cols-2">
        {episodes.map((ep) => (
          <button
            key={ep.id}
            onClick={() => onPlayEpisode(ep)}
            className="bg-surface border border-border rounded-sm p-4 text-left hover:border-primary/50 hover:shadow-sleeve transition-all text-left"
          >
            <div className="flex items-start gap-3">
              <span className="font-mono text-primary font-bold text-lg w-10 flex-shrink-0">
                {ep.episodeNumber.toString().padStart(2, '0')}
              </span>
              <div className="flex-1 min-w-0">
                <h4 className="font-medium text-foreground truncate">{ep.name}</h4>
                <p className="text-sm text-muted-foreground truncate mt-1">{ep.overview}</p>
                <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                  {ep.runtime && (
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {formatDuration(ep.runtime * 60)}
                    </span>
                  )}
                  <span className="flex items-center gap-1">
                    <Star className="w-3 h-3 text-yellow-400" />
                    {ep.voteAverage.toFixed(1)}
                  </span>
                </div>
              </div>
              <Play className="w-6 h-6 text-primary/50 group-hover:text-primary transition-colors flex-shrink-0" />
            </div>
          </button>
        ))}
      </div>
    </div>
  )
}
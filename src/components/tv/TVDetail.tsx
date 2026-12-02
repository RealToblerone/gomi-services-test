import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { Play, Star, Bookmark, Share2, Clock, Calendar, Award, Tag, Users, Film, Tv, BookOpen, ExternalLink } from 'lucide-react'
import type { TVMediaItem, TVEpisode } from '@/types'
import {
  fetchMovieDetails,
  fetchSeriesDetails,
  fetchSeasonDetails,
  fetchRecommendations,
  normalizeMediaItem,
  normalizeEpisode,
  getBackdropUrl,
  getPosterUrl,
  getPlaceholderSvg,
  formatDuration,
} from '@/services/tmdb.js'
import { cn } from '@/lib/utils'
import { ScreeningRoom } from './ScreeningRoom'
import { useTVStore } from '@/store'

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
  const [episodes, setEpisodes] = useState<TVEpisode[]>([])
  const [loading, setLoading] = useState(true)
  const [seasons, setSeasons] = useState<number[]>([])

  useEffect(() => {
    async function load() {
      setLoading(true)
      try {
        const details = await fetchSeriesDetails(media.tmdbId)
        const seasonList = (details.seasons || [])
          .filter((s: { season_number: number }) => s.season_number > 0)
          .map((s: { season_number: number }) => s.season_number)
          .sort((a: number, b: number) => a - b)
        setSeasons(seasonList)
        if (seasonList.includes(selectedSeason)) {
          const seasonData = await fetchSeasonDetails(media.tmdbId, selectedSeason)
          const normalized = (seasonData.episodes || []).map(ep => normalizeEpisode(ep, selectedSeason))
          setEpisodes(normalized)
        } else if (seasonList.length > 0) {
          setSelectedSeason(seasonList[0])
        }
      } catch (e) {
        console.error(e)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [media.tmdbId, selectedSeason, setSelectedSeason])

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
      {loading ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="bg-surface border border-border rounded-sm p-4 animate-pulse">
              <div className="h-4 bg-surface-elevated rounded w-1/4 mb-2" />
              <div className="h-4 bg-surface-elevated rounded w-1/2" />
              <div className="h-3 bg-surface-elevated rounded w-3/4 mt-2" />
            </div>
          ))}
        </div>
      ) : episodes.length === 0 ? (
        <div className="text-center py-12">
          <Film className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
          <h3 className="font-display text-xl font-bold mb-2">No episodes found</h3>
          <p className="text-muted-foreground">This season has no episodes available.</p>
        </div>
      ) : (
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
                    {ep.airDate && (
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {ep.airDate}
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
      )}
    </div>
  )
}

export function TVDetail() {
  const { type, id } = useParams<{ type: string; id: string }>()
  const [media, setMedia] = useState<TVMediaItem | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<'info' | 'episodes' | 'relations'>('info')
  const [showPlayer, setShowPlayer] = useState(false)
  const [selectedEpisode, setSelectedEpisode] = useState<TVEpisode | null>(null)
  const [selectedSeason, setSelectedSeason] = useState<number>(1)
  const [recommendations, setRecommendations] = useState<any[]>([])
  const { addToHistory, isFavorite, toggleFavorite } = useTVStore()

  useEffect(() => {
    async function loadDetail() {
      if (!id || !type) return
      setLoading(true)
      setError(null)

      try {
        const apiType: 'movie' | 'tv' = type === 'anime' ? 'tv' : (type as 'movie' | 'tv')
        const isTV = apiType === 'tv'
        const tmdbId = parseInt(id, 10)

        if (isNaN(tmdbId)) throw new Error('Invalid ID')

        let detail: any
        if (isTV) {
          detail = await fetchSeriesDetails(tmdbId)
        } else {
          detail = await fetchMovieDetails(tmdbId)
        }

        if (detail) {
          const normalized = normalizeMediaItem(detail, apiType)
          setMedia(normalized)

          // Load recommendations
          const recs = await fetchRecommendations(apiType, tmdbId)
          setRecommendations((recs.results || []).slice(0, 6).map((item) => normalizeMediaItem(item, apiType)))
        } else {
          throw new Error('Not found')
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
    if (media.type === 'tv') {
      setShowPlayer(true)
      setSelectedSeason(1)
    } else {
      setShowPlayer(true)
    }
  }

  const handlePlayEpisode = (ep: TVEpisode) => {
    setSelectedEpisode(ep)
    setShowPlayer(true)
  }

  const year = media.releaseDate?.slice(0, 4) || media.firstAirDate?.slice(0, 4) || ''
  const rating = media.voteAverage ? media.voteAverage.toFixed(1) : 'N/A'
  const genres = media.genres?.slice(0, 5).join(', ') || '—'

  // Add to history when detail loads
  useEffect(() => {
    if (media) {
      const mediaType = media.type === 'anime' ? 'tv' : media.type
      addToHistory({
        mediaId: `${mediaType}-${media.tmdbId}`,
        tmdbId: media.tmdbId,
        mediaType,
        title: media.title,
        posterPath: media.posterPath || '',
        backdropPath: media.backdropPath || '',
        progress: 0,
        duration: media.runtime || 0,
      })
    }
  }, [media, addToHistory])

  return (
    <>
      <div className="section-container">
        {/* Backdrop / Hero */}
        <div className="relative mb-8">
          {media.backdropPath && (
            <div className="aspect-video w-full overflow-hidden rounded-sm obi-frame">
              <img
                // @ts-ignore
                src={getBackdropUrl(media.backdropPath, 'w1280') || getPlaceholderSvg(media.title, 1280, 720)}
                alt=""
                className="w-full h-full object-cover"
                // @ts-ignore
                onError={(e) => { e.currentTarget.src = getPlaceholderSvg(media.title, 1280, 720) }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-6 md:p-10 lg:p-14">
                <div className="max-w-3xl">
                  <div className="flex items-center gap-3 mb-4 flex-wrap">
                    <span className="px-3 py-1 bg-primary/90 text-on-primary text-sm font-medium rounded">
                      {media.type === 'tv' ? 'TV Series' : 'Movie'}
                    </span>
                    {year && (
                      <span className="px-3 py-1 bg-surface/80 backdrop-blur-sm text-foreground text-sm font-mono rounded">
                        {year}
                      </span>
                    )}
                    {media.runtime && (
                      <span className="px-3 py-1 bg-surface/80 backdrop-blur-sm text-foreground text-sm font-mono rounded flex items-center gap-1">
                        <Clock className="w-4 h-4" />
                        {formatDuration(media.runtime)}
                      </span>
                    )}
                    {media.status && (
                      <span className="px-3 py-1 bg-surface/80 backdrop-blur-sm text-foreground text-sm font-mono rounded">
                        {media.status}
                      </span>
                    )}
                  </div>
                  <h1 className="font-display text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tight text-white mb-4 drop-shadow-[0_2px_20px_rgba(0,0,0,0.8)]">
                    {media.title}
                  </h1>
                  {media.originalTitle && media.originalTitle !== media.title && (
                    <p className="text-gray-300/85 text-lg mb-6 font-medium">{media.originalTitle}</p>
                  )}
                  <div className="flex flex-wrap gap-3">
                    <button onClick={handlePlay} className="px-6 py-3 text-lg gap-2 bg-primary hover:bg-primary-hover text-on-primary transition-all duration-200 hover:scale-105 rounded-sm font-medium flex items-center">
                      <Play className="w-5 h-5" />
                      {media.type === 'movie' ? 'Enter Screening Room' : 'Play from Start'}
                    </button>
                    <button className="px-6 py-3 text-lg bg-white/10 hover:bg-white/20 backdrop-blur border border-white/15 text-white font-semibold rounded-sm transition-all duration-200 flex items-center gap-2">
                      <Bookmark className="w-5 h-5" />
                      Add to List
                    </button>
                    <button className="p-3 rounded-sm bg-white/10 hover:bg-white/20 backdrop-blur border border-white/15 text-white transition-all duration-200" aria-label="Share">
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
                  <span>{formatDuration(media.runtime)}</span>
                </span>
              )}
              {media.episodeCount && (
                <span className="flex items-center gap-1">
                  <Tv className="w-4 h-4" />
                  <span>{media.episodeCount} episodes</span>
                </span>
              )}
              {media.seasonCount && (
                <span className="flex items-center gap-1">
                  <Tv className="w-4 h-4" />
                  <span>{media.seasonCount} seasons</span>
                </span>
              )}
            </div>

            {/* Tabs */}
            <div className="border-b border-border">
              <nav className="flex gap-1" role="tablist" aria-label="Detail sections">
                {[
                  { id: 'info', label: 'Information', icon: <Film className="w-4 h-4" /> },
                  { id: 'episodes', label: media.type !== 'movie' ? 'Episodes' : 'Chapters', icon: <BookOpen className="w-4 h-4" /> },
                  { id: 'relations', label: 'Related', icon: <Share2 className="w-4 h-4" /> },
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
                  {media.originCountry && media.originCountry.length > 0 && (
                    <InfoItem
                      label="Origin"
                      value={media.originCountry.join(', ').toUpperCase()}
                      icon={<Award className="w-5 h-5" />}
                    />
                  )}
                  {media.originalLanguage && (
                    <InfoItem
                      label="Language"
                      value={media.originalLanguage.toUpperCase()}
                      icon={<Tag className="w-5 h-5" />}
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
                    {media.externalIds?.tmdbId && (
                      <a
                        href={`https://themoviedb.org/${media.type === 'movie' ? 'movie' : 'tv'}/${media.externalIds.tmdbId}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-4 py-2 bg-surface-elevated text-foreground hover:bg-surface-hover transition-colors rounded-sm font-medium flex items-center gap-2"
                      >
                        <ExternalLink className="w-4 h-4" />
                        View on TMDB
                      </a>
                    )}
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
                  onPlayEpisode={handlePlayEpisode}
                />
              )}
            </div>

            <div id="relations-panel" role="tabpanel" aria-labelledby="relations-tab" hidden={activeTab !== 'relations'} className="animate-fade-in">
              {recommendations.length > 0 ? (
                <div>
                  <h3 className="font-display text-xl font-bold mb-4">Recommended</h3>
                  <div className="rail-scroll" role="list" aria-label="Recommendations">
                    {recommendations.map((item) => (
                      <Link
                        key={item.id}
                        to={`/tv/${item.type === 'movie' ? 'movie/' : ''}${item.tmdbId}`}
                        className="w-32 shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                      >
                        <div className="aspect-[2/3] overflow-hidden rounded-sm obi-frame mb-2">
                          <img
                            // @ts-ignore
                            src={getPosterUrl(item.posterPath, 'w342') || getPlaceholderSvg(item.title, 200, 300)}
                            alt=""
                            className="w-full h-full object-cover"
                            loading="lazy"
                            // @ts-ignore
                            onError={(e) => { e.currentTarget.src = getPlaceholderSvg(item.title, 200, 300) }}
                          />
                        </div>
                        <h4 className="font-medium text-foreground truncate">{item.title}</h4>
                        <p className="text-sm text-muted-foreground">{item.type === 'movie' ? 'Movie' : 'TV Series'}</p>
                      </Link>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="text-center py-12">
                  <Share2 className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                  <h3 className="font-display text-xl font-bold mb-2">Related Media</h3>
                  <p className="text-muted-foreground">Sequels, prequels, spin-offs, and adaptations will appear here.</p>
                </div>
              )}
            </div>
          </div>

          {/* Right Column - Sidebar */}
          <div className="lg:col-span-1 space-y-6">
            {/* Poster */}
            <div className="sticky top-24">
              <div className="aspect-[2/3] overflow-hidden rounded-sm obi-frame">
                <img
                  // @ts-ignore
                  src={getPosterUrl(media.posterPath, 'w342') || getPlaceholderSvg(media.title, 300, 450)}
                  alt={media.title}
                  className="w-full h-full object-cover"
                  // @ts-ignore
                  onError={(e) => { e.currentTarget.src = getPlaceholderSvg(media.title, 300, 450) }}
                />
              </div>

              {/* Quick Actions */}
              <div className="mt-4 space-y-2">
                <button onClick={handlePlay} className="w-full px-4 py-3 bg-primary text-on-primary hover:bg-primary-hover transition-colors rounded-sm font-medium flex items-center justify-center gap-2">
                  <Play className="w-5 h-5" />
                  {media.type === 'movie' ? 'Enter Screening Room' : 'Play from Start'}
                </button>
                <button
                  onClick={() => toggleFavorite({
                    mediaId: `${media.type === 'anime' ? 'tv' : media.type}-${media.tmdbId}`,
                    tmdbId: media.tmdbId,
                    mediaType: media.type === 'anime' ? 'tv' : media.type,
                    title: media.title,
                    posterPath: media.posterPath || '',
                  })}
                  className="w-full px-4 py-3 bg-surface-elevated text-foreground hover:bg-surface-hover transition-colors rounded-sm font-medium flex items-center justify-center gap-2"
                >
                  <Bookmark className="w-5 h-5" />
                  {isFavorite(`${media.type === 'anime' ? 'tv' : media.type}-${media.tmdbId}`) ? 'In List' : 'Add to List'}
                </button>
                <button className="w-full px-4 py-3 bg-transparent text-foreground hover:bg-surface-hover transition-colors rounded-sm font-medium flex items-center justify-center gap-2">
                  <Share2 className="w-5 h-5" />
                  Share
                </button>
              </div>

              {/* Favorite indicator */}
              <div className="mt-4 p-3 bg-surface-elevated rounded-sm">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">In your list</span>
                  <span className={cn('w-3 h-3 rounded-full', isFavorite(`${media.type}-${media.tmdbId}`) ? 'bg-primary' : 'bg-border')}>
                  </span>
                </div>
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
          skipTimes={[]}
          onClose={() => { setShowPlayer(false); setSelectedEpisode(null) }}
        />
      )}
    </>
  )
}
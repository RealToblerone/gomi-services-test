import { useEffect, useState, useCallback } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Play, Star, Clock, ChevronRight, Heart } from 'lucide-react'
import { useTVStore } from '@/store'
import { MediaCard } from './MediaCard'
import { formatDuration, formatNumber } from '@/lib/utils'
import {
  fetchTrending,
  fetchDiscover,
  GENRES,
  SPECIAL_CATEGORIES,
  normalizeMediaItem,
  getBackdropUrl,
  getPosterUrl,
  getPlaceholderSvg,
} from '@/services/tmdb.js'

interface ContentRowProps {
  title: string
  items: any[]
  genreId?: number
  sortBy?: string
}

function ContentRow({ title, items, genreId, sortBy }: ContentRowProps) {
  if (!items.length) return null

  return (
    <section className="py-6" aria-labelledby={title.toLowerCase().replace(/\s+/g, '-')}>
      <div className="flex items-center justify-between px-4 mb-4">
        <h2 className="font-display text-xl font-bold text-foreground">{title}</h2>
        {genreId !== undefined && (
          <Link
            to={`/tv/browse${genreId < 0 ? `?special=${genreId}` : `?genre=${genreId}`}${sortBy ? `&sort=${sortBy}` : ''}`}
            className="text-sm text-primary hover:underline flex items-center gap-1"
          >
            View all
            <ChevronRight className="w-4 h-4" />
          </Link>
        )}
      </div>
      <div className="rail-scroll px-4" role="list" aria-label={title}>
        {items.slice(0, 20).map((item) => (
          <MediaCard
            key={item.id}
            item={item}
            size="medium"
            showControls={true}
          />
        ))}
      </div>
    </section>
  )
}

export function TVHome() {
  const navigate = useNavigate()
  const { getContinueWatching, getWatchlist, registerVidLinkListener, unregisterVidLinkListener } = useTVStore()

  const [heroItems, setHeroItems] = useState<any[]>([])
  const [trendingMovies, setTrendingMovies] = useState<any[]>([])
  const [trendingTV, setTrendingTV] = useState<any[]>([])
  const [continueWatching, setContinueWatching] = useState<any[]>([])
  const [watchlist, setWatchlist] = useState<any[]>([])
  const [genreRows, setGenreRows] = useState<Array<{genre: any, items: any[]}>>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [activeHeroIndex, setActiveHeroIndex] = useState(0)

  // Register VidLink listener for continue watching sync
  useEffect(() => {
    registerVidLinkListener()
    return () => unregisterVidLinkListener()
  }, [registerVidLinkListener, unregisterVidLinkListener])

  // Load continue watching and watchlist from localStorage
  useEffect(() => {
    const cw = getContinueWatching()
    const wl = getWatchlist()
    setContinueWatching(cw)
    setWatchlist(wl)
  }, [getContinueWatching, getWatchlist])

  // Fetch data
  const loadData = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)

      const [heroRes, trendingMoviesRes, trendingTVRes] = await Promise.allSettled([
        fetchTrending('all', 'week', 1),
        fetchTrending('movie', 'week', 1),
        fetchTrending('tv', 'week', 1),
      ])

      if (heroRes.status === 'fulfilled') {
        const items = (heroRes.value.results || [])
          .filter((i: any) => i.backdrop_path && (i.title || i.name) && i.overview)
          .slice(0, 6)
          .map((item: any) => normalizeMediaItem(item))
        setHeroItems(items)
      }

      if (trendingMoviesRes.status === 'fulfilled') {
        setTrendingMovies((trendingMoviesRes.value.results || []).slice(0, 20).map((item: any) => normalizeMediaItem(item, 'movie')))
      }

      if (trendingTVRes.status === 'fulfilled') {
        setTrendingTV((trendingTVRes.value.results || []).slice(0, 20).map((item: any) => normalizeMediaItem(item, 'tv')))
      }

      // Load genre rows for TV (Anime, Action, Drama, Sci-Fi, etc.)
      const tvGenres = [...GENRES.tv.slice(0, 4), ...SPECIAL_CATEGORIES.tv.slice(0, 3)]
      const genrePromises = tvGenres.map(async (genre) => {
        try {
          const res = await fetchDiscover('tv', { genreId: genre.id }, 1)
          return { genre, items: (res.results || []).slice(0, 20).map((item: any) => normalizeMediaItem(item, 'tv')) }
        } catch {
          return { genre, items: [] }
        }
      })
      const rows = await Promise.all(genrePromises)
      setGenreRows(rows.filter(r => r.items.length > 0))

    } catch (e) {
      setError('Failed to load content. Check your connection or API key.')
      console.error(e)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

  // Auto-advance hero
  useEffect(() => {
    if (heroItems.length < 2) return
    const interval = setInterval(() => {
      setActiveHeroIndex(prev => (prev + 1) % heroItems.length)
    }, 7000)
    return () => clearInterval(interval)
  }, [heroItems.length])

  const handleHeroPlay = (item: any) => {
    if (item.type === 'tv') {
      navigate(`/tv/${item.tmdbId}/1/1`)
    } else {
      navigate(`/tv/movie/${item.tmdbId}`)
    }
  }

  if (loading) {
    return (
      <div className="section-container space-y-8" role="status" aria-label="Loading home">
        {/* Hero skeleton */}
        <div className="relative aspect-video w-full overflow-hidden rounded-sm bg-surface-elevated animate-pulse" />
        {/* Row skeletons */}
        {[...Array(4)].map((_, i) => (
          <section key={i} className="py-6">
            <div className="flex items-center justify-between px-4 mb-4">
              <div className="h-6 w-32 bg-surface-elevated rounded animate-pulse" />
            </div>
            <div className="rail-scroll px-4">
              {[...Array(8)].map((_, j) => (
                <div key={j} className="w-32 h-46 bg-surface-elevated rounded-sm animate-pulse" />
              ))}
            </div>
          </section>
        ))}
      </div>
    )
  }

  if (error) {
    return (
      <div className="section-container text-center py-16">
        <div className="text-red-500 mb-4">⚠️</div>
        <h2 className="font-display text-xl font-bold mb-2">Unable to Load Content</h2>
        <p className="text-muted-foreground mb-4">{error}</p>
        <p className="text-sm text-muted-foreground">
          Make sure you've set your TMDB API key in <code>.env</code> as <code>VITE_TMDB_API_KEY</code>
        </p>
        <button onClick={loadData} className="btn-primary mt-4">Retry</button>
      </div>
    )
  }

  return (
    <div className="section-container space-y-8" role="main">
      {/* ── Hero Banner ── */}
      {heroItems.length > 0 && (
        <section className="relative" aria-label="Trending now">
          <div className="relative aspect-[21/9] w-full overflow-hidden rounded-sm">
            {heroItems.map((item, i) => (
              <div
                key={item.id}
                className={`absolute inset-0 transition-opacity duration-700 ${
                  i === activeHeroIndex ? 'opacity-100 z-10' : 'opacity-0'
                }`}
              >
                <img
                  // @ts-ignore
                  src={getBackdropUrl(item.backdropPath, 'w1280') || getPlaceholderSvg(item.title, 1280, 720)}
                  alt={item.title}
                  className="w-full h-full object-cover"
                  loading={i === 0 ? 'eager' : 'lazy'}
                  // @ts-ignore
                  onError={(e) => { e.currentTarget.src = getPlaceholderSvg(item.title, 1280, 720) }}
                />
                <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/40 to-transparent" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/20" />

                <div className="absolute bottom-0 left-0 right-0 p-6 md:p-10 lg:p-14 z-20">
                  <div className="max-w-3xl">
                    <div className="flex items-center gap-3 mb-4 flex-wrap">
                      <span className="inline-flex items-center gap-1.5 bg-red-600/20 border border-red-500/40 text-red-400 text-[11px] font-bold px-3 py-1 rounded-full uppercase tracking-widest">
                        <span className="w-1.5 h-1.5 rounded-full bg-red-400 animate-pulse" />
                        Trending This Week
                      </span>
                      <span className="text-gray-400 text-[11px] font-semibold uppercase tracking-widest">
                        {item.type === 'tv' ? 'TV Series' : 'Movie'}
                      </span>
                    </div>

                    <h1 className="font-display text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tight text-white mb-3 drop-shadow-[0_2px_20px_rgba(0,0,0,0.8)]">
                      {item.title}
                    </h1>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mb-5">
                      {item.voteAverage > 0 && (
                        <span className="flex items-center gap-1.5 text-yellow-400 font-bold text-sm">
                          <Star className="text-yellow-400 text-xs" />
                          {item.voteAverage.toFixed(1)}
                          <span className="text-gray-500 font-normal text-xs">({formatNumber(item.voteCount)})</span>
                        </span>
                      )}
                      {item.releaseDate && (
                        <span className="flex items-center gap-1.5 text-gray-400 text-sm">
                          <Clock className="text-gray-500 text-xs" />
                          {item.releaseDate.slice(0, 4)}
                        </span>
                      )}
                      {item.runtime && (
                        <span className="flex items-center gap-1.5 text-gray-400 text-sm">
                          {formatDuration(item.runtime)}
                        </span>
                      )}
                    </div>

                    {item.overview && (
                      <p className="text-gray-300/85 text-base md:text-lg mb-6 max-w-2xl line-clamp-3 hidden sm:block">
                        {item.overview.slice(0, 280)}{item.overview.length > 280 ? '…' : ''}
                      </p>
                    )}

                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => handleHeroPlay(item)}
                        className="flex items-center gap-2.5 bg-red-600 hover:bg-red-500 text-white font-bold px-7 py-3 rounded-full transition-all duration-200 hover:scale-105 shadow-lg shadow-red-700/40 text-sm"
                      >
                        <Play className="text-xs" />
                        Play Now
                      </button>
                      <Link
                        to={item.type === 'tv' ? `/tv/${item.tmdbId}/1/1` : `/tv/movie/${item.tmdbId}`}
                        className="flex items-center gap-2 bg-white/10 hover:bg-white/20 backdrop-blur border border-white/15 text-white font-semibold px-6 py-3 rounded-full transition-all duration-200 text-sm"
                      >
                        More Info
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            ))}

            {/* Progress indicators */}
            {heroItems.length > 1 && (
              <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2">
                {heroItems.map((_, index: number) => (
                  <button
                    key={index}
                    onClick={() => setActiveHeroIndex(index)}
                    aria-label={`Slide ${index + 1}`}
                    className="relative overflow-hidden rounded-full transition-all duration-300"
                    style={{ width: index === activeHeroIndex ? 28 : 8, height: 8 }}
                  >
                    <span className="absolute inset-0 rounded-full bg-gray-600/50" />
                    {index === activeHeroIndex && (
                      <span className="absolute inset-y-0 left-0 rounded-full bg-red-500" style={{ animation: 'fillBar 7s linear forwards' }} />
                    )}
                  </button>
                ))}
              </div>
            )}

            <style>{`@keyframes fillBar { from { width:0% } to { width:100% } }`}</style>
          </div>
        </section>
      )}

      {/* ── Continue Watching ── */}
      {continueWatching.length > 0 && (
        <section className="py-6" aria-labelledby="continue-watching">
          <div className="flex items-center justify-between px-4 mb-4">
            <h2 className="font-display text-xl font-bold text-foreground">Continue Watching</h2>
          </div>
          <div className="rail-scroll px-4" role="list" aria-label="Continue Watching">
            {continueWatching.map((entry) => (
              <div key={entry.mediaId} className="w-48 md:w-56 shrink-0 group">
                <Link
                  to={entry.mediaType === 'tv'
                    ? `/tv/${entry.tmdbId}/${entry.season || 1}/${entry.episode || 1}`
                    : `/tv/movie/${entry.tmdbId}`}
                  className="block focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                >
                  <div className="relative aspect-[2/3] overflow-hidden rounded-sm">
                    <img
                      // @ts-ignore
                      src={getPosterUrl(entry.posterPath, 'w342') || getPlaceholderSvg(entry.title, 200, 300)}
                      alt=""
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      loading="lazy"
                      // @ts-ignore
                      onError={(e) => { e.currentTarget.src = getPlaceholderSvg(entry.title, 200, 300) }}
                    />
                    {/* Progress overlay */}
                    <div className="absolute bottom-0 left-0 right-0 h-2 bg-black/50">
                      <div
                        className="h-full bg-red-500 transition-all duration-300"
                        style={{ width: `${Math.min(100, (entry.progress / (entry.duration || 1)) * 100)}%` }}
                      />
                    </div>
                    {/* Play overlay */}
                    <div className="absolute inset-0 bg-black/60 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <Play className="w-10 h-10 text-white" />
                    </div>
                  </div>
                  <div className="mt-2 space-y-1">
                    <h3 className="font-medium text-foreground truncate">{entry.title}</h3>
                    {entry.episode && entry.season && (
                      <p className="text-xs text-muted-foreground">S{entry.season}E{entry.episode}</p>
                    )}
                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                      <span>{Math.round((entry.progress / (entry.duration || 1)) * 100)}% watched</span>
                    </div>
                  </div>
                </Link>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ── My Watchlist ── */}
      {watchlist.length > 0 && (
        <section className="py-6" aria-labelledby="watchlist">
          <div className="flex items-center justify-between px-4 mb-4">
            <h2 className="font-display text-xl font-bold text-foreground flex items-center gap-2">
              <Heart className="w-5 h-5 text-red-500" />
              My Watchlist
            </h2>
          </div>
          <div className="rail-scroll px-4" role="list" aria-label="Watchlist">
            {watchlist.slice(0, 20).map((entry) => (
              <Link
                key={entry.mediaId}
                to={entry.mediaType === 'tv' ? `/tv/${entry.tmdbId}/1/1` : `/tv/movie/${entry.tmdbId}`}
                className="w-32 shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                <MediaCard
                  item={{
                    ...entry,
                    id: entry.mediaId,
                    type: entry.mediaType,
                    title: entry.title,
                    posterPath: entry.posterPath,
                    voteAverage: 0,
                    voteCount: 0,
                    genreIds: [],
                  }}
                  size="medium"
                  showControls={false}
                />
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* ── Trending Movies ── */}
      {trendingMovies.length > 0 && (
        <ContentRow
          title="Trending Movies"
          items={trendingMovies}
          genreId={-1}
          sortBy="popularity.desc"
        />
      )}

      {/* ── Trending TV ── */}
      {trendingTV.length > 0 && (
        <ContentRow
          title="Trending TV Shows"
          items={trendingTV}
          genreId={-1}
          sortBy="popularity.desc"
        />
      )}

      {/* ── Genre Rows ── */}
      {genreRows.map(({ genre, items }) => (
        <ContentRow
          key={genre.id}
          title={genre.name}
          items={items}
          genreId={genre.id}
        />
      ))}
    </div>
  )
}
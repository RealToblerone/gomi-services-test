import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight, ChevronLeft, Filter, Sparkles, Star, Film, Tv, BookOpen } from 'lucide-react'
import type { TVMediaItem } from '@/types'
import { MediaCard, HeroCard } from './MediaCard'
import { searchAniList, FALLBACK_ANIME_CATALOG, FALLBACK_MOVIES_CATALOG } from '@/services/tvApi'
import { cn } from '@/lib/utils'

const GENRE_CATEGORIES: { key: string; label: string; icon: React.ReactNode; genres: string[] }[] = [
  { key: 'action', label: 'Action', icon: <Film className="w-4 h-4" />, genres: ['Action', 'Adventure'] },
  { key: 'drama', label: 'Drama', icon: <Tv className="w-4 h-4" />, genres: ['Drama', 'Mystery', 'Psychological', 'Thriller'] },
  { key: 'fantasy', label: 'Fantasy', icon: <Sparkles className="w-4 h-4" />, genres: ['Fantasy', 'Supernatural', 'Magic'] },
  { key: 'scifi', label: 'Sci-Fi', icon: <BookOpen className="w-4 h-4" />, genres: ['Sci-Fi', 'Mecha', 'Cyberpunk'] },
  { key: 'comedy', label: 'Comedy', icon: <Star className="w-4 h-4" />, genres: ['Comedy', 'Slice of Life', 'Parody'] },
  { key: 'romance', label: 'Romance', icon: <Sparkles className="w-4 h-4" />, genres: ['Romance', 'School', 'Josei'] },
]

export function TVHome() {
  const [heroItems, setHeroItems] = useState<TVMediaItem[]>([])
  const [trending, setTrending] = useState<TVMediaItem[]>([])
  const [topRated, setTopRated] = useState<TVMediaItem[]>([])
  const [anime, setAnime] = useState<TVMediaItem[]>([])
  const [movies, setMovies] = useState<TVMediaItem[]>([])
  const [loading, setLoading] = useState(true)
  const [activeGenre, setActiveGenre] = useState<string | null>(null)
  const [filteredItems, setFilteredItems] = useState<TVMediaItem[]>([])
  const [heroIndex, setHeroIndex] = useState(0)

  const allItems = [...trending, ...topRated, ...anime, ...movies]

  // Load data on mount
  useEffect(() => {
    async function loadData() {
      setLoading(true)
      try {
        // Try API first, fallback to static data
        const [animeRes, trendingRes, topRatedRes] = await Promise.allSettled([
          searchAniList({ type: 'ANIME', sort: ['POPULARITY_DESC'], perPage: 20 }),
          searchAniList({ type: 'ANIME', sort: ['TRENDING_DESC'], perPage: 20 }),
          searchAniList({ type: 'ANIME', sort: ['SCORE_DESC'], perPage: 20 }),
        ])

        const animeData = animeRes.status === 'fulfilled' ? animeRes.value.results : FALLBACK_ANIME_CATALOG
        const trendingData = trendingRes.status === 'fulfilled' ? trendingRes.value.results : FALLBACK_ANIME_CATALOG.slice(0, 10)
        const topRatedData = topRatedRes.status === 'fulfilled' ? topRatedRes.value.results : FALLBACK_ANIME_CATALOG.slice(3, 13)

        setAnime(animeData)
        setTrending(trendingData)
        setTopRated(topRatedData)
        setMovies(FALLBACK_MOVIES_CATALOG)
        setHeroItems([...animeData.slice(0, 5), ...FALLBACK_MOVIES_CATALOG.slice(0, 3)])
      } catch {
        // Full fallback
        setAnime(FALLBACK_ANIME_CATALOG)
        setTrending(FALLBACK_ANIME_CATALOG.slice(0, 10))
        setTopRated(FALLBACK_ANIME_CATALOG.slice(3, 13))
        setMovies(FALLBACK_MOVIES_CATALOG)
        setHeroItems([...FALLBACK_ANIME_CATALOG.slice(0, 5), ...FALLBACK_MOVIES_CATALOG.slice(0, 3)])
      } finally {
        setLoading(false)
      }
    }
    loadData()
  }, [])

  // Filter items by genre
  useEffect(() => {
    if (!activeGenre) {
      setFilteredItems([])
      return
    }
    const genre = GENRE_CATEGORIES.find(g => g.key === activeGenre)
    if (!genre) return

    const filtered = allItems.filter(item =>
      item.genres?.some(g => genre.genres.includes(g.name))
    )
    setFilteredItems(filtered)
  }, [activeGenre, allItems])

  // Hero carousel auto-advance
  useEffect(() => {
    if (heroItems.length <= 1) return
    const interval = setInterval(() => {
      setHeroIndex(prev => (prev + 1) % heroItems.length)
    }, 6000)
    return () => clearInterval(interval)
  }, [heroItems.length])

  const handleHeroNext = () => setHeroIndex(prev => (prev + 1) % heroItems.length)
  const handleHeroPrev = () => setHeroIndex(prev => (prev - 1 + heroItems.length) % heroItems.length)

  const currentHero = heroItems[heroIndex]

  const renderRail = (title: string, items: TVMediaItem[], showViewAll = true) => {
    if (items.length === 0) return null
    return (
      <section className="mb-12" aria-labelledby={title.toLowerCase().replace(/\s+/g, '-')}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-xl font-bold text-foreground">{title}</h2>
          {showViewAll && (
            <Link to={`/tv/browse?section=${title.toLowerCase()}`} className="px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-surface-hover transition-colors rounded-sm flex items-center gap-1">
              View all <ChevronRight className="w-4 h-4" />
            </Link>
          )}
        </div>
        <div className="flex gap-4 overflow-x-auto pb-4 no-scrollbar" role="list" aria-label={title}>
          {items.slice(0, 20).map((item) => (
            <MediaCard key={item.id} item={item} size="medium" />
          ))}
        </div>
      </section>
    )
  }

  return (
    <div className="section-container">
      {/* Hero Section */}
      <section className="mb-12" aria-label="Featured">
        {currentHero && <HeroCard item={currentHero} />}

        {heroItems.length > 1 && (
          <div className="flex items-center justify-center gap-2 mt-4">
            <button
              onClick={handleHeroPrev}
              className="p-2 rounded-full bg-surface/80 backdrop-blur-sm text-foreground hover:bg-surface-hover transition-colors"
              aria-label="Previous featured"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <div className="flex gap-1.5">
              {heroItems.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setHeroIndex(i)}
                  className={cn(
                    'w-2 h-2 rounded-full transition-all duration-300',
                    i === heroIndex ? 'bg-primary w-6' : 'bg-border-hairline hover:bg-primary/50'
                  )}
                  aria-label={`Go to featured item ${i + 1}`}
                  aria-current={i === heroIndex ? 'true' : 'false'}
                />
              ))}
            </div>
            <button
              onClick={handleHeroNext}
              className="p-2 rounded-full bg-surface/80 backdrop-blur-sm text-foreground hover:bg-surface-hover transition-colors"
              aria-label="Next featured"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        )}
      </section>

      {/* Genre Filter Bar */}
      <section className="mb-8" aria-label="Genre filters">
        <div className="flex gap-4 overflow-x-auto pb-4 no-scrollbar" role="group" aria-label="Genre categories">
          {GENRE_CATEGORIES.map((genre) => (
            <button
              key={genre.key}
              onClick={() => setActiveGenre(activeGenre === genre.key ? null : genre.key)}
              className={cn(
                'flex items-center gap-2 px-4 py-2 rounded-full whitespace-nowrap transition-all duration-200',
                'border border-border bg-surface-elevated',
                activeGenre === genre.key
                  ? 'border-primary bg-primary/10 text-primary'
                  : 'text-muted-foreground hover:text-foreground hover:border-primary/50'
              )}
              aria-pressed={activeGenre === genre.key}
              role="switch"
            >
              {genre.icon}
              <span className="font-medium">{genre.label}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Filtered Results */}
      {activeGenre && filteredItems.length > 0 && (
        <section className="mb-12" aria-label={`${GENRE_CATEGORIES.find(g => g.key === activeGenre)?.label} results`}>
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-xl font-bold text-foreground">
              {GENRE_CATEGORIES.find(g => g.key === activeGenre)?.label}
              <span className="text-muted-foreground font-normal ml-2">({filteredItems.length})</span>
            </h2>
            <button
              onClick={() => setActiveGenre(null)}
              className="px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-surface-hover transition-colors rounded-sm flex items-center gap-1"
            >
              <Filter className="w-4 h-4" />
              Clear
            </button>
          </div>
          <div className="flex gap-4 overflow-x-auto pb-4 no-scrollbar" role="list">
            {filteredItems.slice(0, 20).map((item) => (
              <MediaCard key={item.id} item={item} size="medium" />
            ))}
          </div>
        </section>
      )}

      {/* Main Rails */}
      {loading ? (
        <div className="flex gap-4 overflow-x-auto pb-4 no-scrollbar" aria-label="Loading">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="w-32 h-46 bg-surface-elevated rounded-sm animate-pulse flex-shrink-0" />
          ))}
        </div>
      ) : (
        <>
          {renderRail('Trending Now', trending)}
          {renderRail('Top Rated', topRated)}
          {renderRail('Popular Anime', anime)}
          {renderRail("Critics' Vault — Top Rated Films", movies)}
        </>
      )}
    </div>
  )
}
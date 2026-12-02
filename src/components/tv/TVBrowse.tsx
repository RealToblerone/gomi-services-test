import { useState, useEffect, useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Search, Filter, X, Loader2, ChevronRight } from 'lucide-react'
import { MediaCard } from './MediaCard'
import { Button } from '@/components/ui/Button'
import {
  fetchSearch,
  fetchDiscover,
  GENRES,
  SPECIAL_CATEGORIES,
  SPECIAL_PARAMS,
  normalizeMediaItem,
} from '@/services/tmdb.js'

const SORT_OPTIONS = [
  { value: 'popularity.desc', label: 'Popularity' },
  { value: 'vote_average.desc', label: 'Top Rated' },
  { value: 'primary_release_date.desc', label: 'Newest (Movies)' },
  { value: 'first_air_date.desc', label: 'Newest (TV)' },
  { value: 'title.asc', label: 'Title (A-Z)' },
]

const TYPE_OPTIONS = [
  { value: 'multi', label: 'All' },
  { value: 'movie', label: 'Movies' },
  { value: 'tv', label: 'TV Shows' },
]

export function TVBrowse() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [results, setResults] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(true)
  const [query, setQuery] = useState('')
  const [type, setType] = useState('multi')
  const [sort, setSort] = useState('popularity.desc')
  const [genreId, setGenreId] = useState<number | null>(null)
  const [specialId, setSpecialId] = useState<number | null>(null)

  // Initialize from URL on mount
  useEffect(() => {
    setQuery(searchParams.get('q') || '')
    setType(searchParams.get('type') || 'multi')
    setSort(searchParams.get('sort') || 'popularity.desc')
    const g = searchParams.get('genre')
    const s = searchParams.get('special')
    if (g) setGenreId(parseInt(g, 10))
    if (s) setSpecialId(parseInt(s, 10))
  }, [searchParams])

  const search = useCallback(async (reset = true) => {
    const pageNum = reset ? 1 : page
    setLoading(true)

    try {
      const searchQuery = query.trim()
      let data: any

      if (searchQuery) {
        // Search mode
        data = await fetchSearch(searchQuery, type, pageNum)
        const normalized = (data.results || []).map(normalizeMediaItem)
        if (reset) setResults(normalized)
        else setResults(prev => [...prev, ...normalized])
        setTotal(data.total_results || 0)
        setHasMore(pageNum < (data.total_pages || 1))
      } else if (specialId !== null) {
        // Special category
        const key = `${specialId}_${type === 'multi' ? 'tv' : type}` as keyof typeof SPECIAL_PARAMS
        const params = SPECIAL_PARAMS[key] || {}
        data = await fetchDiscover(type === 'multi' ? 'tv' : type, { ...params, sortBy: sort }, pageNum)
        const normalized = (data.results || []).map(normalizeMediaItem)
        if (reset) setResults(normalized)
        else setResults(prev => [...prev, ...normalized])
        setTotal(data.total_results || 0)
        setHasMore(pageNum < (data.total_pages || 1))
      } else if (genreId !== null) {
        // Genre browse
        data = await fetchDiscover(type === 'multi' ? 'tv' : type, { genreId, sortBy: sort }, pageNum)
        const normalized = (data.results || []).map(normalizeMediaItem)
        if (reset) setResults(normalized)
        else setResults(prev => [...prev, ...normalized])
        setTotal(data.total_results || 0)
        setHasMore(pageNum < (data.total_pages || 1))
      } else {
        // Default trending
        data = await fetchDiscover(type === 'multi' ? 'tv' : type, { sortBy: sort }, pageNum)
        const normalized = (data.results || []).map(normalizeMediaItem)
        if (reset) setResults(normalized)
        else setResults(prev => [...prev, ...normalized])
        setTotal(data.total_results || 0)
        setHasMore(pageNum < (data.total_pages || 1))
      }

      setPage(pageNum)

      // Update URL
      const params = new URLSearchParams()
      if (searchQuery) params.set('q', searchQuery)
      if (type !== 'multi') params.set('type', type)
      if (sort !== 'popularity.desc') params.set('sort', sort)
      if (genreId !== null) params.set('genre', String(genreId))
      if (specialId !== null) params.set('special', String(specialId))
      if (pageNum > 1) params.set('page', String(pageNum))
      setSearchParams(params, { replace: true })
    } catch {
      setResults([])
      setTotal(0)
      setHasMore(false)
    } finally {
      setLoading(false)
    }
  }, [query, type, sort, genreId, specialId, page, setSearchParams])

  useEffect(() => {
    search(true)
  }, [query, type, sort, genreId, specialId, search])

  const handleLoadMore = () => {
    if (!loading && hasMore) {
      setPage(p => p + 1)
      search(false)
    }
  }

  const handleQueryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setQuery(e.target.value)
    setGenreId(null)
    setSpecialId(null)
  }

  const handleTypeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setType(e.target.value)
  }

  const handleSortChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSort(e.target.value)
  }

  const handleQuerySubmit = (e: React.FormEvent) => {
    e.preventDefault()
    search(true)
  }

  const clearFilters = () => {
    setQuery('')
    setType('multi')
    setSort('popularity.desc')
    setGenreId(null)
    setSpecialId(null)
    search(true)
  }

  // Get available genres based on type
  const availableGenres = type === 'movie' ? GENRES.movie : GENRES.tv
  const availableSpecials = type === 'movie' ? SPECIAL_CATEGORIES.movie : SPECIAL_CATEGORIES.tv

  return (
    <div className="section-container">
      {/* Search & Filter Bar */}
      <div className="mb-8">
        <form onSubmit={handleQuerySubmit} className="relative max-w-2xl mb-4">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={handleQueryChange}
            placeholder="Search movies, shows, anime..."
            className="w-full pl-12 pr-4 py-3 bg-surface-elevated border border-border text-foreground placeholder:text-muted-foreground rounded-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-colors text-lg"
            autoComplete="off"
            autoFocus
          />
        </form>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <Filter className="w-5 h-5 text-muted-foreground" />
            <span className="text-sm text-muted-foreground">{total} results</span>
          </div>

          <select
            value={type}
            onChange={handleTypeChange}
            className="input-base py-2 px-3 text-sm min-w-[140px] bg-surface-elevated border-border"
            aria-label="Filter by type"
          >
            {TYPE_OPTIONS.map(opt => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>

          <select
            value={sort}
            onChange={handleSortChange}
            className="input-base py-2 px-3 text-sm min-w-[140px] bg-surface-elevated border-border"
            aria-label="Sort results"
          >
            {SORT_OPTIONS.map(opt => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>

          {/* Genre Filter */}
          <select
            value={genreId || ''}
            onChange={(e) => {
              const val = e.target.value ? parseInt(e.target.value, 10) : null
              setGenreId(val)
              setSpecialId(null)
            }}
            className="input-base py-2 px-3 text-sm min-w-[160px] bg-surface-elevated border-border"
            aria-label="Filter by genre"
          >
            <option value="">All Genres</option>
            {availableGenres.map((g: { id: number; name: string }) => (
              <option key={g.id} value={g.id}>{g.name}</option>
            ))}
          </select>

          {/* Special Categories */}
          <select
            value={specialId || ''}
            onChange={(e) => {
              const val = e.target.value ? parseInt(e.target.value, 10) : null
              setSpecialId(val)
              setGenreId(null)
            }}
            className="input-base py-2 px-3 text-sm min-w-[140px] bg-surface-elevated border-border"
            aria-label="Special categories"
          >
            <option value="">Special</option>
            {availableSpecials.map((s: { id: number; name: string }) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Results Grid */}
      {loading && results.length === 0 ? (
        <div className="rail-scroll" aria-label="Loading" role="list">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="w-32 h-46 bg-surface-elevated rounded-sm animate-pulse" role="listitem" />
          ))}
        </div>
      ) : results.length === 0 ? (
        <div className="text-center py-16">
          <Search className="w-16 h-16 mx-auto text-muted-foreground/50 mb-4" />
          <h2 className="font-display text-xl font-bold mb-2">No results found</h2>
          <p className="text-muted-foreground mb-6">Try adjusting your search or filters.</p>
          <button onClick={clearFilters} className="btn-secondary">
            <X className="w-4 h-4 mr-2" />
            Clear filters
          </button>
        </div>
      ) : (
        <>
          <div className="rail-scroll" role="list" aria-label="Search results">
            {results.map((item) => (
              <MediaCard key={item.id} item={item} size="medium" />
            ))}
          </div>

          {hasMore && (
            <div className="text-center mt-8">
              <Button onClick={handleLoadMore} disabled={loading} className="w-full sm:w-auto">
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                    Loading...
                  </>
                ) : (
                  <>
                    Load more
                    <ChevronRight className="w-4 h-4 ml-2" />
                  </>
                )}
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
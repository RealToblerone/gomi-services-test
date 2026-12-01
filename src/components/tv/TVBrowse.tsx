import { useState, useEffect, useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Search, Filter, X, Loader2, ChevronRight } from 'lucide-react'
import type { TVMediaItem } from '@/types'
import { MediaCard } from './MediaCard'
import { searchAniList, FALLBACK_CATALOG } from '@/services/tvApi'
import { Button } from '@/components/ui/Button'

const SORT_OPTIONS = [
  { value: 'POPULARITY_DESC', label: 'Popularity' },
  { value: 'TRENDING_DESC', label: 'Trending' },
  { value: 'SCORE_DESC', label: 'Top Rated' },
  { value: 'START_DATE_DESC', label: 'Newest' },
  { value: 'TITLE_ROMAJI', label: 'Title (A-Z)' },
]

const TYPE_OPTIONS = [
  { value: '', label: 'All Types' },
  { value: 'anime', label: 'Anime' },
  { value: 'movie', label: 'Movies' },
  { value: 'tv', label: 'TV Shows' },
]

export function TVBrowse() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [results, setResults] = useState<TVMediaItem[]>([])
  const [loading, setLoading] = useState(false)
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(true)
  const [query, setQuery] = useState('')
  const [type, setType] = useState('')
  const [sort, setSort] = useState('POPULARITY_DESC')

  // Initialize from URL on mount
  useEffect(() => {
    setQuery(searchParams.get('q') || '')
    setType(searchParams.get('type') || '')
    setSort(searchParams.get('sort') || 'POPULARITY_DESC')
  }, [searchParams])

  const search = useCallback(async (reset = true) => {
    const pageNum = reset ? 1 : page
    setLoading(true)

    try {
      const searchQuery = query.trim()
      const data = await searchAniList({
        search: searchQuery || undefined,
        page: pageNum,
        perPage: 24,
        type: type === 'anime' ? 'ANIME' : undefined,
        sort: [sort],
      })

      if (reset) {
        setResults(data.results)
      } else {
        setResults(prev => [...prev, ...data.results])
      }
      setTotal(data.total)
      setHasMore(data.page < data.totalPages)
      setPage(data.page)

      // Update URL
      const params = new URLSearchParams()
      if (searchQuery) params.set('q', searchQuery)
      if (type) params.set('type', type)
      if (sort !== 'POPULARITY_DESC') params.set('sort', sort)
      if (pageNum > 1) params.set('page', String(pageNum))
      setSearchParams(params, { replace: true })
    } catch {
      // Fallback to local catalog
      let filtered = FALLBACK_CATALOG
      if (query) {
        const q = query.toLowerCase()
        filtered = filtered.filter(m =>
          m.title.toLowerCase().includes(q) ||
          m.originalTitle?.toLowerCase().includes(q) ||
          m.genres?.some(g => g.name.toLowerCase().includes(q))
        )
      }
      if (type) {
        filtered = filtered.filter(m => m.type === type)
      }
      setResults(filtered)
      setTotal(filtered.length)
      setHasMore(false)
    } finally {
      setLoading(false)
    }
  }, [query, type, sort, page, setSearchParams])

  useEffect(() => {
    search(true)
  }, [query, type, sort, search])

  const handleLoadMore = () => {
    if (!loading && hasMore) {
      setPage(p => p + 1)
      search(false)
    }
  }

  const handleQueryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setQuery(e.target.value)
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
            placeholder="Search anime, movies, shows..."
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
          <button onClick={() => { handleQueryChange({ target: { value: '' } } as any); setType(''); setSort('POPULARITY_DESC'); search(true) }} className="btn-secondary">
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
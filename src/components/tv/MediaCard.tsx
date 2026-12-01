import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Play, Bookmark, Clock } from 'lucide-react'
import type { TVMediaItem } from '@/types'
import { Card } from '@/components/ui/Card'
import { formatDuration, truncate } from '@/lib/utils'
import { cn } from '@/lib/utils'

interface MediaCardProps {
  item: TVMediaItem
  size?: 'small' | 'medium' | 'large'
  showControls?: boolean
  onPlay?: (item: TVMediaItem) => void
  onFavorite?: (item: TVMediaItem) => void
}

export function MediaCard({
  item,
  size = 'medium',
  showControls = true,
  onPlay,
  onFavorite,
}: MediaCardProps) {
  const sizes = {
    small: { width: 'w-24', height: 'h-34', title: 'text-xs', info: 'text-[10px]' },
    medium: { width: 'w-32', height: 'h-46', title: 'text-sm', info: 'text-xs' },
    large: { width: 'w-40', height: 'h-58', title: 'text-base', info: 'text-sm' },
  }

  const s = sizes[size]
  const imageUrl = item.posterPath || `https://via.placeholder.com/200x300/1c1915/2b2620?text=${encodeURIComponent(item.title)}`
  const fallbackImage = `https://via.placeholder.com/200x300/1c1915/2b2620?text=${encodeURIComponent(item.title)}`

  const [imgError, setImgError] = useState(false)
  const year = item.releaseDate?.split('-')[0] || item.firstAirDate?.split('-')[0] || ''
  const rating = item.voteAverage ? (item.voteAverage * 10).toFixed(0) : ''

  return (
    <Link
      to={`/tv/${item.type}/${item.id}`}
      className="group focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      aria-label={`${item.title}${year ? ` (${year})` : ''}`}
    >
      <Card variant="hover" padding="none" className={cn(s.width, 'flex flex-col')}>
        <div className="relative aspect-[2/3] overflow-hidden">
          <img
            src={imgError ? fallbackImage : imageUrl}
            alt=""
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            loading="lazy"
            crossOrigin="anonymous"
            onError={() => setImgError(true)}
          />

          {/* Overlay Controls */}
          {showControls && (
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center gap-2 p-2">
              {onPlay && (
                <button
                  onClick={(e) => { e.preventDefault(); e.stopPropagation(); onPlay(item) }}
                  className="p-2 rounded-full bg-primary text-on-primary hover:bg-primary-hover transition-colors"
                  aria-label={`Play ${item.title}`}
                >
                  <Play className="w-5 h-5" />
                </button>
              )}
              {onFavorite && (
                <button
                  onClick={(e) => { e.preventDefault(); e.stopPropagation(); onFavorite(item) }}
                  className="p-2 rounded-full bg-surface/80 text-foreground hover:bg-surface-hover transition-colors backdrop-blur-sm"
                  aria-label={`Add ${item.title} to favorites`}
                >
                  <Bookmark className="w-5 h-5" />
                </button>
              )}
            </div>
          )}

          {/* Rating Badge */}
          {rating && (
            <div className="absolute top-2 right-2 px-1.5 py-0.5 bg-black/80 backdrop-blur-sm rounded text-[10px] font-mono font-bold text-yellow-400">
              {rating}%
            </div>
          )}

          {/* Type Badge */}
          <div className="absolute bottom-2 left-2 px-1.5 py-0.5 bg-primary text-on-primary rounded text-[10px] font-medium uppercase tracking-wide">
            {item.type === 'anime' ? 'ANIME' : item.type.toUpperCase()}
          </div>
        </div>

        <div className={cn('p-3 flex-1 flex flex-col', s.title)}>
          <h3 className="font-display font-semibold text-foreground truncate group-hover:text-primary transition-colors">
            {truncate(item.title, size === 'small' ? 18 : size === 'medium' ? 22 : 28)}
          </h3>
          <div className="flex items-center gap-2 mt-1 text-muted-foreground">
            {year && <span className={cn('font-mono', s.info)}>{year}</span>}
            {item.runtime && (
              <>
                {year && <span className={cn('text-[10px]', s.info)}>•</span>}
                <Clock className={cn('w-3 h-3', s.info === 'text-xs' ? 'w-3 h-3' : 'w-4 h-4')} aria-hidden="true" />
                <span className={cn('font-mono', s.info)}>{formatDuration(item.runtime * 60)}</span>
              </>
            )}
            {item.episodeCount && (
              <>
                {(year || item.runtime) && <span className={cn('text-[10px]', s.info)}>•</span>}
                <span className={cn('font-mono', s.info)}>{item.episodeCount} eps</span>
              </>
            )}
          </div>
        </div>
      </Card>
    </Link>
  )
}

// Hero Card for featured content
export function HeroCard({
  item,
  onPlay,
}: { item: TVMediaItem; onPlay?: (item: TVMediaItem) => void }) {
  const imageUrl = item.backdropPath || item.posterPath || `https://via.placeholder.com/1280x720/1c1915/2b2620?text=${encodeURIComponent(item.title)}`
  const fallbackImage = `https://via.placeholder.com/1280x720/1c1915/2b2620?text=${encodeURIComponent(item.title)}`
  const [imgError, setImgError] = useState(false)
  const year = item.releaseDate?.split('-')[0] || item.firstAirDate?.split('-')[0] || ''
  const rating = item.voteAverage ? (item.voteAverage * 10).toFixed(0) : ''

  return (
    <article className="relative aspect-video w-full overflow-hidden rounded-sm obi-frame group">
      <img
        src={imgError ? fallbackImage : imageUrl}
        alt=""
        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.02]"
        loading="eager"
        crossOrigin="anonymous"
        onError={() => setImgError(true)}
      />

      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent" />

      <div className="absolute bottom-0 left-0 right-0 p-6 md:p-10 lg:p-14">
        <div className="max-w-3xl">
          <div className="flex items-center gap-3 mb-4 flex-wrap">
            {rating && (
              <span className="px-3 py-1 bg-yellow-500/90 text-black text-sm font-bold font-mono rounded">
                {rating}%
              </span>
            )}
            <span className="px-3 py-1 bg-primary/90 text-on-primary text-sm font-medium rounded">
              {item.type === 'anime' ? 'ANIME' : item.type.toUpperCase()}
            </span>
            {year && (
              <span className="px-3 py-1 bg-surface/80 backdrop-blur-sm text-foreground text-sm font-mono rounded">
                {year}
              </span>
            )}
            {item.runtime && (
              <span className="px-3 py-1 bg-surface/80 backdrop-blur-sm text-foreground text-sm font-mono rounded flex items-center gap-1">
                <Clock className="w-4 h-4" aria-hidden="true" />
                {formatDuration(item.runtime * 60)}
              </span>
            )}
          </div>

          <h1 className="font-display text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tight text-foreground mb-4">
            {item.title}
          </h1>

          {item.originalTitle && item.originalTitle !== item.title && (
            <p className="text-muted-foreground text-lg mb-6 font-medium">{item.originalTitle}</p>
          )}

          <p className="text-muted-foreground/90 text-base md:text-lg mb-6 max-w-2xl line-clamp-3">
            {item.overview || 'No description available.'}
          </p>

          <div className="flex flex-wrap gap-3">
            {onPlay && (
              <button
                onClick={() => onPlay(item)}
                className="px-6 py-3 text-lg gap-2 bg-primary text-on-primary hover:bg-primary-hover transition-colors rounded-sm font-medium flex items-center"
              >
                <Play className="w-5 h-5" />
                Enter Screening Room
              </button>
            )}
            <button className="px-6 py-3 text-lg bg-surface-elevated text-foreground hover:bg-surface-hover transition-colors rounded-sm font-medium flex items-center">
              Details
            </button>
          </div>
        </div>
      </div>
    </article>
  )
}
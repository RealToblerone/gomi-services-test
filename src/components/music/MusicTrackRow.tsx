import { Play, Heart, MoreVertical, Music } from 'lucide-react'
import type { MusicTrack } from '@/types'
import { formatDuration } from '@/lib/utils'
import { useMusicStore } from '@/store'
import { cn } from '@/lib/utils'

interface MusicTrackRowProps {
  track: MusicTrack
  index?: number
  showIndex?: boolean
  showArtist?: boolean
  showAlbum?: boolean
  onPlay?: (track: MusicTrack) => void
  onAddToQueue?: (track: MusicTrack) => void
  className?: string
}

export function MusicTrackRow({
  track,
  index,
  showIndex = true,
  showArtist = true,
  showAlbum = false,
  onPlay,
  onAddToQueue,
  className,
}: MusicTrackRowProps) {
  const { player, isLiked, toggleLike, addToQueue, setCurrentTrack } = useMusicStore()
  const isCurrent = player.currentTrack?.id === track.id
  const isPlaying = isCurrent && player.isPlaying
  const liked = isLiked(track.id)

  const handlePlayClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    e.preventDefault()
    if (onPlay) {
      onPlay(track)
    } else if (!isCurrent) {
      // Default: set as current track
      setCurrentTrack(track)
    } else {
      // Toggle play/pause if current track
      if (isPlaying) {
        useMusicStore.getState().pause()
      } else {
        useMusicStore.getState().play()
      }
    }
  }

  const handleLikeClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    e.preventDefault()
    toggleLike(track)
  }

  const handleQueueClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    e.preventDefault()
    if (onAddToQueue) onAddToQueue(track)
    else addToQueue(track)
  }

  return (
    <div
      className={cn(
        'group flex items-center gap-4 px-3 py-2 rounded-sm transition-colors',
        'hover:bg-surface-hover cursor-pointer',
        isCurrent && 'bg-primary/10',
        className
      )}
      role="row"
      aria-selected={isCurrent}
    >
      {/* Index / Play Button */}
      <div className="flex items-center gap-3 w-16 shrink-0">
        {showIndex && index !== undefined && !isCurrent && (
          <span className="text-muted-foreground text-sm font-mono tabular-nums w-8 text-right">
            {index + 1}.
          </span>
        )}
        {showIndex && index !== undefined && isCurrent && (
          <span className="text-primary text-sm font-mono tabular-nums w-8 text-right">
            {isPlaying ? (
              <svg className="w-5 h-5 animate-pulse" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>
            ) : (
              <Music className="w-5 h-5" />
            )}
          </span>
        )}
        {!showIndex && (
          <button
            onClick={handlePlayClick}
            className={cn(
              'p-1.5 rounded-full transition-colors',
              isCurrent ? 'bg-primary text-on-primary' : 'bg-surface-elevated text-muted-foreground hover:text-foreground hover:bg-surface-hover'
            )}
            aria-label={isCurrent ? (isPlaying ? 'Pause' : 'Play') : `Play ${track.title}`}
            aria-pressed={isCurrent}
          >
            {isCurrent && isPlaying ? (
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>
            ) : (
              <Play className="w-5 h-5" />
            )}
          </button>
        )}
      </div>

      {/* Cover Art */}
      <img
        src={track.coverUrl}
        alt=""
        className="w-10 h-10 rounded-sm object-cover shadow-sm flex-shrink-0"
        loading="lazy"
        crossOrigin="anonymous"
        onError={(e) => { e.currentTarget.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHZpZXdCb3g9IjAgMCA0MCA0MCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIGZpbGw9IiMxODAxODEiLz48L3N2Zz4=' }}
      />

      {/* Track Info */}
      <div className="flex-1 min-w-0 overflow-hidden">
        <div className="flex items-center gap-2">
          <p className={cn('font-medium truncate', isCurrent ? 'text-primary' : 'text-foreground')}>
            {track.title}
          </p>
          {track.explicit && (
            <span className="text-[10px] px-1.5 py-0.5 bg-surface-elevated text-muted-foreground rounded font-medium uppercase">
              E
            </span>
          )}
        </div>
        {(showArtist || showAlbum) && (
          <p className="text-sm text-muted-foreground truncate flex items-center gap-2">
            {showArtist && <span>{track.artist}</span>}
            {showArtist && showAlbum && <span>•</span>}
            {showAlbum && <span>{track.album}</span>}
          </p>
        )}
      </div>

      {/* Duration */}
      <span className="text-sm text-muted-foreground font-mono tabular-nums w-20 shrink-0 text-right">
        {track.duration || formatDuration(track.durationSec)}
      </span>

      {/* Actions */}
      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <button
          onClick={handleLikeClick}
          className={cn(
            'p-2 rounded-full transition-colors',
            liked ? 'text-red-500' : 'text-muted-foreground hover:text-foreground'
          )}
          aria-label={liked ? 'Remove from liked' : 'Add to liked'}
          aria-pressed={liked}
        >
          <Heart className={cn('w-5 h-5', liked && 'fill-current')} />
        </button>
        <button
          onClick={handleQueueClick}
          className="p-2 rounded-full text-muted-foreground hover:text-foreground hover:bg-surface-elevated transition-colors"
          aria-label="Add to queue"
        >
          <MoreVertical className="w-5 h-5" />
        </button>
      </div>
    </div>
  )
}

// Compact version for playlist tracks
export function CompactTrackRow({ track, index }: { track: MusicTrack; index: number }) {
  const { player, isLiked, toggleLike, addToQueue } = useMusicStore()
  const isCurrent = player.currentTrack?.id === track.id
  const isPlaying = isCurrent && player.isPlaying
  const liked = isLiked(track.id)

  return (
    <div className={cn('group flex items-center gap-3 px-2 py-1.5 rounded-sm transition-colors hover:bg-surface-hover cursor-pointer', isCurrent && 'bg-primary/10')}>
      <span className={cn('text-xs font-mono tabular-nums w-6 text-right', isCurrent ? 'text-primary' : 'text-muted-foreground')}>
        {isCurrent ? (isPlaying ? '▶' : `${index + 1}.`) : `${index + 1}.`}
      </span>
      <img src={track.coverUrl} alt="" className="w-8 h-8 rounded object-cover" loading="lazy" crossOrigin="anonymous" onError={(e) => { e.currentTarget.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHZpZXdCb3g9IjAgMCA0MCA0MCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIGZpbGw9IiMxODAxODEiLz48L3N2Zz4=' }} />
      <div className="flex-1 min-w-0 overflow-hidden">
        <p className={cn('text-sm font-medium truncate', isCurrent ? 'text-primary' : 'text-foreground')}>{track.title}</p>
        <p className="text-xs text-muted-foreground truncate">{track.artist}</p>
      </div>
      <span className="text-xs text-muted-foreground font-mono w-16 text-right">{track.duration || formatDuration(track.durationSec)}</span>
      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <button onClick={() => toggleLike(track)} className="p-1.5 rounded" aria-label={liked ? 'Remove from liked' : 'Add to liked'}>
          <Heart className={cn('w-4 h-4', liked && 'fill-current text-red-500')} />
        </button>
        <button onClick={() => addToQueue(track)} className="p-1.5 rounded" aria-label="Add to queue">
          <MoreVertical className="w-4 h-4" />
        </button>
      </div>
    </div>
  )
}
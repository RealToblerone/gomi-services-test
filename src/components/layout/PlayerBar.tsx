import { useEffect, useRef } from 'react'
import { Play, Pause, SkipBack, SkipForward, Repeat, Shuffle, Volume2, VolumeX, Heart, ListMusic, Mic2, Maximize2 } from 'lucide-react'
import { useMusicStore } from '@/store'
import { formatDuration } from '@/lib/utils'

export function PlayerBar() {
  const {
    player,
    togglePlay,
    next,
    previous,
    seek,
    setVolume,
    setRepeatMode,
    toggleShuffle,
    isLiked,
    toggleLike,
  } = useMusicStore()

  const { currentTrack, isPlaying, progress, duration, volume, repeatMode, shuffleMode, isLoading } = player
  const progressRef = useRef<HTMLInputElement>(null)
  const volumeRef = useRef<HTMLInputElement>(null)

  // Update progress bar during playback - sync with music.js service
  useEffect(() => {
    if (!isPlaying || isLoading) return
    const interval = setInterval(() => {
      const { player: currentPlayer } = useMusicStore.getState()
      if (!currentPlayer.isPlaying || currentPlayer.isLoading) return
      // Sync progress from service state
      useMusicStore.setState((state) => ({
        player: {
          ...state.player,
          progress: Math.min(state.player.progress + 1, state.player.duration),
        },
      }))
    }, 1000)
    return () => clearInterval(interval)
  }, [isPlaying, isLoading, duration])

  const handleProgressChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseInt(e.target.value, 10)
    seek(value)
  }

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setVolume(parseInt(e.target.value, 10) / 100)
  }

  const handleKeyDown = (e: KeyboardEvent) => {
    // Don't handle keys if typing in input, textarea, or contenteditable
    if (
      e.target instanceof HTMLInputElement ||
      e.target instanceof HTMLTextAreaElement ||
      (e.target instanceof HTMLElement && e.target.isContentEditable)
    ) return

    if (e.target === progressRef.current || e.target === volumeRef.current) return

    switch (e.key) {
      case ' ':
      case 'k':
        e.preventDefault()
        togglePlay()
        break
      case 'ArrowRight':
      case 'l':
        e.preventDefault()
        seek(Math.min(progress + 10, duration))
        break
      case 'ArrowLeft':
      case 'j':
        e.preventDefault()
        seek(Math.max(progress - 10, 0))
        break
      case 'm':
        e.preventDefault()
        setVolume(volume > 0 ? 0 : 0.7)
        break
      case 'f':
        e.preventDefault()
        // Fullscreen would go here
        break
    }
  }

  const handleKeyDownReact = (e: React.KeyboardEvent<HTMLDivElement>) => {
    handleKeyDown(e.nativeEvent)
  }

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [togglePlay, seek, progress, duration, volume, setVolume])

  if (!currentTrack) return null

  return (
    <div
      className="fixed bottom-0 left-0 right-0 z-50 bg-surface/95 backdrop-blur-sm border-t border-border transition-all duration-300"
      role="region"
      aria-label="Music player"
      onKeyDown={handleKeyDownReact}
    >
      <div className="section-container">
        <div className="flex h-16 md:h-20 items-center justify-between gap-4">
          {/* Track Info */}
          <div className="flex items-center gap-3 min-w-0 flex-1" style={{ maxWidth: '350px' }}>
            <img
              src={currentTrack.coverUrl}
              alt=""
              className="w-12 h-12 md:w-14 md:h-14 rounded-sm object-cover shadow-sleeve flex-shrink-0"
              loading="lazy"
            />
            <div className="min-w-0">
              <h4 className="font-medium text-foreground truncate">{currentTrack.title}</h4>
              <p className="text-sm text-muted-foreground truncate">{currentTrack.artist}</p>
            </div>
          </div>

          {/* Controls */}
          <div className="flex flex-col items-center gap-2 flex-1" style={{ maxWidth: '600px' }}>
            <div className="flex items-center gap-4 md:gap-6">
              <button
                onClick={toggleShuffle}
                className={`p-1.5 rounded-sm transition-colors ${shuffleMode ? 'text-primary' : 'text-muted-foreground hover:text-foreground'}`}
                aria-label="Toggle shuffle"
                aria-pressed={shuffleMode}
              >
                <Shuffle className="w-4 h-4" />
              </button>
              <button
                onClick={previous}
                className="p-2 rounded-sm text-muted-foreground hover:text-foreground hover:bg-surface-elevated transition-colors"
                aria-label="Previous track"
                disabled={!currentTrack}
              >
                <SkipBack className="w-5 h-5" />
              </button>
              <button
                onClick={togglePlay}
                className="p-3 rounded-full bg-primary text-on-primary hover:bg-primary-hover transition-colors"
                aria-label={isPlaying ? 'Pause' : 'Play'}
                aria-pressed={isPlaying}
              >
                {isLoading ? (
                  <svg className="animate-spin w-6 h-6" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                ) : isPlaying ? (
                  <Pause className="w-6 h-6" />
                ) : (
                  <Play className="w-6 h-6" />
                )}
              </button>
              <button
                onClick={next}
                className="p-2 rounded-sm text-muted-foreground hover:text-foreground hover:bg-surface-elevated transition-colors"
                aria-label="Next track"
                disabled={!currentTrack}
              >
                <SkipForward className="w-5 h-5" />
              </button>
              <button
                onClick={() => setRepeatMode(repeatMode === 'none' ? 'all' : repeatMode === 'all' ? 'one' : 'none')}
                className={`p-1.5 rounded-sm transition-colors ${repeatMode !== 'none' ? 'text-primary' : 'text-muted-foreground hover:text-foreground'}`}
                aria-label={`Repeat: ${repeatMode}`}
                aria-pressed={repeatMode !== 'none'}
              >
                <Repeat className="w-4 h-4" />
              </button>
            </div>

            {/* Progress Bar */}
            <div className="flex items-center gap-2 w-full">
              <span className="text-xs text-muted-foreground font-mono tabular-nums w-10 text-right">
                {formatDuration(progress)}
              </span>
              <input
                ref={progressRef}
                type="range"
                min="0"
                max={duration || 100}
                value={progress}
                onChange={handleProgressChange}
                className="flex-1 h-1.5 appearance-none bg-border rounded-full cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-primary [&::-moz-range-thumb]:w-3 [&::-moz-range-thumb]:h-3 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-primary [&::-moz-range-thumb]:border-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                aria-label="Playback progress"
                disabled={duration === 0}
              />
              <span className="text-xs text-muted-foreground font-mono tabular-nums w-10">
                {formatDuration(duration)}
              </span>
            </div>
          </div>

          {/* Right Side Controls */}
          <div className="flex items-center gap-2 md:gap-4 min-w-0" style={{ maxWidth: '350px' }}>
            <button
              onClick={() => toggleLike(currentTrack)}
              className={`p-2 rounded-sm transition-colors ${isLiked(currentTrack.id) ? 'text-red-500' : 'text-muted-foreground hover:text-foreground'}`}
              aria-label={isLiked(currentTrack.id) ? 'Remove from liked' : 'Add to liked'}
              aria-pressed={isLiked(currentTrack.id)}
            >
              <Heart className="w-5 h-5" />
            </button>

            <button
              className="p-2 rounded-sm text-muted-foreground hover:text-foreground hover:bg-surface-elevated transition-colors"
              aria-label="Add to playlist"
            >
              <ListMusic className="w-5 h-5" />
            </button>

            <button
              className="p-2 rounded-sm text-muted-foreground hover:text-foreground hover:bg-surface-elevated transition-colors"
              aria-label="Lyrics"
            >
              <Mic2 className="w-5 h-5" />
            </button>

            {/* Volume */}
            <div className="flex items-center gap-2 hidden sm:flex">
              <button
                onClick={() => setVolume(volume > 0 ? 0 : 0.7)}
                className="p-1.5 rounded-sm text-muted-foreground hover:text-foreground"
                aria-label={volume > 0 ? 'Mute' : 'Unmute'}
              >
                {volume > 0 ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
              </button>
              <input
                ref={volumeRef}
                type="range"
                min="0"
                max="100"
                value={Math.round(volume * 100)}
                onChange={handleVolumeChange}
                className="w-24 h-1.5 appearance-none bg-border rounded-full cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-primary [&::-moz-range-thumb]:w-3 [&::-moz-range-thumb]:h-3 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-primary [&::-moz-range-thumb]:border-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                aria-label="Volume"
              />
            </div>

            <button
              className="p-2 rounded-sm text-muted-foreground hover:text-foreground hover:bg-surface-elevated transition-colors hidden md:flex"
              aria-label="Expand player"
            >
              <Maximize2 className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
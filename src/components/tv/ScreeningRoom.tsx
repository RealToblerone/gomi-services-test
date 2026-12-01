import { useEffect, useRef, useState, useCallback } from 'react'
import Hls from 'hls.js'
import {
  Play, Pause, Volume2, VolumeX, Maximize2, Minimize2,
  SkipBack, SkipForward, X, Settings
} from 'lucide-react'
import type { TVMediaItem, TVEpisode } from '@/types'
import { Button } from '@/components/ui/Button'
import { formatDuration } from '@/lib/utils'
import { cn } from '@/lib/utils'
import { getTestStream } from '@/services/tvApi'

interface ScreeningRoomProps {
  media: TVMediaItem
  episode?: TVEpisode | null
  season?: number
  skipTimes: { start: number; end: number }[]
  onClose: () => void
}

export function ScreeningRoom({ media, episode, season, skipTimes, onClose }: ScreeningRoomProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const hlsRef = useRef<Hls | null>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [volume, setVolume] = useState(1)
  const [isMuted, setIsMuted] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [showControls, setShowControls] = useState(true)
  const [playbackRate, setPlaybackRate] = useState(1)
  const [quality, setQuality] = useState<'auto' | '1080' | '720' | '480'>('auto')
  const [showSettings, setShowSettings] = useState(false)
  const controlsTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Select test stream based on media ID for variety
  const stream = getTestStream(media.id.split('-').pop() || 'big-buck-bunny')

  // Initialize HLS
  useEffect(() => {
    const video = videoRef.current
    if (!video) return

    if (Hls.isSupported()) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: true,
      })
      hls.loadSource(stream.hls)
      hls.attachMedia(video)
      hlsRef.current = hls

      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        video.play().catch(() => {})
      })

      hls.on(Hls.Events.LEVEL_LOADED, () => {
        const levels = hls.levels
        console.log('Available qualities:', levels.map(l => l.height))
      })
    } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = stream.hls
      video.addEventListener('loadedmetadata', () => {
        video.play().catch(() => {})
      })
    } else {
      // Fallback to MP4
      video.src = stream.mp4 || stream.hls
    }

    return () => {
      if (hlsRef.current) {
        hlsRef.current.destroy()
        hlsRef.current = null
      }
      video.pause()
      video.src = ''
    }
  }, [])

  // Video event handlers
  const handleTimeUpdate = useCallback(() => {
    const video = videoRef.current
    if (video) setCurrentTime(video.currentTime)
  }, [])

  const handleLoadedMetadata = useCallback((e: React.SyntheticEvent<HTMLVideoElement>) => {
    const video = e.currentTarget
    if (video) setDuration(video.duration)
  }, [])

  const handlePlay = useCallback(() => setIsPlaying(true), [])
  const handlePause = useCallback(() => setIsPlaying(false), [])
  const handleEnded = useCallback(() => {
    setIsPlaying(false)
    setCurrentTime(0)
  }, [])

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const video = videoRef.current
      if (!video) return

      // Don't handle keys if typing in input, textarea, or contenteditable
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        (e.target instanceof HTMLElement && e.target.isContentEditable)
      ) return

      switch (e.key.toLowerCase()) {
        case ' ':
        case 'k':
          e.preventDefault()
          isPlaying ? video.pause() : video.play()
          break
        case 'arrowleft':
        case 'j':
          e.preventDefault()
          video.currentTime = Math.max(0, video.currentTime - 10)
          break
        case 'arrowright':
        case 'l':
          e.preventDefault()
          video.currentTime = Math.min(duration, video.currentTime + 10)
          break
        case 'm':
          e.preventDefault()
          video.muted = !video.muted
          setIsMuted(video.muted)
          break
        case 'f':
          e.preventDefault()
          toggleFullscreen()
          break
        case 'arrowup':
          e.preventDefault()
          video.volume = Math.min(1, video.volume + 0.1)
          setVolume(video.volume)
          setIsMuted(false)
          break
        case 'arrowdown':
          e.preventDefault()
          video.volume = Math.max(0, video.volume - 0.1)
          setVolume(video.volume)
          if (video.volume === 0) setIsMuted(true)
          break
        case '>':
        case '.':
          e.preventDefault()
          setPlaybackRate(Math.min(2, playbackRate + 0.25))
          video.playbackRate = playbackRate + 0.25
          break
        case '<':
        case ',':
          e.preventDefault()
          setPlaybackRate(Math.max(0.5, playbackRate - 0.25))
          video.playbackRate = playbackRate - 0.25
          break
        case '0':
          e.preventDefault()
          video.currentTime = 0
          break
        case '1':
        case '2':
        case '3':
        case '4':
        case '5':
        case '6':
        case '7':
        case '8':
        case '9':
          e.preventDefault()
          video.currentTime = duration * (parseInt(e.key, 10) / 10)
          break
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isPlaying, duration, playbackRate])

  // Auto-hide controls
  useEffect(() => {
    if (isPlaying) {
      setShowControls(true)
      if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current)
      controlsTimeoutRef.current = setTimeout(() => setShowControls(false), 3000)
    }
    return () => { if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current) }
  }, [isPlaying])

  const togglePlay = () => {
    const video = videoRef.current
    if (!video) return
    isPlaying ? video.pause() : video.play()
  }

  const toggleMute = () => {
    const video = videoRef.current
    if (!video) return
    video.muted = !video.muted
    setIsMuted(video.muted)
  }

  const toggleFullscreen = () => {
    const container = videoRef.current?.parentElement
    if (!container) return

    if (!isFullscreen) {
      container.requestFullscreen().catch(() => {})
      setIsFullscreen(true)
    } else {
      document.exitFullscreen().catch(() => {})
      setIsFullscreen(false)
    }
  }

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const video = videoRef.current
    if (!video) return
    const time = parseFloat(e.target.value)
    video.currentTime = time
    setCurrentTime(time)
  }

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const video = videoRef.current
    if (!video) return
    const vol = parseFloat(e.target.value)
    video.volume = vol
    setVolume(vol)
    setIsMuted(vol === 0)
  }

  const handleRateChange = (rate: number) => {
    const video = videoRef.current
    if (!video) return
    video.playbackRate = rate
    setPlaybackRate(rate)
    setShowSettings(false)
  }

  const skipIntro = () => {
    const video = videoRef.current
    if (!video || skipTimes.length === 0) return
    const nextSkip = skipTimes.find(s => s.start > video.currentTime)
    if (nextSkip) video.currentTime = nextSkip.end
  }

  const skipOutro = () => {
    const video = videoRef.current
    if (!video || skipTimes.length === 0) return
    const currentSkip = skipTimes.find(s => video.currentTime >= s.start && video.currentTime <= s.end)
    if (currentSkip) video.currentTime = currentSkip.end
  }

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current)
      if (hlsRef.current) {
        hlsRef.current.destroy()
      }
      if (isFullscreen) {
        document.exitFullscreen().catch(() => {})
      }
    }
  }, [isFullscreen])

  const title = episode ? `${media.title} — S${season?.toString().padStart(2, '0')}E${episode.episodeNumber.toString().padStart(2, '0')}: ${episode.name}` : media.title

  return (
    <div className="fixed inset-0 z-50 bg-black flex flex-col" role="dialog" aria-modal="true" aria-label="Screening Room">
      {/* Header */}
      <header className={cn('flex items-center justify-between p-4 border-b border-border-hairline transition-opacity duration-300', showControls ? 'opacity-100' : 'opacity-0 pointer-events-none')}>
        <div className="flex items-center gap-4">
          <button onClick={onClose} className="btn-icon p-2" aria-label="Exit screening room">
            <X className="w-6 h-6" />
          </button>
          <div>
            <h1 className="font-display text-xl font-bold">{title}</h1>
            <p className="text-sm text-muted-foreground">{media.type === 'anime' ? 'ANIME' : media.type.toUpperCase()}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={skipIntro} disabled={skipTimes.length === 0} className="gap-1">
            <SkipForward className="w-4 h-4" />
            Skip Intro
          </Button>
          <Button variant="ghost" size="sm" onClick={skipOutro} disabled={skipTimes.length === 0} className="gap-1">
            <SkipBack className="w-4 h-4" />
            Skip Outro
          </Button>
          <Button variant="ghost" size="sm" onClick={toggleFullscreen} className="gap-1">
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </Button>
        </div>
      </header>

      {/* Video Area */}
      <div className="flex-1 relative flex items-center justify-center overflow-hidden" onMouseMove={() => setShowControls(true)}>
        <video
          ref={videoRef}
          className="w-full h-full object-contain"
          onTimeUpdate={handleTimeUpdate}
          onLoadedMetadata={handleLoadedMetadata}
          onPlay={handlePlay}
          onPause={handlePause}
          onEnded={handleEnded}
          onClick={togglePlay}
          playsInline
          disablePictureInPicture
          controls={false}
        />

        {/* Loading Overlay */}
        {isPlaying && duration === 0 && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/50">
            <div className="animate-spin rounded-full border-4 border-border-hairline border-t-primary w-12 h-12" />
          </div>
        )}

        {/* Skip Markers on Progress Bar */}
        {skipTimes.length > 0 && duration > 0 && (
          <div className="absolute bottom-16 left-4 right-4 h-1 pointer-events-none">
            {skipTimes.map((skip, i) => (
              <div
                key={i}
                className="absolute h-full w-px bg-yellow-500/80"
                style={{ left: `${(skip.start / duration) * 100}%` }}
                title={`Skip: ${formatDuration(skip.start)} - ${formatDuration(skip.end)}`}
              />
            ))}
          </div>
        )}
      </div>

      {/* Controls */}
      <footer className={cn('p-4 border-t border-border-hairline transition-opacity duration-300', showControls ? 'opacity-100' : 'opacity-0 pointer-events-none')}>
        {/* Progress Bar */}
        <div className="mb-4">
          <input
            type="range"
            min="0"
            max={duration || 100}
            value={currentTime}
            onChange={handleSeek}
            className="w-full h-1.5 appearance-none bg-border-hairline rounded-full cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-primary [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-primary [&::-moz-range-thumb]:border-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-black"
            aria-label="Playback progress"
          />
          <div className="flex justify-between text-xs text-muted-foreground mt-1 font-mono tabular-nums">
            <span>{formatDuration(currentTime)}</span>
            <span>{formatDuration(duration)}</span>
          </div>
        </div>

        {/* Control Buttons */}
        <div className="flex items-center justify-between gap-4">
          {/* Left Controls */}
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={() => { const v = videoRef.current; if (v) v.currentTime = Math.max(0, v.currentTime - 10) }} aria-label="Rewind 10s">
              <SkipBack className="w-5 h-5" />
            </Button>
            <Button variant="ghost" size="sm" onClick={togglePlay} aria-label={isPlaying ? 'Pause' : 'Play'} className="p-3">
              {isPlaying ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6" />}
            </Button>
            <Button variant="ghost" size="sm" onClick={() => { const v = videoRef.current; if (v) v.currentTime = Math.min(duration, v.currentTime + 10) }} aria-label="Forward 10s">
              <SkipForward className="w-5 h-5" />
            </Button>
          </div>

          {/* Center - Time & Title */}
          <div className="flex-1 text-center text-sm text-muted-foreground font-mono">
            {episode ? (
              <span>S{season?.toString().padStart(2, '0')}E{episode.episodeNumber.toString().padStart(2, '0')} • {media.title}</span>
            ) : (
              <span>{media.title}</span>
            )}
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-2">
            {/* Volume */}
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" onClick={toggleMute} aria-label={isMuted || volume === 0 ? 'Unmute' : 'Mute'}>
                {isMuted || volume === 0 ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
              </Button>
              <input
                type="range"
                min="0"
                max="1"
                step="0.1"
                value={isMuted ? 0 : volume}
                onChange={handleVolumeChange}
                className="w-24 h-1.5 appearance-none bg-border-hairline rounded-full cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-primary [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-primary [&::-moz-range-thumb]:border-0"
                aria-label="Volume"
              />
            </div>

            {/* Settings */}
            <div className="relative">
              <Button variant="ghost" size="sm" onClick={() => setShowSettings(!showSettings)} aria-label="Settings" aria-expanded={showSettings}>
                <Settings className="w-5 h-5" />
              </Button>
              {showSettings && (
                <div className="absolute bottom-full right-0 mb-2 p-3 bg-surface-elevated border border-border rounded-sm shadow-sleeve min-w-[180px] animate-scale-in">
                  <div className="space-y-2">
                    <div>
                      <label className="block text-xs text-muted-foreground mb-1">Playback Speed</label>
                      <div className="flex gap-1">
                        {[0.5, 0.75, 1, 1.25, 1.5, 2].map(r => (
                          <button
                            key={r}
                            onClick={() => handleRateChange(r)}
                            className={cn(
                              'flex-1 py-1.5 text-xs rounded transition-colors',
                              playbackRate === r ? 'bg-primary text-on-primary' : 'bg-surface text-foreground hover:bg-surface-hover'
                            )}
                          >
                            {r}x
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs text-muted-foreground mb-1">Quality</label>
                      <div className="flex flex-col gap-1">
                        {['auto', '1080', '720', '480'].map(q => (
                          <button
                            key={q}
                            onClick={() => { setQuality(q as any); setShowSettings(false) }}
                            className={cn(
                              'px-3 py-1.5 text-xs rounded transition-colors text-left',
                              quality === q ? 'bg-primary text-on-primary' : 'text-foreground hover:bg-surface-hover'
                            )}
                          >
                            {q === 'auto' ? 'Auto' : `${q}p`}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <Button variant="ghost" size="sm" onClick={toggleFullscreen} aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}>
              {isFullscreen ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
            </Button>
          </div>
        </div>

        {/* Keyboard Shortcuts Hint */}
        <details className="mt-4">
          <summary className="text-xs text-muted-foreground hover:text-foreground cursor-pointer flex items-center gap-2">
            <Settings className="w-4 h-4" />
            Keyboard Shortcuts
          </summary>
          <div className="mt-3 grid grid-cols-2 md:grid-cols-4 gap-2 text-xs text-muted-foreground">
            <kbd className="px-2 py-1 bg-surface-elevated rounded">Space/K</kbd><span>Play/Pause</span>
            <kbd className="px-2 py-1 bg-surface-elevated rounded">J/L</kbd><span>Rewind/Forward 10s</span>
            <kbd className="px-2 py-1 bg-surface-elevated rounded">M</kbd><span>Mute</span>
            <kbd className="px-2 py-1 bg-surface-elevated rounded">F</kbd><span>Fullscreen</span>
            <kbd className="px-2 py-1 bg-surface-elevated rounded">↑/↓</kbd><span>Volume</span>
            <kbd className="px-2 py-1 bg-surface-elevated rounded">{'>'} / {'.'}</kbd><span>Speed Up</span>
            <kbd className="px-2 py-1 bg-surface-elevated rounded">{'<'} / {','}</kbd><span>Slow Down</span>
            <kbd className="px-2 py-1 bg-surface-elevated rounded">0-9</kbd><span>Seek %</span>
          </div>
        </details>
      </footer>
    </div>
  )
}
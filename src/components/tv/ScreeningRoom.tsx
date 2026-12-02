import { useEffect, useRef, useState, useCallback } from 'react'
import {
  Play, Pause, Volume2, VolumeX, Maximize2, Minimize2,
  SkipBack, SkipForward, X, Settings, Monitor, MousePointer2
} from 'lucide-react'
import type { TVMediaItem, TVEpisode } from '@/types'
import { Button } from '@/components/ui/Button'
import { formatDuration } from '@/lib/utils'
import { cn } from '@/lib/utils'
import { EMBED_SOURCES, getEmbedUrl } from '@/services/tmdb.js'
import { useTVStore } from '@/store'

interface ScreeningRoomProps {
  media: TVMediaItem
  episode?: TVEpisode | null
  season?: number
  skipTimes?: { start: number; end: number }[]
  onClose: () => void
}

const VIDLINK_ORIGIN = 'https://vidlink.pro'

export function ScreeningRoom({ media, episode, season, skipTimes, onClose }: ScreeningRoomProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [volume, setVolume] = useState(1)
  const [isMuted, setIsMuted] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [showControls, setShowControls] = useState(true)
  const [playbackRate, setPlaybackRate] = useState(1)
  const [activeSource, setActiveSource] = useState(0)
  const [showSettings, setShowSettings] = useState(false)
  const [showSourceSelector, setShowSourceSelector] = useState(false)
  const [playerReady, setPlayerReady] = useState(false)
  const controlsTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const { addToHistory } = useTVStore()

  // Build embed URL
  const embedUrl = getEmbedUrl(
    EMBED_SOURCES[activeSource].name,
    media.tmdbId,
    season || 1,
    episode?.episodeNumber || 1
  )

  // PostMessage handler for VidLink sync
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== VIDLINK_ORIGIN) return
      const data = event.data

      // VidLink sends: { type: 'MEDIA_DATA', payload: { tmdbId, season, episode, duration, title, posterPath, backdropPath, mediaType } }
      //              { type: 'PLAYER_EVENT', event: 'play'|'pause'|'seeked'|'ended'|'timeupdate', currentTime, duration }

      if (data.type === 'MEDIA_DATA' && data.payload) {
        const { tmdbId, season: s, episode: e, duration: d, title, posterPath, backdropPath, mediaType } = data.payload
        if (d) setDuration(d)
        // Store duration for progress calculation
        const mediaId = `${mediaType || 'tv'}-${tmdbId}${s ? `-s${s}e${e}` : ''}`
        addToHistory({
          mediaId,
          tmdbId,
          mediaType: mediaType || 'tv',
          title: title || media.title,
          posterPath: posterPath || media.posterPath || '',
          backdropPath: backdropPath || media.backdropPath || '',
          progress: 0,
          duration: d || 0,
          episode: e,
          season: s,
        })
      } else if (data.type === 'PLAYER_EVENT') {
        const { event: playerEvent, currentTime: ct, duration: d, tmdbId, season: s, episode: e, mediaType } = data
        if (!tmdbId) return

        const mediaId = `${mediaType || 'tv'}-${tmdbId}${s ? `-s${s}e${e}` : ''}`

        if (playerEvent === 'play') {
          setIsPlaying(true)
        } else if (playerEvent === 'pause') {
          setIsPlaying(false)
        } else if (playerEvent === 'timeupdate' && typeof ct === 'number') {
          setCurrentTime(ct)
          if (d) setDuration(d)
        } else if (playerEvent === 'seeked' && typeof ct === 'number') {
          setCurrentTime(ct)
        } else if (playerEvent === 'ended') {
          setIsPlaying(false)
          setCurrentTime(0)
          // Mark as completed
          addToHistory({
            mediaId,
            tmdbId,
            mediaType: mediaType || 'tv',
            title: media.title,
            posterPath: media.posterPath || '',
            backdropPath: media.backdropPath || '',
            progress: d || 0,
            duration: d || 0,
            episode: e,
            season: s,
          })
        } else if (playerEvent === 'ready') {
          setPlayerReady(true)
        }
      }
    }

    window.addEventListener('message', handleMessage)
    return () => window.removeEventListener('message', handleMessage)
  }, [media, addToHistory])

  // Send commands to iframe
  const sendCommand = useCallback((command: string, value?: any) => {
    if (iframeRef.current?.contentWindow) {
      iframeRef.current.contentWindow.postMessage({ command, value }, VIDLINK_ORIGIN)
    }
  }, [])

  // Video event handlers via postMessage
  const togglePlay = () => {
    sendCommand(isPlaying ? 'pause' : 'play')
    setIsPlaying(!isPlaying)
  }

  const toggleMute = () => {
    sendCommand('mute', !isMuted)
    setIsMuted(!isMuted)
  }

  const seekTo = (time: number) => {
    sendCommand('seek', time)
    setCurrentTime(time)
  }

  const setVol = (vol: number) => {
    sendCommand('volume', vol)
    setVolume(vol)
    setIsMuted(vol === 0)
  }

  const setRate = (rate: number) => {
    sendCommand('playbackRate', rate)
    setPlaybackRate(rate)
    setShowSettings(false)
  }

  const nextEpisode = () => {
    sendCommand('next')
  }

  const prevEpisode = () => {
    sendCommand('previous')
  }

  const toggleFullscreen = () => {
    const container = iframeRef.current?.parentElement
    if (!container) return

    if (!isFullscreen) {
      container.requestFullscreen().catch(() => {})
      setIsFullscreen(true)
    } else {
      document.exitFullscreen().catch(() => {})
      setIsFullscreen(false)
    }
  }

  const skipIntro = () => {
    if (!skipTimes || skipTimes.length === 0) return
    const nextSkip = skipTimes.find(s => s.start > currentTime)
    if (nextSkip) seekTo(nextSkip.end)
  }

  const skipOutro = () => {
    if (!skipTimes || skipTimes.length === 0) return
    const currentSkip = skipTimes.find(s => currentTime >= s.start && currentTime <= s.end)
    if (currentSkip) seekTo(currentSkip.end)
  }

  const changeSource = (index: number) => {
    setActiveSource(index)
    setShowSourceSelector(false)
  }

  // Auto-hide controls
  useEffect(() => {
    if (isPlaying) {
      setShowControls(true)
      if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current)
      controlsTimeoutRef.current = setTimeout(() => setShowControls(false), 3000)
    }
    return () => { if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current) }
  }, [isPlaying])

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        (e.target instanceof HTMLElement && e.target.isContentEditable)
      ) return

      switch (e.key.toLowerCase()) {
        case ' ':
        case 'k':
          e.preventDefault()
          togglePlay()
          break
        case 'arrowleft':
        case 'j':
          e.preventDefault()
          seekTo(Math.max(0, currentTime - 10))
          break
        case 'arrowright':
        case 'l':
          e.preventDefault()
          seekTo(Math.min(duration, currentTime + 10))
          break
        case 'm':
          e.preventDefault()
          toggleMute()
          break
        case 'f':
          e.preventDefault()
          toggleFullscreen()
          break
        case 'arrowup':
          e.preventDefault()
          setVol(Math.min(1, volume + 0.1))
          break
        case 'arrowdown':
          e.preventDefault()
          setVol(Math.max(0, volume - 0.1))
          break
        case '>':
        case '.':
          e.preventDefault()
          setRate(Math.min(2, playbackRate + 0.25))
          break
        case '<':
        case ',':
          e.preventDefault()
          setRate(Math.max(0.5, playbackRate - 0.25))
          break
        case '0':
          e.preventDefault()
          seekTo(0)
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
          seekTo(duration * (parseInt(e.key, 10) / 10))
          break
        case 'n':
          e.preventDefault()
          nextEpisode()
          break
        case 'p':
          e.preventDefault()
          prevEpisode()
          break
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isPlaying, duration, playbackRate, currentTime, volume, togglePlay, toggleMute, seekTo, toggleFullscreen, setVol, setRate, nextEpisode, prevEpisode])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current)
      if (isFullscreen) {
        document.exitFullscreen().catch(() => {})
      }
    }
  }, [isFullscreen])

  const title = episode ? `${media.title} — S${(season || 1).toString().padStart(2, '0')}E${episode.episodeNumber.toString().padStart(2, '0')}: ${episode.name}` : media.title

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
            <p className="text-sm text-muted-foreground">{media.type === 'tv' ? 'TV Series' : 'Movie'}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={skipIntro} disabled={!skipTimes || skipTimes.length === 0} className="gap-1">
            <SkipForward className="w-4 h-4" />
            Skip Intro
          </Button>
          <Button variant="ghost" size="sm" onClick={skipOutro} disabled={!skipTimes || skipTimes.length === 0} className="gap-1">
            <SkipBack className="w-4 h-4" />
            Skip Outro
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setShowSourceSelector(true)} className="gap-1">
            <Monitor className="w-4 h-4" />
            Source: {EMBED_SOURCES[activeSource].name}
          </Button>
          <Button variant="ghost" size="sm" onClick={toggleFullscreen} className="gap-1">
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </Button>
        </div>
      </header>

      {/* Video Area */}
      <div className="flex-1 relative flex items-center justify-center overflow-hidden" onMouseMove={() => setShowControls(true)}>
        <iframe
          ref={iframeRef}
          src={embedUrl}
          className="w-full h-full"
          frameBorder="0"
          allow="fullscreen; autoplay; encrypted-media; picture-in-picture"
          allowFullScreen
          title="Video Player"
          sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-modals allow-presentation"
        />

        {/* Loading Overlay */}
        {!playerReady && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/50">
            <div className="animate-spin rounded-full border-4 border-border-hairline border-t-primary w-12 h-12" />
            <div className="absolute bottom-10 text-center text-white">
              <p className="text-sm">Loading {EMBED_SOURCES[activeSource].name}...</p>
            </div>
          </div>
        )}

        {/* Skip Markers on Progress Bar */}
        {skipTimes && skipTimes.length > 0 && duration > 0 && (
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
            onChange={(e) => seekTo(parseFloat(e.target.value))}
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
            <Button variant="ghost" size="sm" onClick={prevEpisode} aria-label="Previous episode">
              <SkipBack className="w-5 h-5" />
            </Button>
            <Button variant="ghost" size="sm" onClick={() => seekTo(Math.max(0, currentTime - 10))} aria-label="Rewind 10s">
              <SkipBack className="w-5 h-5" />
            </Button>
            <Button variant="ghost" size="sm" onClick={togglePlay} aria-label={isPlaying ? 'Pause' : 'Play'} className="p-3">
              {isPlaying ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6" />}
            </Button>
            <Button variant="ghost" size="sm" onClick={() => seekTo(Math.min(duration, currentTime + 10))} aria-label="Forward 10s">
              <SkipForward className="w-5 h-5" />
            </Button>
            <Button variant="ghost" size="sm" onClick={nextEpisode} aria-label="Next episode">
              <SkipForward className="w-5 h-5" />
            </Button>
          </div>

          {/* Center - Time & Title */}
          <div className="flex-1 text-center text-sm text-muted-foreground font-mono">
            {episode ? (
              <span>S{(season || 1).toString().padStart(2, '0')}E{episode.episodeNumber.toString().padStart(2, '0')} • {media.title}</span>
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
                onChange={(e) => setVol(parseFloat(e.target.value))}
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
                <div className="absolute bottom-full right-0 mb-2 p-3 bg-surface-elevated border border-border rounded-sm shadow-sleeve min-w-[200px] animate-scale-in">
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs text-muted-foreground mb-1 flex items-center gap-1">
                        <MousePointer2 className="w-3 h-3" />
                        Playback Speed
                      </label>
                      <div className="flex gap-1">
                        {[0.5, 0.75, 1, 1.25, 1.5, 2].map(r => (
                          <button
                            key={r}
                            onClick={() => setRate(r)}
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
                      <label className="block text-xs text-muted-foreground mb-1 flex items-center gap-1">
                        <Monitor className="w-3 h-3" />
                        Server
                      </label>
                      <div className="flex flex-col gap-1">
                        {EMBED_SOURCES.map((source, i) => (
                          <button
                            key={source.name}
                            onClick={() => changeSource(i)}
                            className={cn(
                              'px-3 py-1.5 text-xs rounded transition-colors text-left',
                              activeSource === i ? 'bg-primary text-on-primary' : 'text-foreground hover:bg-surface-hover'
                            )}
                          >
                            {source.name}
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
            <kbd className="px-2 py-1 bg-surface-elevated rounded">N</kbd><span>Next Episode</span>
            <kbd className="px-2 py-1 bg-surface-elevated rounded">P</kbd><span>Previous Episode</span>
          </div>
        </details>
      </footer>

      {/* Source Selector Modal */}
      {showSourceSelector && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80" onClick={() => setShowSourceSelector(false)}>
          <div className="bg-surface border border-border rounded-sm p-6 w-full max-w-md animate-scale-in" onClick={e => e.stopPropagation()}>
            <h2 className="font-display text-xl font-bold mb-4">Select Server</h2>
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {EMBED_SOURCES.map((source, i) => (
                <button
                  key={source.name}
                  onClick={() => changeSource(i)}
                  className={cn(
                    'w-full px-4 py-3 rounded-sm text-left transition-colors',
                    activeSource === i ? 'bg-primary text-on-primary' : 'bg-surface-elevated text-foreground hover:bg-surface-hover'
                  )}
                >
                  <div className="font-medium">{source.name}</div>
                  <div className="text-xs text-muted-foreground">{source.type}</div>
                </button>
              ))}
            </div>
            <button onClick={() => setShowSourceSelector(false)} className="mt-4 btn-secondary w-full">Cancel</button>
          </div>
        </div>
      )}
    </div>
  )
}
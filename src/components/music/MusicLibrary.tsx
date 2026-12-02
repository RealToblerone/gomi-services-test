import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Play, Heart, Plus, Music, Layout, Trash2, Download, Upload, X, Shuffle } from 'lucide-react'
import { MusicTrackRow, CompactTrackRow } from './MusicTrackRow'
import { useMusicStore } from '@/store'
import { formatDuration } from '@/lib/utils'
import { cn } from '@/lib/utils'

export function MusicLibrary() {
  const { subTab } = useParams<{ subTab?: string }>()
  const navigate = useNavigate()
  const { playlists, likedSongs, setCurrentTrack, deletePlaylist, addPlaylist, exportData, importData, clearAllData } = useMusicStore()
  const [activeTab, setActiveTab] = useState(subTab || 'playlists')
  const [showCreatePlaylist, setShowCreatePlaylist] = useState(false)
  const [newPlaylistName, setNewPlaylistName] = useState('')
  const [importJson, setImportJson] = useState('')
  const [showImportExport, setShowImportExport] = useState(false)

  // Find current playlist - if subTab is a playlist ID, use that, otherwise use liked or first playlist
  const currentPlaylist = playlists.find(p => p.id === activeTab) || playlists[0]

  const handleCreatePlaylist = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newPlaylistName.trim()) return
    const id = addPlaylist(newPlaylistName.trim())
    navigate(`/music/library/${id}`)
    setShowCreatePlaylist(false)
    setNewPlaylistName('')
  }

  const handleImport = () => {
    if (!importJson.trim()) return
    if (importData(importJson)) {
      setImportJson('')
      setShowImportExport(false)
    } else {
      alert('Invalid JSON format')
    }
  }

  const handleExport = () => {
    const json = exportData()
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `gomi-music-backup-${new Date().toISOString().split('T')[0]}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handlePlayPlaylist = (playlist: any) => {
    if (playlist.songs.length > 0) {
      setCurrentTrack(playlist.songs[0], playlist.songs, 0)
    }
  }

  const handlePlayLikedSongs = () => {
    if (likedSongs.length > 0) {
      setCurrentTrack(likedSongs[0], likedSongs, 0)
    }
  }

  const handleShufflePlaylist = (playlist: any) => {
    if (playlist.songs.length > 0) {
      const shuffled = [...playlist.songs].sort(() => Math.random() - 0.5)
      setCurrentTrack(shuffled[0], shuffled, 0)
    }
  }

  const renderPlaylistTracks = (playlist: any) => {
    if (playlist.songs.length === 0) {
      return (
        <div className="text-center py-12">
          <Music className="w-12 h-12 mx-auto text-muted-foreground/50 mb-4" />
          <h3 className="font-medium text-foreground mb-2">This playlist is empty</h3>
          <p className="text-muted-foreground mb-4">Drag songs here or use "Add to playlist" from any track.</p>
          <button onClick={() => navigate('/music/search')} className="btn-primary">
            <Plus className="w-4 h-4 mr-2" />
            Find Music
          </button>
        </div>
      )
    }

    return (
      <div className="space-y-1" role="list" aria-label={`${playlist.name} tracks`}>
        {playlist.songs.map((track: any, index: number) => (
          <CompactTrackRow key={track.id} track={track} index={index} />
        ))}
      </div>
    )
  }

  return (
    <div className="section-container">
      {/* Sidebar Navigation */}
      <div className="mb-8">
        <div className="flex items-center gap-4 mb-4">
          <h2 className="font-display text-xl font-bold text-foreground">Your Library</h2>
          <button onClick={() => setShowCreatePlaylist(true)} className="btn-primary gap-2">
            <Plus className="w-4 h-4" />
            Create Playlist
          </button>
          <button onClick={() => setShowImportExport(true)} className="btn-secondary gap-2">
            <Download className="w-4 h-4" />
            Import/Export
          </button>
        </div>

        <nav className="flex flex-wrap gap-2" role="tablist" aria-label="Library sections">
          <button
            role="tab"
            aria-selected={activeTab === 'liked'}
            onClick={() => { setActiveTab('liked'); navigate('/music/library/liked') }}
            className={cn(
              'px-4 py-2 rounded-full text-sm font-medium transition-all',
              activeTab === 'liked' ? 'bg-primary text-on-primary' : 'bg-surface-elevated text-foreground hover:bg-surface-hover'
            )}
          >
            <Heart className="w-4 h-4 mr-2" />
            Liked Songs ({likedSongs.length})
          </button>

          {playlists.filter(p => p.id !== 'liked').map((playlist) => (
            <button
              key={playlist.id}
              role="tab"
              aria-selected={activeTab === playlist.id}
              onClick={() => { setActiveTab(playlist.id); navigate(`/music/library/${playlist.id}`) }}
              className={cn(
                'flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all',
                activeTab === playlist.id ? 'bg-primary text-on-primary' : 'bg-surface-elevated text-foreground hover:bg-surface-hover'
              )}
            >
              <Layout className="w-4 h-4" />
              {playlist.name} ({playlist.trackCount})
            </button>
          ))}
        </nav>
      </div>

      {/* Content */}
      {activeTab === 'liked' ? (
        <section aria-label="Liked Songs">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="font-display text-3xl font-bold">Liked Songs</h1>
              <p className="text-muted-foreground">{likedSongs.length} songs • {formatDuration(likedSongs.reduce((sum, t) => sum + t.durationSec, 0))}</p>
            </div>
            <div className="flex gap-3">
              <button onClick={handlePlayLikedSongs} disabled={likedSongs.length === 0} className="btn-primary gap-2">
                <Play className="w-5 h-5" />
                Play All
              </button>
              <button onClick={() => handleShufflePlaylist({ ...currentPlaylist, tracks: likedSongs })} disabled={likedSongs.length === 0} className="btn-secondary gap-2">
                <Shuffle className="w-5 h-5" />
                Shuffle Play
              </button>
            </div>
          </div>

          {likedSongs.length === 0 ? (
            <div className="text-center py-16">
              <Heart className="w-16 h-16 mx-auto text-muted-foreground/50 mb-4" />
              <h2 className="font-display text-xl font-bold mb-2">No liked songs yet</h2>
              <p className="text-muted-foreground mb-6">Click the heart icon on any track to add it here.</p>
              <button onClick={() => navigate('/music/search')} className="btn-primary">
                <Plus className="w-4 h-4 mr-2" />
                Explore Music
              </button>
            </div>
          ) : (
            <div className="space-y-1" role="list" aria-label="Liked songs">
              {likedSongs.map((track, index) => (
                <MusicTrackRow key={track.id} track={track} index={index} showArtist={true} showAlbum={true} onPlay={handlePlayLikedSongs} />
              ))}
            </div>
          )}
        </section>
      ) : (
        <section aria-label={currentPlaylist?.name}>
          <div className="flex items-start justify-between gap-4 mb-6">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <span className="px-3 py-1 bg-primary/10 text-primary text-sm font-medium rounded-full">
                  PLAYLIST
                </span>
                {currentPlaylist?.id === 'default' && (
                  <span className="px-3 py-1 bg-surface-elevated text-muted-foreground text-sm font-medium rounded-full">
                    Default
                  </span>
                )}
              </div>
              <h1 className="font-display text-3xl font-bold">{currentPlaylist?.name}</h1>
              <p className="text-muted-foreground mt-1">{currentPlaylist?.trackCount} songs • {formatDuration(currentPlaylist?.durationSec || 0)}</p>
              {currentPlaylist?.description && (
                <p className="text-muted-foreground mt-2 max-w-2xl">{currentPlaylist.description}</p>
              )}
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <button onClick={() => handlePlayPlaylist(currentPlaylist!)} disabled={currentPlaylist?.songs.length === 0} className="btn-primary gap-2 px-6 py-3 text-lg">
                <Play className="w-6 h-6" />
                Play
              </button>
              <button onClick={() => handleShufflePlaylist(currentPlaylist!)} disabled={currentPlaylist?.songs.length === 0} className="btn-secondary gap-2 px-4 py-2">
                <Shuffle className="w-5 h-5" />
                Shuffle
              </button>
              {currentPlaylist?.id !== 'liked' && currentPlaylist?.id !== 'default' && (
                <>
                  <button onClick={() => { if (confirm('Delete this playlist?')) deletePlaylist(currentPlaylist!.id) }} className="btn-ghost p-2 text-red-500 hover:bg-red-500/10" aria-label="Delete playlist">
                    <Trash2 className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>
          </div>

          {renderPlaylistTracks(currentPlaylist!)}
        </section>
      )}

      {/* Create Playlist Modal */}
      {showCreatePlaylist && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80" onClick={() => setShowCreatePlaylist(false)}>
          <div className="bg-surface border border-border rounded-sm p-6 w-full max-w-md animate-scale-in" onClick={e => e.stopPropagation()}>
            <h2 className="font-display text-xl font-bold mb-4">Create Playlist</h2>
            <form onSubmit={handleCreatePlaylist}>
              <input
                type="text"
                value={newPlaylistName}
                onChange={(e) => setNewPlaylistName(e.target.value)}
                placeholder="Playlist name"
                className="w-full px-4 py-2 bg-surface-elevated border border-border text-foreground placeholder:text-muted-foreground rounded-sm mb-4 focus:outline-none focus:border-primary"
                autoFocus
                maxLength={100}
              />
              <div className="flex justify-end gap-3">
                <button type="button" onClick={() => setShowCreatePlaylist(false)} className="btn-secondary">Cancel</button>
                <button type="submit" className="btn-primary">Create</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Import/Export Modal */}
      {showImportExport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80" onClick={() => setShowImportExport(false)}>
          <div className="bg-surface border border-border rounded-sm p-6 w-full max-w-2xl animate-scale-in" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-xl font-bold">Import / Export Data</h2>
              <button onClick={() => setShowImportExport(false)} className="btn-icon p-2"><X className="w-5 h-5" /></button>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="card-base p-4">
                <h3 className="font-medium mb-2 flex items-center gap-2"><Download className="w-5 h-5" /> Export</h3>
                <p className="text-sm text-muted-foreground mb-3">Download your playlists, liked songs, and settings as a JSON file.</p>
                <button onClick={handleExport} className="btn-primary w-full">Export Data</button>
              </div>

              <div className="card-base p-4">
                <h3 className="font-medium mb-2 flex items-center gap-2"><Upload className="w-5 h-5" /> Import</h3>
                <p className="text-sm text-muted-foreground mb-3">Paste JSON data from a previous export to restore your library.</p>
                <textarea
                  value={importJson}
                  onChange={(e) => setImportJson(e.target.value)}
                  placeholder='{"playlists":[],"likedSongs":[],"player":{}}'
                  className="w-full px-4 py-2 bg-surface-elevated border border-border text-foreground placeholder:text-muted-foreground rounded-sm mb-3 focus:outline-none focus:border-primary font-mono text-sm min-h-[100px]"
                  rows={4}
                />
                <button onClick={handleImport} className="btn-primary w-full" disabled={!importJson.trim()}>Import Data</button>
              </div>
            </div>

            <div className="mt-4 p-3 bg-red-500/10 border border-red-500/20 rounded-sm">
              <p className="text-sm text-red-400">
                <strong>Danger Zone:</strong> This will permanently delete all your playlists, liked songs, and player settings.
              </p>
              <button onClick={() => { if (confirm('This will delete ALL your music data. Are you sure?')) clearAllData() }} className="mt-2 btn-ghost text-red-500 hover:bg-red-500/10 text-sm">
                Clear All Data
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
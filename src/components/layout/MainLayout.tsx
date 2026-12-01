import { Outlet } from 'react-router-dom'
import { Navbar } from './Navbar'
import { PlayerBar } from './PlayerBar'
import { useAppStore } from '@/store'
import { useEffect } from 'react'

export function MainLayout() {
  const { activeSection } = useAppStore()

  // Update document theme attribute for CSS variable switching
  useEffect(() => {
    document.documentElement.setAttribute('data-section', activeSection)
    document.documentElement.style.setProperty('--bg', activeSection === 'tv' ? '#0d0c0a' : '#000000')
  }, [activeSection])

  const showPlayerBar = activeSection === 'music'

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main
        className="flex-1 pt-16 pb-16 md:pb-20"
        style={{ paddingBottom: showPlayerBar ? '96px' : '4rem' }}
        id="main-content"
      >
        <Outlet />
      </main>
      {showPlayerBar && <PlayerBar />}
    </div>
  )
}
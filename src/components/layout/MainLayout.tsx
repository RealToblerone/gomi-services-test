import { Outlet, useLocation } from 'react-router-dom'
import { Navbar } from './Navbar'
import { PlayerBar } from './PlayerBar'
import { useAppStore } from '@/store'
import { useEffect } from 'react'

export function MainLayout() {
  const { activeSection, setActiveSection } = useAppStore()
  const location = useLocation()

  // Derive section from current route path (hash-based with HashRouter)
  const currentSection = location.hash.startsWith('#/music') || location.pathname.startsWith('/music') ? 'music' : 'tv'

  // Sync store with route (for theme persistence)
  useEffect(() => {
    if (activeSection !== currentSection) {
      setActiveSection(currentSection)
    }
  }, [currentSection, activeSection, setActiveSection])

  // Update document theme attribute for CSS variable switching
  useEffect(() => {
    document.documentElement.setAttribute('data-section', currentSection)
    document.documentElement.style.setProperty('--bg', currentSection === 'tv' ? '#0d0c0a' : '#000000')
  }, [currentSection])

  const showPlayerBar = currentSection === 'music'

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
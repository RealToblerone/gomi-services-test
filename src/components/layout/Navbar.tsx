import { useState, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Tv, Music, Search, Menu, X } from 'lucide-react'
import { useAppStore } from '@/store'
import { cn } from '@/lib/utils'

export function Navbar() {
  const { activeSection, setActiveSection, searchQuery, setSearchQuery, closeSearch } = useAppStore()
  const location = useLocation()
  const [isScrolled, setIsScrolled] = useState(false)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)

  // Derive current section from route (hash-based with HashRouter)
  const currentSection = location.hash.startsWith('#/music') || location.pathname.startsWith('/music') ? 'music' : 'tv'

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 20)
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      closeSearch()
    }
  }

  return (
    <header className={cn(
      'fixed top-0 left-0 right-0 z-40 transition-all duration-300',
      isScrolled ? 'bg-surface/95 backdrop-blur-sm border-b border-border' : 'bg-transparent'
    )}>
      <nav className="section-container" aria-label="Main navigation">
        <div className="flex h-16 items-center justify-between gap-4">
          {/* Logo / Brand */}
          <Link to={`/${activeSection}`} className="flex items-center gap-2 shrink-0" aria-label="Gomi Services Home">
            <div className="w-8 h-8 rounded-sm bg-primary flex items-center justify-center">
              <Tv className="w-5 h-5 text-on-primary" />
            </div>
            <span className="font-display font-bold text-xl text-foreground hidden sm:block">
              Gomi
            </span>
          </Link>

          {/* Section Switcher - Desktop */}
          <div className="hidden md:flex items-center gap-1 bg-surface-elevated rounded-sm p-1 border border-border">
            <Link
              to="/tv/home"
              className={cn(
                'flex items-center gap-2 px-4 py-2 rounded-sm text-sm font-medium transition-all duration-200',
                currentSection === 'tv'
                  ? 'bg-primary text-on-primary shadow-sleeve'
                  : 'text-muted-foreground hover:text-foreground hover:bg-surface-hover'
              )}
              aria-current={currentSection === 'tv' ? 'page' : undefined}
              onClick={() => setActiveSection('tv')}
            >
              <Tv className="w-4 h-4" />
              <span>TV</span>
            </Link>
            <Link
              to="/music/home"
              className={cn(
                'flex items-center gap-2 px-4 py-2 rounded-sm text-sm font-medium transition-all duration-200',
                currentSection === 'music'
                  ? 'bg-primary text-on-primary shadow-sleeve'
                  : 'text-muted-foreground hover:text-foreground hover:bg-surface-hover'
              )}
              aria-current={currentSection === 'music' ? 'page' : undefined}
              onClick={() => setActiveSection('music')}
            >
              <Music className="w-4 h-4" />
              <span>Music</span>
            </Link>
          </div>

          {/* Search - Desktop */}
          <div className="hidden lg:flex-1 max-w-xl mx-8">
            <form onSubmit={handleSearchSubmit} className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" aria-hidden="true" />
              <input
                type="search"
                placeholder={activeSection === 'tv' ? 'Search anime, movies, shows...' : 'Search songs, artists, albums...'}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-surface-elevated border border-border text-foreground placeholder:text-muted-foreground rounded-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-colors"
                aria-label={`Search ${activeSection}`}
                autoComplete="off"
              />
            </form>
          </div>

          {/* Mobile Menu Button */}
          <button
            className="md:hidden p-2 rounded-sm text-foreground hover:bg-surface-hover transition-colors"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            aria-label={isMobileMenuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={isMobileMenuOpen}
          >
            {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile Section Switcher & Search */}
        {isMobileMenuOpen && (
          <div className="md:hidden py-4 border-t border-border animate-slide-up">
            <div className="flex items-center gap-2 mb-4">
              <Link
                to="/tv/home"
                onClick={() => { setActiveSection('tv'); setIsMobileMenuOpen(false) }}
                className={cn(
                  'flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-sm text-sm font-medium transition-all duration-200',
                  currentSection === 'tv'
                    ? 'bg-primary text-on-primary'
                    : 'text-muted-foreground hover:text-foreground hover:bg-surface-hover'
                )}
              >
                <Tv className="w-4 h-4" />
                <span>TV</span>
              </Link>
              <Link
                to="/music/home"
                onClick={() => { setActiveSection('music'); setIsMobileMenuOpen(false) }}
                className={cn(
                  'flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-sm text-sm font-medium transition-all duration-200',
                  currentSection === 'music'
                    ? 'bg-primary text-on-primary'
                    : 'text-muted-foreground hover:text-foreground hover:bg-surface-hover'
                )}
              >
                <Music className="w-4 h-4" />
                <span>Music</span>
              </Link>
            </div>
            <form onSubmit={handleSearchSubmit} className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" aria-hidden="true" />
              <input
                type="search"
                placeholder={activeSection === 'tv' ? 'Search anime, movies, shows...' : 'Search songs, artists, albums...'}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-surface-elevated border border-border text-foreground placeholder:text-muted-foreground rounded-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-colors"
                aria-label={`Search ${activeSection}`}
                autoComplete="off"
              />
            </form>
          </div>
        )}
      </nav>
    </header>
  )
}
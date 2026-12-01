import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { MainLayout } from './components/layout/MainLayout'
import { TVHome } from './components/tv/TVHome'
import { TVBrowse } from './components/tv/TVBrowse'
import { TVDetail } from './components/tv/TVDetail'
import { MusicHome } from './components/music/MusicHome'
import { MusicSearch } from './components/music/MusicSearch'
import { MusicLibrary } from './components/music/MusicLibrary'

function App() {
  return (
    <BrowserRouter basename="/gomi-services-test">
      <Routes>
        {/* TV Section */}
        <Route path="/tv" element={<MainLayout />}>
          <Route index element={<Navigate to="/tv/home" replace />} />
          <Route path="home" element={<TVHome />} />
          <Route path="browse" element={<TVBrowse />} />
          <Route path=":type/:id" element={<TVDetail />} />
        </Route>

        {/* Music Section */}
        <Route path="/music" element={<MainLayout />}>
          <Route index element={<Navigate to="/music/home" replace />} />
          <Route path="home" element={<MusicHome />} />
          <Route path="search" element={<MusicSearch />} />
          <Route path="library/:subTab?" element={<MusicLibrary />} />
          <Route path="explore" element={<MusicSearch />} />
        </Route>

        {/* Root redirect to TV home */}
        <Route path="/" element={<Navigate to="/tv/home" replace />} />
        <Route path="*" element={<Navigate to="/tv/home" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
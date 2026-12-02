# Gomi Services Deployment Guide

## Architecture Overview

This is a unified static web app with two sections:
- **TV (Screening Room)**: Uses TMDB API + VidLink embeds for streaming
- **Music (Pawtify)**: Uses Pawtify Backend (Node.js + ytmusic-api) for YouTube Music search/streaming

### Deployment Targets
- **Frontend**: GitHub Pages (static)
- **Backend**: Render (free tier Node.js service)

---

## Frontend Deployment (GitHub Pages)

The frontend is already configured for GitHub Pages deployment via GitHub Actions.

### Automatic Deployment
1. Push to `main` branch
2. GitHub Actions workflow `.github/workflows/deploy-pages.yml` will:
   - Install dependencies
   - Build the project
   - Deploy to GitHub Pages

### Required Environment Variables (GitHub Pages)
Set these in GitHub repository settings → Settings → Secrets and variables → Actions → Repository secrets:

| Variable | Description |
|----------|-------------|
| `VITE_TMDB_API_KEY` | Your TMDB API key from https://www.themoviedb.org/settings/api |
| `VITE_MUSIC_API_URL` | Your Render backend URL (e.g., `https://gomi-music-backend.onrender.com`) |

### Manual Build & Deploy
```bash
npm run build
# Output in ./dist folder
```

---

## Backend Deployment (Render)

The backend is in the `/backend` folder and uses Pawtify's ytmusic-api for YouTube Music search.

### Quick Deploy to Render (Free Tier)

1. **Create a new Web Service on Render:**
   - Go to https://dashboard.render.com
   - Click "New +" → "Web Service"
   - Connect your GitHub repository
   - Select the `backend` folder as root directory

2. **Configure the service:**
   ```
   Name: gomi-music-backend
   Environment: Node
   Region: Choose closest to you
   Branch: main
   Root Directory: backend
   Build Command: npm install
   Start Command: npm start
   ```

3. **Add Environment Variables:**
   - No additional env vars needed (ytmusic-api works without auth)

4. **Deploy:**
   - Click "Create Web Service"
   - Wait for build to complete
   - Note the URL (e.g., `https://gomi-music-backend.onrender.com`)

### Using render.yaml (Alternative)

The backend includes a `render.yaml` for Infrastructure as Code:

```bash
# Install Render CLI
npm install -g @render/cli

# Deploy
cd backend
render deploy
```

### Health Check
- Endpoint: `/health`
- Returns: `{ status: 'ok', uptime: number, timestamp: number }`

---

## Local Development

### Start Backend
```bash
cd backend
npm install
npm run dev  # Runs on http://localhost:3000
```

### Start Frontend
```bash
cd ..
npm install
npm run dev  # Runs on http://localhost:5173/gomi-services-test/
```

### Environment Files
- Frontend: `.env` (create from `.env.example`)
- Backend: No .env needed

---

## API Endpoints (Backend)

| Endpoint | Method | Query Params | Description |
|----------|--------|--------------|-------------|
| `/health` | GET | - | Health check |
| `/api/search` | GET | `q` (query), `type` (songs\|artists\|albums\|playlists\|all\|song_details\|recommendations\|playlist_details) | Search YouTube Music |

### Search Types
- `all` - Comprehensive search (songs, artists, albums, playlists)
- `songs` - Search tracks only
- `artists` - Search artists only
- `albums` - Search albums only
- `playlists` - Search playlists only
- `song_details` - Get single song by video ID
- `recommendations` - Get recommendations for a video ID
- `playlist_details` - Get playlist/album tracks by ID

---

## Troubleshooting

### Images Not Loading
- TMDB images use `images.weserv.nl` CORS proxy
- Check network tab for failed image requests
- Fallback SVGs are generated for missing images

### Navigation Issues
- Uses HashRouter for GitHub Pages SPA routing
- `404.html` redirect handles page refreshes
- Check browser console for router errors

### Music Search Not Working
1. Verify backend is deployed and accessible
2. Check `VITE_MUSIC_API_URL` in GitHub secrets
3. Check browser network tab for `/api/search` requests
4. Backend logs on Render dashboard

### VidLink Streaming Issues
- VidLink embeds may be blocked in some regions
- Server switcher in Screening Room (Settings → Server)
- Multiple embed sources available: VidLink, VidSrc, MultiEmbed

---

## Project Structure

```
gomi-testing/
├── backend/                 # Pawtify Backend (Node.js + ytmusic-api)
│   ├── server.js           # Express server
│   ├── api/search.js       # Search handler
│   ├── package.json
│   └── render.yaml         # Render deployment config
├── src/
│   ├── components/
│   │   ├── tv/             # TV components (ScreeningRoom, TVHome, etc.)
│   │   ├── music/          # Music components (MusicSearch, PlayerBar, etc.)
│   │   └── layout/         # Shared layout (Navbar, PlayerBar)
│   ├── services/
│   │   ├── tmdb.js         # TMDB API client
│   │   ├── music.js        # Music service (uses Pawtify backend)
│   │   └── idb.js          # IndexedDB wrapper
│   ├── store/              # Zustand stores
│   └── types/              # TypeScript types
├── .github/workflows/      # GitHub Actions
└── public/                 # Static assets (404.html for SPA)
```

---

## Credits

- **Pawtify**: https://github.com/pawjects/Pawtify (Music backend logic)
- **Tflix**: https://github.com/TomasTNunes/tflix (VidLink streaming patterns)
- **TMDB**: https://www.themoviedb.org/ (TV metadata)
- **ytmusic-api**: https://github.com/sigma67/ytmusic-api (YouTube Music API)
// TMDB API Service - Self-contained, client-side only
// No external CDNs, all fetch calls to api.themoviedb.org directly
// Add your TMDB API key to .env as VITE_TMDB_API_KEY

const TMDB_BASE = 'https://api.themoviedb.org/3';
const IMAGE_BASE = 'https://image.tmdb.org/t/p';

// CORS proxy for TMDB images (using images.weserv.nl for firewall resilience)
const CORS_IMAGE_PROXY = 'https://images.weserv.nl/?url=';

let apiKeyCache = null;
let genresCache = { movie: null, tv: null };

function getApiKey() {
  if (apiKeyCache) return apiKeyCache;
  // Try import.meta.env first (Vite), then fallback to window.__TMDB_API_KEY
  apiKeyCache = import.meta.env?.VITE_TMDB_API_KEY || window.__TMDB_API_KEY || '';
  return apiKeyCache;
}

function buildUrl(endpoint, params = {}) {
  const key = getApiKey();
  if (!key) throw new Error('TMDB API key not configured. Set VITE_TMDB_API_KEY in .env');

  const url = new URL(`${TMDB_BASE}${endpoint}`);
  url.searchParams.set('api_key', key);
  url.searchParams.set('language', 'en-US');
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null) url.searchParams.set(k, String(v));
  });
  return url;
}

// Generic fetch with timeout and sessionStorage caching
async function fetchWithCache(url, cacheKey, ttlMs = 5 * 60 * 1000, signal) {
  // Check sessionStorage cache first
  const cached = sessionStorage.getItem(cacheKey);
  if (cached) {
    try {
      const { data, timestamp } = JSON.parse(cached);
      if (Date.now() - timestamp < ttlMs) return data;
    } catch { /* ignore parse errors */ }
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 10000);

  // Combine signals if provided
  let finalSignal = controller.signal;
  if (signal) {
    const combined = new AbortController();
    signal.addEventListener('abort', () => combined.abort());
    controller.signal.addEventListener('abort', () => combined.abort());
    finalSignal = combined.signal;
  }

  try {
    const response = await fetch(url, { signal: finalSignal });
    clearTimeout(timeoutId);

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.status_message || `HTTP ${response.status}`);
    }

    const data = await response.json();
    sessionStorage.setItem(cacheKey, JSON.stringify({ data, timestamp: Date.now() }));
    return data;
  } catch (e) {
    clearTimeout(timeoutId);
    // If network error, try stale cache
    if (cached) {
      try {
        return JSON.parse(cached).data;
      } catch { /* fall through */ }
    }
    throw e;
  }
}

// ============================================================
// Genres (static mapping, no API call needed)
// ============================================================

export const GENRES = {
  movie: [
    { id: 28, name: 'Action' }, { id: 12, name: 'Adventure' }, { id: 16, name: 'Animation' },
    { id: 35, name: 'Comedy' }, { id: 80, name: 'Crime' }, { id: 99, name: 'Documentary' },
    { id: 18, name: 'Drama' }, { id: 10751, name: 'Family' }, { id: 14, name: 'Fantasy' },
    { id: 36, name: 'History' }, { id: 27, name: 'Horror' }, { id: 10402, name: 'Music' },
    { id: 9648, name: 'Mystery' }, { id: 10749, name: 'Romance' }, { id: 878, name: 'Science Fiction' },
    { id: 10770, name: 'TV Movie' }, { id: 53, name: 'Thriller' }, { id: 10752, name: 'War' },
    { id: 37, name: 'Western' }
  ],
  tv: [
    { id: 10759, name: 'Action & Adventure' }, { id: 16, name: 'Animation' }, { id: 35, name: 'Comedy' },
    { id: 80, name: 'Crime' }, { id: 99, name: 'Documentary' }, { id: 18, name: 'Drama' },
    { id: 10751, name: 'Family' }, { id: 10762, name: 'Kids' }, { id: 9648, name: 'Mystery' },
    { id: 10764, name: 'Reality' }, { id: 10765, name: 'Sci-Fi & Fantasy' }, { id: 10766, name: 'Soap' },
    { id: 37, name: 'Talk' }, { id: 10767, name: 'War & Politics' }, { id: 10768, name: 'Western' }
  ]
};

export const SPECIAL_CATEGORIES = {
  movie: [
    { id: -1, name: 'Anime Movies' },
    { id: -2, name: 'Thai Movies' },
    { id: -3, name: 'Korean Movies' },
    { id: -4, name: 'Chinese Movies' },
  ],
  tv: [
    { id: -1, name: 'Anime' },
    { id: -2, name: 'K-Drama' },
    { id: -3, name: 'C-Drama' },
    { id: -4, name: 'Donghua' },
    { id: -5, name: 'Thai Drama' },
  ],
};

export const SPECIAL_PARAMS = {
  '-1_movie': { with_genres: '16', with_keywords: '210024' },
  '-1_tv':    { with_genres: '16', with_keywords: '210024' },
  '-2_movie': { with_origin_country: 'TH' },
  '-3_movie': { with_origin_country: 'KR', with_original_language: 'ko' },
  '-4_movie': { with_origin_country: 'CN', with_original_language: 'zh' },
  '-2_tv':    { with_origin_country: 'KR', with_genres: '18' },
  '-3_tv':    { with_origin_country: 'CN', without_genres: '16' },
  '-4_tv':    { with_genres: '16', with_original_language: 'zh' },
  '-5_tv':    { with_origin_country: 'TH', with_genres: '18' },
};

// ============================================================
// Image URL helpers with CORS proxy fallback
// ============================================================

export function getImageUrl(path, size = 'w342', useProxy = true) {
  if (!path) return '';
  const cleanPath = path.startsWith('/') ? path.slice(1) : path;
  const directUrl = `${IMAGE_BASE}/${size}/${cleanPath}`;
  if (!useProxy) return directUrl;
  // Use images.weserv.nl as CORS proxy: https://images.weserv.nl/?url=image.tmdb.org/t/p/w342/abc.jpg
  return `${CORS_IMAGE_PROXY}${directUrl.replace(/^https?:\/\//, '')}&output=webp`;
}

export function getBackdropUrl(path, size = 'w1280', useProxy = true) {
  if (!path) return '';
  const cleanPath = path.startsWith('/') ? path.slice(1) : path;
  const directUrl = `${IMAGE_BASE}/${size}/${cleanPath}`;
  if (!useProxy) return directUrl;
  return `${CORS_IMAGE_PROXY}${directUrl.replace(/^https?:\/\//, '')}&output=webp`;
}

export function getPosterUrl(path, size = 'w342', useProxy = true) {
  return getImageUrl(path, size, useProxy);
}

export function getProfileUrl(path, size = 'w185', useProxy = true) {
  return getImageUrl(path, size, useProxy);
}

// Local SVG placeholder for broken images
export function getPlaceholderSvg(title = 'No Image', width = 300, height = 450) {
  const text = encodeURIComponent(title.slice(0, 30));
  return `data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='${width}' height='${height}' viewBox='0 0 ${width} ${height}'><rect width='100%' height='100%' fill='%231a1a1a'/><text x='50%' y='50%' dominant-baseline='middle' text-anchor='middle' font-family='system-ui' font-size='14' fill='%23666'>${text}</text></svg>`;
}

// ============================================================
// Core API Functions
// ============================================================

export async function fetchTrending(type = 'all', timeWindow = 'week', page = 1, signal) {
  const cacheKey = `tmdb_trending_${type}_${timeWindow}_${page}`;
  const url = buildUrl(`/trending/${type}/${timeWindow}`, { page });
  return fetchWithCache(url, cacheKey, 10 * 60 * 1000, signal);
}

export async function fetchDiscover(type, options = {}, page = 1, signal) {
  const { genreId, sortBy = 'popularity.desc', ...overrideParams } = options;
  const cacheKey = `tmdb_discover_${type}_${genreId}_${sortBy}_${page}_${JSON.stringify(overrideParams)}`;

  const isSpecialCategory = genreId != null && genreId < 0;
  const isDonghuaCategory = type === 'tv' && genreId === -4;
  const isPopularitySort = sortBy === 'popularity.desc';
  const isMoviePopularitySort = type === 'movie' && isPopularitySort;
  const isMovieNewestSort = type === 'movie' && sortBy === 'primary_release_date.desc';
  const isTvNewestSort = type === 'tv' && sortBy === 'first_air_date.desc';
  const isTvTopRatedSort = type === 'tv' && sortBy.startsWith('vote_average');
  const today = new Date().toISOString().slice(0, 10);

  const specialTopRatedMinVotes = isDonghuaCategory
    ? (page <= 3 ? 12 : page <= 10 ? 6 : 2)
    : (page <= 3 ? 35 : page <= 10 ? 20 : 8);
  const tvPopularMinVotes = isSpecialCategory
    ? (isDonghuaCategory ? (page <= 3 ? 8 : 2) : (page <= 3 ? 20 : 8))
    : (page <= 3 ? 80 : page <= 10 ? 40 : 20);
  const moviePopularMinVotes = isSpecialCategory
    ? (page <= 3 ? 25 : 10)
    : (page <= 3 ? 120 : page <= 10 ? 60 : 25);

  const params = { page, sort_by: sortBy, include_adult: false };

  if (sortBy.startsWith('vote_average')) {
    params['vote_count.gte'] = isSpecialCategory ? String(specialTopRatedMinVotes) : '300';
  } else if (!isPopularitySort && !isSpecialCategory) {
    params['vote_count.gte'] = '50';
  }

  if (isTvTopRatedSort && !isDonghuaCategory) {
    params['include_null_first_air_dates'] = false;
    params['first_air_date.lte'] = today;
  }
  if (isTvNewestSort) {
    params['include_null_first_air_dates'] = false;
    params['first_air_date.lte'] = today;
    params['vote_count.gte'] = '50';
  }
  if (isMovieNewestSort) {
    params['primary_release_date.lte'] = today;
    params['vote_count.gte'] = '50';
  }
  if (isTvPopularitySort) {
    if (!isDonghuaCategory) {
      params['include_null_first_air_dates'] = false;
      params['first_air_date.lte'] = today;
    }
    params['vote_count.gte'] = String(tvPopularMinVotes);
  }
  if (isMoviePopularitySort) {
    params['primary_release_date.lte'] = today;
    params['vote_count.gte'] = String(moviePopularMinVotes);
  }

  if (overrideParams) {
    Object.assign(params, overrideParams);
  } else if (genreId) {
    params.with_genres = genreId;
  }

  const url = buildUrl(`/discover/${type}`, params);
  return fetchWithCache(url, cacheKey, 10 * 60 * 1000, signal);
}

export async function fetchMovieDetails(movieId, signal) {
  const cacheKey = `tmdb_movie_${movieId}`;
  const url = buildUrl(`/movie/${movieId}`, {
    append_to_response: 'credits,recommendations,videos'
  });
  return fetchWithCache(url, cacheKey, 60 * 60 * 1000, signal);
}

export async function fetchSeriesDetails(tvId, signal) {
  const cacheKey = `tmdb_tv_${tvId}`;
  const url = buildUrl(`/tv/${tvId}`, {
    append_to_response: 'credits,recommendations,videos,season/1'
  });
  return fetchWithCache(url, cacheKey, 60 * 60 * 1000, signal);
}

export async function fetchSeasonDetails(tvId, seasonNumber, signal) {
  const cacheKey = `tmdb_tv_${tvId}_season_${seasonNumber}`;
  const url = buildUrl(`/tv/${tvId}/season/${seasonNumber}`);
  return fetchWithCache(url, cacheKey, 60 * 60 * 1000, signal);
}

export async function fetchAllEpisodes(tvId, signal) {
  try {
    const details = await fetchSeriesDetails(tvId, signal);
    const seasons = details.seasons || [];
    const seasonPromises = seasons
      .filter(s => s.season_number > 0)
      .map(s => fetchSeasonDetails(tvId, s.season_number, signal));
    const results = await Promise.allSettled(seasonPromises);
    return results
      .filter(r => r.status === 'fulfilled')
      .map(r => r.value);
  } catch (e) {
    throw new Error(`All episodes fetch failed: ${e.message}`);
  }
}

export async function fetchSearch(query, type = 'multi', page = 1, signal) {
  if (!query.trim()) return { results: [], total_pages: 0, total_results: 0 };
  const cacheKey = `tmdb_search_${type}_${query}_${page}`;
  const url = buildUrl('/search/multi', { query, page, include_adult: false });
  return fetchWithCache(url, cacheKey, 5 * 60 * 1000, signal);
}

export async function fetchRecommendations(type, id, signal) {
  const cacheKey = `tmdb_rec_${type}_${id}`;
  const url = buildUrl(`/${type}/${id}/recommendations`);
  return fetchWithCache(url, cacheKey, 60 * 60 * 1000, signal);
}

export async function fetchPersonDetails(personId, signal) {
  const cacheKey = `tmdb_person_${personId}`;
  const url = buildUrl(`/person/${personId}`, { append_to_response: 'combined_credits' });
  return fetchWithCache(url, cacheKey, 60 * 60 * 1000, signal);
}

// ============================================================
// VidLink Embed URLs
// ============================================================

export const EMBED_SOURCES = [
  {
    name: 'VidLink (Primary)',
    url: (id, s, e) => `https://vidlink.pro/tv/${id}/${s}/${e}?primaryColor=1db954&secondaryColor=121212&iconColor=ffffff&nextbutton=true&autoplay=false&poster=true&title=true`,
    type: 'vidlink'
  },
  {
    name: 'VidLink JWPlayer',
    url: (id, s, e) => `https://vidlink.pro/tv/${id}/${s}/${e}?primaryColor=1db954&secondaryColor=121212&iconColor=ffffff&nextbutton=true&autoplay=false&poster=true&title=true&player=jw`,
    type: 'vidlink-jw'
  },
  {
    name: 'VidSrc',
    url: (id, s, e) => `https://vidsrc.xyz/embed/tv/${id}/${s}/${e}`,
    type: 'vidsrc'
  },
  {
    name: 'VidSrc (Alt)',
    url: (id, s, e) => `https://vidsrc-embed.ru/embed/tv/${id}/${s}/${e}`,
    type: 'vidsrc-alt'
  },
  {
    name: 'MultiEmbed',
    url: (id, s, e) => `https://multiembed.mov/?video_id=${id}&tmdb=1&s=${s}&e=${e}`,
    type: 'multiembed'
  },
];

export function getEmbedUrl(sourceName, tmdbId, season, episode) {
  const source = EMBED_SOURCES.find(s => s.name === sourceName) || EMBED_SOURCES[0];
  return source.url(tmdbId, season, episode);
}

// ============================================================
// Data normalization
// ============================================================

export function normalizeMediaItem(item, type) {
  const isTV = type === 'tv' || item.media_type === 'tv';
  const title = isTV ? (item.name || item.title) : (item.title || item.name);
  const date = isTV ? item.first_air_date : item.release_date;
  const year = date ? date.slice(0, 4) : '';

  return {
    id: item.id,
    tmdbId: item.id,
    type: isTV ? 'tv' : 'movie',
    title,
    originalTitle: item.original_title || item.original_name,
    overview: item.overview || 'No description available.',
    posterPath: item.poster_path,
    backdropPath: item.backdrop_path,
    releaseDate: date,
    firstAirDate: date,
    voteAverage: item.vote_average || 0,
    voteCount: item.vote_count || 0,
    genreIds: item.genre_ids || [],
    genres: (item.genres || []).map(g => g.name),
    runtime: item.runtime || (item.episode_run_time?.[0] || 0),
    episodeCount: item.number_of_episodes || 0,
    seasonCount: item.number_of_seasons || 0,
    status: item.status,
    originCountry: item.origin_country || [],
    originalLanguage: item.original_language,
    externalIds: item.external_ids || {},
    mediaType: item.media_type,
  };
}

export function normalizeEpisode(ep, seasonNum) {
  return {
    id: ep.id,
    episodeNumber: ep.episode_number,
    seasonNumber: seasonNum,
    name: ep.name || `Episode ${ep.episode_number}`,
    overview: ep.overview || '',
    airDate: ep.air_date,
    stillPath: ep.still_path,
    voteAverage: ep.vote_average || 0,
    voteCount: ep.vote_count || 0,
    runtime: ep.runtime || 0,
  };
}

export function formatDuration(minutes) {
  if (!minutes || minutes < 0) return '--';
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`;
}

export function formatNumber(num) {
  if (!num) return '0';
  if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
  if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
  return String(num);
}
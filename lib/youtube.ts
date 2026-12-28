/**
 * YouTube utility helpers for extracting video IDs and generating embed/thumbnail URLs.
 */

export function extractYouTubeId(urlOrId: string): string | null {
  if (!urlOrId || typeof urlOrId !== 'string') return null

  const trimmed = urlOrId.trim()

  // If already an 11-character alphanumeric ID
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return trimmed
  }

  // youtu.be/<id>
  const shortMatch = trimmed.match(/youtu\.be\/([a-zA-Z0-9_-]{11})/i)
  if (shortMatch && shortMatch[1]) return shortMatch[1]

  // youtube.com/watch?v=<id>
  const watchMatch = trimmed.match(/[?&]v=([a-zA-Z0-9_-]{11})/i)
  if (watchMatch && watchMatch[1]) return watchMatch[1]

  // youtube.com/embed/<id>
  const embedMatch = trimmed.match(/youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/i)
  if (embedMatch && embedMatch[1]) return embedMatch[1]

  // youtube.com/shorts/<id>
  const shortsMatch = trimmed.match(/youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/i)
  if (shortsMatch && shortsMatch[1]) return shortsMatch[1]

  return null
}

export function getYouTubeThumbnail(
  videoId: string,
  quality: 'maxres' | 'sd' | 'hq' | 'mq' = 'maxres'
): string {
  const id = extractYouTubeId(videoId) || videoId
  if (quality === 'maxres') {
    return `https://img.youtube.com/vi/${id}/maxresdefault.jpg`
  }
  if (quality === 'sd') {
    return `https://img.youtube.com/vi/${id}/sddefault.jpg`
  }
  if (quality === 'mq') {
    return `https://img.youtube.com/vi/${id}/mqdefault.jpg`
  }
  return `https://img.youtube.com/vi/${id}/hqdefault.jpg`
}

/**
 * Upgrades low-resolution YouTube thumbnail URLs (hqdefault/mqdefault/default)
 * to HD maxresdefault.jpg when a YouTube video ID is present.
 */
export function upgradeYouTubeThumbnail(thumbnail?: string | null, videoUrl?: string | null): string {
  const trimmed = (thumbnail || '').trim()
  const ytIdFromThumb = trimmed.match(/img\.youtube\.com\/vi\/([a-zA-Z0-9_-]{11})\/(?:hqdefault|mqdefault|sddefault|default)\.jpg/i)?.[1]
  const ytId = ytIdFromThumb || (videoUrl ? extractYouTubeId(videoUrl) : null)

  if (ytId && (!trimmed || ytIdFromThumb)) {
    return `https://img.youtube.com/vi/${ytId}/maxresdefault.jpg`
  }

  return trimmed
}

/**
 * Handles YouTube thumbnail fallback when maxresdefault.jpg is unavailable
 * (YouTube returns either 404 or a 120x90 grey placeholder).
 */
export function handleYouTubeThumbnailFallback(img: HTMLImageElement) {
  const src = img.currentSrc || img.src || ''
  if (src.includes('/maxresdefault.jpg')) {
    img.src = src.replace('/maxresdefault.jpg', '/sddefault.jpg')
  } else if (src.includes('/sddefault.jpg')) {
    img.src = src.replace('/sddefault.jpg', '/hqdefault.jpg')
  }
}

export function getYouTubeEmbedUrl(videoId: string, autoplay = true): string {
  const id = extractYouTubeId(videoId) || videoId
  const params = new URLSearchParams({
    autoplay: autoplay ? '1' : '0',
    rel: '0',
    modestbranding: '1',
    playsinline: '1',
  })
  return `https://www.youtube-nocookie.com/embed/${id}?${params.toString()}`
}

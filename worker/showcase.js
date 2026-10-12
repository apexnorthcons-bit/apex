// GET /api/showcase — published "Recent work" entries for the landing page.
// Reads Firestore over REST as an anonymous client (rules allow published
// docs only) and caches the trimmed result at the edge.

const CACHE_SECONDS = 300
const MAX_ITEMS = 12

const str = (f) => f?.stringValue ?? ''

const toItem = (doc) => {
  const f = doc.fields || {}
  const photos = (f.photos?.arrayValue?.values || [])
    .map((v) => str(v.mapValue?.fields?.url))
    .filter((u) => u.startsWith('https://firebasestorage.googleapis.com/'))
  return {
    title: str(f.title),
    area: str(f.area),
    category: str(f.category),
    summary: str(f.summary),
    photos,
    updatedAt: f.updatedAt?.timestampValue ?? '',
  }
}

const fetchShowcase = async (projectId) => {
  const res = await fetch(
    `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents:runQuery`,
    {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: 'showcase' }],
          where: { fieldFilter: { field: { fieldPath: 'published' }, op: 'EQUAL', value: { booleanValue: true } } },
        },
      }),
    },
  )
  if (!res.ok) throw new Error(`Firestore ${res.status}`)
  const rows = await res.json()
  return rows
    .filter((r) => r.document)
    .map((r) => toItem(r.document))
    .filter((item) => item.title && item.photos.length > 0)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, MAX_ITEMS)
}

export const handleShowcase = async (request, env, ctx) => {
  const cache = caches.default
  const cacheKey = new Request(new URL('/api/showcase', request.url))
  const hit = await cache.match(cacheKey)
  if (hit) return hit

  let items
  try {
    items = await fetchShowcase(env.FIREBASE_PROJECT_ID)
  } catch {
    // Section stays hidden on the page; don't cache the failure.
    return Response.json({ items: [] }, { status: 502, headers: { 'cache-control': 'no-store' } })
  }

  const res = Response.json({ items }, {
    headers: { 'cache-control': `public, max-age=${CACHE_SECONDS}` },
  })
  ctx.waitUntil(cache.put(cacheKey, res.clone()))
  return res
}

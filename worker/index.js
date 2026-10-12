// Routes by hostname in front of the static assets in dist/.
//   homefixtoronto.ca        → 301 to www
//   www.homefixtoronto.ca    → public landing page (+ privacy/terms, static files,
//                              /api/showcase for the "Recent work" section)
//   anything else (app.*, *.workers.dev, previews) → the React SPA, unchanged

import { handleShowcase } from './showcase.js'

const APEX_HOST = 'homefixtoronto.ca'
const MARKETING_HOST = 'www.homefixtoronto.ca'
const APP_ORIGIN = 'https://app.homefixtoronto.ca'

// Pages the marketing host serves itself. Assets resolve "/x.html" → "/x".
const MARKETING_PAGES = {
  '/': '/landingPage',
  '/index.html': '/landingPage',
  '/privacy': '/privacy',
  '/privacy.html': '/privacy',
  '/terms': '/terms',
  '/terms.html': '/terms',
}

// Any path with a file extension (images, css, js, favicon) is a static file.
const STATIC_FILE = /\.[a-z0-9]+$/i

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url)

    if (url.hostname === APEX_HOST) {
      url.hostname = MARKETING_HOST
      return Response.redirect(url.toString(), 301)
    }

    if (url.hostname !== MARKETING_HOST) {
      return env.ASSETS.fetch(request)
    }

    if (url.pathname === '/api/showcase') {
      return handleShowcase(request, env, ctx)
    }

    const page = MARKETING_PAGES[url.pathname]
    if (page) {
      return env.ASSETS.fetch(new Request(new URL(page, url), request))
    }
    if (STATIC_FILE.test(url.pathname)) {
      return env.ASSETS.fetch(request)
    }

    // App routes hit on www (e.g. an old /p/:token share link) → send to the app.
    return Response.redirect(`${APP_ORIGIN}${url.pathname}${url.search}`, 302)
  },
}

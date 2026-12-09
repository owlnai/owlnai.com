// https://nuxt.com/docs/api/configuration/nuxt-config
import { fileURLToPath } from 'node:url'
import { env } from 'vite-hub/env'

// Geist upright and italic, latin and latin-ext. The npm provider reads only a package's index.css, which for
// @fontsource-variable/geist has no italics, so these faces point at the package's files directly.
const LATIN = 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD'
const LATIN_EXT = 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF'
const geistFaces = (['normal', 'italic'] as const).flatMap((style) =>
  ([['latin', LATIN], ['latin-ext', LATIN_EXT]] as const).map(([subset, unicodeRange]) => ({
    name: 'Geist Variable',
    src: {
      url: new URL(`./node_modules/@fontsource-variable/geist/files/geist-${subset}-wght-${style}.woff2`, import.meta.url).href,
      format: 'woff2',
    },
    weight: [100, 900] as [number, number],
    style,
    unicodeRange,
    global: true,
    // Nearly all text is upright Latin Geist, so that one file is fetched alongside the CSS instead of after
    // the first layout. The longer the fallback font stays on screen, the more text reflows when Geist arrives.
    preload: style === 'normal' && subset === 'latin',
  })),
)

export default defineNuxtConfig({
  compatibilityDate: '2024-11-01',
  css: ['~/assets/css/main.css'],
  // Self-hosted from the installed @fontsource packages (no network needed) and served from /_fonts/.
  // Importing the @fontsource CSS directly let the Nuxt 5 nightly build point each @font-face at another font's file.
  fonts: {
    defaults: { subsets: ['latin', 'latin-ext'] },
    families: [
      ...geistFaces,
      { name: 'Geist Mono Variable', provider: 'npm', weights: ['100 900'], styles: ['normal'], global: true },
      // The contact ticket on the About page
      { name: 'Bebas Neue', provider: 'npm', weights: [400], styles: ['normal'] },
      { name: 'Space Mono', provider: 'npm', weights: [400, 700], styles: ['normal'] },
    ],
  },
  // Resized copies of the photos in public/ are written while the pages prerender (ipxStatic), so the Worker
  // serves them as static files. Options stay at one per image (a width or a size): several would put `&` in
  // the URL, which Workers static assets answer with a redirect.
  image: { provider: 'ipxStatic' },
  site: {
    url: 'https://owlnai.com',
    name: 'Unai Mengual',
    description: 'Building for the web from Spain. Nuxt, Vue and open source.',
    defaultLocale: 'en',
  },
  modules: [
    'vite-hub/nuxt',
    '@ui-sdk/vue',
    '@nuxtjs/seo',
    '@nuxt/image',
    '@nuxt/fonts',
  ],
  // ViteHub sets Nitro's cloudflare-module preset and writes .output/server/wrangler.json with the bindings
  vitehub: {
    // The Worker name; without it ViteHub takes the package.json name and would deploy a new Worker
    name: 'owlnai-com',
    host: 'cloudflare',
    // Nitro's cache in Workers KV (binding CACHE), shared by every Worker instance.
    // Wrangler created this namespace on the first deploy, on 2026-11-20.
    cache: { driver: 'cloudflare', namespaceId: '1cfc7a47c2e444008c11602cdd339308' },
    // The CMS (server/content.ts) caches GitHub's commits and files in KV (binding KV), keeps editor sessions
    // in D1 (binding DB) and the Console's media library in R2 (binding BLOB). Wrangler creates the ones
    // without an id on the first deploy.
    kv: true,
    database: { databaseName: 'owlnai-com' },
    blob: { bucketName: 'owlnai-com-media', serve: { access: 'public' } },
    // The Console (console.vitehub.dev) and the CLI call /_vitehub; server/console-authorize.ts says who may
    console: { authorize: './server/console-authorize.ts' },
    // Build-time only: `pnpm vitehub bundle` reports what is in the Worker
    bundle: true,
    env: {
      server: {
        lastfm: {
          apiKey: env({ secret: true, optional: true, source: env.source('NUXT_LASTFM_API_KEY', { canonical: false }) }),
          user: env({ optional: true, source: env.source('NUXT_LASTFM_USER', { canonical: false }) }),
        },
      },
    },
  },
  // Every sitemap URL is known at build time, so write sitemap.xml as a file instead of a Worker route
  sitemap: { zeroRuntime: true },
  // Share images, rendered by Takumi from app/components/OgImage/ while pages prerender. Zero runtime keeps the
  // renderer out of the Worker, which serves them as static PNGs; prerendered images need no signing secret.
  ogImage: { zeroRuntime: true },
  // Bundled with @nuxtjs/seo v6. It registers a service worker and polls for new builds,
  // and its store of old assets lives in node_modules/.cache, which Workers Builds does not keep
  skewProtection: false,
  $development: {
    // The dev server has no /_ipx route under Nitro 3, so in dev the photos load as their original files
    image: { provider: 'none' },
    // Request logs for `pnpm vitehub logs`; production uses Cloudflare's observability (wrangler.jsonc)
    vitehub: { logs: true },
    nitro: {
      // Nitro 3's dev server runs server code as ES modules and cannot load the CommonJS build of `yaml`,
      // which ViteHub Content and AI Ready import. Its ES module build has the same API.
      alias: { yaml: fileURLToPath(new URL('./node_modules/yaml/browser/index.js', import.meta.url)) },
    },
  },
  routeRules: {
    // Baked at build time; client-side navigation then reads each page's prerendered payload
    '/': { prerender: true },
    '/about': { prerender: true },
    '/uses': { prerender: true },
    '/notes': { prerender: true },
    '/places': { prerender: true },
    '/places/**': { prerender: true },
    '/blog': { prerender: true },
    '/blog/**': { prerender: true },
    '/rss.xml': { prerender: true },
    // The Console's endpoint and media: out of robots.txt and the sitemap
    '/_vitehub': { robots: false },
    '/_vitehub/**': { robots: false },
  },
  nitro: {
    // Keeps the unused Comark UI preset out of the Worker; see the stub
    alias: { 'comark-ui/html': fileURLToPath(new URL('./server/stubs/comark-ui-html.ts', import.meta.url)) },
    // What the pages read. The deployed Worker needs /api/site/ to render CMS previews, and a page published
    // after the last build; /rss.xml is only ever the prerendered file.
    handlers: [
      { route: '/api/site/:source', method: 'GET', handler: '~~/server/content-routes/list.ts' },
      { route: '/api/site/:source/**:slug', method: 'GET', handler: '~~/server/content-routes/entry.ts' },
      { route: '/rss.xml', method: 'GET', handler: '~~/server/content-routes/rss.ts', env: ['dev', 'prerender'] },
    ],
    // about.html rather than about/index.html, so Workers serves /about without redirecting to /about/
    prerender: { crawlLinks: true, autoSubfolderIndex: false, routes: ['/rss.xml'] },
    experimental: {
      openAPI: true,
    },
  },
  hooks: {
    // vite-hub/nuxt sets vite.root to the project root, which the Nuxt 5 nightly now applies. The style map is keyed
    // from app/ and Vue registers modules from the root, so no page's CSS was inlined and every page was prefetched.
    'vite:extend'({ config }) {
      // Not vite:extendConfig, which gets a copy
      Object.assign(config, { root: fileURLToPath(new URL('./app', import.meta.url)) })
    },
    'nitro:init'(nitro) {
      if (nitro.options.dev) return
      // ViteHub adds a middleware that answers every GET with the static file of the same path.
      // server/middleware/share-card.ts already does that, and leaves CMS previews to render; with both, a preview
      // of a prerendered page showed the published file.
      const kept = nitro.options.handlers.filter((entry) => !String(entry.handler).endsWith('.vitehub/nitro/cloudflare-assets.mjs'))
      if (kept.length === nitro.options.handlers.length) {
        throw new Error('ViteHub static-asset middleware not found: check the path filter in nuxt.config.ts, or CMS previews show published pages')
      }
      nitro.options.handlers = kept
    },
  },
  app: {
    head: {
      htmlAttrs: { lang: 'en' },
      // A round crop of icon.png for tabs (16, 32 and 48 px inside the .ico), a square one for iOS home screens
      link: [
        { rel: 'icon', href: '/favicon.ico', sizes: '16x16 32x32 48x48' },
        { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
      ],
    },
    pageTransition: { name: 'page', mode: 'out-in' },
  },
})

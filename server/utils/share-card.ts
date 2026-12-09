// Share cards are large by default. Adding `?card=small` to any page's link asks for the small one instead:
// Discord, Slack and X then show the image as a thumbnail beside the text rather than full width. There is no
// size in between. Pages are prerendered, so the Worker swaps the tags on the way out (server/middleware/share-card.ts).
//
// The large card's image has its text drawn on it, unreadable at thumbnail size, so the small card shows the image
// the page names in its `small-card-image` meta tag (app.vue sets my photo, a place page its cover).

// The query parameter and the cookie of a CMS preview (contentPreviewCookieName in vite-hub/content/preview,
// kept as a literal so this module stays small; test/share-card.test.ts checks the two match)
export const PREVIEW = 'vitehub-content-preview'

// Requests that the Worker answers itself, before the static files: its own routes, the Console and its media
// under /_vitehub/, and CMS previews, which render a page from drafts even when a prerendered file exists
export const skipsAssets = (url: URL, cookie: string | null) =>
  url.pathname.startsWith('/api/') ||
  url.pathname === '/_vitehub' ||
  url.pathname.startsWith('/_vitehub/') ||
  url.pathname === '/contact.vcf' ||
  url.searchParams.has(PREVIEW) ||
  (cookie?.split(';').some((part) => part.trim().startsWith(`${PREVIEW}=`)) ?? false)

export const wantsSmallCard = (url: URL) => url.searchParams.get('card') === 'small'

export const withSmallCard = (html: string) => {
  const small = html.replace(/(<meta name="twitter:card" content=")summary_large_image(")/, '$1summary$2')
  const image = /<meta name="small-card-image" content="([^"]+)"/.exec(html)?.[1]
  if (!image) return small
  return (
    small
      .replace(/(<meta (?:property="og:image"|name="twitter:image") content=")[^"]*(")/g, `$1${image}$2`)
      // The large image's size and type no longer apply
      .replace(/<meta property="og:image:(?:width|height|type)" content="[^"]*">/g, '')
  )
}

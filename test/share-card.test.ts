import assert from 'node:assert/strict'
import { test } from 'node:test'
import { contentPreviewCookieName, contentPreviewFrameParameter } from '@vite-hub/content/preview'
import { PREVIEW, skipsAssets, wantsSmallCard, withSmallCard } from '../server/utils/share-card.ts'

const head = (extra = '') =>
  '<meta name="twitter:image" content="https://owlnai.com/_og/a.jpeg">' +
  '<meta property="og:image" content="https://owlnai.com/_og/a.jpeg">' +
  '<meta property="og:image:type" content="image/jpeg">' +
  '<meta property="og:image:width" content="1200">' +
  '<meta property="og:image:height" content="600">' +
  '<meta name="twitter:card" content="summary_large_image">' +
  extra

test('swaps in the small card and the image the page names for it', () => {
  const small = withSmallCard(head('<meta name="small-card-image" content="https://owlnai.com/icon.png">'))
  assert.match(small, /<meta name="twitter:card" content="summary">/)
  assert.match(small, /<meta property="og:image" content="https:\/\/owlnai.com\/icon.png">/)
  assert.match(small, /<meta name="twitter:image" content="https:\/\/owlnai.com\/icon.png">/)
  assert.doesNotMatch(small, /og:image:(width|height|type)/)
})

test('keeps the large image when the page names no small one', () => {
  const small = withSmallCard(head())
  assert.match(small, /<meta name="twitter:card" content="summary">/)
  assert.match(small, /<meta property="og:image" content="https:\/\/owlnai.com\/_og\/a.jpeg">/)
})

test('only ?card=small asks for the small card', () => {
  assert.equal(wantsSmallCard(new URL('https://owlnai.com/places?card=small')), true)
  assert.equal(wantsSmallCard(new URL('https://owlnai.com/places')), false)
  assert.equal(wantsSmallCard(new URL('https://owlnai.com/places?card=large')), false)
})

const skips = (path: string, cookie: string | null = null) => skipsAssets(new URL(path, 'https://owlnai.com'), cookie)

test('the Worker answers its own routes, the Console and its media itself', () => {
  for (const path of ['/api/lastfm', '/contact.vcf', '/_vitehub', '/_vitehub/rpc', '/_vitehub/blob/photos/a.jpg?w=460']) {
    assert.equal(skips(path), true, path)
  }
})

test('pages and files go to the static assets', () => {
  for (const path of ['/', '/places', '/places?card=small', '/blog/a-post', '/_vitehubx', '/rss.xml']) {
    assert.equal(skips(path), false, path)
  }
  assert.equal(skips('/', 'theme=dark; vitehub-content-published=1'), false)
  assert.equal(skips('/', `my-${PREVIEW}=1`), false)
})

test('a CMS preview renders in the Worker, not from the prerendered file', () => {
  assert.equal(skips('/places/bordeaux?vitehub-content-preview'), true)
  assert.equal(skips('/places/bordeaux', 'theme=dark; vitehub-content-preview=token'), true)
})

test('the preview names match what ViteHub Content sends', () => {
  assert.equal(PREVIEW, contentPreviewCookieName)
  assert.equal(PREVIEW, contentPreviewFrameParameter)
})

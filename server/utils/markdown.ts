import css from '@shikijs/langs/css'
import html from '@shikijs/langs/html'
import javascript from '@shikijs/langs/javascript'
import githubDark from '@shikijs/themes/github-dark'
import githubLight from '@shikijs/themes/github-light'
import headingLinks from 'comark/plugins/heading-links'
import shiki from 'comark/plugins/shiki'
import toc from 'comark/plugins/toc'
import type { ShikiTransformer } from 'shiki'

// How the Markdown in content/ is parsed, by the CMS (server/content.ts) and by the pages' own reader
// (server/utils/site-content.ts).

// Shiki writes the light colour as an inline `color`, which would beat the stylesheet. As `--shiki-default`
// it pairs with `--shiki-dark`, and main.css picks one with light-dark() from the page's colour scheme.
const colorsAsVariables: ShikiTransformer = {
  name: 'owlnai:colors-as-variables',
  span(node) {
    const style = node.properties.style
    if (typeof style === 'string') node.properties.style = style.replace(/(^|;)color:/, '$1--shiki-default:')
  },
}

export const markdownOptions = {
  // Only what the posts use, instead of the Comark UI preset and its charts, tabs and carousels
  preset: false as const,
  plugins: [
    shiki({
      // Only the languages the posts use, so the Worker does not carry Shiki's whole grammar set.
      // Add one here when a post starts using it.
      registerDefaultLanguages: false,
      registerDefaultThemes: false,
      languages: [html, css, javascript],
      themes: { light: githubLight, dark: githubDark },
      transformers: [colorsAsVariables],
    }),
    headingLinks({ tags: ['h2', 'h3'] }),
    toc({ depth: 3, searchDepth: 3 }),
  ],
}

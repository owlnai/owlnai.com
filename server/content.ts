import { schemas } from '../shared/content'
import { defineContent } from 'vite-hub/content'
import { documents, singleton } from 'vite-hub/content/collections'
import { markdownOptions } from './utils/markdown'

// The ViteHub CMS over the Markdown in content/. The files stay in the repository, so Obsidian and Git work on
// them as before; the Console edits them through GitHub. Drafts are commits on vitehub/content, and publishing
// commits to main, which Workers Builds deploys. The pages are built from the local files, not from this
// (server/utils/site-content.ts); a deployed Worker reads from here for previews and not-yet-built pages.
export default defineContent({
  // ViteHub reads these at build time, so they must stay literal values. The token is a Worker secret,
  // VITEHUB_GITHUB_TOKEN.
  store: {
    repo: 'owlnai/owlnai.com',
    branch: 'main',
    draftBranch: 'vitehub/content',
    root: 'content',
    publish: 'commit',
  },
  // The fields are the same schemas the build checks frontmatter against
  collections: {
    blog: documents({
      path: 'blog/*.md',
      url: '/blog/:id',
      label: { singular: 'Post', plural: 'Blog Posts' },
      fields: schemas.blog.shape,
    }),
    // Short snippets: a thought, a quote worth keeping, or a piece of code
    notes: documents({
      path: 'notes/*.md',
      label: { singular: 'Note', plural: 'Notes' },
      titleField: 'caption',
      fields: schemas.notes.shape,
    }),
    // Travel posts. Photos live in public/places/<slug>/
    places: documents({
      path: 'places/*.md',
      url: '/places/:id',
      label: { singular: 'Place', plural: 'Places' },
      fields: schemas.places.shape,
    }),
    about: singleton({ path: 'about.md', url: '/about', label: 'About Page', fields: schemas.pages.shape }),
    headline: singleton({ path: 'headline.md', label: 'Home Headline', fields: schemas.pages.shape }),
  },
  markdown: markdownOptions,
  // The pages read through /api/site/, so the generic /api/content/** reader stays off
  route: false,
  // Reading drafts and changing content needs a signed-in person: a Console user, or "You" in dev. Who may use
  // the Console at all is server/console-authorize.ts.
  authorize: ({ action, user }) => action !== 'read' && Boolean(user),
})

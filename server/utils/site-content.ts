import { type ContentBody, type ContentNode, type Entry, type EntryWithBody, type ImageSize, schemas, type SourceName, type TocLink } from '#shared/content'
import { parseMarkdown } from 'comark'
import content from '../content'
import { markdownOptions } from './markdown'

// One Markdown file: its frontmatter, and the Markdown after it
interface Document {
  path: string
  data: Record<string, unknown>
  body: string
}

// A Console preview shows the CMS's drafts, in dev too
const previewing = () => content.preview.active() || Boolean(content.preview.frame())

// The CMS collection or singleton of each source. `pages` is the two singletons.
const singletons = ['about', 'headline'] as const

async function readCms(source: SourceName): Promise<Document[]> {
  if (source === 'pages') {
    const docs = await Promise.all(singletons.map((name) => content.collection(name).get()))
    return docs.flatMap((doc, index) => (doc ? [{ path: `/${singletons[index]}`, data: doc.data, body: doc.body }] : []))
  }
  const collection = content.collection(source)
  const { items } = await collection.list({ limit: 1000 })
  const docs = await Promise.all(items.map((item) => collection.get(item.id)))
  return docs.flatMap((doc) => (doc ? [{ path: `/${source}/${doc.id}`, data: doc.data, body: doc.body }] : []))
}

async function readCmsEntry(source: SourceName, path: string): Promise<Document | null> {
  const slug = path.slice(source === 'pages' ? 1 : source.length + 2)
  if (!/^[\w-]+$/.test(slug)) return null
  if (source === 'pages') {
    const name = singletons.find((item) => item === slug)
    const doc = name ? await content.collection(name).get() : null
    return doc ? { path, data: doc.data, body: doc.body } : null
  }
  const doc = await content.collection(source).get(slug)
  return doc ? { path, data: doc.data, body: doc.body } : null
}

// The build, and `pnpm dev` outside a preview, read the local files, so neither needs GitHub or a token.
// The flags are checked in place so the production build drops the branch and its imports.
async function readDocuments(source: SourceName): Promise<Document[]> {
  if ((import.meta.dev || import.meta.prerender) && !previewing()) {
    const { readFiles } = await import('./local-content')
    return readFiles(source)
  }
  return readCms(source)
}

async function readDocument(source: SourceName, path: string): Promise<Document | null> {
  if ((import.meta.dev || import.meta.prerender) && !previewing()) {
    return (await readDocuments(source)).find((doc) => doc.path === path) ?? null
  }
  return readCmsEntry(source, path)
}

function toEntry<S extends SourceName>(source: S, doc: Document): Entry<S> {
  const parsed = schemas[source].safeParse(doc.data)
  if (!parsed.success) throw new Error(`Invalid frontmatter in ${doc.path}: ${parsed.error.message}`)
  return { ...(parsed.data as Entry<S>), path: doc.path }
}

// The size of a photo in public/ while the files are at hand. A deployed Worker has no file system, and
// Blob photos (/_vitehub/blob/…) are not in public/, so both go without.
async function sizeOf(src: string): Promise<ImageSize | undefined> {
  if ((import.meta.dev || import.meta.prerender) && src.startsWith('/') && !src.startsWith('/_vitehub/')) {
    const local = await import('./local-content')
    return local.sizeOf(src)
  }
}

async function withImageSizes(nodes: ContentNode[]): Promise<ContentNode[]> {
  return Promise.all(
    nodes.map(async (node): Promise<ContentNode> => {
      if (typeof node === 'string') return node
      const [tag, attrs, ...children] = node
      const src = attrs.src
      const sized = tag === 'img' && typeof src === 'string' ? { ...attrs, ...(await sizeOf(src)) } : attrs
      return [tag, sized, ...(await withImageSizes(children))]
    }),
  )
}

async function toBody(doc: Document): Promise<ContentBody> {
  const parsed = await parseMarkdown(doc.body, markdownOptions)
  const toc = (parsed.meta as { toc?: { links?: TocLink[] } }).toc?.links ?? []
  return { nodes: await withImageSizes(parsed.nodes as ContentNode[]), toc }
}

// Newest first for dated folders; pages and notes keep their file order
const byPath = (a: { path: string }, b: { path: string }) => a.path.localeCompare(b.path)
const byDateDesc = (a: { date: string }, b: { date: string }) => b.date.localeCompare(a.date)
const order: { [S in SourceName]: (a: Entry<S>, b: Entry<S>) => number } = {
  pages: byPath,
  blog: byDateDesc,
  notes: byPath,
  places: byDateDesc,
}

export function isSource(name: string): name is SourceName {
  return Object.hasOwn(schemas, name)
}

/** Every document of one folder, sorted, with their bodies when `withBody` asks for them. */
export async function listEntries<S extends SourceName>(source: S, { withBody = false } = {}) {
  const docs = await readDocuments(source)
  const entries = docs.map((doc) => ({ doc, entry: toEntry(source, doc) })).sort((a, b) => order[source](a.entry, b.entry))
  if (!withBody) return entries.map(({ entry }) => entry)
  return Promise.all(entries.map(async ({ doc, entry }) => Object.assign({}, entry, { body: await toBody(doc) })))
}

/** One document with its body, or null when the path is not in that folder. */
export async function getEntry<S extends SourceName>(source: S, path: string): Promise<EntryWithBody<S> | null> {
  const doc = await readDocument(source, path)
  if (!doc) return null
  const entry = toEntry(source, doc)
  const cover = 'cover' in entry ? entry.cover : undefined
  const coverSize = cover ? await sizeOf(cover) : undefined
  return Object.assign(entry, { body: await toBody(doc), coverSize })
}

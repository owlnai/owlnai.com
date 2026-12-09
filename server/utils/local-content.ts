import type { SourceName } from '#shared/content'
import { parseFrontmatter } from 'comark'
import { readdir, readFile } from 'node:fs/promises'
import { imageMeta } from 'image-meta'

// The files in content/ and public/, read in dev and while prerendering (Node, from the project root).
// site-content.ts imports this only behind those flags, so none of it reaches the Worker.

export async function readFiles(source: SourceName) {
  // about.md and headline.md sit at the root; every other source has its own folder
  const folder = source === 'pages' ? '' : `${source}/`
  const files = await readdir(`content/${folder}`, { withFileTypes: true })
  return Promise.all(
    files
      .filter((file) => file.isFile() && file.name.endsWith('.md'))
      .map(async (file) => {
        const { data, content } = parseFrontmatter(await readFile(`content/${folder}${file.name}`, 'utf8'))
        return { path: `/${folder}${file.name.slice(0, -'.md'.length)}`, data, body: content }
      }),
  )
}

// The intrinsic size of a photo in public/, so the page can keep its space before it loads
export async function sizeOf(src: string) {
  const { width, height } = imageMeta(await readFile(`public${src}`))
  return { width, height }
}

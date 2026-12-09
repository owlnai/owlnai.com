import type { Ref } from 'vue'

// A photo uploaded in the CMS lives in R2 and the Worker serves it under /_vitehub/blob/. @nuxt/image can't
// write resized copies of it while prerendering, as it does for the photos in public/, so ViteHub's provider asks
// the Worker for them instead.
export const imageProvider = (src: string) => (src.startsWith('/_vitehub/') ? 'vitehub' : undefined)

// A content fetch that fails must fail the page, and with it the prerender, instead of rendering an empty section
export function assertLoaded(error: Ref<unknown>, what: string) {
  if (error.value) throw createError({ status: 500, statusText: `Could not load ${what}`, fatal: true, cause: error.value })
}

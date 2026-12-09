import { defineConsoleAuthorize } from 'vite-hub/console/auth'

// Who may use /_vitehub on the deployed site, after ViteHub has checked the request's signature: an owner or
// admin of the Console team that linked the app, or the CLI with a linked key. Everyone else gets 403.
export default defineConsoleAuthorize((context) => {
  // Unsigned calls, which ViteHub only takes from this machine: `pnpm vitehub …` against `pnpm dev`
  if (!('via' in context)) return import.meta.dev
  if (context.via === 'cli') return true
  if (context.via !== 'console') return false
  const role = context.team?.role
  return role === 'owner' || role === 'admin'
})

# owlnai.com

Personal site. Nuxt 5 nightly, Vue 3, Nitro 3, prerendered, deployed as a Cloudflare Worker through ViteHub 0.10.
Commit and pull-request rules are in the maintainer's global agent rules, not here.

## Commands

- pnpm 12 only. Settings and the Nuxt nightly overrides are in `pnpm-workspace.yaml`. Never share or symlink
  `node_modules` between checkouts: pnpm re-links the original folder. Each worktree runs its own `pnpm install`.
- `pnpm check` runs the type check, the tests and a production build. Run it before saying a change works.
- `pnpm build` then `pnpm preview` serves the built Worker locally. Preview shows the last build, so rebuild first.
- `pnpm vitehub status` lists the ViteHub features and missing packages; `pnpm vitehub bundle` (after a build)
  reports what is in the Worker. `pnpm vitehub logs list` reads request logs from a running `pnpm dev`.
- Tests are `test/*.test.ts` on plain Node (`pnpm test`); they can import only modules without Nuxt auto-imports.

## How it runs

- Every page is prerendered (`routeRules` in `nuxt.config.ts`). For visitors the Worker serves only
  `/api/lastfm`, `/api/github`, `/api/bluesky`, `/api/stars` and `/contact.vcf`, which pages fetch in the browser.
  It also serves the Console (`/_vitehub`), CMS previews, and pages published after the last build.
- Page requests reach the Worker before the static files (`assets.run_worker_first` in `wrangler.jsonc`) so
  `?card=small` can swap in the small share card, and CMS previews can render drafts
  (`server/middleware/share-card.ts`; `skipsAssets` lists what the Worker answers itself). The middleware hands
  every other request back to the static files. Test it with `pnpm build`, then
  `npx wrangler dev --config .output/server/wrangler.json`.
- `/api/site/**` (`server/content-routes/`) reads the files in `content/` in dev and while prerendering, and the
  CMS in the deployed Worker and in previews (`server/utils/site-content.ts`), so the build needs no token.
  `/rss.xml` exists only in dev and while prerendering. A new page that reads these must be prerendered and must
  call `assertLoaded` on the fetch's `error`.
- Server code: import from `nuxt/server` (`nitro/h3` where a handler needs the `H3Event` type, as
  `server/api/lastfm.get.ts` does); there is no global `$fetch`, use `fetchJson`; return `new Response` to set
  headers. Upstream failures become a null-shaped answer on purpose.
- App code: the global `$fetch` is not typed by route on this nightly (`useFetch` is). Give it a type argument:
  `Entry`/`EntryWithBody` from `#shared/content`, or `Response<'/api/…'>` from `#build/server-routes`.
- Cached functions take the request event as their first argument and set `staleMaxAge`.
- Environment variables are declared in `vitehub.env.server` in `nuxt.config.ts` and read with `useServerEnv()`
  from `vite-hub/env`; a secret is read with `.unseal()`.
- Cache rules for files in `public/` are in `public/_headers`; a page's `_payload.json` must stay uncached.

## Content

- `content/blog`, `content/notes`, `content/places`, plus `content/about.md` and `content/headline.md`.
  Frontmatter is checked against `shared/content.ts`; a bad field fails the build.
- Dates are quoted: `'YYYY-MM-DD'`, or `'YYYY-MM'` for a month. Blog and places sort newest first; notes sort by
  file name. The CMS may write them unquoted, which reads the same.
- A place: photos go in `public/places/<slug>/`, resized to at most 2000 px with metadata removed; originals stay
  in the ignored `.originals/`. `coords` is `[latitude, longitude]`. `country` must be a key in
  `app/data/flags.ts`, or no flag shows.
- Code blocks are highlighted for html, css and javascript only; add a language in `server/utils/markdown.ts`.
- Editing the uses page: bump `usesUpdated` in `app/data/uses.ts`.

## CMS

- `server/content.ts` defines the collections (`blog`, `notes`, `places`) and singletons (`about`, `headline`)
  over `content/`, stored in GitHub: drafts are commits on `vitehub/content`, and publishing commits to `main`,
  which deploys. The `store` options must stay literal. A new frontmatter field goes in `shared/content.ts`.
- The Console (console.vitehub.dev) and the CLI reach the site at `/_vitehub`. `server/console-authorize.ts`
  allows team owners and admins and linked CLI keys. In production the CLI has no user, so Content's `authorize`
  refuses its `content` commands; the Console works.
- The Media library keeps uploads in R2, served at `/_vitehub/blob/`. @nuxt/image cannot resize them at build
  time: pass `:provider="imageProvider(src)"` wherever a content image is shown (`app/utils/content.ts`).
- Editor sessions are in D1. After a schema change run `pnpm vitehub database generate` and commit
  `server/databases/default/migrations/`.

### Setting up Cloudflare (once, before the CMS works in production)

1. Wrangler creates the D1 database `owlnai-com`, the R2 bucket `owlnai-com-media` and the `KV` namespace on the
   first deploy. To create them yourself instead, use `npx wrangler d1 create`, `r2 bucket create` and
   `kv namespace create`, then put `databaseId` and `namespaceId` in `nuxt.config.ts`.
2. Apply the D1 migrations after `pnpm build`; deploys do not:
   `npx wrangler d1 migrations apply DB --remote --config .output/server/wrangler.json`
3. Add Worker secrets with `npx wrangler secret put <NAME> --name owlnai-com`:
   - `VITEHUB_GITHUB_TOKEN`: a fine-grained token for this repository with Contents read and write.
   - `VITEHUB_CONTENT_KEY`: `openssl rand -base64 32`. Signs previews.
   - `VITEHUB_CONSOLE_KEY_<NAME>`: the line the Console gives when you link the app.
   - `NUXT_LASTFM_API_KEY`
4. In Workers Builds, leave `vitehub/content` out of the preview branches, or every saved draft starts a build.

## Do not clean these up

Each is a workaround with a comment in `nuxt.config.ts` explaining it:

- The `geistFaces` font block: the nightly's production build pointed each `@font-face` at the wrong file.
- The `yaml` alias under `$development`.
- The `comark-ui/html` alias and its stub in `server/stubs/`: without it the Worker grows by about 1.2 MB gzipped
  and passes the free plan's 3 MB limit.
- The `nitro:init` hook that drops ViteHub's static-asset middleware: with it, a CMS preview of a prerendered
  page shows the published file.
- `vitehub.name` and `skewProtection: false`.
- The `vite:extend` hook that sets Vite's `root` back to `app/`: `vite-hub/nuxt` points it at the project root, and
  then no page's CSS is inlined and every page is prefetched. `pnpm check` does not catch this.

## Upgrading the Nuxt nightly or ViteHub

- The nightly version appears four times: `package.json` and three overrides in `pnpm-workspace.yaml`. Change all four.
- After the bump, run `pnpm check`, then check that the first `Geist Variable` face in the built CSS is still the
  `geist-latin` file (file names are hashed, so compare the bytes), and that the Worker did not grow:
  `npx wrangler deploy --dry-run --config .output/server/wrangler.json` reports about 2.5 MB gzipped.
  Also check that `.output/public/about.html` still has its page CSS inline: its `about.*.css` link is `disabled`.
- `vite-hub` and every `@vite-hub/*` package move together (`pnpm vitehub update`). So do `comark` and
  `@comark/vue`.
- ViteHub is on a preview build of its main branch (`pkg.pr.new/…@ad59938`), because the hosted Console runs main
  and 0.10.0 answers its Blob page in an old shape (`VITE_HUB_R0097`). Go back to npm releases at 0.11.0 or later,
  and remove `blockExoticSubdeps: false` from `pnpm-workspace.yaml` with it.
- `typescript` stays pinned to 5.9.3: `vue-tsc` cannot load TypeScript 7.

## Deploy

Cloudflare Workers Builds: `pnpm build`, then `pnpm exec nitro deploy --prebuilt`. A deploy replaces the Worker's
plain variables with `vars` in `wrangler.jsonc`, so set variables there, not in the dashboard. The Last.fm API key
is a Worker secret, as are the CMS keys above. Never commit `.env`, `.dev.vars`, `content/.obsidian/` or `.originals/`.

// Stands in for `comark-ui/html` in the build (see nitro.alias in nuxt.config.ts). ViteHub Content imports that
// module for its default Markdown preset, which server/content.ts turns off with `preset: false`, but the
// import alone puts the preset and its charts in the Worker: about 1.2 MB gzipped, which takes the Worker past the 3 MB limit of Cloudflare's free plan.
export default () => ({ plugins: [], components: {} })

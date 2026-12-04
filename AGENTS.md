# AGENTS.md

## Build & Verify

- **Package manager:** Bun (`bun install`, `bun run dev`, `bun run preview`).
- **Build + typecheck:** `NODE_ENV=production bun run build` (runs `astro check && astro build && pagefind --site dist`).
- **TypeScript:** Keep on `6.x` until `@astrojs/check` supports TypeScript 7.

## Content Conventions

- Blog posts live in `src/content/blog/<slug>/index.{md,mdx}` (see `src/content.config.ts` for schema).
- `remark-math` + `rehype-katex` are enabled globally. In posts with dollar prices (not LaTeX math), escape `$` as `\$` and verify the built HTML has no unintended `class="katex"` spans.
- Omit `ogImage` unless supplying a custom cover image; `astro-takumi` generates per-post OG images automatically at build time.

## Versioning & Releases

This repo uses **CalVer** (`YYYY.MM.DD`, e.g. `2026.12.05`; append `.1`, `.2`, … if releasing more than once on the same day). `package.json` does not need to be bumped per release since the blog is not a published package.

## Deployment

- `main` → auto-deploys to staging (`blog.staging.umstek.com`, Cloudflare Access-protected).
- Publishing a GitHub Release (`vX.Y.Z`) → auto-deploys to production (`https://blog.umstek.com`) via `.github/workflows/deploy-production.yml`.

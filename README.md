# Jellico

A concept design page for Jellico: one AI agent made of jelly who turns into whoever you need. Built with TanStack Start, React, TypeScript, Tailwind CSS and WebGL 2.

## Development

You need [Bun](https://bun.sh) installed.

```sh
bun install
bun run dev
```

Then open the local URL Vite prints.

## Scripts

- `bun run dev` — start the dev server
- `bun run build` — build for production
- `bun run preview` — preview the production build
- `bun run test` — run the unit tests
- `bun run lint` — lint the codebase
- `bun run format` — format with Prettier

## Structure

- `src/routes/` — file-based TanStack Router routes (`/` is the whole page)
- `src/components/jellico/` — page sections, copy (`content.ts`), state and wording helpers
- `src/components/jellico/stage/` — the live WebGL character (physics, shapes, shader, sound)
- `src/jellico.css` — page styles; `src/styles.css` — Tailwind entry and palette tokens
- `src/test/` — unit tests for the pure logic
- `public/fonts/` — self-hosted woff2 fonts

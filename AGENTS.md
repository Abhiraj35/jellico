## Project rules

- Page wording lives in `src/components/jellico/content.ts`; components only lay it out. Why: later phases animate sections without touching copy.
- Page styles are plain class rules in `src/jellico.css` (imported by `src/styles.css`), using the palette tokens (`--milk`, `--ink`, `--jelly`, `--word`) and `--font-fat` / `--font-text`. Why: class names mirror the reference site, which makes side-by-side comparison easy.
- The character is one WebGL canvas (`src/components/jellico/stage`): `sim.ts` (physics), `molds.ts` (his shapes as distance maths) and `reel.ts` (the swipe row) are pure and unit-tested with no drawing or page code; `render.ts` is the shader; `Stage.tsx` wires them to the page. `Blob.tsx` only marks each section's `.spot`, where he flies to. Why: rules such as the piece limit and swipe behaviour stay testable without a browser, and sections never draw him themselves.
- Fonts are self-hosted woff2 files in `public/fonts`, declared with `@font-face` in `src/jellico.css`. Why: font packages imported through CSS do not resolve their file paths in the dev server.

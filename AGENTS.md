# Repository Guidelines

## Project Status & Scope

Little Cream uses Vite, strict TypeScript, and Canvas 2D. It runs entirely in the browser. Git is not initialized; leave remote setup to the user.

Support five cake shapes, light pastel colors, mouse/touch drawing on the top, sides, and board, reset, preview, and PNG export. Piping and decoration tools have independent colors and fixed widths. Exclude accounts, galleries, rankings, missions, erasers, and undo.

## Project Structure & Module Organization

Layout:

- `src/`: application entry point, interface, and styles.
- `src/cake/`: shape geometry, fixed angled rendering, and white cake boards.
- `src/drawing/`: stroke interpolation, tool settings, separate tool colors, and SVG tool illustrations.
- `src/export/`: completion images, PNG generation, and supported native sharing.
- `public/`: static assets; prefer procedural cake rendering over large image dependencies.
- `tests/`: focused automated tests, named `*.test.ts`.

Separate rendering, input, and export. Store normalized input coordinates with surface attachments (top/board coordinates or side perimeter/height). Project cream using surface tangent frames; wrap side gestures around the perimeter. Render board, side, and top decorations at their respective depths. Preserve overhangs and soft corner transitions.

## Build, Test, and Development Commands

Use Node.js 22.12+ or 24 LTS:

- `npm install`: install dependencies.
- `npm run dev`: start the local Vite server.
- `npm run build`: type-check and generate `dist/`.
- `npm run preview`: serve the production build locally.
- `npm test`: run Vitest tests.

Commit `package-lock.json`. Do not claim unconfigured checks passed.

## Coding Style & Naming Conventions

Use two-space indentation, TypeScript strict mode, and explicit types at module boundaries. Use `camelCase` for functions and variables, `PascalCase` for types, and descriptive filenames such as `pointer-input.ts`. No formatter or linter is configured; document any adopted tooling and its scripts.

## Testing Guidelines

Vitest covers coordinates, surface hit testing, tool widths, colors, and cream shading. No coverage threshold is enforced. Test meaningful changes. Manually verify drawing, cursor tools, reset, resizing, and preview/export consistency. Record browsers tested; include mobile Safari and desktop Chromium when available.

## Visual & Copy Guidelines

Keep the warm interface, light pastels, rounded heart, tall cake, and white square board. The title is `나만의 레터링 케이크`. Use functional copy; avoid sentimental slogans in the interface and exported images.

## Commit & Pull Request Guidelines

Use imperative commit subjects, such as `Add cream stroke rendering`. Pull requests should explain behavior changes, validation, and limitations. Link relevant issues and include screenshots for visual changes.

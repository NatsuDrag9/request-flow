# Antigravity Agent Guidelines (AI-Native SDLC)

These rules govern all agent and human engineering on **RequestFlow** and must be strictly adhered to.

---

## 1. Tech Stack & Environment Versions

- **Host & Runtime**: Node.js `v18+` / `v20+`, npm `9+`, ES Modules (`"type": "module"`).
- **Language**: **TypeScript** (`^5.x` / ES2022) with strict type checking (`tsc --noEmit`).
- **Frontend Architecture**: **React 18.3** + **Redux Toolkit** (`src/store/`) + modular **SCSS** (`src/styles/`).
  - Centralized styles in `src/styles/` (`_colors.scss`, `_variables.scss`, `_mixins.scss`, `global.scss`).
  - Use `rem` units exclusively in local `.scss` files with base `1rem = 10px` (`html { font-size: 62.5%; }`), and `em` for `@media` breakpoints. Avoid `px` units in local `.scss` files.
  - Component structure: `src/components/<ComponentName>/<ComponentName>.{tsx,scss}`.
  - Feature structure (`kebab-case`): `src/features/<feature-name>/<FeatureName>.{tsx,scss}`.
- **Import Aliases**: Always use configured path aliases (`@/*`, `@styles/*`, `@services/*`, `@store/*`, `@features/*`, `@components/*`, and `@tracks/*` when added) in `tsconfig.json`, `vite.config.ts`, and `vitest.config.ts` instead of relative `../` parent traversals.
- **Domain Services Layer**: Headless, deterministic, zero-DOM TypeScript services (`src/services/`) with **Doxygen-style JSDoc (`/** ... @example ... */`)** comments on every file, class, interface, and exported function.
- **Persistence Layer**: Client-side persistence (`localStorage` v3 migration + IndexedDB in the generic runner) with explicit `schemaVersion`, validation, and non-destructive migration handlers.
- **Unit & Integration Test Runner**: **Vitest** (`^2.x`) + **React Testing Library** (`jsdom` per-file via `// @vitest-environment jsdom`).
- **Bundler & Packaging**: **Vite** (`^5.x`) + `@vitejs/plugin-react` + `sass` + `vite-plugin-singlefile` (outputting `dist/index.html` cleanly for Vercel and standard static cloud hosting).

---

## 2. Test-Driven Development (TDD) Mandate

- **Strict TDD**: Write automated unit and integration tests before or alongside any business logic or bug fixes.
- **Vitest Unit Testing**: All core services (`src/services/`), Redux slices (`src/store/`), and UI features (`src/features/`, `src/components/`) must have dedicated unit tests in `tests/` or `src/tests/unit-tests/`.
- **Decoupled Architecture**: Domain simulation, validation, and migration logic (`src/services/`) must have **zero DOM dependencies** (`window`, `document`, `localStorage`, `indexedDB` must be mocked or injected) to ensure 100% headless testability.
- **Standard Commands**:
  - **Dev Server**: `npm run dev` (executes `vite`)
  - **Typecheck / Lint**: `npm run typecheck` / `npm run lint` (executes `tsc --noEmit`)
  - **Run Tests**: `npm test` (executes `vitest run`)
  - **Test Watch Mode**: `npm run test:watch` (executes `vitest`)
  - **Build Production Bundle**: `npm run build` (executes `vite build && node scripts/verify-bundle.js`)
  - **Preview Build**: `npm run preview` (serves `dist/` on `http://localhost:4173/`)
  - **Validate Pipeline**: `npm run validate` (runs lint + tests + build verification)

---

## 3. Vercel & Standard Cloud Deployment Guidelines

- **Primary Target**: **Vercel** (via `vercel.json`, `buildCommand: "npm run build"`, `outputDirectory: "dist"`) and any standard static cloud host (Netlify, Cloudflare Pages, GitHub Pages, S3/CDN).
- **Offline-First & Deterministic**: Core scenarios, playback, evaluation, and explanations must run deterministically client-side without requiring any backend server or LLM API key.
- **No Browser Dialogs**: Never use `alert()`, `confirm()`, or `prompt()`. Use accessible modals, inline confirmations, or toast notifications.
- **Graceful Storage Handling**: Client storage (`localStorage` / `IndexedDB`) must handle quota/access exceptions gracefully without crashing.
- **Optional CloudCrane Compatibility**: Keeping `dist/` clean, self-contained, and free of forbidden identifiers (`open`) allows optional deployment to CloudCrane without extra build forks, though CloudCrane is no longer the primary focus.

---

## 4. Responsive & Mobile Touch Standards

- **Viewport**: `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`. Never disable user scaling (`user-scalable=no` or `maximum-scale=1` are forbidden).
- **Safe Area Insets**: Fixed headers, bottom action bars, and bottom sheets must respect `env(safe-area-inset-top)` and `env(safe-area-inset-bottom)`.
- **Height Units**: Use `100dvh` for full-screen layouts, never `100vh`.
- **Touch Targets**: All interactive elements (buttons, node cards, pills) must be at least **4.4rem × 4.4rem** (44×44 px) with `>= 0.8rem` (8px) clearance.
- **iOS Font Zoom**: All inputs, selects, and textareas must have `font-size: 1.6rem` (16px) or higher.
- **Desktop Responsiveness**: Support wide desktop viewports (`>= 64em` / 1024px) with side-by-side panels and zero bottom clipping at `1280×800`.
- **Accessibility & Contrast**: Text contrast ratio must be `>= 4.5:1`. Support both light and dark modes (`color-scheme: dark light;` and `@media (prefers-color-scheme: dark)`). Support `@media (prefers-reduced-motion: reduce)`.

---

## 5. Quality & Release Verification Pipeline

Before releasing any milestone or feature increment:
1. **Validate Locally**: Run `npm run validate` → `tsc --noEmit` (0 errors), `vitest run` (100% pass rate), and production `vite build`.
2. **Browser Agent Review**: Serve `dist/` on `http://localhost:4173/` (`npm run preview`) and run the `browser` agent to test the implementation once done, verifying visually/functionally on both desktop (`1280×800`) and mobile (`390×844`) viewports.
3. **Commit & Push**: Commit approved changes on a feature branch (`feat/<name>`), push to origin, and merge into `main` once verified.
4. **Deploy**: Deploy `main` (or preview branch) to **Vercel** / chosen cloud host. (CloudCrane deployment is optional.)

---

## 6. Branching & Rollback Discipline

- **Git Branch Discipline**: Develop new features and refactors on dedicated `feat/<name>` branches. Keep `main` clean and deployable.
- **Rollback Discipline**: If a deployment degrades mobile or desktop UX, revert or roll back immediately via Vercel Deployments (or `git revert`) before continuing.

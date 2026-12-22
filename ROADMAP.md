# FandomRedactle Roadmap

A prioritized roadmap capturing immediate fixes, performance improvements, UX polish, and longer-term ideas for **FandomRedactle**.

---

## Phase 1: Bugs & Quick Wins
High-impact fixes that improve correctness and polish with minimal risk.

- [ ] **Skip content under discarded headings** (`src/utils/fandomApi.ts`)
  - `isDiscardHeading` currently skips the `<h2>`/`<h3>` element for *References*, *See also*, *External links*, etc., but continues parsing the paragraphs and lists underneath.
  - Track a `skippingSection` flag and reset it at the next non-discard heading so citation text doesn't leak into puzzles.
- [ ] **Prevent fetch race conditions** (`src/App.tsx`, `src/utils/fandomApi.ts`)
  - Rapidly clicking **Random Article** or **Load Article** allows an older, slower request to overwrite a newer article.
  - Pass an `AbortController` signal to `fetchWikiArticle` (or guard with a request ID ref).
- [ ] **Fix title disambiguation stripping** (`src/utils/fandomApi.ts`)
  - Change `.replace(/\s*\(.*?\)\s*/g, '')` to only strip trailing disambiguations (`/\s*\([^)]*\)\s*$/`) so titles with mid-string parentheticals or subtitles stay intact.
- [ ] **Handle win-condition & duplicate-guess edge cases** (`src/App.tsx`)
  - Ensure titles composed solely of stop words can still be won.
  - Distinguish between an explicitly guessed word and an auto-revealed verb form so players don't get a confusing `"was already guessed!"` warning.
- [ ] **Remove leftover ATLA-specific branding** (`src/App.tsx`, `src/components/ArticleView.tsx`)
  - Update `PLACEHOLDER_ARTICLE` title from `"Avatar Redactle"` to `"Fandom Redactle"`.
  - Replace the `"Honor Restored!"` victory copy with fandom-agnostic text (or per-fandom victory messages from `FandomConfig`).
- [ ] **Clean up unused/legacy files and props**
  - Remove unused `selectedFandomCount` prop in `src/components/ArticleView.tsx`.
  - Archive or remove legacy `src/data/bigBrotherArticles.ts` and the old `atla_redactle.html` prototype.

---

## Phase 2: Performance & State Hygiene
Eliminate unnecessary re-renders, redundant work, and bundle bloat.

- [ ] **Use deterministic token IDs** (`src/utils/tokenizer.ts`)
  - Replace `Math.random()` token IDs with stable positional IDs (e.g., `title_t0`, `s0_p1_t4`) so React stops unmounting/remounting the entire article DOM on every guess.
  - Re-enable the currently unused `.word-token.newly-revealed` flash animation in `src/index.css`.
- [ ] **Throttle `localStorage` auto-saves** (`src/App.tsx`)
  - Remove `elapsedSeconds` from the auto-save `useEffect` dependency array so progress isn't serialized to disk every second; save on guess changes and `beforeunload`.
  - Prune old `fandom_save_*` entries (e.g., keep only the most recent N in-progress puzzles).
- [ ] **Cache `compromise` conjugations & add noun plurals** (`src/utils/tokenizer.ts`)
  - Memoize `getWordConjugations` with a `Map` cache to avoid re-running `nlp(...)` when cycling hits.
  - Add singular/plural noun matching alongside verb conjugations (make auto-matching configurable).
- [ ] **Lazy-load curated article catalogs** (`src/data/curatedArticles.ts`)
  - Switch from static imports of all fandom lists to dynamic `import()` per fandom so the initial bundle stays small as the catalog grows.

---

## Phase 3: Gameplay & UX Polish
Make core guessing faster, clearer, and more enjoyable on desktop and mobile.

- [ ] **Spoiler-free sharing & clipboard fallback** (`src/components/ArticleView.tsx`)
  - Default share text should omit the article title (or offer a toggle between *Spoiler-Free* and *With Title*).
  - Add a fallback if `navigator.clipboard.writeText` fails in restricted contexts.
- [ ] **Shareable puzzle links** (`src/App.tsx`)
  - Support URL query/hash params (e.g., `?fandom=atla&article=...` or an encoded/obfuscated slug) so players can send the exact same puzzle to friends without spoiling the title in the URL.
- [ ] **Click revealed words to cycle + keyboard shortcuts** (`src/components/ArticleView.tsx`, `src/App.tsx`)
  - Let players click any revealed word directly in the article to highlight and cycle its occurrences (not just rows in `GuessHistory`).
  - Add keyboard shortcuts: `/` to focus guess input, `↑`/`↓` or `Enter` to cycle active matches, `Esc` to clear highlight.
- [ ] **Optional hints system**
  - Opt-in hints with optional score/tag tracking:
    - *Reveal Fandom Source* (especially helpful in multi-fandom pools)
    - *Reveal First Letter* of an unrevealed title word
    - *Reveal a Section Heading*
- [ ] **Mobile-first guess console** (`src/App.tsx`, `src/components/GuessConsole.tsx`)
  - Keep the guess input sticky at the bottom on viewports under `lg` so players don't have to scroll past the entire article to type a guess.
- [ ] **Wiki search autocomplete** (`src/components/Header.tsx`)
  - Add MediaWiki `action=opensearch` suggestions to the **Load Article** bar.
- [ ] **Difficulty & redaction settings**
  - Classic/Hard Mode: solid redaction bars that hide letter counts.
  - Toggle automatic verb conjugation & noun pluralization.
  - Track recently played articles in `localStorage` to avoid repeats on **Random Article**.
- [ ] **Auto-retry failed/short random picks** (`src/App.tsx`)
  - Automatically re-roll (up to N attempts) if a randomly selected article fails to fetch or parses as too short.

---

## Phase 4: Daily Mode, Progression & Content
Build replayability and community appeal.

- [ ] **Daily Puzzle mode**
  - Seeded daily article based on UTC date so every player gets the same puzzle.
  - Separate daily streak tracking and a spoiler-free daily share card.
- [ ] **Player stats & history dashboard**
  - Track games played, win rate, average guesses, best time, current/longest streak, and per-fandom breakdown in `localStorage`.
  - Allow exporting/importing stats as JSON for backup across devices.
- [ ] **Table of contents / section jump**
  - Compact outline or quick-jump controls for very long lore articles (showing redacted headings or revealed progress per section).
- [ ] **More fandoms & themed packs**
  - Support curated sub-pools within large fandoms (e.g., *Characters Only*, *Episodes Only*, *Locations & Lore*) and difficulty tiers (*Main Characters* vs. *Deep Cuts*).
  - Continue catalog audits via `npm run audit` / `npm run fix` (see `AUDIT_PLAN.md` and `reports/`).
- [ ] **Multi-word / phrase & partial title hints**
  - Allow submitting multi-word phrases (e.g., `"fire nation"`) as a convenience option that submits each new word in order, or highlight matching exact phrases.

---

## Phase 5: Future Ideas & Long-Term Vision
Exploratory features worth revisiting once Phases 1–4 are solid.

- [ ] **Custom Fandom Creator (Bring Your Own Wiki)**
  - Let users paste *any* MediaWiki/Fandom domain (or Wikipedia category), save it locally, and roll random or curated puzzles from it.
- [ ] **Head-to-Head / Co-op Rooms**
  - Lightweight real-time multiplayer (e.g., WebSocket or WebRTC) where friends race to solve the same article or share a board of revealed words.
- [ ] **Semantic / "Close Guess" Mode**
  - Optional hint mode (or post-game breakdown) that flags guesses close in meaning to key title/lead words using lightweight client-side embeddings or word vectors.
- [ ] **Accessibility & Localization**
  - Full ARIA roles and screen-reader announcements for guess feedback and occurrence counts.
  - Support non-English Fandom/Wikipedia editions (configurable stop-word lists per language).
- [ ] **Offline / PWA Support**
  - Cache app shell and recently fetched articles with a service worker for installable, offline-friendly play.
- [ ] **Per-Fandom Visual Themes**
  - Subtle accent palettes triggered after a puzzle is revealed (or during single-fandom sessions) to give each universe its own flavor.
- [ ] **Automated Content Health Checks (CI)**
  - Scheduled GitHub Action running `npm run audit:fast` to detect renamed, deleted, or redirected wiki articles across curated catalogs and open summary reports.

---

## Code Health & Maintenance
Ongoing engineering foundations to support the roadmap.

- [ ] **Add unit tests (Vitest)**
  - Cover `src/utils/tokenizer.ts` (Unicode, diacritics, stop words, conjugations/plurals).
  - Cover `src/utils/fandomApi.ts` (HTML sanitization, discarded sections, image selection, title cleanup).
  - Cover win-condition and save/resume logic.
- [ ] **Add ESLint + Prettier config**
  - Enforce consistent formatting and catch unused props/variables automatically.
- [ ] **Add a `README.md`**
  - Document local development, project structure, catalog audit/fix scripts (`npm run audit`, `npm run fix`), and how to add a new fandom.
- [ ] **Bundle & error resilience**
  - Add a React Error Boundary around the main game view.
  - Add CI workflow to run `npm run build` (TypeScript check + Vite build) and tests on pull requests.

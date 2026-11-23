# HANDOFF: PaintCraft Flow Explorer

## 1. Purpose and audience
An interactive, role-first walk through the PaintCraft journey (12 stages, lead to closure) so each person sees their part, with process issues on request.
Audience: surveyors, TSM GBDs, dealers, contractors, CAs, TQC, contact center, dispatchers, finance; leadership and process owners second.

## 2. How to run
- `npm install`
- `npm run dev` (local dev server)
- `npm run validate` (data checks, exits non-zero on failure)
- `npm test` (Vitest, selector tests)
- `npm run build` (type check plus build; static output goes to `dist/`)
- `npm run preview` (serve `dist/`)
- `node scripts/demo-check.cjs http://localhost:4173/` (Playwright demo check, needs `npm run preview` running)
- `node scripts/shots.cjs http://localhost:4173/ screenshots start overview` (screenshots at 390 and 1440px)

## 3. Architecture
```
index.html                 page shell, Inter font, noindex meta
package.json               scripts: dev, build, preview, validate, test
vite.config.ts             Vite config, base './' for any static host; Vitest config
tailwind.config.js         brand colours (navy, teal), Inter, 1280px page width
postcss.config.js          Tailwind and autoprefixer
vercel.json                static build to dist, X-Robots-Tag noindex header
src/main.tsx               React entry
src/App.tsx                hash router, step drawer, Go deeper modal, presentation mode, legend button
src/index.css              base styles, focus ring, motion keyframes, reduced motion, presentation zoom
src/lib.ts                 safe localStorage, hash routing helpers, media query hooks
src/context.tsx            app context: issues toggle, openStep, openDeeper, presenting
src/data/paintcraft.json   THE content (verbatim copy from the brief)
src/data/types.ts          TypeScript types for every JSON section
src/data/selectors.ts      all derived data: journey order, gaps per stage, status mix, decisions per stage, before/with/after, role one-liner
src/components/Bits.tsx    StatusLabel, StageDot, StageLetter, SidBadge, PageTitle, SectionTitle, Collapsible
src/components/Tag.tsx     G and OD tags with hover and tap popover showing the full text
src/components/StepCard.tsx process-area card: status tint, left border, dashed for PROP, tags, status in words
src/components/StepDrawer.tsx side drawer (bottom sheet on phone) for one step
src/components/StagePanel.tsx stage header, status mix bar, cards by persona, customer view, gaps and decisions
src/components/JourneyLine.tsx transit-map line, 12 stations, M branch beside X, gap badges, play marker
src/components/Legend.tsx  legend content and the floating Legend button
src/components/Search.tsx  global search (steps; plus gaps and decisions when allowed)
src/components/TopBar.tsx  top bar (title, Change role, search, Process view menu, Present) and footer
src/components/Modal.tsx   small dialog (Go deeper placeholder)
src/components/Presentation.tsx presentation frames and control bar
src/views/Start.tsx        #start: role picker
src/views/RolePage.tsx     #role-<id>: levels 1 to 3
src/views/Overview.tsx     #overview
src/views/Journey.tsx      #journey: line, persona filter, play, stage panel
src/views/Cutaway.tsx      #cutaway: personas as layers across 12 stages
src/views/Gaps.tsx         #gaps
src/views/Decisions.tsx    #decisions
src/views/Rules.tsx        #rules
src/views/Contractors.tsx  #contractors
src/views/Dispatcher.tsx   #dispatcher
src/views/HowToRead.tsx    #how: legend, glossary, still to confirm, sources
scripts/validate-data.ts   data assertions (npm run validate)
scripts/shots.cjs          Playwright screenshots and overflow check
scripts/demo-check.cjs     Playwright final demo check
tests/selectors.test.ts    Vitest tests for selectors
```

## 4. Data contract
Content changes happen only in `src/data/paintcraft.json`. Components never hardcode content, only UI labels. Run `npm run validate` after any edit.

| Section | Read by |
| --- | --- |
| meta | Overview (headline, subtitle, status), TopBar (title), HowToRead (sources) |
| journeyOrder | selectors (ordering), JourneyLine, Journey, Cutaway, Rules, RolePage comms |
| stages | StagePanel, JourneyLine, Rules bar chart, everywhere a stage name shows |
| stageColors | all stage dots, letters, journey line, cutaway columns |
| steps | RolePage, StagePanel, StepCard, StepDrawer, Cutaway, Dispatcher, Search |
| status | StatusLabel, StepCard, Legend, StagePanel mix |
| gaps | Tag, Overview, Gaps, StagePanel, StepDrawer, RolePage issues, Search |
| themes, themeOrder | Overview, Gaps |
| decisions | Tag, Overview, Decisions, StagePanel, StepDrawer, Contractors, Dispatcher, Search |
| comms | StagePanel customer view, RolePage "What the customer is told" |
| rules | Rules |
| personas | Start, RolePage, Journey filter, Cutaway layers |
| kpis, startsNow | Overview |
| contractors | Contractors, Decisions (Where column) |
| dispatcher | Dispatcher, RolePage (Dispatcher ground rules), Decisions |
| deeperLinks | RolePage and StepDrawer "Go deeper" placeholder |
| toConfirm | HowToRead |
| wcodes | Rules bar chart, HowToRead glossary total |

## 5. What is done
- Data, types, selectors, validate script, selector tests: Done
- 4.0 Start (#start), remembered role, Leadership card: Done
- 4.0a Role pages, all 10 roles: Done (level 1 plain steps, level 2 inline before/with/after, Go deeper, level 3 toggle remembered per device, Known issues, customer comms for customer-facing roles, dispatcher ground rules)
- 4.1 Overview: Done
- 4.2 Journey: Done (transit line with M branch, gap badges, persona filter with dimming, Play/Pause/Resume, arrow keys, reduced motion, stage panel, customer view, step drawer)
- 4.4 Gaps: Done (by theme, stage and theme filters, link to stage)
- 4.5 Decisions: Done (table on desktop, stacked rows on phone, Leadership only on by default, Where computed)
- 4.6 Rules: Done (three columns with counts and layer chips, codes per stage plus W)
- 4.7 Contractors: Done
- 4.8 Dispatcher: Done
- 4.9 How to read: Done
- Floating Legend button: Done (process area; role pages only with issues on)
- Global search: Done
- Phase 5 Engine cutaway (#cutaway): Done (layers, step ID highlight, Show only problems, Show proposed dispatcher, layer focus, split-in animation off under reduced motion, one layer at a time on phone)
- Phase 6 Presentation mode: Done (Present button and P key, full screen, larger type, arrows and space, Esc, progress bar, 21 frames)
- Phase 7 Deploy: see section 10
- Phase 8 Demo check: Done (`scripts/demo-check.cjs` passes at 390 and 1440px: zero console errors, no overflow, footer on every view, no dashes in UI, 12 random tag clicks, drawer, journey played end to end, presentation run through)

## 6. Known issues and shortcuts taken
- Dependencies: react, react-dom; dev: vite, @vitejs/plugin-react, typescript, tailwindcss 3, postcss, autoprefixer, vitest, tsx, @types/*.
- Presentation mode enlarges type with CSS `zoom` on main (works in current Chromium, Safari and Firefox).
- Inter loads from Google Fonts; offline it falls back to the system font.
- Desktop cutaway clamps card text to 3 lines; full text is on hover (title) and in the drawer.

## 7. Deviations from this brief
- Location: the app lives in `paintcraft-flow-explorer/` inside the existing `Claude-Code-Experiments` repo, branch `claude/new-session-zyrunm`. This session can only push to that repo, so it could not create a new `paintcraft-flow-explorer` repo with `gh`.
- Before you / After you skip proposed dispatcher calls (PROP) unless the step itself is a dispatcher call, so non-dispatcher roles see today's flow, not calls that do not exist yet.
- Level 1 role pages hide ID references embedded in step text, e.g. "(scope: see OD11)" on a dispatcher step; the full text shows when process issues are on.
- "Show only problems" in the cutaway means steps with a gap tag or GAP status. "Show proposed dispatcher" is on by default.
- Journey URL carries the stage as `#journey?stage=S` (plus `&step=id` to open a drawer); Gaps and Decisions accept `?focus=ID`; role pages accept `?open=stepId&issues=0|1` (used by presentation mode, not stored).
- Glossary: the JSON has no definitions, so each entry describes the term only as the data uses it, and says "Full form to confirm" or "Owner to supply" where the data is silent.

## 8. Open questions
- Glossary full forms for GBD, SOM, TSM, ASM, FA; PEP is not in the data at all.
- Contractor study table: column headers are not in the data. Shown as "Set A" and "Set B" from the study notes; confirm which group is which.
- Complaint theme numbers (83, 68, ...): unit not in the data. Shown as "mentions"; confirm.
- OD14, OD15 and OD16 are not tied to any step, so their "Where" is "Not tied to a step".
- Owners for C, M and H are TBC (shown in red).

## 9. Next steps
1. Design polish for the leadership demo after first feedback.
2. Role pages: test with real surveyors and contractors on phones; trim wording if any step takes longer than 30 seconds to read.
3. Real "Go deeper" content for S1, A3, E5, Q1, M1 and Z5 once owners supply it.
4. An "Ask the flow" assistant, answering only from paintcraft.json and scoped to the role, behind a server function so no key reaches the browser.
5. Edit workflow: GitHub edit of the JSON plus validate in CI.
6. Free hosting on Vercel from a private repo, with access limited to Birla Opus users if possible.

## 10. Deploy notes
- Live: https://paintcraft-flow-explorer.vercel.app (Vercel free tier, team "Heet's projects", project `paintcraft-flow-explorer`).
- Source: GitHub `heetsanghvvii/Claude-Code-Experiments`, branch `claude/new-session-zyrunm`, root directory `paintcraft-flow-explorer`. Build `npm run build`, output `dist`. Pushes to the branch redeploy.
- Served with `X-Robots-Tag: noindex, nofollow` (vercel.json) plus the noindex meta.
- WARNING: the GitHub repo is PUBLIC today. The brief says private. Heet: GitHub repo Settings, Danger Zone, Change visibility, Private.
- The URL is open to anyone with the link. To restrict: Vercel project Settings, Deployment Protection, Vercel Authentication (free, limits to the Vercel team).

## Changelog
- Phase 1: scaffold, verbatim data, types, selectors, validate script, 13 selector tests, CLAUDE.md.
- Phase 2: Start and role pages, levels 1 to 3, remembered role and toggle.
- Phase 3: Overview, Journey with play and drawer, Gaps, Decisions, Rules, Contractors, Dispatcher, How to read, search.
- Phase 4: design pass: transit line with M branch above X, card polish, checked at 390, 1024 and 1440px.
- Phase 5: engine cutaway.
- Phase 6: presentation mode, 21 frames, rehearsed with Playwright.
- Phase 7: deployed to Vercel from the existing repo (new private repo not possible from this session).
- Phase 8: demo check script passes; "Demo ready".

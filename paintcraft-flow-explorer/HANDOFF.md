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
- `node scripts/shots.cjs http://localhost:4173/ screenshots start journey how` (screenshots at 390 and 1440px)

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

## 5. What is done (v2: ready guide, 24 Nov 2026)
Heet asked for a ready product, not a discussion draft: simpler to navigate, more interactive, built for phones. So v2 shows how the process runs and leaves out everything that was for discussion.

- Three places only: My steps (role pages), Journey, Guide. Phone: bottom tab bar (My steps, Journey, Search, Guide), search as a top sheet. Desktop: the same three links in the top bar, plus search, Change role and Present.
- Start (#start): role list with step and stage counts, "Your role" marker on the remembered role, a 3-step how-it-works line, Leadership row that opens the journey.
- Role pages (#role-<id>): All steps (timeline, tap to expand before, with and after) or Walk through (one step at a time, progress bar coloured by stage, Back and Next, swipe on phones, arrow keys on desktop). A sticky stage strip follows the scroll and jumps on tap. Customer messages (designed message only) for customer-facing roles; ground rules for the Dispatcher.
- Journey (#journey): transit line with step counts per stage, Play, Prev and Next, swipe between stages on phones, role filter, stage panel (done when, who acts, steps by role, customer at this stage), step sheet with before, with, after and a link to that role's steps.
- Guide (#how): how to use it, the 12 stages with their finish line, and Words used from page 2 of the v4 PDF (src/data/glossary.json).
- Presentation mode: 18 frames (start, surveyor list, tap, walk through, contractor, 12 stages, guide).
- Demo check: scripts/demo-check.cjs passes at 390 and 1440px. It also fails the build of the demo if any gap or decision ID, status label, "gap", "open decision" or "incident code" text appears.
- Design pass with the impeccable (distill, adapt, craft floor) and taste-skill rules: no eyebrow labels, no coloured left borders, one authored SVG icon set instead of text glyphs, 150 to 250ms state motion only, themed selection and caret. Detector run: only finding is Inter, kept because the brief pins it.

Removed from the app (still in the data and the selectors): Overview, Gaps, Decisions, Rules, Contractors, Dispatcher page, Engine cutaway, Legend, the "Show process issues" toggle, status colours and labels, step IDs, gap and decision tags, incident codes, "Told today" and "Field and partner" lines, TBC owners. Old links to removed pages open Start.

Hidden steps: p1b ("Told a date only, not what the visit is for") and e2b ("GBD gets it on WhatsApp only. FA is not sent it") describe a fault, not an action, so src/data/guide.json leaves them out of the guide. paintcraft.json is unchanged.

## 5a. v3 design (24 Nov 2026): Birla Opus look
- Palette read from birlaopus.com CSS: purple #624992 (brand, links, active nav, selection), gold #F5C947 with ink text (main actions: Play, Next step, Walk through, Present), ink #212121, grey #646464, off-white #F9F7F7, lines #E7E4E4. Derived: plum #2E2148 and #4E3A76 for the purple band, lilac #F1ECF8 for soft panels. Font: Poppins (Google Fonts), as on the Birla Opus site. Inter is no longer used. No logo, per the brief.
- Journey colour bar: the 12 stages as segments, coloured where a role acts. On every role card on Start, and large and tappable in the role page header.
- Role page: purple header with role badge and colour bar; stage sections headed by a colour chip with the finish line; every step card shows From and To roles without a tap; tap for the full before, with and after.
- Journey: purple header with gold Play; the 12 stages as colour chips (replaces the transit line); stage panel with a full-colour header and role badges.
- Role initials badges (CU, CC, SV, GB, DL, CT, CA, TQ, FN, SY, DP) are UI labels, not data.
- Stage colours stay exactly as in the JSON; headers add a 16% dark wash so white text passes contrast on the amber stages.
- Impeccable detector: 0 findings.

## 6. Known issues and shortcuts taken
- Dependencies: react, react-dom; dev: vite, @vitejs/plugin-react, typescript, tailwindcss 3, postcss, autoprefixer, vitest, tsx, @types/*.
- Presentation mode enlarges type with CSS `zoom` on main.
- Poppins loads from Google Fonts; offline it falls back to Arial.
- Step text is shown as written in the data. Some lines still read as today's state (for example "Follows up dealers with pending invoices, without a list"); rewriting them needs Heet.

## 7. Deviations from the original brief
- v2 drops brief sections 4.1, 4.4 to 4.8, the Legend, level 3 and the Process view menu, on Heet's instruction (24 Nov).
- Location: `paintcraft-flow-explorer/` inside `Claude-Code-Experiments`, branch `claude/new-session-zyrunm`.
- Before you / After you skip proposed dispatcher calls unless the step itself is a dispatcher call.
- Role pages hide ID references embedded in step text, e.g. "(scope: see OD11)".
- URLs: `#journey?stage=S&step=id`, `#role-<id>?open=stepId&mode=walk`.

## 8. Open questions
- Footer still reads "Draft for discussion, 23 Nov 2026" (brief hard rule). Change it now that this is the ready version?
- Owners for Colour and specification, Milestone payments, and Handover and walkthrough are not named, so no owner shows for them. Lead and Survey show "Heet (to confirm)".
- The Dispatcher role is still described in the data as "Proposed". Keep it in the ready guide?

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
- v3 (24 Nov): Birla Opus palette and Poppins, colour bar, colour chip stages, always-visible From and To, stage chip rail.
- v2 (24 Nov): ready guide. Discussion content removed, bottom tab bar, walk-through mode, stage strip, swipe, Guide with PDF word list.
- Phase 3: Overview, Journey with play and drawer, Gaps, Decisions, Rules, Contractors, Dispatcher, How to read, search.
- Phase 4: design pass: transit line with M branch above X, card polish, checked at 390, 1024 and 1440px.
- Phase 5: engine cutaway.
- Phase 6: presentation mode, 21 frames, rehearsed with Playwright.
- Phase 7: deployed to Vercel from the existing repo (new private repo not possible from this session).
- Phase 8: demo check script passes; "Demo ready".

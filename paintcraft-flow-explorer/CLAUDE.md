# CLAUDE.md

Project: PaintCraft Flow Explorer. Internal Birla Opus tool. Owner: Heet Sanghvi.

Read HANDOFF.md first, then src/data/paintcraft.json.

Rules:
- Content comes only from src/data/paintcraft.json, plus src/data/glossary.json (Words used, page 2 of the v4 PDF). Never invent steps, numbers, people or quotes. If data seems missing, ask Heet.
- Run `npm run validate` and `npm run build` after every change. Both must pass before you say a task is done.
- This is the ready guide (v2): show how the process runs. No gaps, open decisions, status labels, step IDs or incident codes anywhere in the UI. scripts/demo-check.cjs enforces this.
- Role first: role pages show plain steps; tap for before, with and after.
- Colour is never the only signal: stage colour always sits next to the stage name.
- Steps to leave out of the guide go in src/data/guide.json; never edit paintcraft.json.
- Birla Opus look: purple #624992 for brand and selection, gold #F5C947 with ink text for the main action, Poppins. Tokens live in tailwind.config.js; stage colours come only from the JSON.
- No em dashes or en dashes in UI text or docs.
- Static app, no backend, no API keys, unless Heet asks.
- Keep the repo private. Keep noindex on.
- Prefer free hosting and free tiers.
- Heet is terse: report what changed in a few lines, no filler.
- Run commands yourself; do not ask Heet to run terminal commands.

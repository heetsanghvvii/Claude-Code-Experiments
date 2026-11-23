# CLAUDE.md

Project: PaintCraft Flow Explorer. Internal Birla Opus tool. Owner: Heet Sanghvi.

Read HANDOFF.md first, then src/data/paintcraft.json.

Rules:
- Content comes only from src/data/paintcraft.json. Never invent steps, numbers, people or quotes. If data seems missing, ask Heet.
- Run `npm run validate` and `npm run build` after every change. Both must pass before you say a task is done.
- Role first, detail only on request: role pages show plain steps; status, IDs, gaps and decisions appear only when "Show process issues" is on. Never break this.
- Colour is never the only signal: every status is printed in words; gaps and decisions are always explainable on click or hover.
- No em dashes or en dashes in UI text or docs.
- Static app, no backend, no API keys, unless Heet asks.
- Keep the repo private. Keep noindex on.
- Prefer free hosting and free tiers.
- Heet is terse: report what changed in a few lines, no filler.
- Run commands yourself; do not ask Heet to run terminal commands.

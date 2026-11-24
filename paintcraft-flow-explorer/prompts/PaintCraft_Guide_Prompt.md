# PaintCraft guide: build prompt for Google AI Studio and Lovable

This file rebuilds the PaintCraft guide (the ready version, v2) in Google AI Studio or Lovable. Everything below the line "PROMPT STARTS HERE" is the prompt. The data is embedded at the end, so the tool does not need any other file.

## How to use it

**Google AI Studio**
1. Open aistudio.google.com, choose **Build**.
2. Paste everything from "PROMPT STARTS HERE" to the end of this file as one message. Send.
3. When it finishes, open the preview, check the list in section 9, and send any fix as a short follow-up (examples in the last section).
4. Deploy from AI Studio (Deploy app, Cloud Run) or download the code.

**Lovable**
1. Open lovable.dev, start a new project.
2. Paste everything from "PROMPT STARTS HERE" to the end as the first message. If Lovable says the message is too long, send sections 1 to 9 first, then send section 10 (the data) as a second message: "Save this exactly as src/data/guide.json and build from it."
3. Say no if it offers Supabase, login or a database. This app needs none.
4. Publish from Lovable, then set the project to private or workspace only if you do not want a public link.

---

PROMPT STARTS HERE

# Build: PaintCraft guide

Build a small, static web app called **PaintCraft guide**. It shows how one PaintCraft painting site moves from lead to closure, and what each role does at each stage. Build it in one go, from the spec and data below. Do not ask questions; where the spec is silent, choose the simplest option.

## 1. What it is and who uses it

PaintCraft is Birla Opus's end-to-end painting service. A site moves through 12 stages: L Lead capture, S Survey, C Colour and specification, E Estimation and approval, A Contractor assignment, P Pre-site visit, B BOM and project plan, M Milestone payments (runs alongside Execution), X Execution, Q Quality check, H Handover and walkthrough, Z Closure and settlement.

Users: surveyors, field sales (TSM GBD), dealers, contractors, customer associates (CA), the quality team (TQC), the contact center, dispatchers and finance. Most are not technical and open it on a phone. Leadership uses it on a projector.

Core idea: **role first**. A user picks their role and sees only their steps, in the order a site moves. Tapping a step shows who hands work to them and who they hand it to. A first-time user must understand their page with no explanation.

## 2. Hard rules

1. **Use only the data in section 10.** Do not invent steps, people, numbers, stages, messages or definitions. UI labels (button text, headings) are fine.
2. **Static app, no backend.** React + TypeScript + Tailwind. No database, no login, no API calls, no AI calls at runtime. Data is a local JSON file imported at build time.
3. **No em dashes or en dashes** anywhere in the UI. Use commas, colons or "to".
4. **This is a finished guide, not a review.** Never show words like gap, issue, problem, open decision, status, "today", "not happening", step IDs or codes.
5. **Footer on every view**, exactly the `footer` text from the data.
6. Add `<meta name="robots" content="noindex,nofollow">`.
7. Colour is never the only signal: a stage colour always sits next to the stage name.

## 3. Data rules (how to read section 10)

- `journeyOrder` is the stage order. `steps` are already sorted in journey order; keep that order everywhere.
- A step has `id`, `sid`, `stage`, `role`, `text`, `proposedCall`. Steps with the same non-null `sid` are different roles in the same step. `role: "System"` means automatic; display it as "System (automatic)". Never display `id` or `sid`.
- `stages[].owner` can be null: then show no owner line at all.
- `roles` lists every role. The role picker shows all roles except "System".
- `customerMessages[stageLetter]` gives "Customer does" and "Message to the customer".
- `goDeeper[sid]` gives a title. Steps with that `sid` get a "Go deeper: <title>" button that opens a small dialog: "Detail to be added. Owner to supply."
- **Before, with and after** for a step (used on role pages and in the step sheet):
  - Group steps into units: steps sharing a `sid` form one unit; a step with `sid: null` is its own unit. Keep journey order.
  - "With you": the other steps in the same unit, each with its role.
  - "Before you": all steps of the previous unit. "After you": all steps of the next unit.
  - Skip units made of `proposedCall: true` steps when finding before and after, unless the step itself is a proposed call.
  - Empty texts: "This is where the journey starts.", "No one else acts in this step.", "This is the end of the journey."

## 4. Navigation

Three places only, with hash routes so links can be shared:

| Place | Route | Purpose |
|---|---|---|
| My steps | `#start`, `#role-<slug>` | Pick a role, then that role's steps |
| Journey | `#journey?stage=S` | All 12 stages and everyone in them |
| Guide | `#how` | How to use it, the 12 stages, words used |

Role slugs: lower case, spaces to hyphens (`contact-center`, `tsm-gbd`). Role pages also accept `?open=<stepId>` (expand and scroll to that step) and `?mode=walk`.

- **Phone (below 768px):** a fixed bottom tab bar with 4 tabs, icon above label: My steps, Journey, Search, Guide. The active tab is teal with a short bar on top. Search opens a sheet from the top with the search box focused. Add bottom padding to the page so the bar never covers content or the footer. Respect the safe-area inset at the bottom.
- **Desktop:** a sticky top bar, 64px high: "PC" badge and "PaintCraft guide" on the left, then the three links, a search box, a "Change role" button, and a navy "Present" button.
- Remember the chosen role in localStorage (wrap in try/catch). On the next visit with no hash, open that role's page. "My steps" goes to the remembered role, or to `#start`. Any unknown route goes to `#start`.

## 5. Views

### 5.1 Start (`#start`)
- Title "What is your role?" and one line: "Pick your role to see your part of a PaintCraft site, from lead to closure."
- A small numbered line of 3: "Pick your role", "Tap a step to see who hands work to you", "Or walk through your steps one at a time".
- A list of roles (not a grid of big cards): one row each with the role name, its description, and "N steps in M stages" (computed). A chevron on the right. The remembered role gets a small "Your role" pill. Two columns on desktop, one on phone.
- A last navy row spanning the full width: "Leadership or process owner", "See all 12 stages and everyone who acts in them.", opens `#journey`.

### 5.2 Role page (`#role-<slug>`), the main screen
- Header: role name (large), description, and "You act in N steps across M stages."
- A two-option switch: **All steps** | **Walk through**.
- A **sticky stage strip** under the top bar: a horizontally scrolling row of chips, one per stage this role acts in, each with the stage colour dot, stage name and step count. In All steps mode the active chip follows the scroll; tapping a chip scrolls to that stage. In Walk through mode tapping a chip jumps to the first step of that stage.
- **All steps:** a vertical timeline. Consecutive steps of the same stage sit under one stage heading with a colour dot. Each step is a card with the text and a chevron. Tapping expands it inline (not a popup) to show Before you, With you, After you as a short vertical line with three dots (the "With you" dot filled teal), plus the Go deeper button when it applies. One step open at a time. Below the list: a teal button "Walk through my steps one by one".
- **Walk through:** one step at a time.
  - A thin progress bar made of one segment per step, each in its stage colour (past segments half strength, future ones faint). Then "Step 3 of 12".
  - A large card: stage dot and name, the step text in large type, "This stage is done when: <done>", then the Before, With, After line.
  - Back and Next step buttons. On phone they stick to the bottom, above the tab bar. On the last step the Next button reads "You have reached your last step" and is disabled.
  - Swipe left or right on the card to move (ignore mostly vertical drags). Left and right arrow keys work on desktop. The card slides in from the direction of travel (about 220ms).
- For roles in `customerFacingRoles`: a collapsed section "What the customer is told at each stage": for each stage, "Customer does" and "Message to the customer".
- For the Dispatcher role: a collapsed section "Your ground rules" from `dispatcherGroundRules`.

### 5.3 Journey (`#journey`)
- Title "The journey, lead to closure" and the line "Twelve stages. Tap a stage, or play the journey. Milestone payments run alongside Execution."
- Controls: a teal **Play journey** button (Pause while playing, Resume mid-way), Prev and Next, and "Stage 3 of 12". On phone add "Swipe the stage card left or right to move."
- **Journey line:** a horizontal transit-map line. 11 stations on the main line in journey order without M, and M drawn on a short purple branch above Execution, labelled "runs alongside Execution". Each station is a circle with the stage letter, ring and fill in the stage colour (filled when selected), the stage name and "N steps" below. A teal ring marker moves to the selected station. On phone the line scrolls sideways with snap and keeps the selected station centred. A thin teal progress bar under the line.
- Play moves station to station every 2.5 seconds and stops at the end. Arrow keys move between stages. With reduced motion on, no marker animation.
- "Show one role" chips: All, plus every role. Picking a role fades the stations where it has no steps and filters the cards below.
- **Stage panel** for the selected stage: a header tinted with the stage colour, letter circle, stage name, owner (only if not null), and two boxes: "Stage is done when" and "Who acts here" (the roles in that stage). Below: steps grouped by role, as cards. On desktop a side box "The customer at this stage" (Customer does, Message to the customer); on phone it sits below the steps. Swiping the panel moves to the next or previous stage.
- **Step sheet:** tapping a card opens a sheet from the bottom on phone (with a grab handle) or a side panel on desktop. It shows the stage, the role, the step text, then "With them in this step", "Before" and "After" as tappable rows that open that step, the Go deeper button when it applies, and "See all <role> steps" which opens that role page with the step expanded. Escape and a close button close it.

### 5.4 Guide (`#how`)
- Title "How to use this guide", line "One PaintCraft site, from lead to closure, seen from each role."
- Three short blocks: My steps, Walk through, Journey, each with one sentence and a link.
- "The 12 stages": a list with the letter circle, the name and "Done when: ...". Tapping opens that stage in the Journey.
- "Words used": the glossary as term and definition rows, two columns on desktop.

### 5.5 Search
- Searches step text and role names (2 or more letters). Up to 12 results, each with the stage dot, "Role, Stage name" and the text. Picking a result opens that role page with the step expanded; for System steps open the Journey at that stage with the sheet open. No result: "No steps match "x". Try a shorter word." Keyboard: arrows and Enter.

### 5.6 Presentation mode (desktop)
- "Present" button or the P key: full screen if allowed, slightly larger type, a progress bar at the top and a floating bar at the bottom with "3 of 18: label", Prev, Next and "Exit (Esc)". Arrow keys and Space move.
- Frames: Start; Surveyor steps; Surveyor with the third step open; Surveyor walk through; Contractor steps; the 12 Journey stages; Guide.

## 6. Design (Birla Opus look)

- Colours, from the Birla Opus website: purple `#624992` for the brand, links, active navigation and selected items; gold `#F5C947` with ink `#212121` text for the main action on each screen (Play journey, Next step, Walk through my steps, Present); ink `#212121` for text; grey `#646464` for secondary text; off-white `#F9F7F7` and lilac `#F1ECF8` for soft panels; lines `#E7E4E4`. Page tops use a purple band: a gradient from `#2E2148` through `#4E3A76` to `#624992`, white text. Stage colours come only from the data.
- Font: Poppins from Google Fonts (400, 500, 600). Headings 600, not 700 or 800. Titles 30 to 52px, body 16px, nothing under 12px.
- **Journey colour bar:** 12 thin segments in journey order, coloured with the stage colour where a role acts and faint lilac elsewhere. Put it on every role card on Start (with "N steps in M stages" under it), and large in the role page header, where each coloured segment shows its stage letter and is tappable.
- **Role page:** purple header with an initials badge for the role (CU, CC, SV, GB, DL, CT, CA, TQ, FN, SY, DP), the name, description, "You act in N steps across M of 12 stages" and the colour bar. Each stage section starts with a full-width colour chip: the stage colour, the big letter on a slightly darker block, the stage name and "Done when: ...". Each step card shows under its text "From <roles>" and "To <roles>" (from the before and after rule), visible without tapping.
- **Journey:** the 12 stages as a row of paint chips: coloured top with the big letter, white bottom with name and "N steps" (M says "Alongside X"). The selected chip lifts with a purple ring. The stage panel header is filled with the stage colour, with "Stage is done when" and "Who acts here" as badge pills.
- On stage colours, add a 16% black wash behind white text so it stays readable on the amber stages.
- Layout up to 1240px wide. Must work at 390px, 1024px and 1440px. Never any sideways page scroll; only chip rows scroll sideways (hidden scrollbars).
- Taps at least 44px. Visible purple focus ring. Keyboard operable.
- Icons: one simple line icon set (2px stroke), inline SVG or one library. No emoji, no text symbols as icons.
- Motion only for state, 150 to 250ms, ease out; off under `prefers-reduced-motion`.
- Do not use: small uppercase labels above headings, thick coloured left borders on cards, glass effects, illustrations, the Birla Opus logo, or big number tiles.
- Text selection in gold at 45%, caret in purple.

## 7. Files

```
index.html               (title "PaintCraft guide", noindex meta)
src/data/guide.json      (section 10, exactly)
src/data/selectors.ts    (stepsForRole, stagesForRole, stepsInStage, neighbours)
src/components/          (TopBar, BottomBar, Search, StageStrip, StepCard, StepSheet, JourneyLine, StagePanel, Icons)
src/views/               (Start, RolePage, Journey, Guide)
```

## 8. Do not build

No login, no database, no admin, no editing, no dark mode, no charts, no AI features, no analytics, no gap or decision pages.

## 9. Done when (check each one yourself)

- [ ] All 10 role pages open from Start; each shows the right steps in journey order.
- [ ] Tapping a step expands it inline with Before you, With you, After you.
- [ ] Walk through works with buttons, swipe on phone and arrow keys on desktop, and the strip follows.
- [ ] Journey: every station opens its panel, Play reaches stage 12 of 12, role chips dim stations, the step sheet opens and closes.
- [ ] Search finds "OTP" and opens the right step.
- [ ] Bottom tab bar on phone, top links on desktop; the remembered role opens on the next visit.
- [ ] Footer on every view. No em or en dashes. None of these words anywhere: gap, issue, open decision, status, incident code.
- [ ] No sideways scroll at 390px. No console errors.

## 10. Data: save exactly as `src/data/guide.json`

```json
{
 "title": "PaintCraft guide",
 "footer": "PaintCraft end-to-end flow | Birla Opus CX | Draft for discussion, 23 Nov 2026",
 "journeyOrder": [
  "L",
  "S",
  "C",
  "E",
  "A",
  "P",
  "B",
  "M",
  "X",
  "Q",
  "H",
  "Z"
 ],
 "stages": [
  {
   "k": "L",
   "name": "Lead capture",
   "owner": "Heet (to confirm)",
   "done": "Lead qualified, survey booking offered",
   "color": "#14365C"
  },
  {
   "k": "S",
   "name": "Survey",
   "owner": "Heet (to confirm)",
   "done": "Survey complete, data locked",
   "color": "#1F5F8B"
  },
  {
   "k": "C",
   "name": "Colour and specification",
   "owner": null,
   "done": "Specification locked, customer confirmed",
   "color": "#5B6B7F"
  },
  {
   "k": "E",
   "name": "Estimation and approval",
   "owner": "Bharath",
   "done": "Estimate approved, advance payment received",
   "color": "#0F8B8D"
  },
  {
   "k": "A",
   "name": "Contractor assignment",
   "owner": "Ritika",
   "done": "Contractor confirmed and accepted",
   "color": "#B7791F"
  },
  {
   "k": "P",
   "name": "Pre-site visit",
   "owner": "Ritika",
   "done": "Visit complete, details captured in Pulse",
   "color": "#C77D1A"
  },
  {
   "k": "B",
   "name": "BOM and project plan",
   "owner": "Ritika",
   "done": "BOM final, plan loaded",
   "color": "#A0661A"
  },
  {
   "k": "X",
   "name": "Execution",
   "owner": "Ritika",
   "done": "Execution on track, no active issues",
   "color": "#6C5B9E"
  },
  {
   "k": "M",
   "name": "Milestone payments",
   "owner": null,
   "done": "All payments current (runs alongside X)",
   "color": "#7D4E8F"
  },
  {
   "k": "Q",
   "name": "Quality check",
   "owner": "Ritika",
   "done": "QC passed",
   "color": "#3C6E47"
  },
  {
   "k": "H",
   "name": "Handover and walkthrough",
   "owner": null,
   "done": "Customer sign-off, warranty issued",
   "color": "#2E7D6B"
  },
  {
   "k": "Z",
   "name": "Closure and settlement",
   "owner": "Shubham",
   "done": "Site closed, contractor settled",
   "color": "#2F4F4F"
  }
 ],
 "roles": [
  {
   "id": "Customer",
   "desc": "The homeowner who buys the paint job"
  },
  {
   "id": "Contact center",
   "desc": "Birla Opus contact center advisors"
  },
  {
   "id": "Surveyor",
   "desc": "FA, CA or dedicated surveyor who measures the site"
  },
  {
   "id": "TSM GBD",
   "desc": "Field sales (TSM GBD) who owns the dealer and the conversion"
  },
  {
   "id": "Dealer",
   "desc": "Retailer who takes the site and names a contractor"
  },
  {
   "id": "Contractor",
   "desc": "Painting contractor and crew"
  },
  {
   "id": "CA",
   "desc": "Customer associate who runs the site after the contractor starts"
  },
  {
   "id": "TQC",
   "desc": "Team that does the quality check on site"
  },
  {
   "id": "Finance",
   "desc": "Closes dealer payouts"
  },
  {
   "id": "System",
   "desc": "CRM, SAS, Pulse and WhatsApp automation"
  },
  {
   "id": "Dispatcher",
   "desc": "Proposed: contact center person who calls the field every day"
  }
 ],
 "customerFacingRoles": [
  "Customer",
  "Contact center",
  "Surveyor",
  "CA",
  "Dispatcher"
 ],
 "steps": [
  {
   "id": "l1",
   "sid": "L1",
   "stage": "L",
   "role": "Customer",
   "text": "Lead comes in: website, click-to-WhatsApp, call, experience store, UTech, employee",
   "proposedCall": false
  },
  {
   "id": "l1b",
   "sid": "L1",
   "stage": "L",
   "role": "Surveyor",
   "text": "Local lead entered by FA on SAS, or paint consultant on SFA",
   "proposedCall": false
  },
  {
   "id": "l2",
   "sid": "L2",
   "stage": "L",
   "role": "System",
   "text": "Serviceability: pincode first, then address to lat-long against dealer area",
   "proposedCall": false
  },
  {
   "id": "l2b",
   "sid": null,
   "stage": "L",
   "role": "Customer",
   "text": "Gets a not-serviceable message if the check fails",
   "proposedCall": false
  },
  {
   "id": "l3",
   "sid": "L3",
   "stage": "L",
   "role": "Customer",
   "text": "Books a survey slot (within 7 days)",
   "proposedCall": false
  },
  {
   "id": "l3b",
   "sid": "L3",
   "stage": "L",
   "role": "Contact center",
   "text": "Calls and WhatsApps only leads that did not book a slot",
   "proposedCall": false
  },
  {
   "id": "s1",
   "sid": "S1",
   "stage": "S",
   "role": "System",
   "text": "Allocation rule assigns FA, CA or dedicated surveyor (distance, type, capacity)",
   "proposedCall": false
  },
  {
   "id": "s1b",
   "sid": "S1",
   "stage": "S",
   "role": "Surveyor",
   "text": "Gets the survey in SAS and CRM, plus a WhatsApp alert",
   "proposedCall": false
  },
  {
   "id": "d1",
   "sid": null,
   "stage": "S",
   "role": "Dispatcher",
   "text": "Day before: confirm the slot with customer and surveyor",
   "proposedCall": true
  },
  {
   "id": "s2",
   "sid": "S2",
   "stage": "S",
   "role": "Customer",
   "text": "8 AM: WhatsApp and SMS with the survey OTP",
   "proposedCall": false
  },
  {
   "id": "s2b",
   "sid": "S2",
   "stage": "S",
   "role": "Surveyor",
   "text": "1 hour before: WhatsApp reminder with distance to site",
   "proposedCall": false
  },
  {
   "id": "d2",
   "sid": null,
   "stage": "S",
   "role": "Dispatcher",
   "text": "Morning: is the surveyor going?",
   "proposedCall": true
  },
  {
   "id": "s3",
   "sid": "S3",
   "stage": "S",
   "role": "Surveyor",
   "text": "Checks in on SAS with photo and geotag, then enters the customer OTP",
   "proposedCall": false
  },
  {
   "id": "s3b",
   "sid": "S3",
   "stage": "S",
   "role": "Customer",
   "text": "Shares the OTP to start the survey",
   "proposedCall": false
  },
  {
   "id": "s4",
   "sid": "S4",
   "stage": "S",
   "role": "Surveyor",
   "text": "Measures, then picks Economy, Premium or Luxury (system recommends)",
   "proposedCall": false
  },
  {
   "id": "s5",
   "sid": "S5",
   "stage": "S",
   "role": "System",
   "text": "Survey saved in CRM; joins the pending-estimate queue",
   "proposedCall": false
  },
  {
   "id": "d3",
   "sid": null,
   "stage": "S",
   "role": "Dispatcher",
   "text": "No report within 1 to 2 hours: chase the surveyor, then ask the customer how it went",
   "proposedCall": true
  },
  {
   "id": "c1",
   "sid": "C1",
   "stage": "C",
   "role": "Customer",
   "text": "Chooses colours and finishes. Design: by Day 1, latest Day 2",
   "proposedCall": false
  },
  {
   "id": "e1",
   "sid": "E1",
   "stage": "E",
   "role": "Contact center",
   "text": "Builds the estimate from the queue (12 to 15 advisors)",
   "proposedCall": false
  },
  {
   "id": "e2",
   "sid": "E2",
   "stage": "E",
   "role": "Customer",
   "text": "Gets the estimate as a WhatsApp link and by email",
   "proposedCall": false
  },
  {
   "id": "e3",
   "sid": "E3",
   "stage": "E",
   "role": "Contact center",
   "text": "Walkthrough call; if connected, emails TSM and ASM",
   "proposedCall": false
  },
  {
   "id": "e3b",
   "sid": "E3",
   "stage": "E",
   "role": "TSM GBD",
   "text": "GBD forwards the estimate to the FA by hand",
   "proposedCall": false
  },
  {
   "id": "e4",
   "sid": "E4",
   "stage": "E",
   "role": "TSM GBD",
   "text": "GBD or FA calls the customer and follows up open quotes",
   "proposedCall": false
  },
  {
   "id": "d4",
   "sid": null,
   "stage": "E",
   "role": "Dispatcher",
   "text": "Daily GBD call: status of every open estimate",
   "proposedCall": true
  },
  {
   "id": "e5",
   "sid": "E5",
   "stage": "E",
   "role": "Customer",
   "text": "Pays first installment: online, cash via retailer, NEFT or EMI",
   "proposedCall": false
  },
  {
   "id": "e5b",
   "sid": "E5",
   "stage": "E",
   "role": "System",
   "text": "Confirmation to customer with TSM and ASM numbers; WhatsApp to GBD and ASM",
   "proposedCall": false
  },
  {
   "id": "a1",
   "sid": "A1",
   "stage": "A",
   "role": "System",
   "text": "WhatsApp bot sends the GBD the assign-contractor link",
   "proposedCall": false
  },
  {
   "id": "a2",
   "sid": "A2",
   "stage": "A",
   "role": "TSM GBD",
   "text": "GBD calls the dealer to allocate the site",
   "proposedCall": false
  },
  {
   "id": "a2b",
   "sid": "A2",
   "stage": "A",
   "role": "Dealer",
   "text": "Dealer accepts the site and names a contractor",
   "proposedCall": false
  },
  {
   "id": "a3",
   "sid": "A3",
   "stage": "A",
   "role": "TSM GBD",
   "text": "GBD assigns in the portal: recommended contractor first; a reason is needed to pick another",
   "proposedCall": false
  },
  {
   "id": "d5",
   "sid": null,
   "stage": "A",
   "role": "Dispatcher",
   "text": "Assigned? Chase on day 1, escalate at 2 to 3 days. Confirm the TSM SOM owns the site",
   "proposedCall": true
  },
  {
   "id": "a4",
   "sid": "A4",
   "stage": "A",
   "role": "Contractor",
   "text": "Told by phone (Pulse 1.0) or in the app (Pulse 2.0); site should reach his Opus ID",
   "proposedCall": false
  },
  {
   "id": "p1",
   "sid": "P1",
   "stage": "P",
   "role": "CA",
   "text": "CA fixes the pre-site date in Pulse 2.0",
   "proposedCall": false
  },
  {
   "id": "d6",
   "sid": null,
   "stage": "P",
   "role": "Dispatcher",
   "text": "Pre-site fixed? Customer, CA, FA and contractor all informed?",
   "proposedCall": true
  },
  {
   "id": "p2",
   "sid": "P2",
   "stage": "P",
   "role": "CA",
   "text": "Pre-site visit: CA, FA and contractor check scope; Day 1 date and crew size fixed",
   "proposedCall": false
  },
  {
   "id": "p2b",
   "sid": "P2",
   "stage": "P",
   "role": "Contractor",
   "text": "Attends; can decline if the site is not as described",
   "proposedCall": false
  },
  {
   "id": "b1",
   "sid": "B1",
   "stage": "B",
   "role": "CA",
   "text": "BOM handed over; project plan recorded in Pulse 2.0",
   "proposedCall": false
  },
  {
   "id": "d7",
   "sid": null,
   "stage": "B",
   "role": "Dispatcher",
   "text": "Is Pulse updated? Is Day 1 fixed?",
   "proposedCall": true
  },
  {
   "id": "m1",
   "sid": "M1",
   "stage": "M",
   "role": "System",
   "text": "WhatsApp reminder if 2nd installment is unpaid. Pulse checklist opens only at minimum payment (50%)",
   "proposedCall": false
  },
  {
   "id": "m1b",
   "sid": "M1",
   "stage": "M",
   "role": "Customer",
   "text": "Pays the 2nd installment",
   "proposedCall": false
  },
  {
   "id": "x1",
   "sid": "X1",
   "stage": "X",
   "role": "Dealer",
   "text": "Day 0: material reaches site, about 9 AM",
   "proposedCall": false
  },
  {
   "id": "x2",
   "sid": "X2",
   "stage": "X",
   "role": "Contractor",
   "text": "Day 1: contractor checks in on Pulse 2.0",
   "proposedCall": false
  },
  {
   "id": "d8",
   "sid": null,
   "stage": "X",
   "role": "Dispatcher",
   "text": "Did the site start on Day 1?",
   "proposedCall": true
  },
  {
   "id": "x3",
   "sid": "X3",
   "stage": "X",
   "role": "Contractor",
   "text": "Daily check-in and check-out, crew, work done, material scans",
   "proposedCall": false
  },
  {
   "id": "x4",
   "sid": "X4",
   "stage": "X",
   "role": "CA",
   "text": "CA visits every second day",
   "proposedCall": false
  },
  {
   "id": "d9",
   "sid": null,
   "stage": "X",
   "role": "Dispatcher",
   "text": "Past the planned end date? Ask why, and ask for Pulse to be updated",
   "proposedCall": true
  },
  {
   "id": "q1",
   "sid": "Q1",
   "stage": "Q",
   "role": "CA",
   "text": "CA raises QC about 2 days before finish",
   "proposedCall": false
  },
  {
   "id": "q1b",
   "sid": "Q1",
   "stage": "Q",
   "role": "Customer",
   "text": "Pays the final installment; QC stays locked until paid",
   "proposedCall": false
  },
  {
   "id": "q2",
   "sid": "Q2",
   "stage": "Q",
   "role": "TQC",
   "text": "TQC visits within 48 hours and checks the work",
   "proposedCall": false
  },
  {
   "id": "d10",
   "sid": null,
   "stage": "Q",
   "role": "Dispatcher",
   "text": "QC raised on time? QC done?",
   "proposedCall": true
  },
  {
   "id": "q3",
   "sid": "Q3",
   "stage": "Q",
   "role": "Contractor",
   "text": "If QC fails: rework, then TQC checks again",
   "proposedCall": false
  },
  {
   "id": "h1",
   "sid": "H1",
   "stage": "H",
   "role": "CA",
   "text": "Walkthrough and handover with the customer",
   "proposedCall": false
  },
  {
   "id": "h1b",
   "sid": "H1",
   "stage": "H",
   "role": "Customer",
   "text": "Signs off (design: in the app or by OTP; accept with snags allowed)",
   "proposedCall": false
  },
  {
   "id": "z1",
   "sid": "Z1",
   "stage": "Z",
   "role": "CA",
   "text": "Marks the site closed in Pulse",
   "proposedCall": false
  },
  {
   "id": "z2",
   "sid": "Z2",
   "stage": "Z",
   "role": "System",
   "text": "Invoice to customer (automatic); 3rd dealer installment released",
   "proposedCall": false
  },
  {
   "id": "d11",
   "sid": null,
   "stage": "Z",
   "role": "Dispatcher",
   "text": "Closed? Has the dealer raised the invoice?",
   "proposedCall": true
  },
  {
   "id": "z3",
   "sid": "Z3",
   "stage": "Z",
   "role": "Customer",
   "text": "Opus assurance, NPS and referral ask",
   "proposedCall": false
  },
  {
   "id": "z4",
   "sid": "Z4",
   "stage": "Z",
   "role": "Dealer",
   "text": "Raises invoice by OCR upload (dealer must act)",
   "proposedCall": false
  },
  {
   "id": "z4b",
   "sid": "Z4",
   "stage": "Z",
   "role": "TSM GBD",
   "text": "Follows up dealers with pending invoices, without a list",
   "proposedCall": false
  },
  {
   "id": "z5",
   "sid": "Z5",
   "stage": "Z",
   "role": "Finance",
   "text": "Dealer payout closed (balance 20%)",
   "proposedCall": false
  }
 ],
 "customerMessages": {
  "L": {
   "customerDoes": "Raises interest, books a slot",
   "message": "Survey booking confirmed with date and slot (WA + SMS)"
  },
  "S": {
   "customerDoes": "Opens the door, shares OTP",
   "message": "Survey complete; estimate within [X] days"
  },
  "C": {
   "customerDoes": "Chooses colours",
   "message": "Design: colour fixed before Day 1, latest Day 2"
  },
  "E": {
   "customerDoes": "Reviews and pays",
   "message": "Payment received; contractor being assigned"
  },
  "A": {
   "customerDoes": "Waits",
   "message": "Contractor assigned, with name and contact"
  },
  "P": {
   "customerDoes": "Hosts the visit",
   "message": "Pre-site complete; work starts [date]"
  },
  "B": {
   "customerDoes": "Nothing",
   "message": "Day before start: work begins [date], your point of contact"
  },
  "M": {
   "customerDoes": "Pays 2nd and final",
   "message": "Installment due and received, per milestone"
  },
  "X": {
   "customerDoes": "Lives with the site",
   "message": "Work complete; QC requested"
  },
  "Q": {
   "customerDoes": "Present for QC",
   "message": "QC passed; walkthrough next"
  },
  "H": {
   "customerDoes": "Walks the site, signs off",
   "message": "Thank you; warranty attached (WA + Email)"
  },
  "Z": {
   "customerDoes": "Asked for NPS and referral",
   "message": "Closed; NPS link"
  }
 },
 "dispatcherGroundRules": [
  "One call per GBD or SOM a day, covering all their open sites, not one call per site.",
  "An escalation matrix: who the dispatcher escalates to, and when.",
  "A daily summary to leadership.",
  "Confirm the TSM SOM actually owns the site.",
  "Push the field to update the system; the dispatcher does not replace it.",
  "Mapping problems are raised as a ticket, not fixed by hand.",
  "Existing dispatcher view: reassign the person or the time; access by position."
 ],
 "goDeeper": {
  "S1": "Survey allocation logic (distance, surveyor type, capacity)",
  "A3": "Contractor recommendation logic",
  "E5": "Customer payment rules",
  "Q1": "When to raise QC",
  "M1": "Installment schedule",
  "Z5": "Dealer payout rules"
 },
 "glossary": [
  {
   "term": "GBD",
   "def": "Field sales person (TSM) who owns the dealer and the conversion"
  },
  {
   "term": "SOM",
   "def": "Field sales role covering other channels"
  },
  {
   "term": "TSM",
   "def": "Territory sales manager (GBD or SOM)"
  },
  {
   "term": "ASM",
   "def": "Area sales manager, over the TSM"
  },
  {
   "term": "FA",
   "def": "Field associate: surveys at the dealer counter"
  },
  {
   "term": "CA",
   "def": "Customer associate: runs the site after the contractor starts"
  },
  {
   "term": "DS",
   "def": "Dedicated surveyor"
  },
  {
   "term": "TQC",
   "def": "Team that does the quality check on site"
  },
  {
   "term": "Pulse 2.0",
   "def": "New project execution app now rolling out"
  },
  {
   "term": "SAS",
   "def": "Site Assist, the surveyor app"
  },
  {
   "term": "CRM",
   "def": "PaintCraft CRM (PtaaS)"
  },
  {
   "term": "Opus ID+",
   "def": "Contractor app where a site should land"
  },
  {
   "term": "BOM",
   "def": "Bill of material for the site"
  },
  {
   "term": "PEP",
   "def": "Project execution plan"
  },
  {
   "term": "Dispatcher",
   "def": "Contact center person who calls the field every day"
  }
 ]
}
```

PROMPT ENDS HERE

---

## Follow-up prompts (send one at a time if something is off)

- "Check every screen at 390px wide. Fix anything that scrolls sideways, overlaps the bottom tab bar, or has tap targets under 44px."
- "The Before you and After you lists are wrong. Follow the rule in section 3 of my first message exactly, using sid units in journey order."
- "Remove any text that mentions gaps, issues, status or step IDs. Use only the data file."
- "Swipe does not work on the walk-through card. Add touchstart and touchend handlers: move when the horizontal drag is over 50px and larger than 1.5 times the vertical drag."
- "Make the journey line smaller on phones: shorter height, keep the M branch above Execution, keep the selected station centred."

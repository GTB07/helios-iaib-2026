# HELIOS

**StudySprint — Smart Study Planner**  
**Heuristic Engine for Learning, Insights & Organized Study**

> **Submission links**
>
> - **Live app:** [Open HELIOS](https://gtb07.github.io/helios-iaib-2026/)
> - **Source repository:** [GTB07/helios-iaib-2026](https://github.com/GTB07/helios-iaib-2026)
> - **Explanation video:** [Watch on YouTube](https://youtu.be/vGPRR3FeBbg)
>
> The app is fully static: the live link does not depend on any laptop or local server.

HELIOS is a friendly, local-first study planner built for the **IAIB 2026** submission. It turns a week of study sessions into a winding study trail, a diagram of your revision landscape, goal progress, revision signals and a searchable study log. There is no account, server or database — everything lives in the browser.

The app was previously known as StudySprint. The full rebrand keeps the same local-first study data and adds a HELIOS identity, a new sun-and-trail mark, and a user-selectable light or dark appearance.

![HELIOS light overview](docs/screenshots/overview-desktop.jpg)

![HELIOS dark overview](docs/screenshots/overview-dark.jpg)

The visual direction is a solar almanac: a warm paper field, deep night-blue instrument plates, cobalt actions, sun-yellow signals and editorial typography. The dashboard reads like an observatory report — a radial goal dial, a numbered study trail, a subject distribution strip and an indexed session ledger — while the coach becomes a dark local console with a revision landscape. The direction takes inspiration from the [Brilliant Equations & Curves course page](https://brilliant.org/courses/equations-and-curves/?from_llp=advanced-algebra): bold editorial type, rounded containers, bright subject colours and playful, diagram-like data. Light mode keeps the paper-and-ink workspace; dark mode turns it into a midnight observatory without losing the subject-colour system. The implementation, layout, illustrations and copy are original; no Brilliant code, assets or fonts were copied.

## What it does

- **Log sessions** with date, subject, minutes, an optional topic and a 1–5 confidence rating.
- **Keep your history** across refreshes and browser restarts with validated `localStorage` persistence.
- **Edit or delete** any record, with a confirmation step and an undo action after deletion.
- **Search and filter** the full record history by subject, keyword and date range.
- **Track the week** against a configurable goal, with a study trail, subject breakdown and exam countdown.
- **Get smart alerts** generated from the current data, including date-based inactivity, goal shortfall and low-confidence signals.
- **Ask the local coach** with a suggested prompt or by typing a question. The coach routes typed questions about subjects, goals, confidence, avoidance and streaks through transparent local rules — no remote AI.
- **Read the revision landscape** on the coach screen: each subject is a bubble sized by time and ringed with a suggested revision order. Pick a stop to see confidence, recency and a coach note, then log a session for that subject in one click.
- **Choose light or dark appearance** from the header, footer or settings dialog. The choice is saved locally and applied before React loads, so there is no flash of the wrong theme.
- **Open with a solar week** — a short HELIOS orrery animation plays once per browser session. Click, tap or press any key to skip it; reduced-motion users never see it.
- **Download a JSON backup** of your settings, session history and appearance choice from the footer or the settings dialog.

The first visit opens a fictional seven-day sample week so every feature can be explored immediately. Use **Start fresh** to clear it or **Load sample week** to restore the scripted scenario.

## The required features

| Requirement | Where it lives | What it does |
| --- | --- | --- |
| **F1 — Add with validation** | Log session dialog | Validates date, subject, minutes and confidence. Rejects empty, out-of-range, impossible and future dates. |
| **F2 — Persistent history** | Study log | Stores sessions under `helios:state:v1` and validates the saved shape on load. Survives refresh and browser restart. Existing `studysprint:state:v1` data is migrated automatically. |
| **F3 — Edit and delete** | Study log row actions | Prefills an edit dialog; deletion asks for confirmation, shows a toast, and supports undo. |
| **F4 — Search and filter** | Study log toolbar | Free-text search, subject filter, date range presets and custom start/end dates, with reset. |
| **F5 — Goal dashboard** | This week | Weekly target, progress bar, remaining time, active streak, subject breakdown, daily trail and weakest-subject focus. |
| **F6 — Dynamic smart alerts** | Smart alerts panel | Alerts are recalculated from live data whenever a session, goal or setting changes. |

### The two required example alerts

The seeded sample week produces both required strings from its dates and goal:

```text
You haven't studied Science for 3 days. Time to revise it!
You're 7 hours short of this week's target.
```

They are generated by `src/lib/metrics.ts`, not hard-coded as dashboard copy. Editing or adding a session updates the alerts immediately.

## Light and dark mode

- The **header moon/sun button**, the **footer appearance link** and the **Settings → Appearance** control all switch themes instantly.
- The choice is stored under `helios:theme`. On a first visit, HELIOS follows `prefers-color-scheme` and stores that starting choice; after that, the stored choice wins.
- A small inline boot script in `index.html` applies the stored theme before the React bundle mounts. This avoids a first-paint flash and updates the browser `theme-color` metadata.
- Both palettes share the same design tokens. The goal dial, study trail, coach console and revision map are night-blue instrument plates in both themes; the surrounding workspace changes from warm paper to midnight ink.
- The brand mark keeps its sun-yellow rays and green trail dot in both modes, set against a deeper cobalt surface at night.

![HELIOS light revision landscape](docs/screenshots/learning-map-desktop.jpg)

![HELIOS dark revision landscape](docs/screenshots/learning-map-dark.jpg)

## Entrance animation

Opening HELIOS in a new browser session plays a short, theme-aware solar-week sequence. A small sun blooms into an orrery; seven day stops pop onto a dashed weekly arch while a gold tracer runs the route; tiny session sparks settle into the rings; and the `helios.` wordmark lands letter by letter, its period becoming a lit sun. The scene drifts gently with the pointer, then a solar flare and a lift of the curtain reveal the planner. It runs for just over three seconds.

![HELIOS entrance animation](docs/screenshots/intro-desktop.jpg)

- It is scoped with `sessionStorage` under `helios:intro:v1`. Refreshing or navigating inside the app does not replay it; closing the tab and starting a new browser session does.
- Any click, tap or keypress skips it immediately. A new tab counts as a new session.
- `prefers-reduced-motion: reduce` disables the entrance entirely, so the planner opens straight away.
- The animation uses the same paper, cobalt, sun and ink tokens as the light and dark themes. It adds no dependency and makes no network request.

## Sample scenario

The sample data is generated relative to the day it is opened, so the inactivity signal and seven-day view stay reproducible:

| Day | Subject | Minutes | Confidence |
| --- | --- | --- | --- |
| Yesterday | Mathematics | 45 | 3 |
| 2 days ago | English | 35 | 4 |
| 3 days ago | Science | 30 | 2 |
| 4 days ago | History | 25 | 1 |
| 5 days ago | Mathematics | 25 | 4 |
| 6 days ago | Science | 20 | 5 |
| 14 days ago | Computer Science | 50 | 4 |

The default goal is **10 hours**, giving **3h logged / 30% / 7h remaining** in the rolling seven-day window. History has the lowest confidence and becomes the revision target. The fictional exam countdown is set 18 days ahead.

All names, topics and records are fictional sample data. No personal student data is included.

## The revision landscape

The coach screen includes a diagram that turns the saved log into a small learning map. It is built from the same data as the rest of the app, not a separate content library:

- **Bubble size** is the total time logged for that subject.
- **Bubble colour and icon** identify the subject.
- **Five dots** show the average confidence rating across its sessions.
- **Dotted route** orders the subjects by revision priority: lowest confidence first, then the one that has been idle longest.
- **Start here** marks the first stop in that route.
- Selecting a bubble updates the adjacent card with all-time time, this-week time, recency, share of the log and a rule-based coach note. The **Log** button opens the session form with that subject already filled in.

The map shows up to eight subjects, chosen by time logged. The legend repeats the encoding so the diagram is readable without previous knowledge of it.

## Name and identity

**HELIOS** stands for **Heuristic Engine for Learning, Insights & Organized Study**. The acronym describes what the app already does: it turns a simple study log into transparent rules, study signals and an organised plan for the next session.

The mark is a small sun rising over a dashed learning trail: a yellow sun for the weekly target, a white path for the seven-day trail, and a green dot for the next useful stop. The favicon, header wordmark and settings footer use the same mark.

## Run locally

Requires **Node.js 20.19+** (or a newer current release) and npm.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite, usually `http://localhost:5173`.

```bash
npm run build    # Type-check and create a production build in dist/
npm run preview  # Serve the production build locally
npm test         # Run the unit suite
npm run lint     # Run Oxlint
```

## QA scripts

The Playwright scripts expect the preview server at `http://127.0.0.1:4173`:

```bash
npm run build
npm run preview -- --host 127.0.0.1 --port 4173

node scripts/qa-flows.mjs       # entrance, feature flow, theme, storage migration, export
node scripts/qa-responsive.mjs  # six widths plus a dark-theme pass and reduced motion
node scripts/qa-home.mjs        # desktop and mobile screenshot captures
node scripts/qa-docs.mjs        # regenerate the README screenshots, including the entrance
```

## How the numbers work

- **“This week” / last 7 days** = today plus the previous six local calendar days, inclusive. A session six days ago is included; one seven days ago is not. Date math uses local calendar dates rather than UTC timestamps.
- **Weekly goal** is stored in hours and converted to minutes for comparisons. Remaining time is capped at zero once the goal is reached.
- **Weakest subject** uses the lowest confidence score recorded across all saved sessions. Ties are broken by less total time, then by the more recent signal.
- **Inactivity alerts** compare the last studied date for each known subject with today. Only the two longest gaps are surfaced, so Science appears exactly as required in the sample week.
- **Goal alerts** appear whenever total minutes in the current seven-day window are below the target.
- **Streak** counts consecutive calendar days with a recorded session, ending today (or yesterday if today has not been logged yet).
- **Best day** is the highest-minute day inside the current seven-day window.
- **Download** creates `helios-YYYY-MM-DD.json` containing the app name, version, export time, theme, settings and session records.

## Data, privacy and reset

- No login, backend, analytics, cookies or external requests for study data.
- Sessions persist in the browser using `localStorage` key `helios:state:v1`.
- Existing data in the pre-rebrand `studysprint:state:v1` key is read once on load, then written to the new HELIOS key; the legacy key is removed after the next successful save.
- Saved data is shape-checked and sanitized on load; invalid data is ignored and regenerated.
- **Settings → Start fresh** clears the session data while keeping your current goal. **Load sample week** restores the fictional scenario at any time.
- Because storage is browser-local, data does not sync between devices. Clearing site data will erase it.
- The **Download data** action is a plain JSON backup. Nothing is uploaded; the file is created in the browser.

## Design and accessibility

The interface uses a solar-almanac system rather than a generic card grid:

- **Light:** warm paper canvas, cream surfaces, ink text, cobalt actions, sun-yellow emphasis and deep night-blue instrument plates.
- **Dark:** midnight ink canvas, layered navy and charcoal surfaces, brighter cobalt links, sun-yellow signal cards and a quieter amber demo banner.
- **Bricolage Grotesque** for large editorial headings and **DM Sans** for body text and controls.
- A dashboard hero pairs the oversized week statement with a radial **goal dial**, live facts and a subject-distribution stack.
- A signature **study trail** sits on a dark graph-paper instrument plate: seven day-stops joined by a dotted path, sized by minutes and coloured by the day's main subject, with layered terrain shapes and a best-day marker.
- A **revision landscape** on the coach screen: a two-row diagram of subject bubbles connected by a dashed route, with a detail card that explains the signal behind the selected stop. On phones the map becomes a swipeable instrument strip with a visible scroll hint, so the labels stay legible.
- Subject colours, icons and initials carry through the chart, history and revision cards so the week reads at a glance.
- Numbered desktop navigation with an active sun underline, and a four-item floating bottom navigation on phones, with a persistent “Log session” action in the header.
- Layouts checked at `320`, `360`, `390`, `768`, `1024` and `1440` px in light mode, with a dark-mode overflow pass, and no horizontal overflow.
- Keyboard focus states, focus trapping and Escape-to-close in dialogs; skip link to the main content.
- The theme switch is a labelled button with an `aria-pressed` group in Settings, and the header/footer controls use descriptive labels.
- Form errors are associated with fields and announced as alerts.
- `prefers-reduced-motion` reduces transitions and stops the status pulse.
- The trail graphic is decorative and hidden from assistive technology; the same daily values are rendered as accessible text labels aligned under each stop.
- The revision landscape is keyboard-operable: each bubble is a button with an `aria-label` and pressed state, and the detail card is announced as a polite live region. The legend repeats the visual encoding in text.
- Fonts fall back to local sans-serif families if Google Fonts is unavailable.

## Tools and software used

### AI and assistance

- **OpenCode** — AI coding agent used to plan, implement, test and document the project.
- **DeepSeek V4.1 Flash Free** — model powering this OpenCode session.
- No runtime AI, LLM or API is used by the app. The coach is a deterministic local rule engine in `src/lib/coach.ts`.

### Runtime libraries and assets

- **React 19** and **React DOM**
- **lucide-react** icons
- **Bricolage Grotesque** and **DM Sans** fonts, served through Google Fonts under the SIL Open Font License
- Original CSS, SVG favicon, HELIOS sun-and-trail mark, and the StudyTrail and LearningMap SVG/CSS illustrations

### Build, development and QA

- **Vite 8** and the Vite React template
- **TypeScript 7** with strict checking
- **npm** and **Node.js**
- **Vitest** for unit tests
- **Oxlint** for static analysis
- **Playwright** driving local Google Chrome for end-to-end, theme, responsive and screenshot QA
- **Git** and **GitHub** for source control
- **GitHub Actions** and **GitHub Pages** for continuous verification and public static deployment
- **Vercel** configuration included as an alternative static host
- **Google Chrome** for browser testing

### Explanation video

- The required 2–3 minute walkthrough is recorded separately from the app.
- Video recording/editing tools and the unlisted video link are added here after the final export.
- The earlier 30-second Arcade concept teaser is not the submission video.

### Visual reference

- [Brilliant — Equations & Curves](https://brilliant.org/courses/equations-and-curves/?from_llp=advanced-algebra) — visual inspiration for the bright paper palette, editorial type scale, rounded card layout and playful subject-colour coding. Used as a design reference only; no source code, assets, fonts or styles were copied, and no Brilliant content is bundled.

No API keys, credentials or secrets are included in this repository.

## Project structure

```text
helios-iaib-2026/
├── .github/
│   └── workflows/
│       ├── ci.yml                  Unit tests, lint and production build
│       └── pages.yml               GitHub Pages build and deployment
├── docs/
│   └── screenshots/                Light, dark, mobile and entrance captures
├── public/
│   └── favicon.svg                 Sun-and-trail favicon
├── scripts/
│   ├── qa-docs.mjs                 README screenshot generation
│   ├── qa-flows.mjs                End-to-end feature and storage QA
│   ├── qa-home.mjs                 Desktop and mobile smoke screenshots
│   └── qa-responsive.mjs           Width, theme and reduced-motion QA
├── src/
│   ├── components/
│   │   ├── Coach.tsx               Local coach chat and revision landscape
│   │   ├── Confidence.tsx          Confidence selector
│   │   ├── Dashboard.tsx           Weekly goal, trail, alerts and recent log
│   │   ├── EntranceIntro.tsx       Once-per-session solar entrance
│   │   ├── LearningMap.tsx         Interactive subject landscape
│   │   ├── Modal.tsx               Accessible dialog shell
│   │   ├── Records.tsx             Search, filters, edit and delete history
│   │   ├── SessionForm.tsx         Shared add/edit form and validation
│   │   ├── SettingsModal.tsx       Goal, exam, theme, export and reset tools
│   │   ├── StudyTrail.tsx          Seven-day study trail visualisation
│   │   └── Toast.tsx               Lightweight feedback messages
│   ├── lib/
│   │   ├── coach.ts                Deterministic coach response engine
│   │   ├── date.ts                 Local calendar maths and rolling windows
│   │   ├── demo.ts                 Relative-date fictional sample state
│   │   ├── export.ts               JSON backup download
│   │   ├── intro.ts                Entrance session guard
│   │   ├── metrics.ts              Goals, subjects, streaks and alerts
│   │   ├── storage.ts              Storage validation and legacy migration
│   │   ├── subjects.ts             Subject names, normalising and colours
│   │   ├── theme.ts                Theme preference and bootstrapping
│   │   └── types.ts                Shared application types
│   ├── App.tsx                     State, handlers and page composition
│   ├── main.tsx                    React entry point and stylesheet imports
│   ├── index.css                   Tokens, themes and base layout
│   └── ui.css                      Solar-almanac interface layer
├── tests/
│   └── metrics.test.ts             Vitest coverage for dates, goals and alerts
├── .gitignore
├── .nvmrc
├── .oxlintrc.json
├── index.html
├── LICENSE
├── package-lock.json
├── package.json
├── README.md
├── tsconfig.app.json
├── tsconfig.json
├── tsconfig.node.json
├── vercel.json
└── vite.config.ts
```

The CSS is intentionally split into a token/base layer and an interface layer rather than one oversized file. Components and modules are grouped by responsibility; no empty placeholder modules are included.

## Testing coverage

The unit suite covers the rolling seven-day boundary, real and impossible date validation, goal shortfall and percentage, excluded older sessions, subject ordering, weakest-subject selection, required alert copy, alert removal after adding a session, streak behaviour, empty state and exam countdown.

Local end-to-end QA exercises the once-per-session entrance and its skip path, add, validation, refresh persistence, edit, delete/undo, search, subject filters, date filters, goal changes, required alerts, revision-map selection and subject prefill, JSON backup download, start fresh, load sample week, future-date validation and mobile navigation with no browser-console errors. It also checks theme switching and persistence, typed coach questions, the active `helios:state:v1` key, and migration from the legacy StudySprint key. Responsive QA checks every main view, the session and settings dialogs at six widths, runs a dark-theme overflow pass, and includes a reduced-motion pass that confirms the entrance is skipped. The required features are also covered by unit tests for the seven-day window, goal shortfall, weakest subject, required alert copy, alert removal after a recent session, streak and exam countdown. The latest local run passed 15/15 unit tests, the full Playwright feature flow and every responsive viewport from 320px to 1440px in both themes, with no console errors or horizontal overflow.

## Deployment

The public app is live at **[https://gtb07.github.io/helios-iaib-2026/](https://gtb07.github.io/helios-iaib-2026/)** and the source is public at **[github.com/GTB07/helios-iaib-2026](https://github.com/GTB07/helios-iaib-2026)**.

Deployment is handled by **GitHub Pages** using `.github/workflows/pages.yml`; the workflow installs dependencies, runs the unit tests, lints, builds, and deploys `dist/` on every push to `main`. The Pages source is **GitHub Actions**, so there is no committed build output or manual deployment step.

The production build uses a relative asset base, so it works at the project URL without hard-coded root paths. The favicon is relative for the same reason.

No server, database, environment variables or API keys are required. The public link stays live while the repository and Pages site remain public, independently of the laptop used for development.

The downloadable submission archive is **`HELIOS-IAIB-2026.zip`**.

## Known limits

- The app is intentionally single-device and browser-local; it has no account system or sync.
- The theme preference is stored per browser, like the study data.
- The local coach is a transparent rule engine with typed keyword routing, not a conversational external AI. It will say when it cannot map a question instead of inventing an answer.
- Sample data is fictional and should not be used as real academic evidence.
- The JSON download is a backup only; there is no import flow.
- The study trail is decorative; the accessible daily values are rendered as normal text.
- The revision landscape shows the eight most-studied subjects so the diagram stays legible; the full history remains available in the study log.

## License

MIT

---

Built for IAIB 2026 · sample data only · no passwords, API keys or secrets in this repository.

# Design tooling for Goat: evaluation and recommendation

**Author:** `pi` (read-only research). Writes: this file, plus `odd/handoffs/opencode-design-tooling.md`, which the user
requested afterwards.
**Date:** 2026-10-24. Metadata such as stars and dates was fetched that day from the GitHub API and the npm registry.
**Repository snapshot:** the gallery findings were refreshed at `a38223c`.
**Brief:** `odd/handoffs/pi-design-tooling.md`.

---

## Recommendation

**Pick option 4, the in-app component gallery, for the next two weeks.** It already exists: commit `1ce5578` added it at
14:04 on 2026-10-24, while this research was running. So the job for these two weeks is not choosing a tool. It is
making the gallery complete and then using it as the only design review loop.

Why this one and not the others, in one paragraph: every design tool here hands a React Native codebase the same
artefact, which is screenshots, measurements and SVG icons. Each one would also need its own copy of the palette.
Penpot and Open Pencil would need a converted DTCG import. tldraw cannot represent `#C6FF00` at all. The questions open
right now are device questions: how does the neon look on OLED, do 56pt targets work with a thumb, do
`tabular-nums` columns line up. (The `SetRow` width question has since been settled: inline controls do not fit, and
corrections go through `ValueSheet` in `c18c0c1`.) Only the phone answers them, and the gallery is the
phone. It is $0, it already runs on Linux plus Expo Go (gate 7 in `docs/testing-strategy.md`), and it reads
`design/tokens/tokens.ts` directly, so it cannot become a second source of truth.

**Explicitly not doing yet:**

- Do not install or self-host Penpot or Open Pencil, and do not connect any design MCP server.
- Do not write a `tokens.ts` → DTCG exporter. It is the first step towards a second copy of the palette. Write it only
  on the day a design tool is adopted, and then only as generate-only output. Never import back.
- Do not add Storybook for React Native. It is the grown-up version of the gallery, but it adds dependencies and a
  second entry point. Revisit it when there are about 15 primitives or when per-prop controls are wanted.
- Do not snapshot the gallery or add visual-regression tooling. `docs/testing-strategy.md` §5 and
  `odd/tasks/design-space.md` already reject both, for good reasons.
- Do not build click-through prototypes. The real Expo Router screens are a higher-fidelity prototype for a three-tab
  app.
- Do not grow the gallery into screen mockups. It stays a specimen sheet of primitives and states. Screens belong to
  the app.

---

## Comparison table

| | 1. Penpot + MCP | 2. Open Pencil | 3. tldraw + MCP | 4. In-app gallery |
|---|---|---|---|---|
| Licence | MPL-2.0 | MIT (`packages/cloud` is Apache-2.0) | **Not open source:** "tldraw license", development use only. The community MCP servers are MIT. | Ours |
| Stars / last commit / last release | 61.6k / 2026-10-23 / 2.18.4 (2026-10-23) | 9.2k / 2026-10-23 / v0.16.0 (2026-10-14) | SDK: 51.1k / 2026-10-23 / v5.5.2 (2026-10-02). Repos named `tldraw-mcp-server`: 1–3 ★, last code push 2026-03-18 and 2026-06-04 | Commit `1ce5578` (2026-10-24) |
| Self-host on Linux at $0 | ✅ Docker Compose | ✅ Tauri desktop app, PWA, or built from source | ⚠️ tldraw.com is free to use. The SDK is licensed for development only. The official MCP app runs on Cloudflare Workers. | ✅ `expo start` + Expo Go |
| Headless | ❌ The MCP server drives a live browser tab | ⚠️ The CLI works on files. MCP needs the running app. | ⚠️ One community server writes `.tldr` files without a browser | n/a |
| MCP create/read/update: frames / components / tokens | ✅ / ✅ / ✅ through `execute_code` and the Plugin API | ✅ / ✅ / ✅ through 100+ typed tools | Frames ✅ / components ❌ / tokens ❌ | n/a: the TypeScript is the API |
| Import `tokens.ts` | ⚠️ DTCG JSON only, so a converter is needed, and an import replaces the token set | ⚠️ DTCG through a UI dialog, so a converter is needed | ❌ Only 13 named colours | ✅ Imports it directly |
| Click-through prototyping | ✅ Flows, View mode, public share link | ❌ "Not supported yet" | ❌ | ⚠️ The primitives are really interactive. Real routes cover flows. |
| Realistic handoff to React Native | Measurements, screenshots, SVG. The CSS/HTML snippets are unusable in React Native. | Measurements, screenshots, SVG. The JSX/Tailwind export targets the web. | Screenshots | None needed: it is the code |
| Maintenance risk | **Low.** Company-backed, 5 releases in 30 days. The MCP npm package lags (2.15.4 vs 2.18.4). | **High.** Bus factor of 1, pre-1.0, project is 8 months old. | SDK low. MCP servers high. | Low, but it drifts if nobody updates it |
| Second source of truth for colours | Yes, from the first import | Yes, from the first import | Cannot hold the palette at all | No |

---

## Evidence

All "docs read" links point at the exact source file that was read, on the branch named in the link.

### 1. Penpot + official MCP server

- **Repo:** https://github.com/penpot/penpot. MPL-2.0, 61,605 ★, default branch `develop`, last push 2026-10-23.
  Releases: 2.18.0 (2026-09-23), 2.18.1, 2.18.2, 2.18.3, and 2.18.4 (2026-10-23).
- **MCP location:** `mcp/` on `develop`. The last commit touching it is `76a83387d` (2026-10-23).
  The standalone repo https://github.com/penpot/penpot-mcp has `archived: true` and its last push was 2026-03-19.
  The brief says it was archived in Feb 2026; GitHub does not expose the archive date.
- **npm:** `@penpot/mcp` has dist-tags `latest` = 2.15.4 and `next` = 2.17.0 (published 2026-07-08).
  `mcp/package.json` on `develop` says 2.17.0. Penpot itself is at 2.18.4.
- **Docs read:**
  - MCP README: https://github.com/penpot/penpot/blob/develop/mcp/README.md
  - MCP guide: https://github.com/penpot/penpot/blob/develop/docs/mcp/index.md (published at https://help.penpot.app/mcp/)
  - Plugin API types: https://github.com/penpot/penpot/blob/develop/plugins/libs/plugin-types/index.d.ts
  - Design tokens: https://github.com/penpot/penpot/blob/develop/docs/user-guide/design-systems/design-tokens.njk
  - Prototyping: https://github.com/penpot/penpot/blob/develop/docs/user-guide/prototyping-testing/prototyping.njk
    and https://github.com/penpot/penpot/blob/develop/docs/user-guide/prototyping-testing/testing-view-mode.njk
  - Inspect/code: https://github.com/penpot/penpot/blob/develop/docs/user-guide/dev-tools/index.njk
  - Self-host: https://github.com/penpot/penpot/blob/develop/docs/technical-guide/getting-started/docker.md

| Question | Answer |
|---|---|
| Headless or self-hosted on Linux, no paid account? | **Self-hosted: yes.** `docker compose -p penpot -f docker-compose.yaml up -d`, with local accounts on your own instance. **Headless: no.** The MCP server is a local Node process (`npx -y @penpot/mcp@latest`, HTTP on `:4401/mcp`), but every task runs inside a Penpot browser tab with the MCP plugin open over WebSocket. The guide says: "Do not close the plugin's UI while using the MCP server" and "Keep the Penpot tab active". |
| MCP create/read/update for frames, components, tokens? | **Yes, but through code.** Local mode exposes five tools: `execute_code`, `high_level_overview`, `penpot_api_info`, `export_shape` and `import_image`. `execute_code` runs arbitrary Plugin API JavaScript, and that API has `penpot.createBoard()`, `library.local.createComponent()`, `TokenCatalog.addSet()/addTheme()`, `TokenSet.addToken()`, `shape.applyToken()`, `page.createFlow()` and `shape.addInteraction()`. There are no typed per-operation tools. Quality depends on the model; the README recommends "the most capable model" with vision. |
| Import our tokens? | **Not as `.ts`.** Import accepts W3C DTCG JSON (one file, a folder or a zip) and "upload[s] and replace[s] the global token set". We would need a `tokens.ts` → DTCG generator. It also needs a mapping, because `font.display` is an Expo font key (`BarlowCondensed_700Bold`) and not a family/weight pair. No colour gets re-typed, but a second copy exists from the first import, and nothing flows back. |
| Interactive prototyping? | **Yes, the only one of the three.** Interactions with triggers, actions, overlays and animations; flows; View mode; and "a public url … regardless of whether they have a Penpot account". It is a browser prototype. Rendering in iPhone Safari was not tested here. |
| Realistic handoff to React Native? | **Measurements, screenshots and SVG icons.** The Inspect tab gives "code snippets (CSS, SVG, HTML)" and "styles (currently CSS only)". CSS does not paste into `StyleSheet`: there is no cascade, the units differ, and the flex defaults differ. The DTCG export only helps if Penpot is the source, and here it is not. |
| Maintenance risk | **Low** for Penpot: Kaleidos-backed, with many committers (the top five have 9,916 / 2,692 / 2,647 / 1,144 / 1,135 commits). **Medium** for the MCP: the npm package trails the app by a minor version, and the README treats a version mismatch as an incompatibility ("indicates incompatibility, resulting in the display of a warning"). |

### 2. Open Pencil

- **Repo:** https://github.com/open-pencil/open-pencil. MIT, except `packages/cloud`, which is Apache-2.0
  (see `REUSE.toml`). 9,239 ★, created 2026-02-27, last commit 2026-10-23. Latest release v0.16.0 (2026-10-14).
  35 stable releases since 2026-03-01. 170 open issues.
- **Contributors:** `dannote` has 2,927 commits; the next contributor has 117. In the last 100 commits (since
  2026-07-24), `dannote` authored 81.
- **npm:** `@open-pencil/mcp` 0.16.0 and `@open-pencil/cli` 0.16.0, both MIT, published 2026-10-14.
- **Docs read:**
  - README: https://github.com/open-pencil/open-pencil/blob/master/README.md
  - MCP server: https://github.com/open-pencil/open-pencil/blob/master/packages/docs/programmable/mcp-server.md
  - Variables and token import: https://github.com/open-pencil/open-pencil/blob/master/packages/docs/user-guide/variables.md
  - Figma compatibility (prototyping section): https://github.com/open-pencil/open-pencil/blob/master/packages/docs/reference/figma-compatibility.md
  - Roadmap: https://github.com/open-pencil/open-pencil/blob/master/packages/docs/development/roadmap.md
  - Exporting: https://github.com/open-pencil/open-pencil/blob/master/packages/docs/user-guide/exporting.md

| Question | Answer |
|---|---|
| Headless or self-hosted on Linux, no paid account? | **Yes on Linux, partly headless.** It ships as a Tauri desktop app ("Linux with WebKitGTK 2.40+"), a PWA, or `bun run dev` from source. No account is needed, and Cloud is optional (`VITE_OPENPENCIL_CLOUD=off`). The **CLI** is headless on files (`openpencil eval design.fig … -w`, `export`, `analyze`, `variables`). The **MCP server** is not: "The stdio server discovers the running OpenPencil app … Make sure the desktop app is open with a document loaded." Official builds send "one anonymous ping a day", which can be turned off. |
| MCP create/read/update for frames, components, tokens? | **Yes, and the best-typed of the three.** Over 100 tools, including `create_shape` (`FRAME`, …), `render` (JSX → nodes), `update_node`, `delete_node`, `create_component`, `create_instance`, `node_to_component`, `create_variable`, `set_variable`, `delete_variable`, `bind_variable` and `create_collection`. Variables are its tokens. |
| Import our tokens? | **Not as `.ts`.** "Import design tokens" in the toolbar takes W3C DTCG files, Figma exports or Tokens Studio themes. It merges: same-name variables are updated, the rest are added, and nothing is deleted. It needs the same converter as Penpot, or an agent calling `create_variable` from `tokens.ts`. Either way, that is a second copy. |
| Interactive prototyping? | **No.** The compatibility matrix lists "Prototype connections", "Prototype flows", "Overlays" and "Present & play prototypes" as 🔲 "Not supported yet". The roadmap files prototyping under **Later → Product depth**. "Behaviours" turn a single component into a live Reka UI control. That is component interactivity, not screen flows. |
| Realistic handoff to React Native? | **Measurements, screenshots and SVG icons.** Exports cover PNG/JPG/WEBP/SVG/PDF/PPTX/HTML, "JSX/Tailwind", Storybook stories, CSS variables and a Tailwind v4 theme. All of it targets the web DOM. Tailwind-JSX would need a `div`→`View` rewrite and would bypass `tokens.ts`. |
| Maintenance risk | **High.** It is very active (a release roughly every week), but it is pre-1.0, eight months old, describes itself as "Active development … rough edges", and has a bus factor of one. |

### 3. tldraw + tldraw MCP server

- **Repo:** https://github.com/tldraw/tldraw. 51,067 ★, last commit 2026-10-23, latest release v5.5.2 (2026-10-02).
  GitHub reports the licence as `NOASSERTION`.
- **Correction to the brief: tldraw is not open source.** https://github.com/tldraw/tldraw/blob/main/LICENSE.md allows
  use in "Development Environments" and forbids "Production Environments" without a licence key. It also states:
  "The Software includes technical measures to verify License Key validity … and ensure proper watermark display.
  The Software may collect and transmit usage data."
- **There is no single "tldraw-mcp-server".**
  - The official option is `apps/mcp-app` inside the monorepo, with 49 commits since 2026-03-03 and the last on
    2026-09-30. README: https://github.com/tldraw/tldraw/blob/main/apps/mcp-app/README.md. It is a Cloudflare Worker
    plus a Durable Object, exposes `search` and `exec` (JavaScript against the live editor), and renders the canvas
    as an MCP Apps iframe widget. Running it locally means building the monorepo and running `pnpm dev`
    (`localhost:8787`). The README also says: "The Add custom connector option is not available on the free plan" of
    Claude Desktop.
  - https://github.com/chindris-mihai-alexandru/tldraw-mcp-server: MIT, 1 ★, one contributor with 29 commits,
    created 2026-05-04, last push 2026-06-04, no releases. It needs a local canvas server plus a browser, and its
    `color` parameter is one of 13 names.
  - https://github.com/AndresMuelas2004/tldraw-mcp-server: MIT, 3 ★, 2 commits on a single day (2026-03-18), no
    releases. Pure Node: it writes `.tldr` files and has `tldraw_create_frame`.
  - GitHub search shows October `updatedAt` values for both community repos. That field is metadata. `pushed_at` is
    the code date.
- **Colour model:** https://github.com/tldraw/tldraw/blob/main/packages/tlschema/src/styles/TLColorStyle.ts has 13
  named colours (`black`, `grey`, `light-violet`, `violet`, `blue`, `light-blue`, `yellow`, `orange`, `green`,
  `light-green`, `light-red`, `red`, `white`). Adding new names means extending `TLThemeDefaultColors` in a custom SDK
  build.

| Question | Answer |
|---|---|
| Headless or self-hosted on Linux, no paid account? | tldraw.com works in a Linux browser for free. Self-hosting the SDK is fine for internal development under its licence. The official MCP is built for Cloudflare and needs an MCP client that supports MCP Apps. The `AndresMuelas2004` server is headless. |
| MCP create/read/update for frames, components, tokens? | **Frames and shapes only.** tldraw has no component/instance model and no tokens. |
| Import our tokens? | **No.** It cannot even re-type them: `#C6FF00`, `#0A0B0D` and the rest have no slot outside the 13-name enum unless you write a custom SDK app. |
| Interactive prototyping? | **No.** Arrows bind shapes; they do not navigate. Nothing in the material read offers click-through. |
| Realistic handoff to React Native? | **Screenshots only.** PNG/SVG/PDF of wireframes, or `.tldr` JSON. |
| Maintenance risk | The SDK is company-backed and active. The repos literally named `tldraw-mcp-server` are high risk: one maintainer each, 1–3 ★, no releases, and no code pushes in 4–7 months. The official `mcp-app` is active, but it is a hosted product surface, not a local tool. |

### 4. In-app component gallery (`/gallery`)

- **What exists:** commit `1ce5578` (2026-10-24 14:04, author `samrdx`) adds `app/gallery.tsx`,
  `src/features/gallery/gallery-screen.tsx` (224 lines), the Ajustes entry "Galería de componentes" and
  `odd/tasks/design-space.md`. `app/_layout.tsx` registers `<Stack.Screen name="gallery" …/>`. It is on `samrdx/pi`
  and `main`. Later commits in the same session changed it: `0901e2e` added a safe-area inset and readable section
  titles, `c18c0c1` added a `ValueSheet` specimen, and `a38223c` added a header back control.
- **How it reads tokens:** `import { color, font, fontSize, lineHeight, radius, size, space } from '@/ui/theme'`, which
  re-exports `design/tokens/tokens.ts` (`src/ui/theme.ts`). There are no copies.

| Question | Answer |
|---|---|
| Headless or self-hosted on Linux, no paid account? | Yes. `npx expo start` on Linux, Expo Go on the iPhone. It is the existing gate 7 loop. |
| Create/read/update? | Any coding agent edits the TypeScript, and `tsc`, `biome` and `jest` gate every change. No MCP is needed. |
| Import our tokens? | It *is* our tokens. Change `tokens.ts` and Fast Refresh shows the change on the phone. |
| Interactive prototyping? | The primitives are really interactive: steppers change values, press states and haptics are real, and RestTimer `+15s`/`Skip` work. There are no click-through screen flows; the real routes in `app/` are the flow prototype. |
| Realistic handoff to React Native? | None. It already is React Native, with real fonts, real `tabular-nums`, real 56pt targets and real OLED black. |
| Maintenance risk | It drifts when a primitive gains a prop or state and nobody adds a specimen. `tsc` catches broken props but not missing states. |

**Where it is weaker than a design tool:** divergent exploration ("what if the session screen were a horizontal
pager?"), side-by-side comparison of variants, and annotation or comments. Every iteration is a code change. Fast
Refresh makes each one take seconds, but someone still has to write it. For *reviewing and iterating on the look of
an existing system*, which is convergent work, those weaknesses barely matter. The rules in `design/brand/brand.md`
are perceptual rules about a real screen: "lastima al leer 20 series seguidas", "aplasta la elevación en OLED",
"una mano transpirada". A canvas on a Linux monitor cannot check any of them.

**Gap review of the gallery as committed**, against the brief's "every primitive with every state, driven by the real
tokens". These are observations only. `pi` does not own `app/**` or `src/features/**` (see `odd/tasks/phase-2-core.md`).

| Area | Covered | Missing |
|---|---|---|
| Colour | 8 swatches | `inkMuted`, `accentPressed`, `accentSubtle`, `warning`, `success`. The names are typed by hand, so a new token is silently left out. Iterating `Object.entries(color)` would close this. |
| Type | `displayXl`, `title`, `headline`, `body`, `caption` | `display` (44), `callout` (15) and `micro` (11) appear only incidentally (page title, lede, footer), never as labelled specimens. No aligned `tabular-nums` weight column, even though brand.md calls that its "regla crítica". |
| Button | primary, secondary, destructive, disabled primary | Disabled secondary and destructive, `borderless` destructive (the sheet variant), `icon`. |
| Card | plain, bordered | Pressable (`onPress`), a card with `children`. |
| Stepper | kg, reps | `disabled`, `min`/`max` boundaries. |
| SetRow | pending, active, completed, plus a `ValueSheet` specimen | — (`c18c0c1` replaced inline correction controls with `ValueSheet`). |
| RestTimer | one mid-countdown state | `0` s, a long duration such as 3:00. |
| PRBadge | all three `PersonalRecordKind`s | — |

Three contract issues are still present at `a38223c`:

1. **The gallery ships in production.** The footer says "No se publica", but `__DEV__` appears nowhere in `app/` or
   `src/`. Both the route and the Ajustes entry ship in release builds.
2. **The testID contract is broken.** `` `gallery-section-${title.toLowerCase()}` `` produces
   `gallery-section-tipografía` (not ASCII). Since `0901e2e` it also produces `gallery-section-set row`,
   `gallery-section-rest timer` and `gallery-section-pr badge`, which contain spaces. All of them violate rule 2 in
   `docs/testing-strategy.md` §1 (`src/features/gallery/gallery-screen.tsx:11`).
3. **There is arithmetic on tokens.** The Ajustes entry uses `borderWidth: 1` and `minHeight: space.xxxl + space.lg`.
   That is the pattern `odd/tasks/phase-2-core.md` review finding 1 removed, and `size.hairline` exists for exactly
   this.

---

## Why the other three are rejected for now

- **Penpot** is the strongest design tool here. It is open source, self-hostable, has real MCP create/read/update
  including tokens, and is the only one with real prototyping. It is rejected for these two weeks because:
  - Adopting it starts with importing a converted copy of the palette, which breaks the "one source of truth"
    constraint on day one.
  - Its code handoff is CSS for an app that has no CSS.
  - The MCP needs a live browser tab and a matching npm version.
  - Docker self-hosting is infrastructure to babysit for a one-person design loop.

  **Revisit Penpot first** if either trigger below fires.
- **Open Pencil** has the nicest MCP surface, but it has no prototyping, its exports target the web only, its MCP
  needs the app running, and it has a bus factor of one at v0.16. It is worth re-checking in six months.
- **tldraw** fails the brief's own premise, because it is not open source. It has no tokens and no components, its
  colour enum cannot show the palette, and the servers named `tldraw-mcp-server` are dormant single-maintainer repos.
  Plain tldraw.com in a browser, without any MCP, is still fine for throwaway flow sketches in greyscale.

**Triggers to reopen this decision:**

1. Someone who designs but does not write code joins.
2. The work becomes divergent exploration of screens that do not exist yet, such as onboarding or history charts.

If either fires, adopt Penpot self-hosted, with a generate-only `tokens.ts` → DTCG script and a rule that Penpot
never edits a token.

---

## Risks of the recommendation

| Risk | Likelihood | Mitigation |
|---|---|---|
| The gallery reaches production users (no `__DEV__` gate) | Certain today | Owner gates the Ajustes entry with `__DEV__` and makes `app/gallery.tsx` redirect when `!__DEV__`. |
| The gallery drifts from the primitives, so a new variant is never reviewed | Medium | Rule: a commit that adds a variant or state to a primitive adds its specimen in the same commit. This mirrors the "tests in the same commit" rule. Generate the colour and type specimens from the token objects. |
| Weak at divergent exploration, so radical layout ideas cost code | Medium | Sketch in greyscale on paper or tldraw.com. Build only the chosen direction, in the gallery. |
| Expo Go version coupling: when the App Store build of Expo Go moves past SDK 58, the loop breaks | Medium, already accepted | Gate 7 has the same exposure. Upgrade the SDK or move to a development build when it happens. |
| Taste is a single reviewer's ("the UI is one person's taste", testing-strategy §5) | Inherent | The gallery makes review cheap, not objective. Keep the token contrast tests and RNTL touch-size assertions as the objective floor. |
| The tool market moves (Open Pencil prototyping, Penpot MCP maturing) | Medium | Re-run this evaluation at the end of the two weeks or when a trigger fires. Do not adopt mid-sprint. |

---

## How we would actually use it on Monday morning

1. **Open it on the phone.** On the Linux box, run `npx expo start`, or `npx expo start --tunnel` if the iPhone is on
   another network. Scan the QR code with the iPhone camera to open Expo Go, then go to **Ajustes → Galería de
   componentes**.
2. **Do one review pass in gym conditions.** Brightness at maximum, then at minimum. Use one hand, thumb only. Read
   the SetRow section as if it were set 18 of 20. Check it against the checklist at the end of
   `design/components/components.md`:
   - Neon appears only as an accent.
   - Numbers line up.
   - No control is under 56pt.
   - The active bar is visible.
   - Disabled text is legible but never carries information.
3. **The `SetRow` width question is already settled.** `docs/ux-flow-rules.md` §3 says no inline control fits the 64px
   row at 411dp, and `c18c0c1` moved correction to `ValueSheet`. `pi`'s independent estimate agrees: about 480pt
   needed for two inline steppers against about 360pt available. So the first real job is to review the `ValueSheet`
   specimen in gym conditions: one hand, a control reachable at the bottom of the screen, and closing with "Listo".
4. **Iterate through the token owner, never in a tool.** A visual change is an edit to `design/tokens/tokens.ts` (owned
   by `opencode`, see testing-strategy §4) or to a primitive. Fast Refresh shows it on the phone. `npm run verify` runs
   the contrast and grid tests. Commit.
5. **Close the specimen gaps in one small commit.** The owner of `src/features/**` and `app/**` does this. Use the gap
   table above plus the three contract issues: the `__DEV__` gate, ASCII kebab-case testIDs, and `size.hairline`.
6. **Friday of week 2:** decide whether either trigger fired. If neither did, keep the gallery and close this
   research. If one did, start Penpot self-hosted with a generate-only token export, and nothing else.

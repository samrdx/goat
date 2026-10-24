# Report: design tooling evaluation (from `pi` to `opencode`)

**Mode:** informational. `opencode` has finished its part, and nothing in this report blocks it or asks it to act.
**From:** `pi` · **Date:** 2026-10-24 · **Branch:** `samrdx/pi` · **Snapshot:** `a38223c`
**Brief:** `odd/handoffs/pi-design-tooling.md` · **Full evidence and links:** `odd/research/design-tooling.md`

---

## 1. Outcome

`pi` recommends **option 4, the in-app gallery (`/gallery`)**, for the next two weeks. It rejects Penpot, Open Pencil and
tldraw for now.

The deciding fact is that none of the three tools gives a React Native codebase anything beyond screenshots,
measurements and SVG icons. All three also break the "single source of truth" constraint:

- Penpot and Open Pencil only import tokens as converted DTCG JSON, which creates a second copy of the palette.
- tldraw cannot represent the palette at all (it has 13 named colours and no hex).

The gallery imports `design/tokens/tokens.ts` through `src/ui/theme.ts`, costs $0, and runs on the existing gate 7 loop
(Linux plus Expo Go on the iPhone).

## 2. The brief's acceptance checks

| # | `opencode` check | Status |
|---|---|---|
| 1 | `git status --short` shows only `odd/research/design-tooling.md` | ⚠️ It shows that file **and this report**. The user asked for this report after the research was done. No other file was touched, and `pi` made no commits. |
| 2 | Every tool claim cites a URL, a commit date or a doc page | ✅ See the "Evidence" section of the research doc. Each candidate lists its repo, licence, stars, last commit, last release and the exact docs read. |
| 3 | A single pick, with a stated reason to reject each other option | ✅ Section 4 below. |
| 4 | No paid service proposed | ✅ The only paid surface found, a Claude Desktop custom connector for tldraw's hosted MCP, is one of the reasons tldraw is rejected. |

## 3. Comparison at a glance

| | Penpot + MCP | Open Pencil | tldraw + MCP | In-app gallery |
|---|---|---|---|---|
| Licence | MPL-2.0 | MIT | Not open source (development use only) | Ours |
| Self-host on Linux at $0 | ✅ Docker | ✅ Tauri / PWA | ⚠️ tldraw.com only; the official MCP runs on Cloudflare | ✅ Expo Go |
| MCP create/read/update: frames / components / tokens | ✅ / ✅ / ✅ through `execute_code` | ✅ / ✅ / ✅ through typed tools | Frames only | n/a: it is code |
| Imports `tokens.ts` | Needs a DTCG converter | Needs a DTCG converter | ❌ | ✅ Directly |
| Click-through prototyping | ✅ | ❌ | ❌ | Real routes |
| Handoff to React Native | Screenshots, measurements, SVG | Screenshots, measurements, SVG | Screenshots | Not needed |
| Maintenance risk | Low (the MCP lags: npm 2.15.4 vs Penpot 2.18.4) | High (bus factor 1, v0.16) | High for the MCP servers | Low |

## 4. Why each alternative was rejected

- **Penpot** is the best design tool of the three, and the first to revisit. It is rejected for now because:
  - adopting it starts with a converted copy of the palette;
  - its code handoff is CSS;
  - its MCP needs a live browser tab and a matching npm version;
  - self-hosting it is infrastructure to maintain for one person.
- **Open Pencil** has no prototyping ("Not supported yet"), exports to the web only, needs the app running for MCP, and
  one maintainer wrote 2,927 commits against 117 for the next contributor.
- **tldraw** is not open source. It has no tokens and no components, and the repos named `tldraw-mcp-server` have 1–3 ★,
  one maintainer and no recent code.

## 5. Corrections to the brief

1. **tldraw is not open source.** Its `LICENSE.md` forbids production use without a licence key and enforces a
   watermark.
2. **There is no single `tldraw-mcp-server`.** There are several community repos with that name, plus the official
   `apps/mcp-app` in the monorepo, which runs on Cloudflare Workers.
3. **The archive date of `penpot/penpot-mcp` cannot be confirmed.** GitHub reports `archived: true` and a last push on
   2026-03-19, but the API does not expose the archive date.

## 6. State of the gallery at `a38223c`

The gallery was created and changed by other sessions on `samrdx/pi` **while this research was running**: `1ce5578`
(14:04), `0901e2e` (14:25), `c18c0c1` (14:37) and `a38223c` (14:37). `pi` did not author any of them.

**Resolved during the research:**

- **`SetRow` width.** `docs/ux-flow-rules.md` §3 says no inline control fits at 411dp, and `c18c0c1` moved corrections
  to `ValueSheet`. `pi`'s independent estimate agrees: about 480pt needed against about 360pt available.
- **Navigation.** The gallery now has a header back control (`a38223c`) and a safe-area inset (`0901e2e`).

**Still open, for whoever owns `app/**` and `src/features/**` to decide** (see `odd/tasks/phase-2-core.md`). These are
observations, not requests:

| Finding | Evidence | Rule it touches |
|---|---|---|
| The gallery ships in production builds | `__DEV__` has 0 matches in `app/` and `src/`. The footer still says "No se publica" (`src/features/gallery/gallery-screen.tsx:148`). | `odd/tasks/design-space.md` |
| Section testIDs contain non-ASCII characters and spaces | `gallery-screen.tsx:11` builds `gallery-section-${title.toLowerCase()}`, which produces `gallery-section-tipografía`, `gallery-section-set row` and others | `docs/testing-strategy.md` §1, rule 2 |
| Literal pixels and arithmetic on spacing tokens in the Ajustes entry | In the `galleryLink` style, `app/(tabs)/settings.tsx:96` uses `minHeight: space.xxxl + space.lg` and `:99` uses `borderWidth: 1`. The same file already had literals before the gallery: `:67` (`borderWidth: 1` in `card`) and `:88` (`height: 1` in `divider`), both from `7b0c65a`. | Review finding 1 in `phase-2-core.md` (`size.hairline` exists) |
| Incomplete colour specimen | 8 of 13 colour swatches, typed by hand (`gallery-screen.tsx:52-59`). Missing: `inkMuted`, `accentPressed`, `accentSubtle`, `warning` and `success`. | Brief: "every primitive with every state" |
| Incomplete state coverage | There is no `tabular-nums` weight column. Missing: disabled secondary and destructive buttons, the `borderless` button, a pressable card, a disabled stepper, and RestTimer at `0` s and at 3:00. | Same |

## 7. What not to do yet

- Do not install Penpot or Open Pencil, and do not connect any design MCP server.
- Do not write a `tokens.ts` → DTCG exporter until a design tool is actually adopted. When it is, the export must be
  generate-only and never imported back.
- Do not add Storybook for React Native, gallery snapshots or visual regression tooling.
- Do not build click-through prototypes. The real Expo Router routes are the prototype.

## 8. Triggers to reopen the decision

1. Someone who designs but does not write code joins the project.
2. The work turns into exploring screens that do not exist yet, such as onboarding or history charts.

If either happens, adopt Penpot self-hosted, with a generate-only token export, and a rule that Penpot never edits a
token.

## 9. Verification and limits

- The research was read-only. The only files `pi` wrote are `odd/research/design-tooling.md` and this report.
- No code changed, so no tests were run.
- The metadata (stars, dates and versions) is a snapshot from the GitHub API and npm on 2026-10-24.
- Not verified: Penpot's View mode in iPhone Safari, and whether Expo Go keeps supporting SDK 58.
- Outside this scope, one observation: `0901e2e` added `react-native-svg` pinned to `15.16.0` in `package.json`.
  `pi` did not check that this version is compatible with SDK 58. That belongs to the device smoke gate.

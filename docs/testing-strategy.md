# Goat — Testing Strategy & Feedback Loop

## 0. The loop

Every change walks this ladder, cheapest first. A failure stops the line; you never
pay for E2E when a type error already caught it.

| # | Gate | Tool | Target time | Blocks whom |
|---|------|------|-------------|-------------|
| 1 | Types | `tsc --noEmit` (`npm run typecheck`) | < 3 s | everyone |
| 2 | Style | `biome check .` (`npm run lint`) | < 0.5 s | everyone |
| 3 | Unit | `jest` (`npm test`) | < 1 s | everyone |
| 4 | Component | Jest + RNTL | < 10 s | `antigravity` |
| 5 | Data integration | Jest + in-memory SQLite | < 5 s | `pi` |
| 6 | E2E | Maestro on Android emulator | minutes | `opencode` |
| 7 | Device smoke | Expo Go on the personal iPhone | minutes | `opencode` |

`npm run verify` runs gates 1–3 in one shot. It is the minimum bar before any commit.

Gates 4–5 belong to the owning worktree and must pass there before a branch is
handed to `opencode`. Gate 6 runs only against integrated `main`, never against a
half-merged branch.

## 1. `testID` and accessibility contract

These IDs are a **public contract of the UI layer**. Renaming one is a breaking
change: update the tests in the same commit, never in a follow-up.

### Rules

1. Every interactive element carries `accessibilityRole` + `accessibilityLabel`
   in neutral Spanish + a `testID`.
2. `testID` format is `{screen-or-component}-{element}` in kebab-case, lowercase,
   ASCII. Never derive it from user content or from an array index.
3. Dynamic instances append a stable suffix: `set-row-weight-1`, `set-row-check-2`
   where the number is the set number, not the list position.
4. Queries in RNTL go in this order and stop at the first that works:
   `getByRole` → `getByLabelText` → `getByText` → `getByTestId`.
   `testID` is the escape hatch, not the default.
5. A component that renders numbers always uses `fontVariant: ['tabular-nums']`;
   assert it in component tests so a style refactor cannot drop it silently.

### Canonical IDs (current)

| Screen / component | `testID` | Role |
|---|---|---|
| Today — brand header | `home-brand` | header |
| Today — primary CTA | `home-start-session` | button |
| Today — empty state | `home-empty-state` | text |
| Tabs — navigation | `tab-home`, `tab-explore`, `tab-history`, `tab-measures`, `tab-more` | tab |
| History — empty state | `history-empty-state` | text |
| Settings — unit row | `settings-unit` | text |
| Settings — rest timer row | `settings-rest-timer` | text |
| Workout — shell | `workout-shell`, `workout-session-id` | text |
| Exercise — shell | `exercise-shell`, `exercise-id` | text |

Reserved for the next phases: `set-row-{n}`, `set-row-weight-{n}`, `set-row-reps-{n}`,
`set-row-check-{n}`, `rest-timer-countdown`, `rest-timer-skip`, `rest-timer-add-15`,
`pr-badge-value`, `exercise-picker-search`.

## 2. What each layer proves

| Layer | Proves | Does not prove |
|---|---|---|
| Types | Shapes line up across worktrees | Any runtime behavior |
| Unit (domain) | PR math, 1RM estimate, volume aggregation are correct | That anything calls them |
| Unit (tokens) | Palette meets WCAG AA/AAA, 4pt grid, touch minimums | That screens use the tokens |
| Component (RNTL) | A screen renders, responds, and is accessible for one interaction | Navigation between screens |
| Data integration | Repositories honor their interface against real SQLite | UI wiring |
| E2E (Maestro) | The user journey works on a real Android runtime | iOS rendering |
| Device smoke | iOS Expo Go does not break | Anything exhaustive |

## 3. Additional test types worth adding

Ranked by value for this app. Adopt in this order.

1. **Repository contract suite** — one shared test file that runs the same
   assertions against every `SessionRepository` implementation. It is the cheapest
   way to keep `pi` honest when a second adapter (sync) appears later.
2. **Migration tests** — every Drizzle migration must apply to an empty database
   *and* to a database seeded by the previous migration. This is the highest-risk
   area of the whole app: a broken migration destroys real training data.
3. **Kill-recovery test** — start a session, log two sets, drop the connection,
   reopen, assert the sets survive. It encodes the promise that the active session
   lives in SQLite, not in memory.
4. **Timer tests with fake timers** — `jest.useFakeTimers()` and assert the rest
   timer's remaining seconds at 0 s, 45 s, 90 s and after `+15 s`. Never use real
   sleeps.
5. **Accessibility assertions** — `toHaveAccessibleName`, `toBeEnabled`, and a
   size check that no control falls under `size.touchMin`. Cheap, catches the most
   likely regression in a dark UI.
6. **Golden tests for `PRBadge` and `SetRow`** — snapshot the rendered tree for
   these two only. Snapshotting whole screens produces noise; snapshotting
   primitives catches unintended visual drift.
7. **Bundle budget check** — assert the exported font/asset payload stays under a
   threshold. This already paid off once: importing the font package index pulled
   ~15 MB of unused weights, and per-weight imports brought it to 1.2 MB.
8. **Property-based tests for 1RM** — with `fast-check`, assert monotonicity:
   more weight or more reps can never lower the Epley estimate. Optional, but it
   is the one place a weird edge case would be invisible to example-based tests.
9. **Maestro flows** — start session → log 3 sets → close → see the PR. One flow,
   not ten; E2E is expensive and flaky by nature.

## 3.1 E2E: what actually runs

One flow, `.maestro/core-loop.yaml`, against the Android emulator:

```bash
npm run e2e
```

It clears the app state, launches the debug build — which connects to Metro by itself
once `adb reverse` is set, so there is no dev-client URL involved — starts a workout,
adds `Press banca` through the search field, confirms the prefilled set, waits for the
rest timer, finishes the workout, and then expands the session in Historial to assert
the exercise and the recomputed records.

That single run proves what no Jest test can: a real SQLite write on the device, the
rest timer starting on its own, the session leaving Hoy, and `personal_records` being
recomputed on close (the flow asserts the record list after finishing).

Prerequisites, and each one has bitten this project at least once:

| Requirement | Why | Check |
|---|---|---|
| `adb` and a booted emulator | Maestro drives a real device | `~/Android/Sdk/platform-tools/adb devices` |
| `adb reverse tcp:8081` | the dev client reaches Metro through `localhost` | `scripts/e2e.sh` does it |
| Metro running on 8081 | the flow opens the dev-client URL | `npx expo start --dev-client` |
| Maestro on PATH | `curl -fsSL https://get.maestro.mobile.dev \| bash` | `maestro --version` |
| Java 17 to 21 | Maestro is a JVM app; Java 27 breaks it | `JAVA_HOME=/opt/android-studio/jbr` |
| **About 400 MB free on the emulator** | Maestro installs its driver APK on first run | `adb shell df -h /data` |

The last one is not theoretical: with 267 MB free the driver install failed with
`Requested internal only, but not enough space`. `adb shell pm trim-caches 4096M`
plus `adb shell cmd package compile --reset -a` freed enough. When the emulator drops
under 5% free, the driver install fails before the flow starts, so `scripts/e2e.sh`
checks it and says so instead of failing halfway.

Selectors: `testID` reaches Android as a resource id, so `id: home-start-session`
works. Text selectors match the accessibility label, which is why the picker is
driven through `^Agregar Press banca$` and not by scrolling an alphabetical list.

What this flow does **not** prove: design (that is `docs/design-review.md`), iOS, and
anything about a screen it does not touch. Add a flow when a screen earns it, not
because the folder is empty.

### The report

`scripts/e2e-report.mjs` turns a Maestro trace into one self-contained HTML: every
command with its status, duration and, where the flow took one, the screenshot inline
as base64. No CDN, no network, no JavaScript.

```bash
node scripts/e2e-report.mjs artifacts/e2e/trace artifacts/e2e/index.html
```

Maestro's own `--format HTML` is **not** this. It writes a 2 KB summary with a
Bootstrap CDN link and none of the steps; the useful data is in the trace
(`commands.json` plus the PNGs), which is why the generator exists.

The report stays local on purpose. It embeds screenshots of real workouts, so a
public URL is not an option, and the alternatives cost money: GitHub Pages needs a
paid plan on a private repo, Maestro Cloud is $250 per device per month, and the EAS
`maestro` job is not even available on Expo's free tier (the nightly schedule and the
Maestro insights need paid plans too). `artifacts/e2e/` is gitignored.

### The daily run on this machine

```bash
npm run e2e:daily        # emulador + Metro + flujo + reporte + historial
npm run e2e:history      # abre artifacts/e2e/index.html
```

`scripts/e2e-daily.sh` starts the emulator headless and Metro if they are not up,
runs the flow, builds the report, appends to `artifacts/e2e/history.json`, renders
`artifacts/e2e/index.html` (one row per run plus a 30-run strip) and sends a desktop
notification. Anything it started, it stops. Measured locally: **2m49s**, of which
2m22s is the flow.

`scripts/install-e2e-timer.sh` installs a user systemd timer:

```
OnCalendar=*-*-* 03:00:00
Persistent=true
```

`Persistent=true` is the point: if the machine was off at 03:00, systemd runs the job
at the next boot instead. The run does not depend on leaving a computer on overnight.

### Where it runs, and why not in CI

There is no E2E workflow on GitHub. Nine attempts died on hosted runners: the
emulator action and adb fought over the daemon, then `sdkmanager`, `maestro` and
`adb` each turned out to be off the PATH, and finally `maestro start-device` never
registered a device at all — 45 minutes of silence.

So the daily run lives on the developer's machine, where the emulator is known to
work. What that costs: no email when it fails and no button in GitHub; the
notification and the local history page replace them. What it saves: a paid plan and
about twenty minutes per attempt.

`package-lock.json` is tracked anyway: without it `npm ci` does not exist, so a
checkout on any machine would install whatever the `^` ranges resolved to that day.

## 4. Who runs what

| Gate | `opencode` | `pi` | `antigravity` |
|---|---|---|---|
| Types + lint + unit | owns the gate | must pass locally | must pass locally |
| Domain / data tests | reviews | **owns** | — |
| Component / RNTL tests | reviews | — | **owns** |
| Token / contrast tests | **owns** contract | — | enforces in components |
| E2E (Maestro) | **owns** | — | — |
| Device smoke (Android + iPhone) | **owns** | — | — |
| Migration tests | reviews | **owns** | — |

Rule: the agent that writes the production code writes its tests in the same
commit. `opencode` never backfills tests for a branch it did not write; it rejects
the branch instead.

## 5. Deliberately not adopted

- **Detox** — heavier setup than Maestro with no benefit at this team size.
- **Visual regression in the cloud** — costs money and the UI is one person's taste.
- **100% coverage targets** — coverage measures execution, not assertions. The
  repository contract suite and migration tests are worth more than a number.
- **Playwright** — there is no web product; the web export is a side effect.

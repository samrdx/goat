# Handoff — Competitive analysis & feature mining (for Antigravity)

**Who runs this:** you, in the Antigravity IDE, inside the `agy` worktree.
**Working directory:** `/home/samrdx/orca/workspaces/goat/agy`
**Type:** research and product thinking. **Read-only on code.** Write only `odd/research/competitive-analysis.md`.

---

## The hard boundary (read before anything else)

This is **product reverse engineering**, not binary reverse engineering.

**Allowed:**
- The public Play Store / App Store listing: description, screenshots, changelog, ratings, data-safety section.
- Public reviews, including developer replies.
- Public marketing pages, help centres, YouTube walkthroughs, Reddit threads.
- Installing a free app on a spare device or emulator and *using* it, then writing down what you observed and how it felt.

**Forbidden, without exception:**
- Decompiling, unpacking, or disassembling any APK/IPA.
- Extracting or reusing their assets: exercise videos, animated figures, illustrations, icons, copy, sounds.
- Copying code, class names, schemas, or API shapes obtained by reverse engineering a binary.
- Scraping behind a login, or doing anything against a store's terms.

If a finding can only be obtained by breaking a rule above, write "not evaluated — out of bounds" and move on.

## Paste this into Antigravity

```text
You are doing competitive product analysis for Goat, a personal gym app in
development. This is research, not implementation. Write ONLY
odd/research/competitive-analysis.md. Do not modify code, package.json, or any
other file.

Read first, for context on what already exists:
- PLAN.md (product scope and what is explicitly out)
- design/brand/brand.md (positioning and voice)
- design/components/components.md (the six primitives already built)
- odd/tasks/phase-2-core.md (specs S1-S10 already implemented)
- odd/research/design-tooling.md (how this project evaluates tools)

HARD BOUNDARY — product reverse engineering only:
Allowed: store listings, screenshots, changelogs, reviews and developer replies,
marketing pages, help centres, public videos, Reddit threads, and using a free
app yourself on an emulator and writing down observations.
Forbidden: decompiling or unpacking any APK/IPA, extracting their assets (videos,
animated figures, illustrations, icons, copy, sounds), copying code or schemas
obtained from a binary, scraping behind a login, or violating any store's terms.
If a finding requires any of that, write "not evaluated — out of bounds".

Analyse these apps, anchored on the first one:
1. Gym Exercises & Workouts — AF X Creations
   https://play.google.com/store/apps/details?id=adam.exercisedictionary
   (1M+ downloads, 23.8K reviews, free with ads)
2. Strong Workout Tracker
3. Hevy — Workout Tracker
4. Boostcamp
5. Fitbod (only to understand the paid-coaching angle; we are not building it)

For each one, produce:
- The core loop in one sentence: what the user does first, second, third.
- Feature inventory tagged must-have / nice / irrelevant-for-Goat.
- Onboarding: how many steps before the first logged set.
- Monetisation and what is paywalled.
- What reviews praise, in their words. What reviews complain about, in their
  words. Quote at most two short fragments per app, and link the source.
- The single feature that, if removed, would break the app for its users.

Then synthesise, and this is the part that matters:
- A feature matrix across the five apps plus Goat, marking for each feature:
  they have it / we have it / we deliberately reject it and why.
- Goat's differentiation thesis in three sentences. Our fixed constraints are:
  no account, no cloud, no ads, no subscription, offline always, two taps to log
  a set, kilograms only. Anything that violates one of those gets rejected with
  a stated reason, not quietly added.
- A prioritised backlog of at most 10 items, each with: the user problem it
  solves, the evidence it is a real problem (a review quote, a store feature, a
  documented complaint), the smallest version we could ship, and whether it
  belongs to the current MVP or later.
- A "do not build" list with reasons. Be opinionated: most features in these
  apps exist to feed a subscription or a social graph, not to help someone log
  a set.

Rules on evidence: every claim about another app cites a URL. Distinguish what
you verified from what you inferred. If a store page is not accessible, say so
rather than guessing.

Deliver one document with: the method, the per-app findings, the matrix, the
differentiation thesis, the prioritised backlog, and the do-not-build list.
```

## What `opencode` checks when you hand it back

1. `git -C .../agy status --short` shows only `odd/research/competitive-analysis.md`.
2. Every claim about another app has a URL or an explicit "not evaluated".
3. No asset, screenshot, or copy fragment from another app is committed into this repo.
4. The backlog items each name the evidence behind them, not just the feature.
5. Nothing in the recommendation requires an account, a cloud, or a subscription.

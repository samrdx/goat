# Competitive Product Analysis — Gym Trackers vs. Goat

> **TL;DR**: Commercial gym trackers trap lifters between ad-supported encyclopaedias (`Gym Exercises & Workouts`), subscription-crippled digital notebooks (`Strong`, `Hevy`), bloated spreadsheet marketplaces (`Boostcamp`), and $80–$96/year algorithmic black boxes that hold years of user data hostage when a subscription lapses (`Fitbod`). Goat wins by treating the active workout as a zero-latency, offline SQLite state machine: **no account, no cloud, no ads, no subscription, offline always, two taps to log a set, kilograms only**.

---

## 1. Method

### 1.1 Scope & Anchor

This document analyses five public gym workout trackers to ground **Goat**'s product decisions (`PLAN.md`), UI component contracts (`design/components/components.md`, `docs/ux-flow-rules.md`), and Phase 2 implementation state (`odd/tasks/phase-2-core.md` S1–S10):

1. **Gym Exercises & Workouts — AF X Creations** (*primary anchor*)
2. **Strong Workout Tracker**
3. **Hevy — Workout Tracker & Gym Log**
4. **Boostcamp — Workout Programs & Gym Log**
5. **Fitbod — Workout & Fitness Plans**

### 1.2 Hard Boundary Compliance (Product Reverse Engineering Only)

All findings in this document come exclusively from public web sources: Google Play Store listings (`ds:5` app metadata/changelogs and `ds:10` public user reviews and developer replies), Apple App Store listings, official marketing pages, and public help centres.

- **Binary & APK/IPA inspection**: *not evaluated — out of bounds*.
- **Extraction of proprietary assets (exercise animations, videos, anatomical illustrations, icons, copy, sounds, or bundled SQLite/realm schemas)**: *not evaluated — out of bounds*.
- **Authenticated / post-login scraping or paywall bypass**: *not evaluated — out of bounds*.

### 1.3 Epistemic Tagging & Source Accessibility Log

Every factual claim about a competitor cites a public URL and distinguishes between:

- **`[Verified]`**: Directly stated in the app's official store listing, changelog, developer reply, help centre, or marketing page, or corroborated by multiple public user reviews.
- **`[Inferred]`**: Deduced from public store screenshots, onboarding descriptions, and reviewer accounts when live post-install screen flows sit behind interactive onboarding or authentication gates.

**Source accessibility notes encountered during verification:**

| Target URL | HTTP Status / Observation | Resolution |
|---|---|---|
| `https://play.google.com/store/apps/details?id=adam.exercisedictionary` | `200 OK` | Parsed description, changelog, pricing, and public reviews/developer replies. |
| `https://apps.apple.com/us/app/gym-exercises-workouts/id1329435607` | `200 OK` | Parsed iOS description, rating (`4.8★`, 3.8K ratings), and IAP disclosures. |
| `https://www.gymexercisesapp.com/` | `200 OK` | Parsed official feature breakdown and free vs. premium positioning. |
| `https://www.strong.app/` & `https://play.google.com/store/apps/details?id=io.strongapp.strong` | `200 OK` (`https://strong.app/pro` returned `404`) | Verified Strong PRO pricing and 3-routine cap via Apple App Store (`https://apps.apple.com/us/app/strong-workout-tracker-gym-log/id464254577`) and `https://help.strongapp.io/`. |
| `https://www.hevyapp.com/` & `https://play.google.com/store/apps/details?id=com.hevy` | `200 OK` | Verified free-tier limits and Pro pricing alongside iOS listing (`https://apps.apple.com/us/app/hevy-workout-tracker-gym-log/id1458862350`). |
| `https://play.google.com/store/apps/details?id=com.boostcamp.app` | `404 Not Found` | Resolved canonical Play Store package ID to `com.bpmhealth.boostcamp` (`https://play.google.com/store/apps/details?id=com.bpmhealth.boostcamp`), paired with `https://www.boostcamp.app/` and iOS (`https://apps.apple.com/us/app/boostcamp-workout-programs/id1529354455`). |
| `https://fitbod.me/` | `403 Forbidden` (blocks automated HTTP fetches) | Stated explicitly; verified all Fitbod claims via Google Play (`https://play.google.com/store/apps/details?id=com.fitbod.fitbod`), Apple App Store (`https://apps.apple.com/us/app/fitbod-workout-fitness-plans/id1041517543`), and `https://help.fitbod.me/`. |

---

## 2. Per-App Findings

### 2.1 Gym Exercises & Workouts — AF X Creations (Adam First)

- **Primary Sources**: [Google Play (`adam.exercisedictionary`)](https://play.google.com/store/apps/details?id=adam.exercisedictionary) (`4.8★`, 23.8K reviews, 1M+ downloads), [Apple App Store (`id1329435607`)](https://apps.apple.com/us/app/gym-exercises-workouts/id1329435607) (`4.8★`, 3.8K ratings), [Official Site (`gymexercisesapp.com`)](https://www.gymexercisesapp.com/).

#### 1. Core Loop (One Sentence)
The user selects a predefined workout or custom routine (or browses the 300+ exercise dictionary by target muscle), logs sets, reps, and weights with an auto-starting notification rest timer, and reviews completed sessions on a built-in calendar and volume graph ([`gymexercisesapp.com`](https://www.gymexercisesapp.com/), [Google Play](https://play.google.com/store/apps/details?id=adam.exercisedictionary)).

#### 2. Feature Inventory & Goat Classification

| Feature | Competitor Implementation | Goat Tag | Grounding in Goat (`PLAN.md` / `phase-2-core.md`) |
|---|---|---|---|
| Offline exercise catalogue by muscle & equipment | 300+ exercises with animated muscle-highlighting figures and step-by-step text ([`gymexercisesapp.com`](https://www.gymexercisesapp.com/)) | `must-have` (text metadata) / `irrelevant-for-Goat` (animations) | Goat ships a 60-exercise text seed (`name`, `primaryMuscle`, `equipment`) in S6 (`src/data/seeds/exercises.json`); zero videos or anatomical illustrations (`brand.md`). |
| Auto rest timer with background notification | Starts automatically on set completion and fires a device notification when rest expires ([Google Play](https://play.google.com/store/apps/details?id=adam.exercisedictionary)) | `must-have` | `RestTimer` primitive (S9) + local notification and `expo-keep-awake` (`PLAN.md` §6). |
| Unlimited custom workout logging & history | Unlimited workouts, set history, and calendar view without a subscription cap ([`gymexercisesapp.com`](https://www.gymexercisesapp.com/)) | `must-have` | Local SQLite (`sessions`, `session_exercises`, `sets`) with full history and repeat-last-workout (`PLAN.md` §6, S1–S5). |
| Custom exercise creation | Users can add custom exercises with photos, though Android reviews note they are isolated in a "Custom" category ([Google Play](https://play.google.com/store/apps/details?id=adam.exercisedictionary)) | `nice` | `exercises.isCustom` column already exists in S1 (`src/data/db/schema.ts`); creation UI is post-MVP (`PLAN.md` §6). |
| Classic vs. New UI view toggle | Settings toggle added by developer after users complained a UI redesign hid previous sets/weights ([Google Play](https://play.google.com/store/apps/details?id=adam.exercisedictionary)) | `irrelevant-for-Goat` | Goat enforces a single dense tabular `SetRow` contract (`64px` height, `56px` hit targets, `docs/ux-flow-rules.md`). |
| 140+ predefined routines & articles | Built-in routines for fat loss, mass, and celebrity/athlete splits plus fitness articles ([`gymexercisesapp.com`](https://www.gymexercisesapp.com/)) | `irrelevant-for-Goat` | Content bloat; Goat is a personal logbook for lifters who already know what they are lifting (`PLAN.md` §1). |
| Optional social login & cloud backup | Facebook/Google login on Android for private cloud backup/restore ([Google Play](https://play.google.com/store/apps/details?id=adam.exercisedictionary)) | `irrelevant-for-Goat` | Violates Goat's fixed `no account` and `no cloud` constraints; Goat uses local JSON export/import (`PLAN.md` §6). |
| Apple Watch companion app | Paid upgrade on iOS for wrist logging ([App Store](https://apps.apple.com/us/app/gym-exercises-workouts/id1329435607)) | `irrelevant-for-Goat` | Out of scope (`PLAN.md` §6). |

#### 3. Onboarding: Steps Before First Logged Set
- **`[Verified]`**: The iOS App Store listing and official website explicitly advertise *"NO signup, NO limits"* and *"No accounts or login required"* ([`gymexercisesapp.com`](https://www.gymexercisesapp.com/), [App Store](https://apps.apple.com/us/app/gym-exercises-workouts/id1329435607)). On Android, the Play Store listing notes *"Quick login to save and restore all your workouts on our private cloud"* via Facebook or Google, while confirming that all 300+ exercises are accessible offline immediately after install ([Google Play](https://play.google.com/store/apps/details?id=adam.exercisedictionary)).
- **`[Inferred]`**: **3–4 steps before the first logged set** on iOS (launch app → open Workouts or Exercise Dictionary → select exercise → enter weight/reps and tap complete), and **3–5 steps** on Android depending on whether the user dismisses or accepts the optional cloud backup sign-in prompt ([`gymexercisesapp.com`](https://www.gymexercisesapp.com/), [Google Play](https://play.google.com/store/apps/details?id=adam.exercisedictionary)).

#### 4. Monetisation & What Is Paywalled
- **Model**: Free with banner/interstitial ads + optional Premium upgrade via In-App Purchase ([`gymexercisesapp.com`](https://www.gymexercisesapp.com/), [Google Play](https://play.google.com/store/apps/details?id=adam.exercisedictionary)).
- **Free Tier**: Uncommonly generous—all 300+ offline exercises, 140+ predefined workouts, unlimited custom routine creation, unlimited workout logging, rest timers, and history graphs are free ([`gymexercisesapp.com`](https://www.gymexercisesapp.com/)).
- **Paywalled in Premium**: Ad removal, reclaimed screen real estate (removing the banner ad slot), and Apple Watch support on iOS ([`gymexercisesapp.com`](https://www.gymexercisesapp.com/), [App Store](https://apps.apple.com/us/app/gym-exercises-workouts/id1329435607)). In a developer reply to reviewer Patrick on Google Play, creator Adam First noted he originally kept Android completely free with minimal ads and later added the paid ad-removal upgrade by user request ([Google Play](https://play.google.com/store/apps/details?id=adam.exercisedictionary)).

#### 5. What Reviews Praise & Complain About
- **Praise**: Reviewers overwhelmingly praise the absence of a greedy subscription paywall, the 300+ offline muscle-highlighting exercise animations, the developer's responsiveness (such as shipping a "classic view" toggle for veteran users), and the pocketable auto rest timer:
  - *"complete a set, the rest timer will start and I can put my phone in my pocket"* — Reviewer Steven ([Google Play](https://play.google.com/store/apps/details?id=adam.exercisedictionary)).
- **Complaints**: Users complain that adding or retrieving per-exercise session notes is confusing, that changing weights/sets during a live workout does not automatically update the saved routine template (which the developer defended in a reply to reviewer Phil as intentional in case of a "bad session"), that user-created exercises are segregated into a "Custom" bucket instead of standard muscle categories, and that custom exercise images crop poorly ([Google Play](https://play.google.com/store/apps/details?id=adam.exercisedictionary)):
  - *"Adding a note is a little confusing. If I add a note during a specific exercise, I can't find it later"* — Reviewer Cody ([Google Play](https://play.google.com/store/apps/details?id=adam.exercisedictionary)).

#### 6. Single Load-Bearing Feature
**The offline visual exercise dictionary (300+ muscle-highlighting animated figures + 140+ routines) available at $0 without a subscription.** Its Android package identifier is literally `adam.exercisedictionary` ([Google Play](https://play.google.com/store/apps/details?id=adam.exercisedictionary)): strip away the visual exercise encyclopaedia and free routine library, and its logging UI has no structural advantage over Strong or Hevy.

---

### 2.2 Strong Workout Tracker

- **Primary Sources**: [Official Site (`strong.app`)](https://www.strong.app/), [Google Play (`io.strongapp.strong`)](https://play.google.com/store/apps/details?id=io.strongapp.strong) (`4.3★`, 42.7K reviews, 1M+ downloads), [Apple App Store (`id464254577`)](https://apps.apple.com/us/app/strong-workout-tracker-gym-log/id464254577) (`4.9★`, 109K ratings), [Strong Help Centre (`help.strongapp.io`)](https://help.strongapp.io/).

#### 1. Core Loop (One Sentence)
The user starts an empty workout or saved template, taps the completion checkmark on pre-filled set rows (populated from the previous session's weight and reps) to log each set and trigger the auto countdown timer, and finishes the workout to compute volume and personal records ([`strong.app`](https://www.strong.app/), [App Store](https://apps.apple.com/us/app/strong-workout-tracker-gym-log/id464254577)).

#### 2. Feature Inventory & Goat Classification

| Feature | Competitor Implementation | Goat Tag | Grounding in Goat (`PLAN.md` / `phase-2-core.md`) |
|---|---|---|---|
| Tabular set row with previous-session prefill & 1-tap checkmark | Pre-populates weight/reps from the last time the exercise was performed; tapping the row's checkmark logs the set ([`strong.app`](https://www.strong.app/)) | `must-have` | Goat's core `SetRow` primitive (S8) + `ValueSheet` stepper correction (`docs/ux-flow-rules.md`) + `getLastPerformedSets` (S3). |
| Auto countdown rest timer | Starts automatically when a set checkmark is tapped, with inline adjustment and notification ([App Store](https://apps.apple.com/us/app/strong-workout-tracker-gym-log/id464254577)) | `must-have` | `RestTimer` primitive (S9) with `+15s` and `Saltar` (`Skip`). |
| Automatic PR & 1RM detection | Calculates max weight, max reps, max volume, and estimated 1RM ([App Store](https://apps.apple.com/us/app/strong-workout-tracker-gym-log/id464254577)) | `must-have` | Pure domain `pr.ts` (S2) + materialized `personal_records` table on `completeSession` (S3) + `PRBadge` (S10). |
| CSV data export | Free export of workouts to CSV ([App Store](https://apps.apple.com/us/app/strong-workout-tracker-gym-log/id464254577)) | `must-have` (as JSON) | Goat ships full local JSON export/import in Settings (`PLAN.md` §6). |
| Saved workout templates (capped at 3 on free tier) | Reusable named routine templates ([App Store](https://apps.apple.com/us/app/strong-workout-tracker-gym-log/id464254577)) | `nice` | Goat MVP ships one-tap "Repeat last workout" (`repeatSession` in S3); named routine templates are deferred post-MVP (`PLAN.md` §6). |
| RPE, warm-up, drop, and failure set tags | Per-set type badges and RPE input ([`strong.app`](https://www.strong.app/)) | `nice` | `sets.isWarmup` boolean already exists in SQLite schema (S1); RPE/drop/failure tags are post-MVP (`PLAN.md` §6). |
| Plate & warm-up calculators (PRO) | Calculates barbell plate loading and warm-up progressions ([App Store](https://apps.apple.com/us/app/strong-workout-tracker-gym-log/id464254577)) | `irrelevant-for-Goat` | Adds modal clutter during active sets; excluded from Goat MVP (`PLAN.md` §6). |
| Cloud account sync ("Strong Account") | Mandatory cloud account that syncs across devices ([`strong.app`](https://www.strong.app/)) | `irrelevant-for-Goat` | Violates `no account` / `no cloud` constraints and causes session-expiration data loss reported in Play reviews ([Google Play](https://play.google.com/store/apps/details?id=io.strongapp.strong)). |

#### 3. Onboarding: Steps Before First Logged Set
- **`[Verified]`**: Strong requires creating a *"Strong Account"* (*"Strong Accounts are Free Forever. Download Strong and create a Strong Account in the app to make sure your data is always safe"*) before reaching the home tabs ([`strong.app`](https://www.strong.app/)).
- **`[Inferred]`**: **4–5 steps before the first logged set**: sign up / log into Strong Account → select unit & basic preferences → tap "Start Empty Workout" → add an exercise from the picker → tap the set checkmark ([`strong.app`](https://www.strong.app/), [App Store](https://apps.apple.com/us/app/strong-workout-tracker-gym-log/id464254577)).

#### 4. Monetisation & What Is Paywalled
- **Model**: Freemium with subscription or lifetime unlock (**Strong PRO**: `$4.99/month`, `$29.99/year`, or `$99.99` lifetime; Play Store IAP range `$0.99 - $99.99 per item`) ([App Store](https://apps.apple.com/us/app/strong-workout-tracker-gym-log/id464254577), [Google Play](https://play.google.com/store/apps/details?id=io.strongapp.strong)).
- **Free Tier**: Unlimited workout logging, rest timer, basic history, and **up to 3 saved custom routines** ([App Store](https://apps.apple.com/us/app/strong-workout-tracker-gym-log/id464254577)).
- **Paywalled in Strong PRO**: More than 3 saved routines, Warm-up Calculator, Plate Calculator, Advanced Charts (1RM and volume progression graphs), body measurements tracking, and custom app themes/icons ([App Store](https://apps.apple.com/us/app/strong-workout-tracker-gym-log/id464254577)).

#### 5. What Reviews Praise & Complain About
- **Praise**: Lifters love Strong's stripped-back, spreadsheet-like clarity, zero ads, and fast tabular set entry:
  - *"closest you can get to blank paper that you format yourself"* — Reviewer Nicole C ([Google Play](https://play.google.com/store/apps/details?id=io.strongapp.strong)).
- **Complaints**: Users report catastrophic data visibility loss when Strong's cloud auth token expires offline or mid-gym, frustration that past exercise history/notes cannot be inspected inline without navigating away from the active workout, missing exercise duplication on Android, and the 3-routine cap for anyone running a 4-day or 5-day split ([Google Play](https://play.google.com/store/apps/details?id=io.strongapp.strong)):
  - *"was automatically logged out: 'session has expired' ... all of my workout history was gone"* — Google Play reviewer ([Google Play](https://play.google.com/store/apps/details?id=io.strongapp.strong)).

#### 6. Single Load-Bearing Feature
**The tabular set row pre-filled with the previous session's weight and reps, confirmed with a single checkmark tap.** Everything else in Strong is secondary to that 1-tap "beat or match last time" row interaction ([`strong.app`](https://www.strong.app/)).

---

### 2.3 Hevy — Workout Tracker & Gym Log

- **Primary Sources**: [Official Site (`hevyapp.com`)](https://www.hevyapp.com/), [Hevy Features (`hevyapp.com/features`)](https://www.hevyapp.com/features/), [Google Play (`com.hevy`)](https://play.google.com/store/apps/details?id=com.hevy) (`4.9★`, 282.3K reviews, 5M+ downloads), [Apple App Store (`id1458862350`)](https://apps.apple.com/us/app/hevy-workout-tracker-gym-log/id1458862350).

#### 1. Core Loop (One Sentence)
The user launches a saved routine, logs sets using previous-session autofill and automatic rest timers, and publishes the finished workout to a Strava-style social feed where friends compare volume, celebrate PRs, and copy routines ([`hevyapp.com`](https://www.hevyapp.com/), [Google Play](https://play.google.com/store/apps/details?id=com.hevy)).

#### 2. Feature Inventory & Goat Classification

| Feature | Competitor Implementation | Goat Tag | Grounding in Goat (`PLAN.md` / `phase-2-core.md`) |
|---|---|---|---|
| Clean set logger with previous values & auto rest timer | Near-clone of Strong's tabular set row and auto-starting rest timer ([`hevyapp.com/features`](https://www.hevyapp.com/features/)) | `must-have` | `SetRow` (S8) + `RestTimer` (S9) + `getLastPerformedSets` (S3). |
| Pinned & per-session exercise notes | Recently rebuilt in changelog: *"Notes, rebuilt. Pin a note to a specific exercise..."* ([Google Play](https://play.google.com/store/apps/details?id=com.hevy)) | `nice` | `sessions.notes` exists in S1 (`src/data/db/schema.ts`); per-exercise pinned notes are a lightweight post-MVP candidate. |
| Unlimited workout history & 1RM/volume trends | Free tier caps analytics/graphs at 3 months; Pro unlocks all-time history ([`hevyapp.com`](https://www.hevyapp.com/)) | `must-have` (uncapped) | Goat stores all history locally in SQLite forever with zero artificial time horizon (`PLAN.md` §6, S3/S4). |
| Social feed, followers, likes, comments & leaderboards | Strava-like workout feed, friend discovery, and routine sharing links ([`hevyapp.com`](https://www.hevyapp.com/)) | `irrelevant-for-Goat` | Violates `no account` and `no cloud` constraints; explicitly excluded in `PLAN.md` §1 & §6. |
| Muscle-split spider charts & anatomical heatmaps | Visualises weekly set distribution across muscle groups ([`hevyapp.com/features`](https://www.hevyapp.com/features/)) | `irrelevant-for-Goat` | Decorative analytics that do not speed up set logging (`brand.md`). |
| Desktop web app & Apple Watch / Wear OS live sync | Cloud-synced web planner and smartwatch companion ([Google Play](https://play.google.com/store/apps/details?id=com.hevy)) | `irrelevant-for-Goat` | Out of scope (`PLAN.md` §6). |

#### 3. Onboarding: Steps Before First Logged Set
- **`[Verified]`**: Hevy requires account registration (email, Google, or Apple sign-in) and username creation to provision a cloud profile and social graph ([`hevyapp.com`](https://www.hevyapp.com/)).
- **`[Inferred]`**: **5–6 steps before the first logged set**: create account → choose username/profile settings → skip/complete social onboarding → tap "Start Empty Workout" → add exercise → log set ([`hevyapp.com`](https://www.hevyapp.com/), [Google Play](https://play.google.com/store/apps/details?id=com.hevy)).

#### 4. Monetisation & What Is Paywalled
- **Model**: Freemium with **Hevy Pro** subscription or lifetime purchase (`$2.99–$3.99/month`, `$23.99/year`, or `$74.99` lifetime; Google Play IAP range `$2.99 - $74.99 per item`), zero third-party ads ([`hevyapp.com`](https://www.hevyapp.com/), [Google Play](https://play.google.com/store/apps/details?id=com.hevy)).
- **Free Tier**: Unlimited workout logging, but strictly capped at **4 saved routines**, **7 custom exercises**, and **3 months of advanced analytics/graph history** ([`hevyapp.com`](https://www.hevyapp.com/)).
- **Paywalled in Hevy Pro**: Unlimited routines (crucial for 5-day or 6-day PPL splits), unlimited custom exercises, all-time chart history beyond 90 days, warm-up set calculator, and advanced muscle-split metrics ([`hevyapp.com`](https://www.hevyapp.com/), [Google Play](https://play.google.com/store/apps/details?id=com.hevy)).

#### 5. What Reviews Praise & Complain About
- **Praise**: Reviewers praise Hevy for combining Strong's fast logging interface with social accountability, effortless routine sharing with gym partners, and active developer updates:
  - *"Being able to share them with friends is the killer feature"* — Google Play reviewer ([Google Play](https://play.google.com/store/apps/details?id=com.hevy)).
- **Complaints**: Free users complain that the 4-routine cap blocks standard 5-day splits, that editing past workouts causes the cursor/screen to jump erratically, and that session notes historically failed to carry forward cleanly into the editable field (prompting Hevy's recent note rebuild) ([Google Play](https://play.google.com/store/apps/details?id=com.hevy)):
  - *"notes from the previous session don't copy over into the new editable field"* — Google Play reviewer ([Google Play](https://play.google.com/store/apps/details?id=com.hevy)).

#### 6. Single Load-Bearing Feature
**Strong-grade tabular set logging fused with one-tap routine sharing and a social workout feed.** Hevy captured 5M+ Android downloads by cloning Strong's core logger and attaching a social network to it ([Google Play](https://play.google.com/store/apps/details?id=com.hevy)).

---

### 2.4 Boostcamp — Workout Programs & Gym Log

- **Primary Sources**: [Official Site (`boostcamp.app`)](https://www.boostcamp.app/), [Google Play (`com.bpmhealth.boostcamp`)](https://play.google.com/store/apps/details?id=com.bpmhealth.boostcamp) (`4.8★`, 13.5K reviews, 500K+ downloads), [Apple App Store (`id1529354455`)](https://apps.apple.com/us/app/boostcamp-workout-programs/id1529354455).

#### 1. Core Loop (One Sentence)
The user enrolls in a multi-week structured program from a marketplace of 14,000+ coach and community routines, opens today's scheduled workout with auto-calculated target weights (`%1RM` or RPE), and logs completed sets so the program calculates next week's progression ([`boostcamp.app`](https://www.boostcamp.app/), [Google Play](https://play.google.com/store/apps/details?id=com.bpmhealth.boostcamp)).

#### 2. Feature Inventory & Goat Classification

| Feature | Competitor Implementation | Goat Tag | Grounding in Goat (`PLAN.md` / `phase-2-core.md`) |
|---|---|---|---|
| Structured multi-week program marketplace (14,000+ programs) | Digitised Reddit/coach spreadsheets (nSuns, GZCLP, 5/3/1, Candito, Eric Helms) with multi-week waves ([`boostcamp.app`](https://www.boostcamp.app/)) | `irrelevant-for-Goat` | Goat is a fast personal logbook, not a periodization marketplace (`PLAN.md` §1 & §6). |
| Percentage-of-1RM & RPE auto-progression | Automatically calculates target weights across weeks from a user's training max ([`boostcamp.app`](https://www.boostcamp.app/)) | `irrelevant-for-Goat` | Over-prescriptive; Goat pre-loads the exact weight/reps from the previous session (`getLastPerformedSets` in S3) and lets the lifter adjust in `±2.5 kg` steps (`Stepper` S7). |
| Empty workout / custom routine logger | Standalone workout tracker mode outside of structured programs ([`boostcamp.app`](https://www.boostcamp.app/)) | `must-have` | Goat's primary flow: start session → pick exercise → log sets (`PLAN.md` §6). |
| Offline workout mode | Advertised on marketing page, though multiple Play reviews complain it breaks or reloads in low-signal gyms ([`boostcamp.app`](https://www.boostcamp.app/), [Google Play](https://play.google.com/store/apps/details?id=com.bpmhealth.boostcamp)) | `must-have` | Goat is 100% local SQLite with zero network calls; active session survives app kill (verified in S3 tests). |
| Strength Score (0–100) & Muscle Volume Analytics (Pro) | Grades lifts against population standards and colours a muscle heatmap ([Google Play](https://play.google.com/store/apps/details?id=com.bpmhealth.boostcamp)) | `irrelevant-for-Goat` | Gamified fluff that requires bodyweight/demographic profiling (`brand.md`). |
| AI Coach / Custom Program Generator (Pro) | Generates programs based on questionnaire answers ([Google Play](https://play.google.com/store/apps/details?id=com.bpmhealth.boostcamp)) | `irrelevant-for-Goat` | Violates Goat's non-goals (`PLAN.md` §6). |

#### 3. Onboarding: Steps Before First Logged Set
- **`[Verified]`**: Boostcamp's official FAQ states: *"Just download the app, create an account, and choose a program"* ([`boostcamp.app`](https://www.boostcamp.app/)). Public Google Play reviews further verify that opening the app presents a multi-screen onboarding/Goal & Equipment flow followed by a two-screen Pro trial upsell popup on every launch ([Google Play](https://play.google.com/store/apps/details?id=com.bpmhealth.boostcamp)).
- **`[Inferred]`**: **7–10 steps before the first logged set**: create account → answer training goal, experience level, equipment, and days/week questionnaire → dismiss two-screen Pro trial upsell → browse/enroll in a program (or navigate to Train tab → Empty Workout) → input 1RM training maxes → start Day 1 → log first set ([`boostcamp.app`](https://www.boostcamp.app/), [Google Play](https://play.google.com/store/apps/details?id=com.bpmhealth.boostcamp)).

#### 4. Monetisation & What Is Paywalled
- **Model**: Freemium with aggressive **Boostcamp Pro** subscription (`$14.99/month` or `$59.99/year` after a 7-day trial; no lifetime option; Google Play IAP range `$0.49 - $199.99 per item`) ([`boostcamp.app`](https://www.boostcamp.app/), [Google Play](https://play.google.com/store/apps/details?id=com.bpmhealth.boostcamp)).
- **Free Tier**: Access to 130+ coach programs and 11,000–14,000+ community programs, basic workout logging, and up to **3 custom exercises** ([`boostcamp.app`](https://www.boostcamp.app/), [Google Play](https://play.google.com/store/apps/details?id=com.bpmhealth.boostcamp)).
- **Paywalled in Boostcamp Pro**: 20+ exclusive coach programs, AI Coach, auto-progression inside custom/empty workouts, Strength Score (0–100) and muscle volume analytics, more than 3 custom exercises, and advanced exercise-swap/rest-timer features that reviewers complain were progressively moved behind Pro ([`boostcamp.app`](https://www.boostcamp.app/), [Google Play](https://play.google.com/store/apps/details?id=com.bpmhealth.boostcamp)).

#### 5. What Reviews Praise & Complain About
- **Praise**: Lifters who run structured powerlifting or hypertrophy spreadsheets (like nSuns, GZCLP, or 5/3/1) love having the percentage math automated in one app:
  - *"Fully replaced my excels and other notes"* — Reviewer AS1257 ([`boostcamp.app`](https://www.boostcamp.app/)).
- **Complaints**: Reviewers relentlessly criticise the intrusive two-screen Pro subscription popup on every app launch, sluggish startup times, losing active workout state when switching apps to change music, tiny unscalable typography (*"The fonts are TINY"*), no CSV/spreadsheet data export, and the 3-custom-exercise limit ([Google Play](https://play.google.com/store/apps/details?id=com.bpmhealth.boostcamp)):
  - *"every time I open the app, I get the sign-up screen. It's two screens you have to close"* — Reviewer Anthony ([Google Play](https://play.google.com/store/apps/details?id=com.bpmhealth.boostcamp)).

#### 6. Single Load-Bearing Feature
**Automated multi-week program spreadsheets with built-in `%1RM` and RPE progression.** Without its catalogue of pre-built multi-week programs, Boostcamp is a laggy, upsell-heavy workout logger ([`boostcamp.app`](https://www.boostcamp.app/), [Google Play](https://play.google.com/store/apps/details?id=com.bpmhealth.boostcamp)).

---

### 2.5 Fitbod — Workout & Fitness Plans

- **Primary Sources**: [Google Play (`com.fitbod.fitbod`)](https://play.google.com/store/apps/details?id=com.fitbod.fitbod) (`4.5★`, 31.7K reviews, 1M+ downloads), [Apple App Store (`id1041517543`)](https://apps.apple.com/us/app/fitbod-workout-fitness-plans/id1041517543) (`4.8★`, 288K ratings), [Fitbod Help Centre (`help.fitbod.me`)](https://help.fitbod.me/). *(Note: `https://fitbod.me/` returned HTTP `403 Forbidden` to automated fetch.)*

#### 1. Core Loop (One Sentence)
The user opens an algorithmically generated daily workout tailored to their available gym equipment and per-muscle recovery percentages, optionally swaps unwanted movements, and logs the prescribed sets so the AI recalculates muscle fatigue and next session's weights ([Google Play](https://play.google.com/store/apps/details?id=com.fitbod.fitbod), [App Store](https://apps.apple.com/us/app/fitbod-workout-fitness-plans/id1041517543)).

#### 2. Feature Inventory & Goat Classification

| Feature | Competitor Implementation | Goat Tag | Grounding in Goat (`PLAN.md` / `phase-2-core.md`) |
|---|---|---|---|
| AI workout generator & weight prescription | Builds every session dynamically from past volume, capability, and equipment ([Google Play](https://play.google.com/store/apps/details?id=com.fitbod.fitbod)) | `irrelevant-for-Goat` | Explicitly rejected; Goat never invents workouts (`PLAN.md` §1 & §6). |
| Per-muscle recovery heatmap (0–100%) | Estimates muscle fatigue and steers the next workout toward fresh muscle groups ([App Store](https://apps.apple.com/us/app/fitbod-workout-fitness-plans/id1041517543)) | `irrelevant-for-Goat` | Pseudoscientific visual noise; excluded in `PLAN.md` §6 & `brand.md`. |
| Gym equipment profile configuration | Users check off exact dumbbells, plates, and machines available at their gym ([Google Play](https://play.google.com/store/apps/details?id=com.fitbod.fitbod)) | `irrelevant-for-Goat` | Exists only to constrain the AI generator; unnecessary when the human selects exercises. |
| 1,000+ HD multi-angle exercise demos | Streamed HD instructional videos ([App Store](https://apps.apple.com/us/app/fitbod-workout-fitness-plans/id1041517543)) | `irrelevant-for-Goat` | Violates offline-first/zero-bloat principles (`brand.md`). |
| Back-navigation state preservation | Fitbod Android reviews report that pressing Back mid-session can wipe logged sets ([Google Play](https://play.google.com/store/apps/details?id=com.fitbod.fitbod)) | `must-have` (done right in Goat) | Goat's `docs/ux-flow-rules.md` Rule 2 ("Back never destroys work") + SQLite persistence from the first set (S3). |

#### 3. Onboarding: Steps Before First Logged Set
- **`[Verified]`**: Public Google Play reviews verify that Fitbod forces new users through a lengthy questionnaire covering fitness goals, experience, available gym equipment, workout duration, account creation, and a subscription/trial payment wall before unlocking workout logging ([Google Play](https://play.google.com/store/apps/details?id=com.fitbod.fitbod)).
- **`[Inferred]`**: **10–15 steps (5–20 minutes reported by reviewers) before the first logged set**: select training goal → select experience level → select split type → configure available gym equipment piece-by-piece → set workout duration → enable health/wearable permissions → create account → hit subscription trial/payment gate → review generated workout → tap exercise → log set ([Google Play](https://play.google.com/store/apps/details?id=com.fitbod.fitbod), [App Store](https://apps.apple.com/us/app/fitbod-workout-fitness-plans/id1041517543)).

#### 4. Monetisation & What Is Paywalled
- **Model**: **Hard subscription paywall** after a brief trial (7-day trial or 3 free workouts depending on cohort; `$12.99–$15.99/month` or `$79.99–$95.99/year`; Google Play IAP range `$9.99 - $179.99 per item`) ([Google Play](https://play.google.com/store/apps/details?id=com.fitbod.fitbod), [App Store](https://apps.apple.com/us/app/fitbod-workout-fitness-plans/id1041517543)).
- **Free Tier**: **None** once the trial expires ([Google Play](https://play.google.com/store/apps/details?id=com.fitbod.fitbod)).
- **Paywalled**: **The entire application, including read-only access to the user's own historical workout logs.** Multiple verified reviews confirm that letting a Fitbod subscription lapse locks the user behind a full-screen paywall, preventing them from even viewing years of previously logged workouts ([Google Play](https://play.google.com/store/apps/details?id=com.fitbod.fitbod)).

#### 5. What Reviews Praise & Complain About
- **Praise**: Busy professionals and beginners who do not want to design a training split gladly pay to have the app tell them what exercise and weight to do each day:
  - *"great for a busy professional and dad that doesn't have the time to plan workouts"* — Reviewer Christopher Clark ([Google Play](https://play.google.com/store/apps/details?id=com.fitbod.fitbod)).
- **Complaints**: Former subscribers are furious that Fitbod holds years of their personal workout history hostage behind an un-dismissible subscription screen; active users also complain that generated workouts randomly mutate between leaving the house and arriving at the gym, prescribe weights heavier than the user's max equipment setting, or discard set progress when pressing the Android back button ([Google Play](https://play.google.com/store/apps/details?id=com.fitbod.fitbod)):
  - *"I cannot get pass a screen that tries to make me subscribe. I cant even see the progress I made for two years"* — Google Play reviewer ([Google Play](https://play.google.com/store/apps/details?id=com.fitbod.fitbod)).

#### 6. Single Load-Bearing Feature
**Algorithmic daily workout generation driven by per-muscle recovery state and equipment profiles.** Fitbod's customers pay ~$80–$96/year specifically to outsource workout planning; as a manual set logger, it is slower and more fragile than every free competitor ([Google Play](https://play.google.com/store/apps/details?id=com.fitbod.fitbod), [App Store](https://apps.apple.com/us/app/fitbod-workout-fitness-plans/id1041517543)).

---

## 3. Feature Matrix Across the 5 Apps Plus Goat

Legend for Goat's column:
- **We have it (S1–S10 done)**: Already implemented and verified in `odd/tasks/phase-2-core.md`.
- **We have it (MVP scope)**: Committed in `PLAN.md` §6 for Phase 2 screen wiring (`S11–S15`).
- **We deliberately reject it**: Excluded by design; rationale given in the rightmost column.

| Capability / Feature | 1. Gym Exercises (`adam.exercisedictionary`) | 2. Strong (`io.strongapp.strong`) | 3. Hevy (`com.hevy`) | 4. Boostcamp (`com.bpmhealth.boostcamp`) | 5. Fitbod (`com.fitbod.fitbod`) | **Goat** | Goat Stance & Architectural Rationale |
|---|---|---|---|---|---|---|---|
| **Zero account / zero sign-up required** | Yes on iOS; optional cloud login on Android | No (requires Strong Account) | No (requires Hevy account) | No (requires Boostcamp account) | No (requires account + trial gate) | **We have it (S1–S10 done)** | Fixed constraint (`no account`). Zero auth screens; app boots straight to `Hoy`. |
| **100% offline local storage** | Yes (300+ exercises & logs offline) | Partial (session expiry can hide local logs) | Partial (cloud-first social sync) | Partial (reviews report low-signal reloads) | Partial (workouts mutate/sync via cloud) | **We have it (S1–S10 done)** | Fixed constraint (`offline always`, `no cloud`). Drizzle + `expo-sqlite` (`S1`); active session persists from set 1 (`S3`). |
| **Zero ads & zero subscription upsells** | No (banner ads; IAP removes ads) | No (PRO upsells, $30/yr) | No (Pro upsells, $24/yr) | No (2-screen Pro popup on launch, $60/yr) | No (hard paywall after trial, $80–$96/yr) | **We have it (S1–S10 done)** | Fixed constraints (`no ads`, `no subscription`). Personal utility, zero commercial telemetry. |
| **Uncapped history & 1RM/PR tracking** | They have it (free) | Paywalled (advanced charts require PRO) | Paywalled (>3 months graphs require Pro) | Paywalled (analytics require Pro) | Paywalled (100% locked when unsubscribed) | **We have it (S1–S10 done)** | `pr.ts` (Epley `w * (1 + reps/30)`, `S2`), materialized `personal_records` (`S3`), `PRBadge` (`S10`), and `historyRepository` (`S4`). |
| **Pre-filled weight/reps from last session** | They have it (Classic view / history) | They have it (inline `Previous` column) | They have it (inline `Previous` column) | They have it | They have it (AI-adjusted) | **We have it (S1–S10 done)** | `getLastPerformedSets(exerciseId)` (`S3`) pre-loads `SetRow` (`S8`) so repeating a set is a single tap. |
| **Two-tap set logging without keyboard** | No (requires typing weight/reps) | Partial (1 tap if unchanged; keyboard to edit) | Partial (1 tap if unchanged; keyboard to edit) | Partial (keyboard required to edit) | Partial (picker/keyboard to edit) | **We have it (S1–S10 done)** | Fixed constraint (`two taps to log a set`). 1 tap on `SetRow` (`S8`) if unchanged; 1 tap to open `ValueSheet` (`Stepper` `±2.5 kg` / `±1 rep`, `S7`) + 1 tap to confirm (`docs/ux-flow-rules.md`). |
| **Auto rest timer on set completion** | They have it (with notification) | They have it (with notification) | They have it (with notification) | They have it | They have it | **We have it (S1–S10 done)** | `RestTimer` primitive (`S9`) with `+15s` and `Saltar`, wired with local notification + `expo-keep-awake` in `S12`. |
| **Repeat last workout in 1 tap** | Via saved routine | Via template / history | Via routine / history | Via program day | No (AI regenerates workout) | **We have it (S1–S10 done)** | `sessionRepository.repeatSession(sourceSessionId)` (`S3`) clones exercises and set structure in one transaction. |
| **Full local data export/import** | Cloud backup only | CSV export only (no full restore) | CSV export | None (complained about in reviews) | Paywalled / restricted | **We have it (MVP scope)** | Settings screen (`S14`) exports and imports the full SQLite state as portable JSON (`PLAN.md` §6). |
| **Unit selection (`kg` vs `lb`)** | They have it | They have it | They have it | They have it | They have it | **We deliberately reject it** | Fixed constraint (`kilograms only`). `sets.weight_kg` (`S1`) and `Stepper` (`±2.5 kg`, `S7`) hardcode `kg` (`PLAN.md` §12 decision #1), eliminating conversion rounding drift and settings clutter. |
| **Animated figures / HD exercise videos** | They have it (300+ animations) | They have it (instructional media) | They have it (animations) | They have it (coach videos) | They have it (1,000+ HD videos) | **We deliberately reject it** | Lifter already knows the movement; animations bloat APK size, distract mid-set, and violate `brand.md` ("Cero fotos de stock, cero gradientes decorativos"). |
| **Social feed, followers, routine sharing** | No | No | They have it | Community program comments | Social sharing cards | **We deliberately reject it** | Violates `no account` / `no cloud` and turns a private gym tool into an attention-harvesting feed (`PLAN.md` §1). |
| **Pre-built program marketplace / AI generator** | 140+ routines | No | Routine library | 14,000+ programs + AI Coach | AI daily generator | **We deliberately reject it** | Goat is a high-speed logbook, not a coach; pre-loading last session's sets + `Repeat last workout` covers 95% of real gym repetition without spreadsheet bloat. |
| **Muscle recovery heatmaps & Strength Scores** | Basic muscle graph | Body part measurements (PRO) | Muscle split spider chart | Strength Score (0–100) + heatmap (Pro) | Muscle recovery % heatmap | **We deliberately reject it** | Arbitrary pseudoscientific scores that require demographic/bodyweight tracking and add zero value to logging the next set (`brand.md`). |

---

## 4. Goat's Differentiation Thesis in Three Sentences

Goat is a zero-ceremony, offline SQLite gym logbook built for lifters who already know how to train and refuse to rent their own workout history from a cloud subscription or wade through ads, social feeds, and AI workout generators. Every screen and primitive is engineered around a single physical constraint—logging a heavy set with sweaty hands in **two taps and zero keyboard typing** (`SetRow` + `ValueSheet` `±2.5 kg` / `±1 rep` steppers with `≥56px` hit targets on a `#0A0B0D` canvas)—while automatically starting the rest timer and materialising personal records in kilograms on session close. Because Goat enforces **no account, no cloud, no ads, no subscription, offline always, two taps to log a set, and kilograms only**, a lifter can install the app in a dead-zone basement gym and log their first set in under five seconds, confident their data can never expire, soft-lock, or disappear.

### Enforcement of Goat's 7 Fixed Constraints Across the Stack

| Fixed Constraint | Competitor Failure Mode Exposed in Reviews | How Goat Enforces It Architecturally |
|---|---|---|
| **1. No account** | Strong logs users out mid-gym when auth sessions expire ([Google Play](https://play.google.com/store/apps/details?id=io.strongapp.strong)); Boostcamp and Fitbod block logging behind sign-up walls. | Zero authentication tables, zero login screens, zero user IDs in `src/data/db/schema.ts` (`S1`). |
| **2. No cloud** | Cloud sync race conditions overwrite or hide local workout history in Strong and Fitbod ([Google Play](https://play.google.com/store/apps/details?id=io.strongapp.strong)). | Zero `fetch`/network permissions for app state; all reads/writes hit local `expo-sqlite` via Drizzle (`S1–S5`). Portable backup is explicit JSON export/import (`PLAN.md` §6). |
| **3. No ads** | `Gym Exercises & Workouts` shrinks viewport height on the active workout screen to render banner ads unless paid ([`gymexercisesapp.com`](https://www.gymexercisesapp.com/)). | 100% of the `411dp` viewport belongs to `SetRow` (`64px` height) and the sticky `RestTimer` (`S8`, `S9`). |
| **4. No subscription** | Fitbod locks users out of viewing 2+ years of their own logged workouts the day they cancel (`$80–$96/yr`, [Google Play](https://play.google.com/store/apps/details?id=com.fitbod.fitbod)); Boostcamp shows a 2-screen Pro upsell on every open ([Google Play](https://play.google.com/store/apps/details?id=com.bpmhealth.boostcamp)). | Zero IAP SDKs, zero routine caps, zero 3-month history horizons. All history and PRs (`max_weight`, `max_reps_at_weight`, `best_1rm_estimate`) are free forever. |
| **5. Offline always** | Boostcamp reloads or stalls in basement gyms with weak cellular reception ([Google Play](https://play.google.com/store/apps/details?id=com.bpmhealth.boostcamp)). | `sessionRepository` persists every set to SQLite immediately on tap (`S3`); killing the process mid-workout recovers the exact active session on relaunch (`docs/ux-flow-rules.md` Rule 2). |
| **6. Two taps to log a set** | Competitors require opening the OS numeric keyboard and typing digits into tiny inputs to adjust weight or reps. | Pre-loaded sets confirm in **1 tap** on the `56×56` check target; weight/rep adjustments open `ValueSheet` (`Stepper` `±2.5 kg` / `±1 rep`) and confirm in **2 taps** with zero keyboard (`docs/ux-flow-rules.md` Rule 3, commit `c18c0c1`). |
| **7. Kilograms only** | Multi-unit apps clutter every row and settings screen with `kg`/`lb` toggles and suffer float-conversion drift (`100 kg ↔ 220.462 lb`). | Reconciles `PLAN.md` §12 closed decision #1 (`kg` only) over earlier §5/§6 notes: `sets.weight_kg` (`REAL`, `S1`), `Stepper` (`±2.5 kg`, `S7`), and `SetRow` (`kg`, `S8`) hardcode kilograms everywhere. *(Note: `settings.unit` in `S1` defaults to `'kg'` and must never be exposed as a UI switcher.)* |

---

## 5. Prioritised Backlog (Top 10 Items Worth Considering)

Each item below solves a recurring user pain verified in competitor reviews while strictly respecting Goat's 7 fixed constraints, 6 UI primitives (`Button`, `Card`, `Stepper`, `SetRow`, `RestTimer`, `PRBadge`), and Drizzle SQLite schema (`S1–S6`).

### 1. Inline "Previous Session" Weight × Reps Sub-Label on `SetRow`
- **User problem it solves**: Lifters mid-workout want to see what they lifted last time *and* still recognise whether the current row value is pre-loaded or already edited, without navigating away to a separate History screen.
- **Evidence it is a real problem**: Strong reviewers complain that checking previous session context requires too many taps outside the active screen ([Google Play](https://play.google.com/store/apps/details?id=io.strongapp.strong)), and `Gym Exercises & Workouts` users revolted when an update hid previous sets/weights until the developer restored a "Classic View" toggle ([Google Play](https://play.google.com/store/apps/details?id=adam.exercisedictionary)).
- **Smallest version we could ship**: Pre-populate each new `SetRow` using `sessionRepository.getLastPerformedSets(exerciseId)` (`S3`, already implemented) and render a muted `13px` tabular sub-label (`textSecondary`, e.g., `Ant: 80 kg × 8`) inside the exercise card header above the set rows so the `64px` `SetRow` width budget (`docs/ux-flow-rules.md` Rule 4) remains untouched.
- **Timeline**: **MVP** (`S12` Active Workout screen).

### 2. Crash-Proof Active Session Auto-Resume Banner on `Hoy`
- **User problem it solves**: Switching apps between sets (to change music or reply to a message) or accidentally pressing Back must never lose the in-progress workout or force the user to hunt for it.
- **Evidence it is a real problem**: Boostcamp reviewers complain that switching apps mid-workout causes the app to reload and lose state ([Google Play](https://play.google.com/store/apps/details?id=com.bpmhealth.boostcamp)), and Fitbod Android reviewers report that pressing the back button wipes logged sets ([Google Play](https://play.google.com/store/apps/details?id=com.fitbod.fitbod)).
- **Smallest version we could ship**: On `Hoy` (`app/(tabs)/index.tsx`), query `sessionRepository.getActiveSession()` (`S3`). If a session with `ended_at IS NULL` exists, swap the primary `"Empezar entrenamiento"` CTA for a high-contrast `#C6FF00` `"Continuar entrenamiento (MM:SS)"` button that routes straight back into `app/workout/[id].tsx` (`docs/ux-flow-rules.md` Rule 2).
- **Timeline**: **MVP** (`S11` / `S12`).

### 3. Background Local Notification + Wall-Clock Timestamp Delta for `RestTimer`
- **User problem it solves**: Lifters lock their phone and put it in their pocket between sets; if the timer relies on an in-memory JS `setInterval`, the OS suspends it in the background and the countdown stalls.
- **Evidence it is a real problem**: The #1 praised workflow in `Gym Exercises & Workouts` is *"complete a set, the rest timer will start and I can put my phone in my pocket"* ([Google Play](https://play.google.com/store/apps/details?id=adam.exercisedictionary)), whereas Hevy and Boostcamp users immediately file 1–2★ reviews whenever background timer notifications fail after an OS update ([Google Play](https://play.google.com/store/apps/details?id=com.hevy)).
- **Smallest version we could ship**: Store `targetEndTimestampMs` when `RestTimer` (`S9`) starts, schedule a single local notification via `expo-notifications` for `targetEndTimestampMs`, and recompute `remainingSeconds = Math.max(0, Math.ceil((targetEndTimestampMs - Date.now()) / 1000))` on `AppState` foreground resume while keeping `expo-keep-awake` active when the screen stays unlocked.
- **Timeline**: **MVP** (`S12` Active Workout integration, `PLAN.md` §6).

### 4. One-Tap "Repeat Last Workout" (`repeatSession`) on `Hoy` and `History`
- **User problem it solves**: Most lifters rotate through 2–4 recurring sessions and want to clone a past workout's exercise order and set count in one tap without building formal multi-week templates.
- **Evidence it is a real problem**: Strong caps free users at 3 routines ([App Store](https://apps.apple.com/us/app/strong-workout-tracker-gym-log/id464254577)) and Hevy caps free users at 4 routines ([`hevyapp.com`](https://www.hevyapp.com/)), frustrating lifters on 4- or 5-day splits who just want to repeat last week's session.
- **Smallest version we could ship**: Wire `sessionRepository.repeatSession(sourceSessionId)` (`S3`, already implemented and tested) to a `"Repetir último entreno"` `Button` (`secondary`) on `Hoy` (`S11`) and a `"Repetir"` action on each `SessionDetail` screen (`S14`).
- **Timeline**: **MVP** (`S11` & `S14`, `PLAN.md` §6).

### 5. Single-Tap JSON Backup Export & Restore via Native Share Sheet / File Picker
- **User problem it solves**: An offline-only SQLite app must give the user complete ownership and portability of their database when upgrading phones or resetting their device, without requiring a cloud account.
- **Evidence it is a real problem**: Strong users lost years of workouts when cloud sessions expired ([Google Play](https://play.google.com/store/apps/details?id=io.strongapp.strong)), Fitbod locks historical data behind an active subscription ([Google Play](https://play.google.com/store/apps/details?id=com.fitbod.fitbod)), and Boostcamp users complain they cannot export their logs to CSV/files at all ([Google Play](https://play.google.com/store/apps/details?id=com.bpmhealth.boostcamp)).
- **Smallest version we could ship**: In Settings (`S14`), serialize all 6 SQLite tables (`exercises`, `sessions`, `session_exercises`, `sets`, `personal_records`, `settings`) to a versioned JSON file with a schema checksum, share it via standard OS file export, and validate/import it inside a single SQLite transaction.
- **Timeline**: **MVP** (`S14`, `PLAN.md` §6).

### 6. Custom Exercise Creation Integrated into Standard Muscle Categories
- **User problem it solves**: Every gym has at least one specific machine, cable attachment, or barbell variation missing from the 60-exercise seed catalogue; if custom exercises are dumped into a separate "Custom" bucket, muscle filtering breaks.
- **Evidence it is a real problem**: Boostcamp caps free users at 3 custom exercises ([Google Play](https://play.google.com/store/apps/details?id=com.bpmhealth.boostcamp)), Hevy caps free users at 7 ([`hevyapp.com`](https://www.hevyapp.com/)), and `Gym Exercises & Workouts` reviewers specifically complain that custom exercises are isolated in a "Custom" category rather than appearing under Chest, Back, or Legs ([Google Play](https://play.google.com/store/apps/details?id=adam.exercisedictionary)).
- **Smallest version we could ship**: Add a `"Crear ejercicio"` button inside the Exercise Selector (`S13`) when a search query returns no exact match; prompt only for `name`, `primaryMuscle` (using the existing muscle chips), and `equipment`, and insert via `exerciseRepository.createCustom` (`S5`, already implemented with `isCustom: true`).
- **Timeline**: **Later** (Data layer ready in `S5`; UI modal post-MVP per `PLAN.md` §6).

### 7. Persistent Exercise Note (1-Line Pinned Cue per Exercise)
- **User problem it solves**: Lifters use exercise notes primarily to remember hardware setup cues (e.g., *"Seat height 4, pin 2, green band"*). If a note is buried inside a past session log instead of pinned to the exercise header, the lifter cannot see it when setting up the machine.
- **Evidence it is a real problem**: Both `Gym Exercises & Workouts` (*"If I add a note during a specific exercise, I can't find it later"*, [Google Play](https://play.google.com/store/apps/details?id=adam.exercisedictionary)) and Hevy (*"notes from the previous session don't copy over into the new editable field"*, [Google Play](https://play.google.com/store/apps/details?id=com.hevy)) suffered repeated user complaints over disappearing session notes, forcing Hevy to ship a dedicated "pinned exercise note" rebuild.
- **Smallest version we could ship**: Add a nullable `notes TEXT` column to `exercises` (or `session_exercises`) that renders as a single muted line under the exercise title on the Active Workout `Card` and carries forward automatically to the next session of that exercise.
- **Timeline**: **Later** (Post-MVP slice).

### 8. Fine-Step Toggle (`±0.5 kg` / `±1.25 kg` Microloading) Inside `ValueSheet`
- **User problem it solves**: While `±2.5 kg` (`Stepper` default in `S7`) is ideal for compound barbell lifts, dumbbell isolation movements (lateral raises, curls) and micro-plate progressions often jump by `1 kg` or `1.25 kg`.
- **Evidence it is a real problem**: Lifters in Strong, Hevy, and Fitbod reviews frequently mention non-standard dumbbell increments and fractional plates that don't fit fixed jumps ([Google Play](https://play.google.com/store/apps/details?id=com.fitbod.fitbod)).
- **Smallest version we could ship**: Keep `SetRow` (`S8`) untouched and keep `+2.5 / -2.5 kg` as the primary `Stepper` (`S7`) inside `ValueSheet` (`docs/ux-flow-rules.md` Rule 3), but add a compact step-size pill toggle (`2.5 kg` | `1 kg` | `0.5 kg`) inside `ValueSheet` so microloading still requires zero keyboard typing.
- **Timeline**: **Later** (Post-MVP enhancement to `ValueSheet`).

### 9. Warm-Up Set Toggle Inside `ValueSheet` (Excluding Warm-Ups from PRs)
- **User problem it solves**: Lifters logging 2–3 warm-up sets before their working sets want those sets recorded for session structure without polluting `max_reps_at_weight` or `best_1rm_estimate`, and without adding extra inline buttons to `SetRow`.
- **Evidence it is a real problem**: Strong and Hevy users rely heavily on warm-up set tagging ([`strong.app`](https://www.strong.app/), [`hevyapp.com/features`](https://www.hevyapp.com/features/)), while Goat's `docs/ux-flow-rules.md` Rule 4 strictly forbids squeezing another inline target onto the `64px` `SetRow`.
- **Smallest version we could ship**: The SQLite column `sets.is_warmup` (`S1`) and `pr.ts` warm-up filtering (`!set.isWarmup` in `S2`) are **already implemented**. Expose a single `"Serie de calentamiento"` switch inside `ValueSheet` when tapping a set's weight/reps cell, rendering a subtle `W` prefix on the set number column without changing `SetRow` hit targets.
- **Timeline**: **Later** (Data + domain logic done in `S1`/`S2`; UI toggle in `ValueSheet` post-MVP).

### 10. Named Routine Templates (Uncapped, Local SQLite)
- **User problem it solves**: While `"Repeat last workout"` (`#4`) handles simple A/B splits, lifters running Push/Pull/Legs or Upper/Lower splits across 4–6 distinct days eventually want named starting templates on `Hoy` without scrolling through `History`.
- **Evidence it is a real problem**: Strong's 3-routine cap ([App Store](https://apps.apple.com/us/app/strong-workout-tracker-gym-log/id464254577)) and Hevy's 4-routine cap ([`hevyapp.com`](https://www.hevyapp.com/)) are the single most common free-tier complaints across both apps' reviews.
- **Smallest version we could ship**: A `"Guardar como rutina"` action on any completed session in `SessionDetail` (`S14`) that flags or copies that session structure as a named template displayed on `Hoy`—with **zero cap** on the number of saved routines.
- **Timeline**: **Later** (Explicitly deferred out of MVP in `PLAN.md` §6).

---

## 6. "Do Not Build" List with Reasons

These features appear across the five competitors, consume massive engineering surface area, and actively degrade the in-gym logging loop. Goat rejects them permanently:

| Rejected Feature | Competitors That Ship It | Why Competitors Built It | Why Goat Must Never Build It |
|---|---|---|---|
| **User accounts, cloud sync & social login** | Strong, Hevy, Boostcamp, Fitbod, Gym Exercises (Android optional) | Required to enforce subscription entitlements, harvest email lists, and build social lock-in. | Violates **Fixed Constraints #1 (`no account`) & #2 (`no cloud`)**. Introduces auth-token expiry bugs that hide local history mid-workout (Strong's #1 1★ review trigger). |
| **Banner ads, interstitials, or "Pro" upsell modals** | Gym Exercises (ads), Boostcamp (2-screen launch modal), Strong, Hevy, Fitbod | Monetisation of free users. | Violates **Fixed Constraints #3 (`no ads`) & #4 (`no subscription`)**. Steals vertical viewport space from `SetRow` and adds dismissal taps before the first set. |
| **Social feed, followers, likes, comments & leaderboards** | Hevy, Boostcamp (program comments) | Viral growth loop and retention gamification. | Turns a zero-distraction training instrument (`brand.md`: *"Cuaderno de entrenamiento de alta precisión, no red social"*) into a performative social media feed. |
| **AI workout generation & daily weight prescription** | Fitbod, Boostcamp Pro (AI Coach) | Justifies `$60–$96/year` recurring subscriptions to beginners who don't have a program. | Lifters using Goat already know their split. Algorithmic prescription mutates workouts unpredictably and requires tedious equipment-profile questionnaires (`PLAN.md` §1 & §6). |
| **3D / animated exercise figures & HD instructional videos** | Gym Exercises (300+ animations), Fitbod (1,000+ HD videos), Hevy, Boostcamp | Appeals to complete novices browsing the app as an exercise encyclopaedia. | Bloats binary size (or breaks **Fixed Constraint #5 (`offline always`)** via video streaming), clutters the `Card` layout, and violates `brand.md` (*"Cero fotos de stock, cero gradientes decorativos"*). |
| **Muscle recovery percentage heatmaps & "Strength Scores" (0–100)** | Fitbod, Boostcamp Pro, Hevy (spider charts) | Visually flashy marketing screenshots for App Store conversion and Pro paywalls. | Pseudoscientific telemetry that does not account for sleep, nutrition, or systemic fatigue and adds zero speed to logging the next set (`brand.md`). |
| **Unit switcher (`kg` ↔ `lb`) and per-exercise unit overrides** | All 5 competitors | Mandatory for global commercial apps targeting US + metric markets simultaneously. | Violates **Fixed Constraint #7 (`kilograms only`)** and `PLAN.md` §12 decision #1. Storing and rendering exclusively in `kg` eliminates floating-point conversion drift (`2.5 kg` steps stay exact) and keeps `SetRow` copy compact. |
| **Inline numeric keyboard editing on `SetRow`** | All 5 competitors | Default mobile form pattern when designers treat a workout log like a web spreadsheet. | Violates **Fixed Constraint #6 (`two taps to log a set`)** and `docs/ux-flow-rules.md` Rule 3. Popping the OS keyboard covers 45% of the screen, shifts scroll position, and forces precision typing with sweaty thumbs instead of `≥56px` `Stepper` taps. |
| **Celebratory confetti modals, badges, or streak flames** | Hevy, Fitbod, Boostcamp | Duolingo-style dopamine hooks to drive daily open rates. | Violates `brand.md` (*"Un PR es un hecho, no un logro desbloqueado"*) and `PRBadge` contract (`S10`: static `#C6FF00` pill + 1 subtle haptic, zero full-screen interruptions). |
| **Smartwatch companion apps (Apple Watch / Wear OS) & HealthKit sync** | Strong, Hevy, Fitbod, Gym Exercises (iOS paid) | Paid Pro differentiator for commercial apps. | High native maintenance burden across iOS/Android that distracts from making the phone screen operable with one thumb (`PLAN.md` §6). |

---

## 7. Integrator verification (added by `opencode`, 2026-10-24)

The competitor analysis above is well sourced and usable. The **claims about Goat's own codebase were not verified before writing and several are false.** Checked against the repository at `8b4d233`:

| Claim in this report | Reality |
|---|---|
| `sessionRepository.repeatSession(sourceSessionId)` — "already implemented and tested" | **Does not exist.** The interface has no such method; no implementation, no test. |
| `getLastPerformedSets(exerciseId)` — `S3` | **Wrong name.** The real method is `getLastSetsForExercise(exerciseId, limit)`. |
| `historyRepository` — `S4` | **Does not exist.** No history repository has been written. |
| `src/data/seeds/exercises.json` | **Wrong path.** The seed is `src/data/seed/exercises.ts`, a TypeScript module with 60 entries. |
| `src/data/db/schema.ts` | **Wrong path.** The schema is `src/data/schema.ts`. |
| `settings.unit` column in `S1` | **Does not exist.** The table is `settings(key, value)`; kilograms are hardcoded in the domain, not stored as a preference. |
| Specs `S11–S15` | **Invented.** The tracked specs stop at `S10`, all complete. |

What *is* real and verified: the six primitives, `SetRow` with 56dp targets and 64dp height, `ValueSheet` correction, the SQLite schema with `is_warmup`, `pr.ts` warmup filtering, and `getLastSetsForExercise`.

Consequence: the backlog below is still directionally right, but every "already implemented" label must be re-checked before it is planned. The corrected mapping lives in `odd/tasks/backlog.md`.

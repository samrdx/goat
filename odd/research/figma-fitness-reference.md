# Figma Reference Analysis — Fitness Application Design Prototypes (Community)

- **Source file**: [Fitness Application Design - Prototypes (Community)](https://www.figma.com/design/PFcIQIccIkqt1KDAdqfvVR/Fitness-Application-Design---Prototypes--Community-?node-id=0-1&p=f&t=LdwXO0rH5gwrMVvB-0)
- **Figma `fileKey`**: `PFcIQIccIkqt1KDAdqfvVR`
- **Inspected page & root node**: Page `0:1` (`Design`, 36 `iPhone 13 mini` frames + 2 master components) and Page `98:2021` (`Cover`)
- **Comparison target**: Goat (`samrdx/agy`) — offline-first React Native (Expo 55) strength-training tracker

---

## 1. What the design shows, in plain words

The Figma file (`PFcIQIccIkqt1KDAdqfvVR`, Page `0:1` `Design`) is a 36-screen mobile UI kit and prototype titled **"Pro Fitness"**, laid out on `375×812px` `iPhone 13 mini` artboards (expanding vertically up to `2212px` for long-scroll views). It models a commercial, content-led fitness and diet subscription app built around guided timed workouts, stock photography, meal plans, and daily activity tracking.

### Screen and flow inventory

| Flow group | Frame names & Figma node IDs | What is on screen |
| :--- | :--- | :--- |
| **Splash & marketing onboarding** (5 screens) | `iPhone 13 mini - 0` (`1:1404`), `iPhone 13 mini - 1` (`1:2`), `iPhone 13 mini - 2` (`1:913`), `iPhone 13 mini - 3` (`1:1013`), `iPhone 13 mini - 4` (`1:1129`) | Full-bleed cutout athlete photography over decorative background ellipses (`1:966`), floating social-proof pills (`97 BFM`, `1.5 members`), a `"Pro Fitness"` display title (`1:1456`), a `"Let's Start"` CTA (`1:1005`, `180×56px`), and a 3-step onboarding pager with `SKIP` (`1:953`, `43×22px`), 3 progress dots (`1:958`), and `NEXT` (`1:955`, `49×22px`). |
| **Authentication & OTP verification** (4 screens) | `iPhone 13 mini - 5` (`1:1208` Sign In), `iPhone 13 mini - 6` (`1:1472` Create Accounts), `iPhone 13 mini - 7` (`1:1635` Forgot Password), `iPhone 13 mini - 8` (`1:1742` Verify Account) | Email and password text inputs (`318×54px`), `"Forgot Password?"` link (`1:1303`), primary `"Login"` / `"Create Accounts"` / `"Verify Account"` CTA button (`318×55px`), `"Continue with Google"` (`1:1264`, `318×55px`) and `"Continue with Facebook"` (`1:1270`, `318×55px`) buttons, a 4-digit OTP box row (`1:1839`, four `50×50px` cells), and a custom bottom numeric keypad (`1:1745`, `375×270px`). |
| **7-step profile questionnaire** (8 screens) | `iPhone 13 mini - 9` (`1:1858` Step 1 Favorite activity), `iPhone 13 mini - 10` (`15:355` Step 2 Age), `iPhone 13 mini - 11` (`15:443` Step 3 Weight), `iPhone 13 mini - 12` (`15:666` Step 4 Goal weight), `iPhone 13 mini - 13` (`15:822` Step 5 Height), `iPhone 13 mini - 14` (`15:1232` Step 6 Fitness level), `iPhone 13 mini - 15` (`15:1377` Step 7 Goal), `iPhone 13 mini - 16` (`15:1488` Let's get started) | A 7-step wizard (`"Step N of 7"` label + `"Skip"` link in the top right). Includes circular activity bubbles (`1:1906`), a vertical wheel picker for age (`15:413`), segmented unit toggles for `LBS`/`KG` (`15:609`, `120×45px`) and `FEET`/`CM` (`15:942`, `120×45px`) paired with a `319×55px` text box (`87 | kg`) and on-screen telephone keypad (`15:467`), stacked selection cards (`318×55px` for `Beginner` / `Intermediate` / `Advanced`), and a final `"Let's get started"` interstitial (`15:1488`). |
| **Home, navigation drawer & discovery** (5 screens) | `iPhone 13 mini - 17` (`19:1618` Home, `375×2212px`), `iPhone 13 mini - 18` (`19:2422` Drawer), `iPhone 13 mini - 19` (`45:772` Training, `375×1546px`), `iPhone 13 mini - 20` (`45:1367` Categories), `iPhone 13 mini - 21` (`45:1598` Filters Plan) | Home (`19:1618`) features a `375×202px` curved olive-lime header (`19:2151`) with avatar, notification bell, `"Hello, Good Morning / Dhruvit !"` greeting, and a `332×52px` search bar (`19:2158`); a promo banner (`318×165px`) with a `110×27.5px` `"Start Exercise"` pill (`19:2169`); horizontal `"Select your Goal"` chips (`90×32px`); circular `"Category"` avatars (`61×61px` on Home, `112×112px` grid on `45:1367`); `"Popular Exercise"` and `"Meal Plans"` photo cards (`318×160px`) with `24×24px` heart/lock overlay icons; `"Additional Exercise"` compact rows (`90×90px` thumbnail + title + `kcal` + `min` + level); and a 4-item bottom tab bar (`45:1341`, `375×76px`: `Home`, `Meal Plans`, `Exercise`, `Profile`). Frame `19:2422` shows a slide-out side drawer with the Home screen scaled down in perspective (`20:2844`, `205×443px`). Frame `45:772` adds a `40×40px` floating `+` button (`45:1255`). |
| **Subscription paywall** (2 screens) | `iPhone 13 mini - 22` (`46:1286` Popup), `iPhone 13 mini - 23` (`46:1488` Subscription Plan) | A dimmed modal dialog (`46:923`, `300×360px`, `15×15px` close icon `46:938`) prompting `"Subscribe to premium"`, leading to a 3-tier pricing screen (`$6.99/month`, `$29.99/6 month`, `$49.99/year` cards at `318×80px`). |
| **Workout creation, catalogue, detail, active timer & result** (6 screens) | `iPhone 13 mini - 24` (`46:1659` New Workout), `iPhone 13 mini - 28` (`46:3588` Full Exercise), `iPhone 13 mini - 29` (`47:3935` Exercise Detail, `375×1288px`), `iPhone 13 mini - 30` (`47:4177` Schedule Exercise), `iPhone 13 mini - 31` (`47:4337` Active Exercise), `iPhone 13 mini - 32` (`47:4525` Result) | `New Workout` (`46:1659`) has a `"Workout Name"` text input (`46:1769`, `318×54px`), fitness-level buttons (`46:1772`), an `"Add Exercises"` button (`46:1792`, `318×55px`), a `"Time"` dropdown (`05:44 AM`, `120×38px`), and `"Create Workout"`. `Full Exercise` (`46:3588`) shows horizontal muscle-group filter pills (`46:3892`: `Cardio`, `Legs`, `Back`, `Chest`, `38px` tall) above a vertical list of exercises separated by `1px` dividers (`46:3802`). `Exercise Detail` (`47:3935`) shows a `375×379px` hero photo (`47:4054`), a floating `135 kcal | 5 min` pill (`47:4068`), 3 metadata badges (`Level: Beginner`, `Category: Cardio`, `Weight: Lose`), placeholder `"Lorem Ipsum"` description text (`47:4096`), a `"Schedule"` button (`47:4097`, `104×38px`) that opens the `Schedule Exercise` bottom sheet (`47:4177`), a sub-list of program exercises, and `"Start Now"` (`47:3937`). `Active Exercise` (`47:4337`) shows a `375×419px` photo, `"Exercise 3/12"` (`47:4458`), title `"Stretching Workout Length"` (`47:4457`), a `100×100px` circular progress ring reading `00:20` (`47:4474`), secondary timer `10:59` (`47:4484`), `Stop` (`47:4460`, `100×50px`) and `Next Traning` (`47:4467`, `156×50px`) buttons, and an `"Up Next"` footer row (`47:4496`) with a `61×61px` mini countdown (`00:19`). `Result` (`47:4525`) displays `"Completed on 24/02/2022"`, `"Exercise 3/12"`, and a 2-column grid of `150×80px` summary cards (`Total time: 00:45 min`, `Total calories: 120 kcal`, `Total weight: 59kg`, `Heart rate: 115 bmp` [sic], duplicated across two rows) above a `"Save"` button (`47:4605`). |
| **Dashboard, profile, meals, favorites, progress & settings** (12 screens) | `iPhone 13 mini - 25` (`46:1809` Dashboard), `iPhone 13 mini - 26` (`46:2077` Profile), `iPhone 13 mini - 27` (`46:2396` Edit Profile), `iPhone 13 mini - 33` (`50:1579` Meal Plan), `iPhone 13 mini - 34` (`50:3541` Meal Detail), `iPhone 13 mini - 35` (`50:3845` Favorites), `iPhone 13 mini - 36` (`50:4128` Favorites Exercises), `iPhone 13 mini - 37` (`50:4379` Favorites Meals), `iPhone 13 mini - 38` (`50:5194` My Progress, `375×1022px`), `iPhone 13 mini - 39` (`50:5831` Notifications), `iPhone 13 mini - 40` (`50:5998` Reminder), `iPhone 13 mini - 41` (`50:6146` App Setting) | `Dashboard` (`46:1809`) and `Profile` (`46:2077`) show user avatar, `Weight: 55 kg`, `Height: 167 cm`, `Age: 26 year`, and settings navigation rows (`My Progress`, `My Favorites`, `App Setting`). `Edit Profile` (`46:2396`) shows editable text fields with `5'7"` and `156 lbs`. `Meal Plan` (`50:1579`) and `Meal Detail` (`50:3541`) show food photography, `Breakfast`/`Lunch`/`Dinner` tabs, and macro cards (`Protein 450g`, `Fat 100g`, `Carbs 99g`). `My Progress` (`50:5194`) has `Today`/`Week`/`Month` tabs (`50:5708`, `38px` tall), a 7-day (`Mon`–`Sun`) vertical bar chart (`50:5718`) overlaid with a curved line graph and highlighted `Fri` bar, and four `150×174px` `"Measurement"` cards (`Walk: 2265 Steps`, `Sleep: 8:50 Hours`, `Workout: 222 Excercise` [sic], `Calories: 399 Kcal`). `App Setting` (`50:6146`) lists `Reminder`, `Change Password`, `Apple Health` (with `45×26px` toggle `113:2268`), `Dark Mode` (with `45×26px` toggle `113:2268`), `Language: English`, and a bottom `"Upgrade premium"` button (`50:6150`). |

### Reusable components, typography, color, spacing, and motion cues

- **Master components**: Only 2 reusable Figma symbols are defined in the file:
  1. `Login Btn` (`15:332`, `318×55px`): Rounded rectangle (`borderRadius: 8px`) filled with olive-lime (`#B0C929`) and centered uppercase `Bebas Neue Regular` `22px` white (`#FFFFFF`) label.
  2. `On Off Button` (`113:2268`, `45×26px`): Two-variant toggle switch (`Default` active olive-lime `#B0C929` and `Variant2` inactive grey `#9DA3A8`).
- **Typography**: Uses 5 separate font families across screens:
  - `Bebas Neue` (`Regular`, uppercase condensed display): Screen titles (`22px`–`30px`), primary button labels (`20px`–`22px`), and onboarding headlines (`30px`–`40px`).
  - `Montserrat` (`Regular` 400, `Medium` 500, `SemiBold` 600, `Bold` 700): Section headers (`16px` Bold), form labels (`14px`–`16px` Medium), exercise row titles (`12px` SemiBold), metadata captions (`10px` Medium), keypad numerals (`24px` Medium), and mini timer labels (`6px` SemiBold in `47:4521`).
  - `DM Sans` (`Medium` 500): Questionnaire step indicators (`"Step 3 of 7"`, `14px` in `15:618`).
  - `Poppins` (`Medium` 500): Secondary workout timer (`10:59`, `16px` in `47:4484`).
  - `SF Pro Text`: iOS status bar time (`9:41`, `15px`).
- **Color palette**:
  - **Surfaces**: Pure white canvas (`#FFFFFF`) on all 36 frames; light grey card/chip/input fills (`#F5F5F5`, `#EEEEEE`, `#D9D9D9`); black active pill/button fill (`#000000` / `#191919`).
  - **Text**: Near-black primary (`#191919`, `#000000`), dark slate secondary (`#303841`, `#3A4750`), muted grey tertiary/inactive (`#696969`, `#9DA3A8`), and white on dark/accent fills (`#FFFFFF`).
  - **Brand & decorative accents**: Warm olive-lime primary accent (`#B0C929`) on CTAs, active toggles, chart highlights, and the Home header; multi-color pastel/saturated squares behind exercise cutouts (`#00ADB5` teal in `46:3806`, `#FF805E` coral in `46:3808`, `#FBBC05` amber in `46:3890`).
- **Spacing & layout grid**: `375px` frame width with `27px`–`29px` horizontal margins (`318px` content width); `1px` list dividers; `8px`–`10px` border radii on buttons, inputs, thumbnails, and filter tabs; `76px`-tall bottom tab bar.
- **Motion cues**:
  - Off-canvas slide-and-scale drawer transition (`19:2422`), where the main Home viewport (`20:2844`) scales down to `55%` (`205×443px`) with rounded corners on the right edge.
  - Bottom-sheet modal slide-up with dimmed backdrop (`47:4177` `Schedule Exercise` and `46:1286` `Popup`).
  - Circular SVG stroke-dashoffset progress rings (`47:4474` `100×100px` active timer arc and `47:4513` `61×61px` `"Up Next"` arc).

---

## 2. What Goat already has that matches

Although Goat is a dark-only, offline-first strength logger rather than a guided cardio/meal app, several structural patterns in the Figma file already have direct, production-wired counterparts in the Goat repository:

| Figma element / flow | Matching Goat surface, primitive, or token | Exact repository path(s) |
| :--- | :--- | :--- |
| **High-energy lime accent on primary CTA & active tab** (`15:332` `Login Btn`, `50:5718` chart highlight) | `tokens.color.accent.primary` (`#C6FF00`) paired with `tokens.color.text.onAccent` (`#0A0B0D`) on `Button` (`variant="primary"`), active bottom tab icon/label, and `PRBadge` border/text. | [`design/tokens/tokens.ts`](file:///home/samrdx/orca/workspaces/goat/agy/design/tokens/tokens.ts#L16-L24), [`src/ui/theme.ts`](file:///home/samrdx/orca/workspaces/goat/agy/src/ui/theme.ts), [`src/ui/components/Button.tsx`](file:///home/samrdx/orca/workspaces/goat/agy/src/ui/components/Button.tsx#L91-L108), [`src/ui/components/PRBadge.tsx`](file:///home/samrdx/orca/workspaces/goat/agy/src/ui/components/PRBadge.tsx) |
| **Bottom tab navigation** (`45:1341` `Bottom-Tabs` with 4 destinations) | 3-tab `Tabs` layout (`Hoy`, `Historial`, `Ajustes`) with custom `22×22px` SVG stroke icons (`TodayIcon`, `HistoryIcon`, `SettingsIcon`) and a `64px`-tall dark bar (`#121417`). | [`app/(tabs)/_layout.tsx`](file:///home/samrdx/orca/workspaces/goat/agy/app/%28tabs%29/_layout.tsx), [`src/ui/components/tab-icons.tsx`](file:///home/samrdx/orca/workspaces/goat/agy/src/ui/components/tab-icons.tsx) |
| **Home / Today workout launch card & recent history preview** (`19:1618` Home hero card + activity rows) | `Hoy` tab (`TodayScreen`) showing an active-workout resume banner (`"Entrenamiento en curso"` -> `"Continuar"`) or primary `"Empezar entrenamiento"` CTA, followed by up to 5 recent finished sessions. | [`app/(tabs)/index.tsx`](file:///home/samrdx/orca/workspaces/goat/agy/app/%28tabs%29/index.tsx), [`src/data/repositories/session.repository.ts`](file:///home/samrdx/orca/workspaces/goat/agy/src/data/repositories/session.repository.ts#L50-L98) |
| **Searchable exercise catalogue & custom exercise creation** (`19:2158` search bar, `46:3588` `Full Exercise` list, `46:1659` `Add Exercises`) | `ExercisePickerScreen` modal (`/exercise-picker`) with instant search input (`"Buscar ejercicio..."`), muscle-group subtitle (`item.muscleGroup`), and inline `"Crear ejercicio"` form with muscle chips (`MUSCLE_OPTIONS`). | [`app/exercise-picker.tsx`](file:///home/samrdx/orca/workspaces/goat/agy/app/exercise-picker.tsx), [`src/features/exercises/exercise-picker-screen.tsx`](file:///home/samrdx/orca/workspaces/goat/agy/src/features/exercises/exercise-picker-screen.tsx), [`src/data/repositories/exercise.repository.ts`](file:///home/samrdx/orca/workspaces/goat/agy/src/data/repositories/exercise.repository.ts) |
| **Exercise detail & historical performance view** (`47:3935` `Exercise Detail` + `50:5194` `My Progress` stats) | `ExerciseDetailScreen` (`/exercise/[id]`) displaying muscle-group badge, 3 PR summary cards (`Mejor peso`, `1RM estimado`, `Mejor serie`), and recent session set chips (`weightKg × reps`). | [`app/exercise/[id].tsx`](file:///home/samrdx/orca/workspaces/goat/agy/app/exercise/%5Bid%5D.tsx), [`src/features/exercises/exercise-detail-screen.tsx`](file:///home/samrdx/orca/workspaces/goat/agy/src/features/exercises/exercise-detail-screen.tsx), [`src/data/repositories/pr.repository.ts`](file:///home/samrdx/orca/workspaces/goat/agy/src/data/repositories/pr.repository.ts), [`src/domain/pr.ts`](file:///home/samrdx/orca/workspaces/goat/agy/src/domain/pr.ts) |
| **Active workout screen & countdown timer** (`47:4337` `Active Exercise` timer `00:20` + controls) | `WorkoutScreen` (`/workout/[id]`) with per-exercise cards, two-tap `SetRow` logging, `PRBadge` detection, and the non-blocking `RestTimer` (`MM:SS` tabular countdown + `"Saltar"` button + OS notification scheduling). | [`app/workout/[id].tsx`](file:///home/samrdx/orca/workspaces/goat/agy/app/workout/%5Bid%5D.tsx), [`src/features/workout/workout-screen.tsx`](file:///home/samrdx/orca/workspaces/goat/agy/src/features/workout/workout-screen.tsx), [`src/ui/components/SetRow.tsx`](file:///home/samrdx/orca/workspaces/goat/agy/src/ui/components/SetRow.tsx), [`src/ui/components/RestTimer.tsx`](file:///home/samrdx/orca/workspaces/goat/agy/src/ui/components/RestTimer.tsx), [`src/features/workout/rest-notifications.ts`](file:///home/samrdx/orca/workspaces/goat/agy/src/features/workout/rest-notifications.ts) |
| **Bottom-sheet modal for value adjustment** (`47:4177` `Schedule Exercise` bottom sheet) | `ValueSheet` modal primitive (`src/ui/components/ValueSheet.tsx`) using `Stepper` (`±2.5 kg` for weight, `±1` for reps), a warmup toggle switch, `"Eliminar serie"`, and `"Listo"`—editing logged sets with zero keyboard typing. | [`src/ui/components/ValueSheet.tsx`](file:///home/samrdx/orca/workspaces/goat/agy/src/ui/components/ValueSheet.tsx), [`src/ui/components/Stepper.tsx`](file:///home/samrdx/orca/workspaces/goat/agy/src/ui/components/Stepper.tsx), [`odd/tasks/phase-4-correct-set.md`](file:///home/samrdx/orca/workspaces/goat/agy/odd/tasks/phase-4-correct-set.md) |
| **Workout history & summary metrics** (`47:4525` `Result` summary cards, `50:5194` `My Progress`) | `HistoryScreen` (`app/(tabs)/history.tsx`) listing finished workouts with formatted date, duration (`min`), exercise count (`ejercicios`), and logged set count (`series`), plus domain volume calculation (`sessionVolume`). | [`app/(tabs)/history.tsx`](file:///home/samrdx/orca/workspaces/goat/agy/app/%28tabs%29/history.tsx), [`src/features/history/history-screen.tsx`](file:///home/samrdx/orca/workspaces/goat/agy/src/features/history/history-screen.tsx), [`src/domain/volume.ts`](file:///home/samrdx/orca/workspaces/goat/agy/src/domain/volume.ts) |
| **App settings surface & key-value store** (`50:6146` `App Setting`) | `SettingsScreen` (`app/(tabs)/settings.tsx`) and the SQLite `settings (key, value)` table in `src/data/schema.ts`. | [`app/(tabs)/settings.tsx`](file:///home/samrdx/orca/workspaces/goat/agy/app/%28tabs%29/settings.tsx), [`src/data/schema.ts`](file:///home/samrdx/orca/workspaces/goat/agy/src/data/schema.ts#L60-L63) |

---

## 3. What Goat is missing that the design does better

Even though the Figma prototype models a different fitness sub-genre, comparing its flows side-by-side against Goat's screens exposes **six concrete gaps** where the reference design surfaces information or shortcuts more effectively:

### 1. One-tap muscle-group filter pills in the exercise catalogue (**UX gap**)
- **What the Figma design does**: In `Full Exercise` (`46:3588`, node `46:3892` `Tabs`), `Training` (`45:772`, node `45:1244`), and `Exercise Detail` (`47:3935`, node `47:4102`), horizontal category pills (`Cardio`, `Legs`, `Back`, `Chest`) sit permanently at the top of the exercise list so a user can narrow the list with a single tap without invoking the keyboard.
- **What Goat currently does**: In [`src/features/exercises/exercise-picker-screen.tsx`](file:///home/samrdx/orca/workspaces/goat/agy/src/features/exercises/exercise-picker-screen.tsx#L19-L26), `MUSCLE_OPTIONS` (`['Pecho', 'Espalda', 'Piernas', 'Hombros', 'Brazos', 'Core']`) is only rendered inside the `"Crear ejercicio"` form (`showCreate`). When browsing the 24 seeded exercises, the lifter must either scroll the full alphabetical `FlatList` or tap the `TextInput` search box and type—even though [`ExerciseRepository.listByMuscle`](file:///home/samrdx/orca/workspaces/goat/agy/src/data/repositories/exercise.repository.ts#L26-L32) and the `idx_exercises_muscle` SQLite index are already implemented.

### 2. Active-timer quick adjustments and visual countdown progress (**UX gap** + **visual gap**)
- **What the Figma design does**: In `Active Exercise` (`47:4337`, node `47:4474` `Steps`), the countdown timer pairs its numeric readout (`00:20`) with a high-contrast visual progress arc (`47:4478`) so the user can judge remaining time peripherally from across the floor, accompanied by direct transport controls (`47:4459`).
- **What Goat currently does**: [`src/ui/components/RestTimer.tsx`](file:///home/samrdx/orca/workspaces/goat/agy/src/ui/components/RestTimer.tsx) renders only the `MM:SS` text and a single `"Saltar"` button, with no progress bar/track showing the elapsed fraction of `totalSeconds` and no `-15s` / `+30s` buttons to shorten rest on warmups or extend rest after a near-max set.

### 3. User-configurable default rest duration in Settings (**UX gap**)
- **What the Figma design does**: `App Setting` (`50:6146`) and `Reminder` (`50:5998`) expose persistent user preferences in a dedicated settings list.
- **What Goat currently does**: [`src/features/workout/workout-screen.tsx`](file:///home/samrdx/orca/workspaces/goat/agy/src/features/workout/workout-screen.tsx#L39) hardcodes `const DEFAULT_REST_SECONDS = 90`, and [`app/(tabs)/settings.tsx`](file:///home/samrdx/orca/workspaces/goat/agy/app/%28tabs%29/settings.tsx) renders a static read-only sentence (`"Unidades en kg. Temporizador por defecto: 90s."`), even though the `settings` table already exists in [`src/data/schema.ts`](file:///home/samrdx/orca/workspaces/goat/agy/src/data/schema.ts#L60-L63) and [`odd/tasks/backlog.md`](file:///home/samrdx/orca/workspaces/goat/agy/odd/tasks/backlog.md) tracks `"Rest timer duration setting (default 90s, stored in settings table)"`.

### 4. Reachable exercise detail & PR history from active workout and picker (**UX gap**)
- **What the Figma design does**: Tapping an exercise row in `Full Exercise` (`46:3588`) navigates directly to `Exercise Detail` (`47:3935`) to show historical context before or during a workout, and `My Progress` (`50:5194`) surfaces progression trends (`50:5718`).
- **What Goat currently does**: [`app/exercise/[id].tsx`](file:///home/samrdx/orca/workspaces/goat/agy/app/exercise/%5Bid%5D.tsx) and [`src/features/exercises/exercise-detail-screen.tsx`](file:///home/samrdx/orca/workspaces/goat/agy/src/features/exercises/exercise-detail-screen.tsx) are fully implemented and tested (rendering `Mejor peso`, `1RM estimado`, `Mejor serie`, and recent session chips), **but no screen in the codebase calls `router.push(\`/exercise/\${id}\`)`**. The screen is currently an unreachable orphan from both `WorkoutScreen` and `ExercisePickerScreen`.

### 5. Glanceable session progress & elapsed time in the active workout header (**visual gap**)
- **What the Figma design does**: `Active Exercise` (`47:4337`) anchors session progress (`Exercise 3/12` at `47:4458`) and cumulative workout time (`10:59` at `47:4484`) in a consistent position so the athlete knows how far into the session they are.
- **What Goat currently does**: In [`src/features/workout/workout-screen.tsx`](file:///home/samrdx/orca/workspaces/goat/agy/src/features/workout/workout-screen.tsx#L337-L345), the top bar displays only the static string `"Entrenamiento"` beside `"Finalizar"`. Although `session.startedAt` and `session.exercises` are already loaded in state, the header gives zero indication of elapsed session time (`MM:SS`) or total sets logged so far.

### 6. Session tonnage (`kg`) and drill-down inspection on completed workouts (**UX gap** + **visual gap**)
- **What the Figma design does**: `Result` (`47:4525`, node `47:4660` `workout-summary`) surfaces aggregate `Total weight` (`59kg` at `47:4665`) alongside `Total time` (`00:45 min` at `47:4661`) and exercise count (`Exercise 3/12` at `47:4678`).
- **What Goat currently does**: In [`src/features/history/history-screen.tsx`](file:///home/samrdx/orca/workspaces/goat/agy/src/features/history/history-screen.tsx#L68-L90), each history `Card` displays only date, duration, exercise count, and set count (`3 ejercicios · 12 series`). It omits total volume (`kg`)—despite [`sessionVolume`](file:///home/samrdx/orca/workspaces/goat/agy/src/domain/volume.ts) existing in `src/domain/volume.ts`—and tapping a history card does nothing, leaving the lifter unable to inspect which exercises or weights they lifted in a past session (even though [`SessionRepository.getDetail`](file:///home/samrdx/orca/workspaces/goat/agy/src/data/repositories/session.repository.ts#L132-L194) already fetches the full exercise and set tree).

### 7. Enter/exit transition feedback on `RestTimer` and `PRBadge` (**motion gap**)
- **What the Figma design does**: Modal sheets (`47:4177`), drawer states (`19:2422`), and timer rings (`47:4474`) visually frame state transitions between active work and rest/scheduling.
- **What Goat currently does**: While [`SetRow.tsx`](file:///home/samrdx/orca/workspaces/goat/agy/src/ui/components/SetRow.tsx#L53-L68) and [`ValueSheet.tsx`](file:///home/samrdx/orca/workspaces/goat/agy/src/ui/components/ValueSheet.tsx#L49-L76) use `react-native-reanimated` (`withSpring` check pulse and `120ms` sheet fade/scale), `RestTimer` mounts and unmounts instantaneously at the bottom of `WorkoutScreen` and `PRBadge` appears without a scale/opacity entrance when a set breaks a personal record.

---

## 4. What the design does worse or that conflicts with Goat's rules

A direct audit of the Figma nodes against [`AGENTS.md`](file:///home/samrdx/orca/workspaces/goat/agy/AGENTS.md), [`PLAN.md`](file:///home/samrdx/orca/workspaces/goat/agy/PLAN.md), [`docs/ux-flow-rules.md`](file:///home/samrdx/orca/workspaces/goat/agy/docs/ux-flow-rules.md), [`design/tokens/tokens.ts`](file:///home/samrdx/orca/workspaces/goat/agy/design/tokens/tokens.ts), and [`design/brand/brand.md`](file:///home/samrdx/orca/workspaces/goat/agy/design/brand/brand.md) shows that copying the reference file's visual system or flows wholesale would break Goat's core architecture:

> **Correction (2026-10-30).** Earlier revisions of this section quoted `AGENTS.md` §1 for scope rules that `AGENTS.md` never contained: no exercise photos, no accounts, no named routines. `AGENTS.md` defines agent topology, edit surfaces, and the testing/navigation contract only. Scope lives in `PLAN.md` §6. The owner has since decided that exercise photos and a program explorer are in scope, so the remaining prohibitions below come from `PLAN.md` §6 and `docs/ux-flow-rules.md`.

### 1. 16-screen pre-workout onboarding & mandatory authentication wall
- **Figma evidence**: Frames `1:1404` (`#0` Splash), `1:2` (`#1` Welcome), `1:913`–`1:1129` (`#2`–`#4` marketing walkthrough), `1:1208`–`1:1742` (`#5`–`#8` Sign In, Create Accounts, Forgot Password, OTP Verify), and `1:1858`–`15:1488` (`#9`–`#16` 7-step body/goal questionnaire + `"Let's get started"` gate) interpose **16 screens** before the user reaches Home (`19:1618`).
- **Goat rule violated**: `PLAN.md` §6 (*"cuentas de usuario, sync, HealthKit, social, suscripciones"*) and `design/brand/brand.md` (*"Nothing asks for an account, a goal, a streak, or a feeling"*). Goat boots directly into `Hoy` (`app/(tabs)/index.tsx`) in 0 steps.

### 2. Guided countdown-timer workout with zero set, weight, or rep logging
- **Figma evidence**: `iPhone 13 mini - 31` (`47:4337`) models an active workout as a choreographed follow-along timer (`00:20` ring `47:4474`, `10:59` clock `47:4484`, `Stop` `47:4460`, `Next Traning` [sic] `47:4467`, and `"Up Next"` `47:4496`). There is no set table, no weight (`kg`) field, no rep counter, no previous-session reference, and no PR badge.
- **Goat rule violated**: `docs/ux-flow-rules.md` (*"Two taps to log a set. From an active workout with an exercise already added, logging a set that matches the prefilled previous weight/reps is: tap `+ Agregar serie`, tap the set's check button."*). In strength training, sets are self-paced (`weightKg × reps`) and the timer is strictly for post-set rest (`RestTimer`).

### 3. On-screen numeric keyboard typing and named routine forms
- **Figma evidence**: Frames `1:1742` (`#8` OTP), `15:443` (`#11` weight input `15:601` + `375×270px` telephone keypad `15:467`), `15:666` (`#12` goal weight), and `15:822` (`#13` height) force the user to type digits on a `0`–`9` keypad into a text box (`87 | kg`). Frame `46:1659` (`#24` `New Workout`) requires typing a `"Workout Name"` (`46:1767`), picking a `"Beginner"`/`"Intermediate"`/`"Advanced"` level (`46:1772`), and selecting a scheduled clock time (`05:44 AM` at `46:1797`) before creating a workout.
- **Goat rule violated**: `docs/ux-flow-rules.md` (*"No typing to correct a value. Logged sets are edited via a bottom sheet with steppers, never a text input."*). The typed workout-name form also conflicts with the program explorer's one-tap start, but named routines themselves are in scope by owner decision; what stays rejected is typing a name and a schedule before training.

### 4. `LBS` / `KG` and `FEET` / `CM` unit switchers
- **Figma evidence**: Frames `15:443` (`#11`, node `15:609` `tabs` with `LBS` `15:611` and `KG` `15:613`), `15:666` (`#12`, node `15:787`), and `15:822` (`#13`, `FEET`/`CM` toggle `15:942`) present unit-switching tabs, while `Edit Profile` (`46:2396`) mixes imperial (`156 lbs` at `46:2553`, `5'7"` at `46:2550`) with `Profile` (`46:2077`, `55 kg`, `167 cm`).
- **Goat rule violated**: `docs/ux-flow-rules.md` (*"Weights are in `kg` only. Do not add a unit switcher unless a phase task explicitly asks for it."*).

### 5. Pervasive sub-`56px` touch targets across every screen
- **Figma evidence**: Goat's `tokens.size.touchMin = 56` (`design/tokens/tokens.ts` L64) requires at least `56×56px` for interactive controls. In the Figma file, almost every control falls below `56px`:
  - Top-left `Back` chevrons (`15:445`, `46:1804`, `46:3590`, `47:4415`, `47:4603`): `9.2×13px` (`inset-[7.39%_89.33%_91.01%_8.27%]`) with no hit-slop container.
  - Modal close `X` buttons (`46:938` in `#22`, `47:4326` in `#30`): `15×15px`.
  - Exercise card favorite/lock icons (`45:1214`, `45:1240` in `#19`): `24×24px`.
  - `On Off Button` toggle switches (`113:2268` in `50:6146` `#41`): `45×26px`.
  - Home hero `"Start Exercise"` CTA (`19:2169` in `#17`): `110×27.5px`.
  - Home `"Select your Goal"` chips (`19:2182` in `#17`): `90×32px`.
  - Muscle-group and time-period filter tabs (`46:3892` in `#28`, `47:4102` in `#29`, `50:5708` in `#38`): `30px`–`38px` tall.
  - Floating `+` button (`45:1255` in `#19`): `40×40px`.
  - `LBS`/`KG` segmented control (`15:609` in `#11`): `120×45px` outer (`50×30px` inner pill).
  - Active Workout `Stop` (`47:4460`, `100×50px`) and `Next Traning` (`47:4467`, `156×50px`) buttons in `#31`.
  - Text inputs (`1:1291`, `46:1770`): `318×54px`.
  - Master `Login Btn` component (`15:332`): `318×55px`.
- **Goat rule violated**: `docs/ux-flow-rules.md` (*"Minimum interactive hit target: `56px` (`tokens.size.touchMin`). Every button, stepper, row action, and tab must be at least 56×56."*).

### 6. Light-only `#FFFFFF` surfaces, decorative multi-color fills, and `#FFFFFF`-on-`#B0C929` contrast failure
- **Figma evidence**:
  - All 36 screens use a `#FFFFFF` canvas with `#F5F5F5`/`#EEEEEE` cards and `#191919` text, while `App Setting` (`50:6146`) includes an unimplemented `Dark Mode` toggle (`50:6270`).
  - The primary button (`15:332` `Login Btn`) and active workout button (`47:4467`) place pure white text (`#FFFFFF`) on warm olive-lime (`#B0C929`), yielding a contrast ratio of **`~1.95:1`** (failing both WCAG AA `4.5:1` normal text and `3.0:1` large text).
  - Home (`19:1618`, node `19:2151`) uses the `#B0C929` accent as a `375×202px` top surface fill behind white greeting text, and `Full Exercise` (`46:3588`) fills exercise thumbnails with `#00ADB5` (teal), `#FF805E` (coral), and `#FBBC05` (amber).
- **Goat rule violated**: `docs/ux-flow-rules.md` (*"Dark-only. Background is always `tokens.color.bg.canvas` (`#0A0B0D`). Never introduce light surfaces or off-palette colors"* and *"No accent color as body text or large surface fill. `tokens.color.accent.primary` (`#C6FF00`) is reserved for the primary CTA, the active tab indicator, and the PR badge"* with `tokens.color.text.onAccent = '#0A0B0D'`).

### 7. Prohibited scope: Stock photography, meal plans, wearable biometrics, and subscription paywalls
- **Figma evidence**:
  - Cutout and full-bleed stock photos on every exercise row and header (`46:3807`, `47:4054`, `47:4456`).
  - `Meal Plans` bottom tab (`45:1341`) and screens `50:1579` (`#33`) / `50:3541` (`#34`).
  - Calorie (`135 kcal`), heart-rate (`115 bmp` in `47:4669`), step-count (`2265 Steps` in `50:5660`), sleep (`8:50 Hours` in `50:5694`), and `Apple Health` (`50:6262`) widgets.
  - Premium upsell modal (`46:1286` `#22`), subscription pricing tiers (`46:1488` `#23`), and `"Upgrade premium"` CTA (`50:6150` in `#41`).
- **Goat rule violated**: no written rule forbids exercise photos. `AGENTS.md` never mentions photos; the only exclusion in `PLAN.md` §6 is *"fotos de progreso"* (body progress photos), which is a different feature. The user confirmed exercise photos are in scope, so this row records a preference, not a contract. What stays prohibited from this cluster: meal plans, wearable biometrics, subscription paywalls, and stock marketing photography.

### 8. Proportional numerals (`Montserrat` / `Poppins`) without `tabular-nums`
- **Figma evidence**: Countdown clocks (`00:20` in `Montserrat:SemiBold` `47:4482`, `10:59` in `Poppins:Medium` `47:4484`, `00:19` in `6px` `Montserrat:SemiBold` `47:4521`) and summary metrics (`59kg`, `00:45 min` in `47:4660`) use proportional glyphs without `tabular-nums`, causing horizontal jitter as digits tick.
- **Goat rule violated**: `design/brand/brand.md` (*"Numbers never jump horizontally when they change (`tabular-nums` everywhere a digit can tick or increment)"*) and `src/ui/theme.ts` (`fontVariant: ['tabular-nums']`).

---

## 5. Prioritized task list (`<= 8` items)

Ordered strictly by impact on the core loop (**log a set in two taps** and return to the bar), keeping Goat's dark-only `#0A0B0D` palette, `56px` minimum hit targets, Spanish UI copy, and existing dependencies/schema intact:

### 1. One-tap muscle-group filter strip in `ExercisePickerScreen`
- **Why it matters**: When adding an exercise mid-session with chalky or sweaty hands, tapping a `56px`-tall muscle-group pill (`Todos`, `Pecho`, `Espalda`, `Piernas`, `Hombros`, `Brazos`, `Core`) filters the 24-exercise catalogue in one tap without opening the keyboard.
- **Scope**: UI only (reuses `MUSCLE_OPTIONS` already defined in `src/features/exercises/exercise-picker-screen.tsx` and filters the loaded exercise array alongside `search` in memory; `ExerciseRepository.listByMuscle` in `src/data/repositories/exercise.repository.ts` already exists if needed).
- **Surfaces touched**: [`src/features/exercises/exercise-picker-screen.tsx`](file:///home/samrdx/orca/workspaces/goat/agy/src/features/exercises/exercise-picker-screen.tsx)
- **Risk line**: `none`
- **Suggested owner**: `antigravity`
- **Estimated size**: `small`

### 2. Quick-adjust (`-15s` / `+30s`) buttons and progress track in `RestTimer`
- **Why it matters**: A lifter moving from heavy compound sets to lighter accessory sets can extend or shorten the active rest countdown in one tap on `56×56px` controls and judge remaining rest fraction at a glance from a `2px` `accent.primary` progress bar.
- **Scope**: UI only (updates `restState` in `WorkoutScreen`, reschedules the OS notification via existing `scheduleRestEndNotification` in `src/features/workout/rest-notifications.ts`, and renders a progress track + `-15s` / `+30s` buttons inside `RestTimer`).
- **Surfaces touched**: [`src/ui/components/RestTimer.tsx`](file:///home/samrdx/orca/workspaces/goat/agy/src/ui/components/RestTimer.tsx), [`src/features/workout/workout-screen.tsx`](file:///home/samrdx/orca/workspaces/goat/agy/src/features/workout/workout-screen.tsx)
- **Risk line**: `none`
- **Suggested owner**: `antigravity`
- **Estimated size**: `small`

### 3. Configurable default rest timer duration in `SettingsScreen`
- **Why it matters**: Lifters who consistently rest `120s` or `180s` between working sets can set their default rest duration once in `Ajustes` instead of overriding a hardcoded `90s` timer after every logged set.
- **Scope**: Needs `pi` for a repository helper reading/writing `default_rest_seconds` in the existing `settings (key, value)` SQLite table (`src/data/schema.ts` L60–63, zero schema migration), plus `antigravity` to wire a `Stepper` / preset selector in `app/(tabs)/settings.tsx` and read the persisted default in `src/features/workout/workout-screen.tsx`.
- **Surfaces touched**: `src/data/repositories/settings.repository.ts` (new repository file), [`app/(tabs)/settings.tsx`](file:///home/samrdx/orca/workspaces/goat/agy/app/%28tabs%29/settings.tsx), [`src/features/workout/workout-screen.tsx`](file:///home/samrdx/orca/workspaces/goat/agy/src/features/workout/workout-screen.tsx)
- **Risk line**: `item 1 (touches src/data/repositories/ to read/write the existing settings table; requires pi owner, no schema migration or new dependency)`
- **Suggested owner**: `pi` (repository) + `antigravity` (settings & workout UI)
- **Estimated size**: `small`

### 4. Wire `ExerciseDetailScreen` (`/exercise/[id]`) navigation from `WorkoutScreen` and `ExercisePickerScreen`
- **Why it matters**: Tapping an exercise's header in `WorkoutScreen` (or an info button in `ExercisePickerScreen`) lets a lifter check their all-time PRs (`Mejor peso`, `1RM estimado`, `Mejor serie`) and recent sets before loading the bar, activating the already-built `app/exercise/[id].tsx` route.
- **Scope**: UI only (`app/exercise/[id].tsx` and `src/features/exercises/exercise-detail-screen.tsx` are already implemented and backed by `ExerciseRepository.getById`, `PrRepository.getBestByExercise`, and `SessionRepository.listRecentSessionsForExercise`).
- **Surfaces touched**: [`src/features/workout/workout-screen.tsx`](file:///home/samrdx/orca/workspaces/goat/agy/src/features/workout/workout-screen.tsx), [`src/features/exercises/exercise-picker-screen.tsx`](file:///home/samrdx/orca/workspaces/goat/agy/src/features/exercises/exercise-picker-screen.tsx)
- **Risk line**: `none`
- **Suggested owner**: `antigravity`
- **Estimated size**: `small`

### 5. Live elapsed duration (`MM:SS`) and logged-set counter in the `WorkoutScreen` header
- **Why it matters**: A lifter training on a fixed schedule can see their elapsed workout time and total completed sets (`N series`) in `tabular-nums` right in the top bar without leaving their active exercise card.
- **Scope**: UI only (computed from `session.startedAt` and `session.exercises` already present in `useWorkoutSession` inside `src/features/workout/workout-screen.tsx`).
- **Surfaces touched**: [`src/features/workout/workout-screen.tsx`](file:///home/samrdx/orca/workspaces/goat/agy/src/features/workout/workout-screen.tsx)
- **Risk line**: `none`
- **Suggested owner**: `antigravity`
- **Estimated size**: `small`

### 6. Session detail drill-down and total volume (`kg`) on `HistoryScreen`
- **Why it matters**: When reviewing past workouts in `Historial`, a lifter can see total tonnage lifted (`kg`) on each session card and tap any card to inspect the exact exercises and `weightKg × reps` sets performed.
- **Scope**: UI only (calls existing `SessionRepository.getDetail(id)` in `src/data/repositories/session.repository.ts` and `sessionVolume` in `src/domain/volume.ts`, displaying the breakdown in an expanded card or `ValueSheet`-style modal).
- **Surfaces touched**: [`src/features/history/history-screen.tsx`](file:///home/samrdx/orca/workspaces/goat/agy/src/features/history/history-screen.tsx)
- **Risk line**: `none`
- **Suggested owner**: `antigravity`
- **Estimated size**: `medium`

---

## 6. Short "do not copy" list (`<= 3` items)

1. **Do not copy the 16-screen onboarding wizard, authentication wall, or `"New Workout"` setup form (`1:1404`–`15:1488`, `46:1659`)**: Asking for email/social login, age/weight/height surveys, fitness levels, or a typed workout name before training directly violates `PLAN.md` §6 (no accounts) and `docs/ux-flow-rules.md` (boot straight to `Hoy`, log a set in two taps).
2. **Do not copy the guided countdown-timer workout screen or `"Up Next"` auto-advance queue (`47:4337` `iPhone 13 mini - 31`)**: Replacing set rows (`weightKg × reps`) with a central `00:20` exercise timer and `"Next Traning"` button turns a strength logger into a passive calisthenics slideshow and breaks Goat's self-paced set logging and PR detection loop.
3. **Do not copy the `#B0C929` accent header fills, multi-color thumbnail backgrounds (`#00ADB5` / `#FF805E` / `#FBBC05`), or cutout stock photos (`19:1618`, `46:3588`, `47:3935`)**: Large accent fills with `#FFFFFF` text fail WCAG contrast (`~1.95:1`) and violate `docs/ux-flow-rules.md` (dark-only `#0A0B0D` canvas; `#C6FF00` reserved strictly for the primary CTA with `#0A0B0D` text, active tab indicator, and `PRBadge`; zero decorative category colors). Exercise photos themselves are in scope by owner decision; the defect is decorative color, not photography.

# Goat — Navigation & Flow Rules

Rules every screen must satisfy before it is considered done. They are not style
preferences: a gym app is used with one hand, under fatigue, and speed matters.

## 1. No dead ends

Every pushed route must offer an explicit, visible way back.

- A screen presented by `router.push` keeps the native stack header with its back
  control. Hiding the header is only allowed when the screen renders its own
  close/back affordance.
- A screen opened from a button carries the same label on the way back as the
  place it came from. The user should never have to guess.
- Modals and sheets close with a visible control, not only with a swipe gesture.

## 2. Back must never destroy work

- Backing out of an **active workout** must not discard it. The session lives in
  SQLite from the first set, so back is safe; the screen must not close a session
  implicitly.
- A destructive action (discard session, delete set) requires an explicit
  confirmation step. Back is not confirmation.

## 3. Two taps to log, one tap to correct

- The primary path of a set is: adjust (optional) → confirm. Confirmation is a
  single tap.
- Correction of a value is a deliberate action that opens the `ValueSheet`, which
  reuses the `Stepper` with the current value pre-loaded. Correcting must never
  require typing.
- An inline control may only be added to `SetRow` if it fits the 64px row at
  411dp without shrinking any target below 56dp. Today it does not fit: the row
  is already full with number + weight + reps + check.

## 4. Where things live

| From | To | Mechanism |
|---|---|---|
| Tabs | any tab | tab bar |
| Ajustes | Galería | stack push, header back |
| Hoy | Sesión activa | stack push, header back |
| Sesión activa | Detalle de ejercicio | stack push, header back |
| Set row value | `ValueSheet` | bottom sheet, closes with "Listo" or backdrop |

## 5. Review checklist

Before calling a screen finished:

- [ ] Reachable from somewhere in two taps or fewer.
- [ ] Has a visible way back, or is a tab root.
- [ ] Back does not lose persisted data.
- [ ] No control below 56dp.
- [ ] Works with one hand at the bottom of the screen.

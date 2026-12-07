# Fix the app-alert test that times out under load

One flaky test makes `npm run verify` fail on a clean `main`. Owner: `agy`
(terminal in `goat-agy`, branch `fix/app-alert-flake`). Written by the
coordinator on 2026-12-07.

## Specs

- S1 — Observed failure (verbatim from `npm run verify` on `main` `613ce62`
  and on `0c4b095`): `● app-alert (web) › requires explicit confirmation on a
  destructive dialog and does not fire on cancel` — `thrown: "Exceeded timeout
  of 5000 ms for a test."` at `__tests__/ui/app-alert.test.tsx:73`. The same
  file run alone passes 4/4 in about 0.6 s, so it fails only under full-suite
  load.
- S2 — Fix the cause, not the symptom: find why this test is slow or waits on
  something load-sensitive (real timers, an unresolved promise, an async
  render, a `findBy*` that waits for the default timeout) and make it
  deterministic. Raising the Jest timeout alone is not a fix. The test keeps
  asserting the same behavior: the destructive action fires only after
  explicit confirmation and never on cancel.
- S3 — Proof: `npm run verify` passes three times in a row in `goat-agy`, and
  the suite count stays at or above 51 suites / 382 tests (`main` `e4284f9`).

## Tasks

| ID | Linked | Route | Work | Commit |
|---|---|---|---|---|
| T1 | S1-S3 | agy (terminal `agy`, `goat-agy`) | Reproduce, find the cause, fix it in `__tests__/ui/**` or `src/ui/**` within the `agy` surface, run verify three times | `588fd1b` |

Rules: read `AGENTS.md` and this file up to `## Log`; one Conventional Commit
in English; fill the Commit column; do not push or open a PR; report the
cause you found and the three verify results.

## Log

- L1 — 2026-12-07, user (verbatim): "cerra los PR y continuemos, realiza los
  merged". The coordinator had proposed this flake as agy's first task from
  Gentle Shell.

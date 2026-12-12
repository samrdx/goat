# Medidas — body weight data

Data layer for the new "Medidas" tab: body weight, one value per day.
Owner: `pi` (branch `feat/body-weight` in `goat-pi`). The screen comes with
navigation v2 after the owner picks a design; progress photos come after that
too. Written by the coordinator on 2026-12-11.

## Specs

- S1 — User request (verbatim): "tener las vistas "Hoy" "Explorar"
  "Historial" "Medidas" "Mas"." Decision for Medidas (verbatim, chosen
  options): "Peso corporal" ("Un valor por día con su gráfico de
  evolución.") and "Fotos de progreso" ("Fotos guardadas en el teléfono,
  nunca en la nube."). This task covers only body weight data.
- S2 — Storage: a new `body_weights` table (`id` text primary key, `day` text
  `YYYY-MM-DD` in the lifter's local calendar, unique, `weight_kg` real,
  `recorded_at` ISO UTC text). Created in `CREATE TABLE` for new databases and
  by an additive, idempotent migration in `src/data/db.ts` for existing ones;
  no existing table changes. Weights are stored in kilograms like every other
  weight in the app.
- S3 — Repository `BodyWeightRepository` (interface in
  `src/data/repositories/body-weight.repository.ts`, implementation next to
  it, wired where the other repositories are created so `useDatabase()`
  exposes `repositories.bodyWeight`):
  - `record(day: string, weightKg: number): Promise<BodyWeight>`: one value
    per day; recording again the same day replaces it. Rejects a malformed day
    or a weight outside 20–400 kg with a Spanish error and changes nothing.
  - `listBetween(fromDay: string, toDay: string): Promise<BodyWeight[]>`:
    inclusive range, oldest first, for the chart.
  - `latest(): Promise<BodyWeight | null>`.
  - `remove(day: string): Promise<void>`; removing a missing day is a no-op.
- S4 — Backup: `BACKUP_VERSION` becomes 3 and the export includes
  `bodyWeights`; importing v1 and v2 still works (no weights); importing v3
  restores them; a version above 3 is rejected with the existing message and
  leaves stored data unchanged. Tests in `__tests__/data/backup.test.ts`.
- S5 — Proof: repository tests on the in-memory SQLite test database for
  every rule above (same-day replace, range bounds, validation errors leaving
  data unchanged, remove no-op), the migration on a database created without
  the table (run twice), and backup v1/v2/v3 behavior; tests first;
  `npm run verify` at or above 58 suites / 464 tests.

## Tasks

| ID | Linked | Route | Work | Commit |
|---|---|---|---|---|
| T1 | S2-S5 | pi (`goat-pi`, Risk: item 1, own commit) | `body_weights` table + migration, repository, backup v3; tests first | `5350105` |

Allowed surface: the `pi` surface of `AGENTS.md` §2 plus the new
`src/data/repositories/body-weight.repository.ts` interface and the place
where repositories are assembled (`src/data/**`).

## Log

- L1 — 2026-12-11, user request and decisions: see S1. The owner asked the
  coordinator to finish everything requested and call when it can be tested
  together ("avisame cuando tengas todo lo que te pedi y asi probamos todo en
  conjunto").
- L2 — 2026-12-11, coordinator: T1 by a pi subagent, committed by the
  coordinator as `5350105`. RED per rule (missing module, missing table), GREEN
  17 data suites / 180 tests; `npm run verify` 58 suites / 488 tests.
  Interpretations: Spanish errors «El día debe tener el formato AAAA-MM-DD.»
  and «El peso debe estar entre 20 y 400 kg.»; a day must be a real calendar
  date; re-recording keeps the id; importing a backup replaces
  `body_weights` (a v1/v2 file leaves it empty), like `saved_routines`.
- L3 — 2026-12-11, coordinator: the independent verifier passed S2-S5
  (migration twice on a database built by main's code: previous tables and
  rows identical; validation leaves the database file hash unchanged; v1/v2
  from main import, v4 rejected). Native review `review-6c9fe971470f60cc`
  approved with advisory R1-001, and the verifier found the same: a v3 import
  stored `day: "hoy"` and `weightKg: 999`, and two weights on one day failed
  midway leaving the import half applied. Fixed test-first by the coordinator
  in `7125452`: the import validates every body weight with the same rules as
  `record()` (and unique days) before deleting anything, so a bad file is
  rejected with «El respaldo tiene un peso corporal inválido.» and changes
  nothing (3 RED, then GREEN; verify 58 suites / 491 tests). Left as
  follow-up, pre-existing: the import is not one transaction and the other
  tables are not validated; the import warning in Más/Ajustes names only
  sessions and exercises, not routines and body weights.

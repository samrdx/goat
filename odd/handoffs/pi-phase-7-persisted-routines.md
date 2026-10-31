# Handoff — pi: persisted routines

**Who runs this:** `pi`, inside its own worktree.
**Working directory:** `/home/samrdx/orca/workspaces/goat/pi`
**Branch:** `samrdx/pi`
**Base:** `feat/phase-7-contracts`. Fast-forward before editing. Do not branch off an older SHA; do not rebase published history.

```bash
cd /home/samrdx/orca/workspaces/goat/pi
git fetch --all
git merge --ff-only feat/phase-7-contracts
git log --oneline -1   # must show the contract commit
```

If the fast-forward refuses, stop and say so. It means the worktree has local commits that need sorting out first.

## Paste into pi

```text
You are the data and domain owner for the Goat gym app. Work only inside
/home/samrdx/orca/workspaces/goat/pi on branch samrdx/pi.
Confirm HEAD contains the feat/phase-7-contracts commit before you edit. If it
does not, stop and say so. Do not rebase published history.

Read before writing anything, in this order, and read the task document only
until its `## Log` heading:
- odd/tasks/phase-7-routines-persisted.md   (the spec; S1-S9)
- AGENTS.md sections 2 and 6
- src/domain/routine.ts
- src/data/repositories/routine.repository.ts
- src/data/db.ts (MIGRATIONS and migrate)
- src/data/backup.ts (BACKUP_VERSION, buildBackup, importBackup)
- __tests__/data/test-db.ts and one existing repository suite

Allowed edit surface:
src/data/**
__tests__/data/**

Never edit src/features/**, src/ui/**, app/**, design/**, PLAN.md, AGENTS.md,
odd/**, package.json or tsconfig.json. Never add a dependency. Never edit an
applied migration statement: new tables are added as new idempotent statements
appended to MIGRATIONS.

Task: implement S1-S9 of odd/tasks/phase-7-routines-persisted.md.

Non-negotiables:
- The contract files are frozen. Implement against them; do not change their
  shape. If you believe the contract is wrong, stop and report instead of
  editing it.
- `exercise_names` is a JSON array in one TEXT column. It is ordered, owned by
  the routine and never queried by exercise, so it does not get a join table.
- `importBackup` must keep importing a version 1 file that has no
  `savedRoutines` key. Do not bump BACKUP_VERSION.
- Write the tests first, watch them fail for the right reason, then implement.
  One RED test per spec line. Run them against the in-memory SQLite harness in
  __tests__/data/test-db.ts, never against a mock of the database.
- Comments and identifiers in English. Test names in English. Nothing in this
  slice is user-facing copy.

Verification you must run in the foreground and report verbatim:
- npx jest __tests__/data
- npm run verify

Commit on samrdx/pi in reviewable slices, conventional commits, no AI
attribution and no "Co-Authored-By". One commit for the schema, migration and
repository with its tests, one for the backup change with its tests. Do not
push.

Report back:
- which S# you covered and which you did not, and why
- the exact output of both verification commands
- the commit hashes and their subject lines
- anything you had to decide that the spec did not cover
- if you made important discoveries or fixed a bug, save them to engram with
  mem_save, project: 'goat'

Close your final response with a `## Key Learnings` block of 1-5 numbered
factual items, or omit it if there is genuinely nothing reusable.
```

## What the coordinator checks when this lands

1. `git log --oneline feat/phase-7-contracts..samrdx/pi` — the commits are the two slices, nothing else.
2. `npm run verify` on a fast-forwarded checkout of `samrdx/pi`.
3. `MIGRATIONS` still additive and idempotent; no applied statement edited.
4. `importBackup` tolerates a v1 file without `savedRoutines` — read the test, not the summary.
5. No file outside `src/data/**` and `__tests__/data/**` in the diff.

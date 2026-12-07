# Web stage 4 follow-ups

Two small hardening items left by the stage 4 review. Owner: `opencode`
(terminal in `goat-opencode`, branch `web/4-followups`). Written by the
coordinator on 2026-12-07.

## Specs

- S1 — Native review `review-fd5aef3e3224ca98`, finding R3-sw-nocache-unproven
  (verbatim): "The new non-ok navigation branch has one path no test
  exercises: when the shell is not in any cache, `cached ?? response` returns
  the failing response. The service worker tests cover only the cached-shell
  case (404) and the 200 case, so this fallback is unproved. The
  opaque-redirect case (`ok === false`, status 0) also takes this branch, and
  previously that response was passed through and cached. The behavior is
  plausible but untested." Add tests in `__tests__/scripts/service-worker.test.ts`
  for both cases. If the opaque-redirect behavior is wrong (a redirect
  navigation must still reach the page), fix `public/sw.js` test-first.
- S2 — Pin the third-party actions in `.github/workflows/web-pages.yml` to
  full commit SHAs, with the version tag as a trailing comment, keeping the
  same versions. This changes the deploy workflow: own commit.

## Tasks

| ID | Linked | Route | Work | Commit |
|---|---|---|---|---|
| T1 | S1 | OC (terminal `opencode`, `goat-opencode`) | Service worker tests for the no-shell and opaque-redirect navigations; fix `sw.js` only if a test proves it wrong | 8fc55a2 |
| T2 | S2 | OC (Risk: item 5, own commit) | Pin the workflow actions to SHAs | e2cbf24 |

Rules: read `AGENTS.md` and this file up to `## Log`; one Conventional Commit
per task in English with its tests; `npm run verify` green; fill the Commit
column; do not push or open a PR; report which `S#` each commit covers.

## Log

- L1 — 2026-12-07, user (verbatim): "cerra los PR y continuemos, realiza los
  merged". Stage 4 merged as #27 and #29 and deployed to
  https://samrdx.github.io/goat/ (run `47904122147`).
- L2 — 2026-12-07, `opencode`: S1 done. The opaque-redirect test failed first
  (the shell was served instead of the redirect), so `sw.js` now returns an
  `opaqueredirect`/status-0 response untouched and still caches nothing for it.
  S2 pinned checkout v4, setup-node v4, upload-pages-artifact v3 and
  deploy-pages v4 to their tag commits. `npm run verify` green (51 suites /
  384 tests). Commits 8fc55a2 (S1) and e2cbf24 (S2); not pushed.

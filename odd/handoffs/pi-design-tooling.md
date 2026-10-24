# Handoff — Design tooling evaluation (for Pi)

**Who runs this:** you, in the Pi app/terminal.
**Repo:** `/home/samrdx/orca/workspaces/goat/pi`
**Branch:** `samrdx/pi`
**Type:** read-only research. **Do not modify any project file.** Write your report to `odd/research/design-tooling.md` only.

---

## Context you need

Goat is a React Native app (Expo SDK 58). The design system already exists in code:

- `design/tokens/tokens.ts` — colours, type scale, spacing, radius, sizes, motion.
- `design/brand/brand.md` — palette rationale, typography rules, voice.
- `design/components/components.md` — specification of six primitives.
- `src/ui/components/` — those six primitives, already implemented and tested.

**The constraint that decides everything:** none of the candidate tools export to React Native. Penpot exports SVG/CSS/HTML; Open Pencil is Figma-compatible for web. So the question is NOT "which tool generates our app". It is "which tool gives us a design space worth having, next to a design system that already lives in code".

## Paste this into Pi

```text
You are evaluating design tooling for Goat, a React Native gym app built with
Expo SDK 58. This is read-only research: write only odd/research/design-tooling.md.
Do not touch source code, package.json, or any other file.

Read first:
- design/brand/brand.md
- design/tokens/tokens.ts
- design/components/components.md
- docs/testing-strategy.md (context on how we verify things here)

Evaluate these candidates, all open source:
1. Penpot + its official MCP server (penpot/penpot, the mcp/ directory on develop;
   the standalone penpot/penpot-mcp repo was archived in Feb 2026 and merged).
2. Open Pencil (open-pencil/open-pencil): AI-native editor, Figma-compatible,
   MCP over stdio and HTTP plus a CLI.
3. tldraw + tldraw-mcp-server: canvas and wireframing.

For each one, answer with evidence (repo URL, licence, last commit date, stars,
and a link to the specific doc you read):
- Can it run headless or self-hosted on Linux, without a paid account?
- Does its MCP server actually expose create/read/update for frames, components
  and design tokens, or only read?
- Can it import our tokens (design/tokens/tokens.ts) as design tokens, or would
  every colour be re-typed by hand?
- Does it support interactive prototyping (click-through flows between screens)?
- What is the realistic handoff artefact to a React Native codebase? Be blunt if
  the answer is "screenshots and measurements only".
- Maintenance risk: archived, single-maintainer, no releases in 12 months.

Then evaluate a fourth option that is not a design tool at all:
4. An in-app component gallery route (a /gallery screen rendering every primitive
   with every state, driven by the real tokens, visible on the phone through
   Expo Go). Compare it against the three tools for the specific job of
   "reviewing and iterating on the look of this app".

Deliver one recommendation, not a menu. State which of the four you would pick
for the next two weeks and why, and what you would explicitly not do yet.

Constraints on your recommendation:
- Zero cost. No paid seats, no paid cloud.
- Must work on Linux with a personal iPhone validated through Expo Go.
- No tool that becomes a second source of truth for colours that already exist in
  design/tokens/tokens.ts.

Write odd/research/design-tooling.md with: a comparison table, the evidence with
links, the recommendation, the risks, and a short "how we would actually use it
on Monday morning" section.
```

## What `opencode` checks when you hand it back

1. `git -C .../pi status --short` shows only `odd/research/design-tooling.md`.
2. Every claim about a tool cites a URL, a commit date, or a doc page — no vibes.
3. The recommendation is a single pick with a stated reason to reject the others.
4. It does not propose a paid service.

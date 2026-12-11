# Team Directory: agentic code review demo

A deliberately small React + TypeScript app, used to compare two ways of
reviewing **local changes before opening a PR**:

1. A **single custom agent** (`.claude/agents/api-reviewer.md`)
2. An **agentic review workflow** (`.claude/workflows/api-resilience.js`)
3. A **category-based local reviewer** (`.claude/agents/local-change-reviewer.md`),
   see [Local change reviewer](#local-change-reviewer-review-local) below

The first two use the same checklist (`review/checklist.md`) and target one area only:
**API integration resilience**: error handling, loading, empty states,
race conditions, duplicate requests, rollback.

## Choose what to review

| Command | Reviews |
|---|---|
| `/check-api` | Everything: commits on this branch + uncommitted + new files |
| `/check-api uncommitted` | Only uncommitted work (quick check while coding) |
| `/check-api branch` | Only committed work on this branch (before opening a PR) |

Add `base <branch>` to compare with a branch other than `main`, or `dry-run`
to see which API call sites are in scope without reviewing them.

## Local change reviewer (`/review-local`)

One agent that reviews **staged and uncommitted** changes in your work tree,
category by category, and saves a report with KPIs, user impact and exact
fix code. It never changes code on its own: after the report it asks which
fixes to apply.

| Command | Does |
|---|---|
| `/review-local` | Review staged + unstaged changes + new files |
| `/review-local staged` | Review only staged changes |
| `/review-local apply F1 F3` | Apply chosen fixes from the latest report (also `apply high`, `apply all`) |

Categories (one file each, linked from `review/categories/README.md`):
API · Error handling · Loading · Forms. Add a category by adding a file in
the same format. Reports go to `.review-output/` (git-ignored); the format is
`review/report-template.md`.

**Try it on the demo bugs**, from a clean `main`:

```bash
git fetch origin
git checkout origin/feature/users -- src
```

This brings the buggy feature in as **staged** changes. To see them as
**unstaged** instead:

```bash
git restore --staged src
```

Then type `/review-local` (or `/review-local staged`) in the Claude panel in
VS Code. Open the report from `.review-output/` and compare it with the
fixes on the `solution` branch. To put `main` back afterwards:

```bash
git restore --source=HEAD --staged --worktree src
```

```bash
git clean -fd src
```

## Review memory (personal)

The workflow learns from its own reviews. Its last step proposes a lesson for
every proven finding; you accept or reject them with `/review-memory`.
Accepted lessons are given to reviewers on the next run, and a repeated
mistake is marked 🔁 *seen before*. The memory file is personal and
git-ignored: see `review/memory/README.md`.

## Run the app

```bash
npm install
npm run dev
```

The backend is fake (MSW, in the browser). Use the yellow **Demo controls**
panel to make the API fail or slow down.

## Run the tests

```bash
npm test
```

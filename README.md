# Team Directory: agentic code review demo

A deliberately small React + TypeScript app, used to compare two ways of
reviewing **local changes before opening a PR**:

1. A **single custom agent** (`.claude/agents/api-reviewer.md`)
2. An **agentic review workflow** (`.claude/workflows/api-resilience.js`)

Both use the same checklist (`review/checklist.md`) and target one area only:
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

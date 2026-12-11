# Personal review memory

The `api-resilience` workflow learns from its own reviews. It writes to
`lessons.local.json` in this folder. That file is **personal and git-ignored**.

## How it works

1. `/check-api` runs the workflow. Its last step, **Learn**, turns every
   **proven** finding (one with a failing test) into a memory entry with
   `"status": "proposed"`, or increments `seen` on an entry that already exists.
2. `/review-memory` lets you accept, edit or reject each proposal. Accepting
   one also saves its proof test to `src/__regression__/`.
3. The next `/check-api` gives every reviewer your **accepted** entries
   (at most 12). Findings that repeat a known pattern are marked
   🔁 *seen before*. Proposed, rejected and retired entries are never used.

## Entry kinds

| Kind | Comes from | Effect on the next review |
|---|---|---|
| `pattern` | A proven finding | Reviewers check for this mistake specifically |
| `suppression` | `/review-memory dismiss … because …` | Reviewers do not report it |
| `fact` | Shared helpers the reviewers relied on | Background context |

## Example entry

```json
{
  "id": "optimistic-update-no-rollback",
  "kind": "pattern",
  "rule": "R7",
  "status": "accepted",
  "title": "Optimistic update is not rolled back when the request fails",
  "detect": "State is changed before a mutation resolves, and the catch block does not restore it.",
  "fix": "Snapshot the item, restore it in catch, and show an error.",
  "examples": ["src/components/DeleteUserButton.tsx:10"],
  "evidence": "src/__review__/deleteuserbutton-deleteUser.review.test.tsx › a failed delete puts the user back",
  "regressionTest": "src/__regression__/optimistic-update-no-rollback.test.tsx",
  "seen": 2,
  "firstSeen": "2026-12-11",
  "lastSeen": "2026-12-12",
  "runsSinceSeen": 0
}
```

`status` is one of `proposed`, `accepted`, `rejected` or `retired`. Entries
are never deleted, so the workflow does not re-learn something you rejected.

## Lifecycle

- An accepted pattern not seen in 20 runs is listed as a retire candidate.
- A pattern you keep hitting is a sign to promote it: add it to
  `review/checklist.md` as a new rule, or make it impossible with a lint rule
  or a shared helper.

---
name: review-memory
description: Manage your personal review memory (review/memory/lessons.local.json) used by the api-resilience workflow. Accept, edit or reject proposed lessons, list them, add a suppression for a false alarm, or retire an entry.
---

The memory file is `review/memory/lessons.local.json`. It is personal and
git-ignored. Its format is described in `review/memory/README.md`. If it does not
exist, say there is no memory yet: run `/check-api` first.

Pick what to do from the arguments:

| Arguments | Do this |
|---|---|
| *(none)* or `review` | Review every entry with `"status": "proposed"` (below) |
| `list` | Show a table of all entries: id, kind, rule, status, seen, lastSeen. Accepted first |
| `accept <id>…` / `reject <id>…` | Set that status on those entries without asking |
| `dismiss <what> because <reason>` | Add a suppression (below) |
| `retire <id>` | Set `"status": "retired"` |

## Reviewing proposals

For each proposed entry, show it in a short block (title, rule, detect, fix,
examples, evidence, seen), then ask with AskUserQuestion: **Accept**,
**Edit then accept**, or **Reject**. Ask about up to 4 entries per question.

- **Accept:** set `"status": "accepted"`. If `evidence` names a test file in
  `src/__review__/` that still exists, copy that one test into
  `src/__regression__/<id>.test.tsx` (keep only the test named in `evidence`,
  fix the import paths), then run `npx vitest run src/__regression__/<id>.test.tsx`
  and say whether it passes (bug fixed) or fails (bug still there, the test will
  pass once it is fixed). Record the new path in `regressionTest`.
- **Edit then accept:** ask what to change (title, detect or fix), apply it,
  then accept as above.
- **Reject:** set `"status": "rejected"`. The workflow never proposes it again.

## Adding a suppression

`dismiss <what> because <reason>` records a false alarm, so reviewers stop
reporting it. Add an entry with `"kind": "suppression"`, `"status": "accepted"`
(you wrote it, so it needs no approval), a kebab-case `id`, `title` = what not to
report, `detect` = how to recognise it, plus `reason`, `seen: 0` and today's
date (`date +%F`) as `firstSeen`.

## Rules

- Change only the entries the user acted on. Keep the JSON valid, 2-space indented.
- Never delete entries: rejected and retired ones stop the workflow from
  re-learning the same thing.
- End with one line: how many entries are accepted, proposed, rejected, retired.

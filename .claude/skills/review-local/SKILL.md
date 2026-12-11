---
name: review-local
description: Review local staged and uncommitted changes before a PR with the local-change-reviewer agent (categories API, error handling, loading, forms). Saves a report with KPIs, user impact and fix code to .review-output/, then asks which fixes to apply. Also applies fixes from the latest report.
---

## Arguments

| User typed | Do |
|---|---|
| `/review-local` or `/review-local all` | Review staged + unstaged changes + new files |
| `/review-local staged` | Review only staged changes |
| `/review-local apply <F1 F3 …>` / `apply high` / `apply all` | Apply fixes from the latest report, skip the review |

If the arguments match none of these, list the valid ones instead of guessing.

## Review

1. Run the **local-change-reviewer** agent (Agent tool,
   `subagent_type: "local-change-reviewer"`) with the prompt
   `Scope: all` or `Scope: staged`.
2. Show the user the agent's summary as is, including the report path.
   If the tool result reports duration or tokens, add one line:
   `Cost: <tokens> tokens · <duration>`.
3. If there are no findings, stop.
4. Ask with AskUserQuestion which fixes to apply. Options:
   "Apply all", "Apply High only", "Choose specific fixes" (the user types
   IDs), "Don't apply anything". Never apply a fix without an answer.

## Apply

Only after the user chose fixes (in step 4, or with `apply …`):

1. Read the latest `.review-output/local-review-*.md` (newest by name).
2. For each chosen fix, in order, re-read the target file and apply each
   replace/with pair with the Edit tool. If the "replace" text is no longer
   in the file (the code changed since the review), skip that fix and say so.
   Do not improvise a different fix.
3. Do not stage, commit or run anything. Fixes stay as unstaged changes so
   the user can inspect them in VS Code's Source Control view.
4. Append to the report:
   `## Applied <date>` with one line per fix: applied, or skipped and why.
5. Tell the user which fixes were applied, which were skipped, and that
   they can check them with the diff view, then run `npm run typecheck` and
   `npm test` (offer to run these; do not run them unasked).

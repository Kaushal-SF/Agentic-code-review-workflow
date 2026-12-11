---
name: check-api
description: Check local changes for API integration resilience before opening a PR, using the api-resilience review workflow (discover every API call site, review each one, prove each finding with a test). Accepts a scope - uncommitted, branch or all - plus an optional base branch.
---

Run the saved **api-resilience** workflow with the Workflow tool
(`name: "api-resilience"`), passing `args` built from the user's arguments:

| User typed | Pass in `args` | Reviews |
|---|---|---|
| `/check-api` or `/check-api all` | `{ "scope": "all" }` | Commits on this branch + uncommitted + new files (default) |
| `/check-api uncommitted` | `{ "scope": "uncommitted" }` | Only what is not committed yet: staged, unstaged and new files |
| `/check-api branch` | `{ "scope": "branch" }` | Only commits on this branch since it left the base: what the PR will contain |
| `… base <name>` (with any of the above) | add `"base": "<name>"` | Compare with `<name>` instead of `main` |
| `… dry-run` (with any of the above) | add `"dryRun": true` | List the API call sites in scope, review nothing |

Examples: `/check-api uncommitted`, `/check-api branch base develop`,
`/check-api dry-run`. If the arguments match none of these, say which ones
are valid instead of guessing. `base` does not matter for `uncommitted`.

When it finishes, show the user the report it returns as is. Then:

- If the report lists new memory proposals, tell the user to run
  `/review-memory` to accept or reject them. Do not accept them yourself.
- Ask whether to apply any of the suggested fixes.
- If the user says a finding is a false alarm, suggest
  `/review-memory dismiss <what> because <reason>` so it is not reported again.

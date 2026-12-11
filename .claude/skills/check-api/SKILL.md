---
name: check-api
description: Check local changes for API integration resilience before opening a PR, using the api-resilience review workflow (discover every API call site, review each one, prove each finding with a test).
---

Run the saved **api-resilience** workflow with the Workflow tool
(`name: "api-resilience"`). If the user named a base branch, pass it as
`args: { "base": "<branch>" }`; otherwise pass no args (defaults to `main`).

When it finishes, show the user the report it returns as is. Then:

- If the report lists new memory proposals, tell the user to run
  `/review-memory` to accept or reject them. Do not accept them yourself.
- Ask whether to apply any of the suggested fixes.
- If the user says a finding is a false alarm, suggest
  `/review-memory dismiss <what> because <reason>` so it is not reported again.

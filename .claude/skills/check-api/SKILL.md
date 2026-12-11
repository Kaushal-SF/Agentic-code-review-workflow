---
name: check-api
description: Check local changes for API integration resilience before opening a PR, using the api-resilience review workflow (discover every API call site, review each one, prove each finding with a test).
---

Run the saved **api-resilience** workflow with the Workflow tool
(`name: "api-resilience"`). If the user named a base branch, pass it as
`args: { "base": "<branch>" }`; otherwise pass no args (defaults to `main`).

When it finishes, show the user the report it returns as is. Then ask
whether they want to keep the proof tests (in `src/__review__/`) as
regression tests, and whether to apply any of the suggested fixes.

# Review categories

The **local-change-reviewer** agent (`/review-local`) uses this file to decide
which rules apply to a change. Each category lives in its own file. To add a
category, create a file in the same format and add a row below.

| ID | Category | File | Applies when the changed code… |
|----|----------|------|--------------------------------|
| API | API integration | [api.md](api.md) | calls `fetch`, a function in `src/api/*`, or adds/changes an API function or type |
| ERR | Error handling | [error-handling.md](error-handling.md) | adds or changes `try/catch`, `.catch`, error state, or an async call that can fail |
| LOAD | Loading behaviour | [loading.md](loading.md) | adds or changes a loading/submitting flag, a spinner, or an async call shown in the UI |
| FORM | Forms and user input | [forms.md](forms.md) | adds or changes a `<form>`, inputs, submit handlers or validation |

One change can match several categories. A form that posts to the API usually
matches API, ERR, LOAD and FORM.

## Shared rules for every category

- **Only changed code gets findings.** Read surrounding code (hooks, `src/api/client.ts`)
  to judge, but report only problems in lines this change adds or modifies.
- **Check shared helpers first.** A problem may already be handled in
  `src/api/client.ts` or `src/hooks/*`. If so, the rule passes.
- **One problem, one finding.** If a problem matches rules in two categories,
  report it once under the more specific rule and mention the other ID.
  Ownership: duplicate submit → FORM-1 (not LOAD-3); server validation message
  → FORM-2 (not ERR-2); optimistic rollback → API-4.
- **User impact first.** Every finding says what the user sees, not just what the code does.

## Severity

| Severity | Meaning | Score cost |
|----------|---------|-----------|
| High | User is stuck, misled, or data is wrong or lost | −15 |
| Medium | Poor experience or a real edge case that will bite | −7 |
| Low | Minor, worth fixing while you are there | −2 |

## User-impact types (used in the KPI summary)

`Stuck UI` · `Silent failure` · `Wrong or stale data` · `Duplicate action` · `Lost input` · `Confusing message`

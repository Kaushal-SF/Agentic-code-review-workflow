# API Integration Resilience: review checklist

Shared by **both** reviewers (the custom agent and the workflow), so the
comparison is fair. Applies to every place the changed code calls the API
(directly or through `src/api/*`).

| ID | Rule | Ask yourself |
|----|------|--------------|
| R1 | **Errors reach the user** | If the request fails (500, network error), does the user see a message, not a blank area or a console log? |
| R2 | **Loading always ends** | Is there a loading state, and does it end on success, on error and on cancel? No endless spinners. |
| R3 | **Empty state** | Is "no data" shown differently from "loading" and "error"? |
| R4 | **No stale responses** | If the input changes or the component unmounts before the response arrives, is the old response ignored or aborted? |
| R5 | **No duplicate submits** | Can a mutation be triggered twice (double-click, Enter + click) while the first one is in flight? |
| R6 | **Server validation is shown** | Are 4xx errors (e.g. 422 with a message) shown to the user, ideally next to the field? |
| R7 | **Optimistic updates roll back** | If the UI changes before the server confirms, is it restored, and the user told, when the request fails? |
| R8 | **API data is typed safely** | No `any` or unchecked casts on data from the network. A cast is fine if the value is provably constrained. |

## Before reporting a finding

- Check shared helpers (`src/hooks`, `src/api/client.ts`): an issue may
  already be handled there.
- Describe the **user-visible** effect, e.g. "spinner never stops when the
  API returns 500".
- Only report what this change introduced or touches.

## Finding format

```
[R#] <file>:<line> — <one-line problem>
Scenario: <what happens, step by step>
User impact: <what the user sees>
Fix: <short suggestion>
```

# Local change review · {{date time}}

**Verdict:** {{✅ Ready for PR | ⚠️ Ready, fixes recommended | ❌ Fix before PR}} · **Readiness {{score}}/100**
**Scope:** {{staged + unstaged + new files | staged only}} · {{n}} files · **Categories matched:** {{API, ERR, …}}

## KPIs

| Category | Rules checked | Passed | Failed | N/A |
|----------|---------------|--------|--------|-----|
| API | | | | |
| ERR | | | | |
| LOAD | | | | |
| FORM | | | | |
| **Total** | | | | |

| Findings | High | Medium | Low | Total |
|----------|------|--------|-----|-------|
| Count | | | | |

- **User impact:** {{e.g. 2 × Stuck UI · 1 × Silent failure · 1 × Duplicate action}}
- **Estimated fix effort:** {{sum, e.g. ~35 min}} (S ≈ 5 min, M ≈ 15 min, L ≈ 45 min)
- **Unmatched files (not reviewed):** {{list, or "none"}}

## What changed → which categories

| File | Changed lines | Status | Categories |
|------|---------------|--------|------------|
| src/… | 12–40 | staged / unstaged / new | API, LOAD |

## Findings

### F1 · {{RULE-ID}} · {{High}} · {{file}}:{{line}}
**Problem:** {{one line}}
**Scenario:** {{step by step: what the user does, what the API returns, what happens}}
**User impact:** {{impact type}}: {{what the user sees}}
**Confidence:** {{Confirmed (traced in code) | Likely (depends on runtime behaviour)}} · **Effort:** {{S|M|L}}
**Also relates to:** {{other rule IDs, or omit}}

**Fix**

`{{file}}`, replace:
```tsx
{{exact current code, copied verbatim}}
```
with:
```tsx
{{new code}}
```
{{If the fix needs more than one edit, add more replace/with pairs, each with its file.}}

## Rule checklist

Every rule of every matched category, so nothing is skipped silently.

| Rule | Result | Evidence |
|------|--------|----------|
| API-1 | ❌ F2 | src/components/UserList.tsx:18 |
| API-2 | ✅ Pass | all calls go through src/api/users.ts |
| API-5 | ➖ N/A | no URL parameters in the change |

## Apply fixes

Nothing has been changed. To apply, answer the question in chat, or run
`/review-local apply F1 F3` (or `apply all`, `apply high`).

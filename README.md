# Team Directory: agentic code review demo

A deliberately small React + TypeScript app, used to compare two ways of
reviewing **local changes before opening a PR**:

1. A **single custom agent** (`.claude/agents/api-reviewer.md`)
2. An **agentic review workflow** (`.claude/workflows/api-resilience.js`)

Both use the same checklist (`review/checklist.md`) and target one area only:
**API integration resilience**: error handling, loading, empty states,
race conditions, duplicate requests, rollback.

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

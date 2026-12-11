# Running the demo

A 20–25 minute session: **a single custom agent vs. an agentic review
workflow**, on the same local change, with the same checklist.

## Setup (once)

```bash
git clone https://github.com/Kaushal-SF/agentic-code-review-workflow
```

```bash
cd agentic-code-review-workflow && npm install
```

Open the folder in VS Code. You need the **Claude Code** extension (or
`claude` in the VS Code terminal).

## Branches

| Branch | What it is |
|---|---|
| `main` | Base app + the review tooling (checklist, custom agent, workflow) |
| `feature/users` | **The local change to review**: the Users feature (list, search, details, add, delete) |
| `solution` | The same feature with the problems fixed |
| `feature/projects` | A later change, built on `solution`, that repeats two earlier mistakes (for the memory demo) |

```bash
git checkout feature/users
```

## What's in the repo

| Path | Role |
|---|---|
| `review/checklist.md` | Rules R1–R8. **Both reviewers use this same file**, so the comparison is fair |
| `.claude/agents/api-reviewer.md` | Contender 1: a single custom agent |
| `.claude/workflows/api-resilience.js` | Contender 2: the agentic workflow |
| `.claude/skills/check-api/SKILL.md` | `/check-api`: the entry point that starts the workflow |
| `.claude/skills/review-memory/SKILL.md` | `/review-memory`: accept, reject or list what the workflow learned |
| `review/memory/` | Your personal review memory (`lessons.local.json`, git-ignored) |
| `src/mocks/` | The fake API (MSW). No real backend needed |

## Show the bugs in the browser (optional, 1–2 min)

```bash
npm run dev
```

The happy path works, and the existing tests pass (`npm test`). Then use the
yellow **Demo controls** panel:

- **All requests fail**, then type in search → the list spins forever
- **Realistic latency** on, type `a`, `n`, `and` quickly → results for the wrong query
- **Deletes fail**, delete someone → they vanish, then come back on refresh
- Add a person with email `ana@example.com` → nothing happens, no message

## Run contender 1: the custom agent

In Claude Code:

```
Use the api-reviewer agent to review my local changes before I open a PR.
```

## Run contender 2: the workflow

In Claude Code:

```
/check-api
```

Choose which changes to review:

| Command | Reviews |
|---|---|
| `/check-api` or `/check-api all` | Commits on this branch + uncommitted + new files |
| `/check-api uncommitted` | Only what is not committed yet (staged, unstaged, new files) |
| `/check-api branch` | Only the commits on this branch: what the PR will contain |
| `… base <name>` | Compare with another branch instead of `main` |
| `… dry-run` | List the API call sites in scope without reviewing them |

It goes through four steps: **Discover** (find every API call site) →
**Review** (one reviewer per call site, every rule) → **Verify** (write and
run a test per finding; drop what can't be proven) → **Report** (coverage
matrix + proven findings).

The proof tests are written to `src/__review__/` (git-ignored). Run them yourself:

```bash
npx vitest run src/__review__
```

Then switch to `solution`, where the problems are fixed, and run them
again. The proof tests are written to check only what the user sees, so they
should pass on the fixed code.

```bash
git checkout solution && npx vitest run src/__review__
```

## Show the memory (2–3 min)

The workflow remembers your mistakes, so the next review checks for them on
purpose.

1. Start with empty memory: delete `review/memory/lessons.local.json` if it exists.
2. On `feature/users`, run `/check-api`. The report ends with **New
   proposals**, one lesson per distinct mistake.
3. Run `/review-memory` and accept the lessons. Each accepted lesson also
   saves its proof test to `src/__regression__/`.
4. Switch to the next feature, which is built on the fixed code:

   ```bash
   git checkout feature/projects
   ```

5. Run `/check-api` with base `solution`:

   ```
   /check-api base solution
   ```

   Findings that repeat an accepted lesson are marked 🔁 *seen before*, and
   the Memory section shows which lessons were seen again.

## Tips for the recording

- **Pre-record both runs.** The workflow takes several minutes, and AI output
  varies from run to run. Play the recording, or start the workflow at the
  beginning of the session and come back to it.
- Keep the answer key (which bugs were planted where) **out of the repo**, so
  neither reviewer can read it.

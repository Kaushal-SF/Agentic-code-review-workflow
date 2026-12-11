export const meta = {
  name: 'api-resilience',
  description: 'Check local changes for API resilience: find every API call site, review each one, prove each finding with a test, learn from it',
  whenToUse: 'Before opening a PR, on React + TypeScript changes that call the API',
  phases: [
    { title: 'Discover', detail: 'list every API call site in the local changes; load accepted memory' },
    { title: 'Review', detail: 'one reviewer per call site: rules R1-R8, failure scenarios, known patterns' },
    { title: 'Verify', detail: 'write and run a test per finding; unproven findings are dropped' },
    { title: 'Report', detail: 'merge, rank, coverage matrix' },
    { title: 'Learn', detail: 'propose memory entries from proven findings (you approve them with /review-memory)' },
  ],
}

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------
const base = (args && args.base) || 'main'
// scope: which changes to review
//   'all'         (default) committed on this branch + uncommitted + new untracked files
//   'uncommitted' only what is not committed yet: staged, unstaged and new untracked files
//   'branch'      only what is committed on this branch since it left the base (what a PR would contain)
const SCOPES = {
  all: {
    label: `everything: commits since \`${base}\` + uncommitted + new files`,
    commands: `git diff --name-only ${base}...HEAD ; git diff --name-only HEAD ; git ls-files --others --exclude-standard`,
  },
  uncommitted: {
    label: 'uncommitted changes only (staged, unstaged and new files)',
    commands: `git diff --name-only HEAD ; git ls-files --others --exclude-standard`,
  },
  branch: {
    label: `committed changes on this branch since \`${base}\``,
    commands: `git diff --name-only ${base}...HEAD`,
  },
}
const scope = (args && args.scope) || 'all'
if (!SCOPES[scope]) return { report: `Unknown scope "${scope}". Use one of: ${Object.keys(SCOPES).join(', ')}.` }
const dryRun = !!(args && args.dryRun) // list call sites only, review nothing
const MEMORY_FILE = 'review/memory/lessons.local.json'
const MAX_MEMORY = 12 // most memory entries given to each reviewer
const RULES = ['R1', 'R2', 'R3', 'R4', 'R5', 'R6', 'R7', 'R8']
const RULE_NAMES = {
  R1: 'Errors reach the user',
  R2: 'Loading always ends',
  R3: 'Empty state',
  R4: 'No stale responses',
  R5: 'No duplicate submits',
  R6: 'Server validation is shown',
  R7: 'Optimistic updates roll back',
  R8: 'API data is typed safely',
}

// ---------------------------------------------------------------------------
// Schemas (structured output keeps every step machine-checkable)
// ---------------------------------------------------------------------------
const MEMORY_ENTRY = {
  type: 'object',
  properties: {
    id: { type: 'string' },
    kind: { type: 'string', enum: ['pattern', 'suppression', 'fact'] },
    rule: { type: 'string' },
    title: { type: 'string' },
    detect: { type: 'string' },
    fix: { type: 'string' },
    seen: { type: 'number' },
  },
  required: ['id', 'kind', 'title', 'detect'],
}

const DISCOVER_SCHEMA = {
  type: 'object',
  properties: {
    changedFiles: { type: 'array', items: { type: 'string' } },
    uncommittedFiles: {
      type: 'array',
      items: { type: 'string' },
      description: 'output of: git diff --name-only HEAD ; git ls-files --others --exclude-standard (all files, unfiltered)',
    },
    sites: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string', description: 'short slug, e.g. userlist-searchUsers' },
          file: { type: 'string' },
          line: { type: 'number' },
          apiFunction: { type: 'string' },
          component: { type: 'string' },
          kind: { type: 'string', enum: ['query', 'mutation'] },
        },
        required: ['id', 'file', 'line', 'apiFunction', 'component', 'kind'],
      },
    },
    memory: { type: 'array', items: MEMORY_ENTRY, description: 'accepted entries only' },
  },
  required: ['changedFiles', 'uncommittedFiles', 'sites', 'memory'],
}

const REVIEW_SCHEMA = {
  type: 'object',
  properties: {
    ruleChecks: {
      type: 'array',
      minItems: 8,
      maxItems: 8,
      items: {
        type: 'object',
        properties: {
          rule: { type: 'string', enum: RULES },
          status: { type: 'string', enum: ['pass', 'fail', 'n/a'] },
          reason: { type: 'string' },
        },
        required: ['rule', 'status', 'reason'],
      },
    },
    findings: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          rule: { type: 'string', enum: RULES },
          line: { type: 'number' },
          problem: { type: 'string' },
          scenario: { type: 'string' },
          userImpact: { type: 'string' },
          fix: { type: 'string' },
          memoryId: { type: 'string', description: 'id of the known pattern this matches, if any' },
        },
        required: ['rule', 'line', 'problem', 'scenario', 'userImpact', 'fix'],
      },
    },
    suppressed: {
      type: 'array',
      items: { type: 'string' },
      description: 'ids of suppression entries that stopped you reporting something',
    },
  },
  required: ['ruleChecks', 'findings'],
}

const VERIFY_SCHEMA = {
  type: 'object',
  properties: {
    testFile: { type: 'string' },
    verdicts: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          index: { type: 'number', description: 'index of the finding in the list you were given' },
          verdict: { type: 'string', enum: ['proven', 'refuted', 'unverified'] },
          testName: { type: 'string' },
          evidence: { type: 'string', description: 'assertion failure excerpt, or why it passed / could not be tested' },
        },
        required: ['index', 'verdict', 'testName', 'evidence'],
      },
    },
  },
  required: ['testFile', 'verdicts'],
}

const LEARN_SCHEMA = {
  type: 'object',
  properties: {
    updated: { type: 'array', items: { type: 'string' }, description: 'ids whose seen count went up' },
    proposed: { type: 'array', items: { type: 'string' }, description: 'ids of new proposed entries' },
    retireCandidates: { type: 'array', items: { type: 'string' } },
  },
  required: ['updated', 'proposed', 'retireCandidates'],
}

// ---------------------------------------------------------------------------
// 1. DISCOVER: list every API call site (no judging) and load memory.
// ---------------------------------------------------------------------------
phase('Discover')
const discovery = await agent(
  `List every API call site in the developer's local changes. Do NOT judge the code, only list.

Steps (run these exact commands):
1. Changed files (scope: ${scope}). Run exactly this, nothing more:
   ${SCOPES[scope].commands}
   Also run: git diff --name-only HEAD ; git ls-files --others --exclude-standard
   and return its full output as uncommittedFiles (this is only for a warning; do not add it to changedFiles).
   From the changed files, drop files that no longer exist on disk. Keep files under src/ ending in .ts/.tsx. Drop tests (*.test.*), src/mocks/, src/test/, src/__review__/,
   src/__regression__/, and src/api/ itself.
2. For each kept file, find the API functions it imports:
   grep -nE "from '(\\.\\./)+api/" <file>
   Then find every line that CALLS one of those functions, plus any direct fetch( call:
   grep -nE "\\b(<fn1>|<fn2>|fetch)\\(" <file>
3. One entry per call expression. Include calls passed to a hook (e.g. useAsync(() => getX())).
   kind = "mutation" for create/update/delete calls, otherwise "query".
   id = lowercase component name + "-" + function name.
4. Memory: if ${MEMORY_FILE} exists, read it and return in "memory" every entry whose status is
   "accepted" (copy id, kind, rule, title, detect, fix, seen). Ignore proposed, rejected and retired
   entries. If the file does not exist, return an empty list. Do not create or change the file.`,
  { phase: 'Discover', label: 'discover call sites + memory', schema: DISCOVER_SCHEMA, effort: 'low' },
)

const sites = (discovery && discovery.sites) || []
const allMemory = (discovery && discovery.memory) || []
// Patterns seen most often first; suppressions and facts always kept ahead of rarer patterns.
const memory = [...allMemory]
  .sort((a, b) => (a.kind === 'pattern') - (b.kind === 'pattern') || (b.seen || 0) - (a.seen || 0))
  .slice(0, MAX_MEMORY)
if (allMemory.length > MAX_MEMORY) log(`Memory: using ${MAX_MEMORY} of ${allMemory.length} accepted entries (cap). Dropped: ${allMemory.slice(MAX_MEMORY).map((m) => m.id).join(', ')}`)
log(`Scope: ${SCOPES[scope].label}.`)
if (scope === 'branch' && discovery && discovery.uncommittedFiles.length) {
  log(`Note: you have ${discovery.uncommittedFiles.length} uncommitted file(s). Reviewers read files as they are on disk, so uncommitted edits inside the reviewed files are seen too.`)
}
log(`Found ${sites.length} API call site(s) in ${(discovery && discovery.changedFiles.length) || 0} changed file(s). Memory: ${memory.length} accepted entr${memory.length === 1 ? 'y' : 'ies'}.`)
if (!sites.length) return { report: `No API call sites in scope (${SCOPES[scope].label}). Nothing to check.`, sites: [] }
if (dryRun) {
  return {
    report: [
      `# API resilience check: dry run`,
      ``,
      `Scope: ${SCOPES[scope].label} · ${sites.length} API call sites · ${memory.length} accepted memory entries`,
      ``,
      `| Call site | File | Kind |`,
      `|---|---|---|`,
      ...sites.map((s) => `| ${s.component} → ${s.apiFunction}() | ${s.file}:${s.line} | ${s.kind} |`),
      ``,
      `Changed files in scope: ${discovery.changedFiles.join(', ') || '(none)'}`,
    ].join('\n'),
    sites,
  }
}

const memoryBlock = memory.length
  ? `\nTHE DEVELOPER'S REVIEW MEMORY (accepted lessons from earlier reviews):
${memory.map((m) => `- [${m.kind}] ${m.id}${m.rule ? ` (${m.rule})` : ''}: ${m.title}. ${m.detect}${m.fix ? ` Fix: ${m.fix}` : ''}`).join('\n')}
How to use it:
- pattern: a mistake this developer has made before. Check this call site for it specifically. If a finding
  matches it, set memoryId to its id.
- suppression: something judged NOT a problem. Do not report it; list its id in "suppressed" if it applied.
- fact: background about this codebase. Use it as context.\n`
  : ''

// ---------------------------------------------------------------------------
// 2. REVIEW + 3. VERIFY: one pipeline per call site.
//    Each site gets its own reviewer (fresh context, one focus), and a
//    separate verifier that tries to prove or refute every finding by
//    writing and running a test. Sites move independently: no waiting.
// ---------------------------------------------------------------------------
const results = await pipeline(
  sites,

  // Stage A: review one call site against every rule
  (site) =>
    agent(
      `You review ONE API call site for resilience. Nothing else.

Call site: ${site.apiFunction}() in ${site.component} (${site.file}:${site.line}), a ${site.kind}.
${memoryBlock}
1. Read review/checklist.md (rules R1-R8).
2. Read ${site.file} fully, plus every hook/helper the call goes through (src/hooks, src/api/client.ts)
   and the parent that renders it if state is passed down.
3. Give a verdict for EVERY rule R1-R8 (pass / fail / n/a) with a one-line reason. All 8, no skipping.
4. Then attack it: imagine, for THIS call site, what happens when the API returns 500, 422, is slow,
   responses arrive out of order, the user double-clicks, or the component unmounts mid-request.
   Trace the actual code path for each scenario.
5. Report a finding only for a "fail", with the user-visible impact. If a shared helper already
   handles it, it is a pass.
6. Scope: report only problems whose cause is in code this change added or modified. Files the change
   does not touch (e.g. src/api/client.ts) are context, not review targets: if the root cause is there,
   mark the rule "pass" and mention it in the reason, but do not report a finding.`,
      { phase: 'Review', label: `review ${site.id}`, schema: REVIEW_SCHEMA },
    ),

  // Stage B: try to prove or refute each finding with a real test
  async (review, site) => {
    if (!review) return null
    if (!review.findings.length) return { site, review, verify: null }

    const testFile = `src/__review__/${site.id}.review.test.tsx`
    const verify = await agent(
      `You are a skeptical verifier. Another reviewer claims these problems exist in
${site.component} (${site.file}). Your job: PROVE or REFUTE each one by running code.

Findings:
${review.findings.map((f, i) => `[${i}] ${f.rule} line ${f.line}: ${f.problem}\n    Scenario: ${f.scenario}\n    User impact: ${f.userImpact}`).join('\n')}

Write ONE test file: ${testFile}
- Vitest + React Testing Library + @testing-library/user-event. Globals (test, expect, vi) are on.
- Fake the API with MSW: import { server } from '../mocks/server'; import { http, HttpResponse, delay } from 'msw';
  and server.use(...) inside each test. The global setup already starts/resets the server.
- One test per finding. Each test asserts the CORRECT behaviour (what the user should see).
  So: test FAILS -> the problem is real (proven). Test PASSES -> the claim is wrong (refuted).
- Test through the UI (render, click, type, findBy...), not internals.
- Assert ONLY what the user sees or what the server receives (rendered text, roles, number of requests).
  Never assert on console calls, internal state, function calls or exact wording a fix may change:
  match messages loosely (e.g. /could(n't| not) (load|delete)|failed|error/i).
- The test must PASS once the problem is fixed in any reasonable way, so it can stay as a regression test.
- Do NOT modify any source file outside src/__review__/.

Run: npx vitest run ${testFile}
A test that fails because of a setup mistake (import error, wrong selector) proves nothing:
fix the test and re-run until each test fails or passes for the reason under test.
If a finding truly cannot be tested this way, mark it "unverified".
Return one verdict per finding index, with the assertion message as evidence.`,
      { phase: 'Verify', label: `verify ${site.id}`, schema: VERIFY_SCHEMA },
    )
    return { site, review, verify }
  },
)

// ---------------------------------------------------------------------------
// 4. REPORT: merge, rank and show coverage (plain code, no agent needed)
// ---------------------------------------------------------------------------
phase('Report')
const done = results.filter(Boolean)
const failedSites = sites.filter((s) => !done.some((d) => d.site.id === s.id))
if (failedSites.length) log(`WARNING: ${failedSites.length} site(s) could not be reviewed: ${failedSites.map((s) => s.id).join(', ')}`)

const proven = []
const unverified = []
let refutedCount = 0
for (const { site, review, verify } of done) {
  review.findings.forEach((f, i) => {
    const v = verify && verify.verdicts.find((x) => x.index === i)
    const item = { ...f, site, testFile: verify && verify.testFile, verdict: v }
    if (!v) unverified.push(item)
    else if (v.verdict === 'proven') proven.push(item)
    else if (v.verdict === 'refuted') refutedCount++
    else unverified.push(item)
  })
}
const suppressedIds = [...new Set(done.flatMap((d) => d.review.suppressed || []))]

const rank = { R1: 1, R7: 2, R4: 3, R5: 4, R6: 5, R2: 6, R3: 7, R8: 8 }
proven.sort((a, b) => rank[a.rule] - rank[b.rule])

const icon = { pass: '✅', fail: '❌', 'n/a': '·' }
const matrix = [
  `| Call site | ${RULES.join(' | ')} |`,
  `|---|${RULES.map(() => ':-:').join('|')}|`,
  ...done.map(({ site, review }) => {
    const cells = RULES.map((r) => {
      const c = review.ruleChecks.find((x) => x.rule === r)
      return c ? icon[c.status] : '?'
    })
    return `| ${site.component} → ${site.apiFunction}() | ${cells.join(' | ')} |`
  }),
].join('\n')

const fmt = (f, n) =>
  `### ${n}. [${f.rule} ${RULE_NAMES[f.rule]}] ${f.site.file}:${f.line}` +
  (f.memoryId ? ` 🔁 seen before: \`${f.memoryId}\`` : '') +
  `\n**Problem:** ${f.problem}\n\n**Scenario:** ${f.scenario}\n\n**User impact:** ${f.userImpact}\n\n` +
  `**Fix:** ${f.fix}\n\n` +
  (f.verdict ? `**Proof:** \`${f.testFile}\` › "${f.verdict.testName}"\n> ${f.verdict.evidence}\n` : '')

const verdict = proven.length ? 'NOT READY ❌' : unverified.length ? 'READY WITH NOTES ⚠️' : 'READY ✅'
const repeats = proven.filter((f) => f.memoryId)

const reportHead = [
  `# API resilience check: ${verdict}`,
  ``,
  `Scope: ${SCOPES[scope].label}`,
  `${sites.length} API call sites · ${done.length * RULES.length} rule checks · ` +
    `${proven.length} proven · ${unverified.length} unverified · ${refutedCount} refuted by test and dropped`,
  `Memory: ${memory.length} accepted entries used · ${repeats.length} finding(s) repeat a known pattern · ` +
    `${suppressedIds.length} suppression(s) applied`,
  ``,
  `## Coverage (every call site × every rule)`,
  matrix,
  ``,
  `## Proven problems (each has a failing test)`,
  proven.length ? proven.map((f, i) => fmt(f, i + 1)).join('\n') : '_None._',
  ``,
  unverified.length ? `## Unverified (could not be proven with a test; review by hand)\n` + unverified.map((f, i) => fmt(f, i + 1)).join('\n') : '',
].join('\n')

// ---------------------------------------------------------------------------
// 5. LEARN: turn proven findings into memory PROPOSALS. Nothing is used
//    until the developer accepts it with /review-memory.
// ---------------------------------------------------------------------------
phase('Learn')
const learnInput = proven.map((f) => ({
  rule: f.rule,
  file: `${f.site.file}:${f.line}`,
  component: f.site.component,
  problem: f.problem,
  fix: f.fix,
  memoryId: f.memoryId || null,
  evidence: `${f.testFile} › ${f.verdict.testName}`,
}))
const helperPasses = done.flatMap(({ site, review }) =>
  review.ruleChecks
    .filter((c) => c.status === 'pass' && /useAsync|helper|hook|client\.ts/i.test(c.reason))
    .map((c) => `${site.component} ${c.rule}: ${c.reason}`),
)

const learned = await agent(
  `You maintain the developer's personal review memory in ${MEMORY_FILE}. Only learn from PROVEN findings.

If the file does not exist, create it as: {"version": 1, "runs": 0, "entries": []}
Get today's date with: date +%F

This run's proven findings (each has a failing test):
${JSON.stringify(learnInput, null, 2)}

Things reviewers judged fine because a shared helper handles them:
${helperPasses.slice(0, 10).join('\n') || '(none)'}

Accepted memory entries used in this run: ${memory.map((m) => m.id).join(', ') || '(none)'}

Update the file:
1. Increment "runs" by 1.
2. For each proven finding that matches an existing entry (same mistake, any status except "rejected"):
   seen += 1, lastSeen = today, runsSinceSeen = 0, and add the file to "examples" (max 5, newest first).
   Never change an entry's status, and never re-propose a "rejected" one.
3. For each proven finding that matches no entry: add ONE entry per distinct mistake (merge findings
   that are the same mistake in different places):
   {"id": "<kebab-case, describes the mistake, e.g. optimistic-update-no-rollback>", "kind": "pattern",
    "rule": "<R#>", "status": "proposed", "title": "<one line>",
    "detect": "<how to spot it in code, one or two sentences, not tied to one file>",
    "fix": "<one sentence>", "examples": ["<file:line>"], "evidence": "<test file › test name>",
    "seen": 1, "firstSeen": today, "lastSeen": today, "runsSinceSeen": 0}
   A mistake that is specific to the API client or out of scope is not a pattern: skip it.
4. Optionally add at most 2 "fact" entries (status "proposed") for shared helpers reviewers relied on,
   e.g. "useAsync handles loading, errors and stale responses". Skip if a fact like it exists.
5. For every "accepted" pattern NOT seen in this run, runsSinceSeen += 1. List those with
   runsSinceSeen >= 20 as retireCandidates (do not change their status).
6. Keep the JSON valid and pretty-printed (2 spaces). Change nothing else.

Return the ids you updated, the ids you proposed, and the retire candidates.`,
  { phase: 'Learn', label: 'update memory proposals', schema: LEARN_SCHEMA, effort: 'low' },
)

const learnSection = learned
  ? [
      ``,
      `## Memory`,
      learned.updated.length ? `Seen again: ${learned.updated.map((x) => `\`${x}\``).join(', ')}` : '',
      learned.proposed.length
        ? `New proposals: ${learned.proposed.map((x) => `\`${x}\``).join(', ')}. Run \`/review-memory\` to accept or reject them.`
        : 'No new proposals.',
      learned.retireCandidates.length ? `Not seen in 20+ runs, consider retiring: ${learned.retireCandidates.map((x) => `\`${x}\``).join(', ')}` : '',
    ].filter(Boolean).join('\n')
  : `\n## Memory\nThe memory update failed; nothing was learned from this run.`

return {
  report: reportHead + '\n' + learnSection,
  stats: {
    sites: sites.length,
    proven: proven.length,
    unverified: unverified.length,
    refuted: refutedCount,
    memoryUsed: memory.length,
    repeats: repeats.length,
    proposed: learned ? learned.proposed.length : 0,
  },
}

export const meta = {
  name: 'api-resilience',
  description: 'Check local changes for API resilience: find every API call site, review each one, prove each finding with a test',
  whenToUse: 'Before opening a PR, on React + TypeScript changes that call the API',
  phases: [
    { title: 'Discover', detail: 'list every API call site in the local changes' },
    { title: 'Review', detail: 'one reviewer per call site: rules R1-R8 + failure scenarios' },
    { title: 'Verify', detail: 'write and run a test per finding; unproven findings are dropped' },
    { title: 'Report', detail: 'merge, rank, coverage matrix' },
  ],
}

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------
const base = (args && args.base) || 'main'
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
const DISCOVER_SCHEMA = {
  type: 'object',
  properties: {
    changedFiles: { type: 'array', items: { type: 'string' } },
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
  },
  required: ['changedFiles', 'sites'],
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
        },
        required: ['rule', 'line', 'problem', 'scenario', 'userImpact', 'fix'],
      },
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

// ---------------------------------------------------------------------------
// 1. DISCOVER: list every API call site. No judging here.
// ---------------------------------------------------------------------------
phase('Discover')
const discovery = await agent(
  `List every API call site in the developer's local changes. Do NOT judge the code, only list.

Steps (run these exact commands):
1. Changed files:
   git diff --name-only ${base}...HEAD ; git diff --name-only HEAD ; git ls-files --others --exclude-standard
   Keep files under src/ ending in .ts/.tsx. Drop tests (*.test.*), src/mocks/, src/test/, src/__review__/, and src/api/ itself.
2. For each kept file, find the API functions it imports:
   grep -nE "from '(\\.\\./)+api/" <file>
   Then find every line that CALLS one of those functions, plus any direct fetch( call:
   grep -nE "\\b(<fn1>|<fn2>|fetch)\\(" <file>
3. One entry per call expression. Include calls passed to a hook (e.g. useAsync(() => getX())).
   kind = "mutation" for create/update/delete calls, otherwise "query".
   id = lowercase component name + "-" + function name.`,
  { phase: 'Discover', label: 'discover call sites', schema: DISCOVER_SCHEMA, effort: 'low' },
)

const sites = (discovery && discovery.sites) || []
log(`Found ${sites.length} API call site(s) in ${(discovery && discovery.changedFiles.length) || 0} changed file(s).`)
if (!sites.length) return { report: 'No API call sites in the local changes. Nothing to check.', sites: [] }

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
  `### ${n}. [${f.rule} ${RULE_NAMES[f.rule]}] ${f.site.file}:${f.line}\n` +
  `**Problem:** ${f.problem}\n\n**Scenario:** ${f.scenario}\n\n**User impact:** ${f.userImpact}\n\n` +
  `**Fix:** ${f.fix}\n\n` +
  (f.verdict ? `**Proof:** \`${f.testFile}\` › "${f.verdict.testName}"\n> ${f.verdict.evidence}\n` : '')

const verdict = proven.length ? 'NOT READY ❌' : unverified.length ? 'READY WITH NOTES ⚠️' : 'READY ✅'

const report = [
  `# API resilience check: ${verdict}`,
  ``,
  `Base: \`${base}\` · ${sites.length} API call sites · ${done.length * RULES.length} rule checks · ` +
    `${proven.length} proven · ${unverified.length} unverified · ${refutedCount} refuted by test and dropped`,
  ``,
  `## Coverage (every call site × every rule)`,
  matrix,
  ``,
  `## Proven problems (each has a failing test)`,
  proven.length ? proven.map((f, i) => fmt(f, i + 1)).join('\n') : '_None._',
  ``,
  unverified.length ? `## Unverified (could not be proven with a test; review by hand)\n` + unverified.map((f, i) => fmt(f, i + 1)).join('\n') : '',
].join('\n')

return {
  report,
  stats: { sites: sites.length, proven: proven.length, unverified: unverified.length, refuted: refutedCount },
}

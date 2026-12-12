# CodeMargiN

CodeMargiN helps competitive programming problem setters find inputs that expose incorrect solutions, reduce them, and add them to a stronger test suite. Built for Holocron Problem Statement 4.

Use the [setter workbench](https://codemargin.vercel.app/workbench) and [practice library](https://codemargin.vercel.app/practice). See [workbench features, execution and verification](WORKBENCH.md).

## Editors and execution insights

Practice and Setter Studio provide editable JavaScript syntax coloring, line numbers, and labeled case results. Local direct runs show passed cases, candidate evaluation time, and the largest measured end-of-case QuickJS heap snapshot when available. Timing includes guest compilation and invocation. Heap snapshots describe the VM at measurement time; they do not measure peak process memory. Submission history summarizes the last 20 locally saved attempts per problem and compares consecutive runs on identical cases.

The problem definition and sign-in controls are grouped separately. Blank or malformed sign-in addresses receive inline feedback before an authentication request can be sent.

## Interface and judging API

The homepage compares a passing baseline with a real failing case. Practice, contests, the audit demo, and Setter Studio share responsive navigation. Setter Studio opens on the problem and its test inputs. Choose **Run tests** to compare answers, **Find a failing input** to search for a disagreement, or **Score my tests** to see suggested additions. Editing, advanced settings, saved runs, and publishing open on demand.

The judge separates request handling, publication, and submission execution. It enforces a 40,000-byte streaming request limit, rejects malformed JSON and overlapping public and hidden inputs, and returns a conflict if a submission ID is reused with different code, problem or contest. Identical retries return only the original verdict. Each response includes an X-Request-Id for diagnostics.

## Test quality review

Open Setter Studio and select **Score my tests**. CodeMargiN awards up to 80 points for the fraction of distinct modeled incorrect programs detected and 10 points per distinct reference output (up to 20). Repeated cases earn no extra credit. The passing mark is 75/100. Both official and public practice publication re-execute the supplied cases on the server and reject suites below the threshold.

A local distance-weighted nearest-neighbor classifier learns from execution outcomes, ranks prospective inputs, and explores up to 40 proposals per review. Each recommendation displays the expected and candidate outputs, individual score, additional candidates detected, projected suite total, and point increase. Adding a recommendation reruns the review against the updated suite. The score depends on the quality of the setter’s candidate programs. No external AI key is required.

## Practice and setter workflows

- [Problem library](https://codemargin.vercel.app/practice) includes six bundled problems with difficulty, topic, solved status, bookmarks and recent submissions. Community releases appear when connected.
- The solver offers autosaved JavaScript drafts, examples, custom input, hints, editorials, execution evidence and submission history. The two original problems and setter-published official releases also support the hidden judge. Signed-in setters can publish public examples and a separate private suite. The server computes expected answers before atomically storing the release.
- **Audit this solution** opens a separate setter draft containing the learner’s exact code. Run an audit to inspect a reduced witness. The bundled sliding-window candidate includes a step-by-step execution trace.
- Setter Studio includes source-pattern suggestions, exhaustive small-array generation, multi-candidate coverage, and regression previews that identify which candidates survive when a test is removed.
- [Contests](https://codemargin.vercel.app/contests) reads round schedules and standings from Supabase.

Run the browser workflow check against a production preview with Playwright installed:

~~~sh
npm run build
npx vite preview --port 4197
# In a second terminal
node tests/platform-browser.mjs
~~~

Set CASEPROOF_TEST_URL to test another origin and CASEPROOF_BROWSER to select an installed Chromium channel. Practice history and bookmarks are device-local.

## Original bundled demo release notes
Live: https://codemargin.vercel.app

Demo: https://codemargin.vercel.app/#studio

The demo shows the selected problem, how many incorrect solutions the suite catches, and each returned answer beside the expected answer. Find a failing input or try the example, then add it to update the results. Expand the controls below the table for solution assumptions, custom inputs, random seeds, and replay imports.

Source: https://github.com/nirmalya-ghosh/HOLOCRON

## Run
```
npm ci
npm run dev
npm test
npm run build
npm run audit -- segment 42
```

## Shipped slice
React + TypeScript/Vite interface → dedicated Web Worker → shared deterministic JavaScript engine → public problem packs. The CLI imports the same engine. Vercel serves static assets. No secrets, database, or account is needed for this slice.

| Capability | Status |
|---|---|
| Two public packs, baseline matrix, custom arrays | Working |
| Seeded search, element-removal shrinking, approve/rerun | Working |
| JSON export/import | Working; outputs recomputed |
| Offline engine via CLI | Working |
| Browser offline cold launch | Not implemented |
| Learner-written code runtimes | None yet |
| Private suites, authenticated publishing, official contests | Not implemented |
| Supabase | Not provisioned; shared persistence is a later slice |

This is a functional audit demo, not the complete platform requested in the brief. Search currently uses a fixed 1,000-case random budget, K=3 and exact scalar comparison. Shrinking removes elements but does not establish global minimality. Replay example is an explicitly labeled fixture. No learner code is evaluated. Import is capped at 50 KB. No official verdicts or standings are claimed.

## Verified results
`npm test`: 8 acceptance fixture assertions, 729 exhaustive six-element oracle cross-checks, deterministic replay and verdict transition pass. Production build passes.

The positive-only window passes `[2,2]` with output 2 and fails `[1,-1,3]` with output 3 versus reference 1. The strict boundary candidate fails `[3]` with -1 versus 1. Seed 42 discovers and reduces a 7-element case to `[-1,-2,5]` (3 elements), and a 6-element case to `[3]` (1 element). Approving both increases detection from 0/2 to 2/2 known-wrong candidates. These are measured fixture results, not generalized accuracy claims. No end-to-end demo timing has been measured.

## 90-second presentation script
“This solution passes. But what does that tell us about the tests? On our weak suite, both known-wrong implementations survive. The positive-only window assumes removing the left value decreases the sum. Negative values break that assumption.

In the Setter Studio demo, click **Find a failing input**. This runs a seeded search locally, cross-checking the reference with a quadratic oracle. Here is the input actually found. The reduced case preserves the discrepancy, and we can compare the expected output with the candidate's actual output.

Approve the case. The matrix reruns the same algorithms against the strengthened suite. The previously accepted implementation now fails. Approve the boundary case too: both known-wrong candidates are detected.

The second pack catches a different misconception: duplicate values invalidate taking the second-last sorted position. Change the array and inspect the actual outputs yourself.

Export the replay and import it on another machine. The shared engine recomputes the evidence. Visit the demo link to reproduce this workflow; no account is required.”

Setter Studio includes contextual instructions for running tests, reading verdicts and measurements, interpreting recommendation scores, configuring searches, replaying saved runs, and publishing. The public demo includes an expandable walkthrough beside its results.

## Setter intelligence

The **Test case designer** updates after you edit the statement or reference. Supabase's gte-small embedding model ranks misconception families from the title and statement. A local word matcher works offline. The designer also mutates a comparison in the reference and executes the proposed inputs against the reference, checker, and modeled mistake. Each verified example shows both answers, its individual score, and its effect on the current suite. Add an input or explicitly include the modeled student program in scoring. A hypothesis without a verified witness is labeled accordingly.

**Score my tests** explains surviving candidate programs, limited output variety, repeated inputs, and each test's contribution when removed. The score describes coverage of the configured candidates.

**Student outcomes** uses official server verdicts for the selected release. Acceptance is calculated per submission and first-attempt success per distinct submitting account. Quick solves are measured within ten minutes of the first recorded signed-in open, among eligible timed submitters. Historic verdicts without a suitable start are excluded from timing. For ten or more students, a 95% Wilson lower confidence bound above 60% for first-attempt or quick solves triggers a wider generated-input search. Setters can request it manually. Anonymous practice and local runs do not enter these statistics.

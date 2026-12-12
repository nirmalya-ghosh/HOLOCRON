# Caseproof

Caseproof helps competitive programming problem setters find inputs that expose incorrect solutions, reduce them, and add them to a stronger test suite. Built for Holocron Problem Statement 4.

Use the [setter workbench](https://caseproof-holocron.vercel.app/workbench) and [practice library](https://caseproof-holocron.vercel.app/practice). See [workbench features, execution and verification](WORKBENCH.md).

## Original bundled demo release notes
Live: https://caseproof-holocron.vercel.app

Demo: https://caseproof-holocron.vercel.app/#studio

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

Click Discover a case. This runs a seeded search locally, cross-checking the reference with a quadratic oracle. Here is the input actually found. The reduced case preserves the discrepancy, and we can compare the expected output with the candidate's actual output.

Approve the case. The matrix reruns the same algorithms against the strengthened suite. The previously accepted implementation now fails. Approve the boundary case too: both known-wrong candidates are detected.

The second pack catches a different misconception: duplicate values invalidate taking the second-last sorted position. Change the array and inspect the actual outputs yourself.

Export the replay and import it on another machine. The shared engine recomputes the evidence. Visit the demo link to reproduce this workflow; no account is required.”

# <img src="src/assets/codemargin-mark.svg" width="36" height="36" alt=""> CodeMargiN

**Find the test case that makes a plausible solution fail.** CodeMargiN is a competitive programming test-design platform built for Holocron Problem Statement 4. Setters can model a mistake, check it against a trusted solution, and see exactly what a new test contributes before publishing. Students can practice in the browser and submit to an official judge.

[Try the interactive demo](https://codemargin.vercel.app/#studio) · [Open Setter Studio](https://codemargin.vercel.app/workbench) · [Browse practice problems](https://codemargin.vercel.app/practice) · [View contests](https://codemargin.vercel.app/contests)

## Holocron Problem Statement 4

**Adversarial Test Design and Offline Solution Validation Framework**

The brief asks for a platform that helps competitive programming problem setters evaluate their intended solutions and find weaknesses in their test datasets before publication. It should identify plausible incorrect approaches, generate valid inputs that distinguish them from the intended algorithm, compare implementations offline, and reduce failures to small counterexamples. Setters should be able to explain which assumption a test exposes, stress larger inputs, and see which mistakes their suite still misses.

### Judge walkthrough: which wrong solutions still pass?

1. Open **Setter Studio** and choose **Show test coverage**. Each row is one test and each column is one candidate. A fresh workspace includes a sliding-window candidate and a strict-threshold candidate.
2. Select a column marked **Survives**. The seeded search targets that implementation, reduces a failing input, and shows the expected and returned answers.
3. Choose **Add failing input to suite**. The matrix reruns every candidate and shows the new detection count beside the previous count.
4. Once **Offline replay ready** appears, disconnect Wi-Fi, reload the workbench, and select **Replay saved survivor audit**. This restores the pre-addition suite, programs, search settings, and selected candidate from this browser and executes the search again.

## See a weak test become useful

The bundled **Shortest Qualifying Segment** problem asks for the shortest contiguous segment whose sum is at least 3. A sliding-window solution assumes that removing the leftmost value always reduces the sum. The first test lets that mistake pass. The second exposes it.

| Input | Expected length | Candidate returns | What the setter learns |
| --- | ---: | ---: | --- |
| `[2, 2]` | 2 | 2 | Both solutions agree on positive numbers. |
| `[1, -1, 3]` | 1 | 3 | The final `[3]` qualifies on its own. The candidate overlooks it because of the preceding negative value. |

To reproduce this without signing in, open the demo, select **Shortest Qualifying Segment**, choose **Try an example**, then **Add to test suite**. The results table shows which solution the new input catches. **Find a failing input** runs a fresh seeded search. [Launch the demo](https://codemargin.vercel.app/#studio)

## Design and publish a test suite

| In Setter Studio | What to do | What you get |
| --- | --- | --- |
| **Edit problem** and **Edit solutions** | Describe the task and provide JavaScript reference and candidate implementations of `solve(input, k)`. | A reference that defines the expected output and a candidate whose assumptions you can test. |
| **Test case designer** | Review the suggested student assumptions. Expand one to inspect the inputs, outputs, and score change. | Execution evidence for each verified example. **Add test** saves the input. **Include this model in scoring** adds the corresponding incorrect program to the scoring candidates. |
| **Run tests** and **Find a failing input** | Compare the current suite, then search generated inputs for a disagreement. | Per-case verdicts and, when found, a failing input that the reducer tries to simplify. Download the run to replay it. |
| **Score my tests** | Inspect surviving candidates, repeated inputs, output variety, and the effect of removing each case. | A diagnosis of the suite’s gaps and ranked additions with measured score gains. |
| **Saved runs and publishing** | Reopen a local run or sign in by email to save a private snapshot, grant review access, or publish a release. | Public examples for practice and optional private inputs for official judging. The server checks the publication score. |

Advanced controls support additional candidates, custom JSON validation and generation, an independent reference, custom output comparison, reduction, and stress runs. The browser and official judge execute JavaScript. Official publication uses integer arrays and exact output comparison.

## How recommendations and scoring work

1. **Infer a possible mistake.** The title and statement go to a Supabase Edge Function. Its `gte-small` language model ranks supported misconception families by semantic similarity. Local word matching supplies a fallback. The designer also examines comparisons in the reference for boundary mistakes.
2. **Verify an example.** A browser worker executes the reference and the proposed incorrect program on candidate inputs. The designer shows both returned values when it finds a disagreement. A hypothesis with no verified example stays labeled as such.
3. **Look for a better addition.** During a quality review, a distance-weighted nearest-neighbor model uses prior execution results to prioritize up to 40 candidate inputs. Each proposed gain is measured by scoring the suite with the new input included.

| Score component | Calculation | Maximum |
| --- | --- | ---: |
| Detection | Round `80 × candidates caught / candidates evaluated`. A candidate counts once when any test exposes a wrong answer. | 80 |
| Output variety | Add 10 points per distinct expected output, up to two outputs. | 20 |
| **Publication threshold** | **At least 75 points out of 100.** The server recomputes the score across the cases supplied for publication. | **100** |

With one modeled sliding-window candidate, the first input in the example above scores **10/100**. Adding the second catches that candidate and introduces a second expected output, bringing the suite to **100/100**. Another candidate set can produce a different score for the same inputs. A perfect score covers the configured models; other mistakes may still survive. [Scoring implementation](supabase/functions/judge/score.mjs) · [Recommendation engine](src/lab/quality.mjs)

## Understand student outcomes

The **Student outcomes** panel uses official verdicts for a selected question version. Local practice attempts stay on the device. Each percentage displays its numerator and denominator so the setter can judge the sample size.

| Metric | What it measures |
| --- | --- |
| Accepted submissions | Accepted official submissions divided by all official submissions, including repeat attempts. |
| First-attempt success | Distinct submitting students whose first official submission was accepted, divided by all distinct submitting students. |
| Solved within ten minutes | Eligible timed submitters who earned acceptance within ten minutes of their first recorded signed-in problem open. An unsolved attempt enters the denominator once ten minutes have elapsed. Historical submissions without a suitable start time are excluded. |

The platform flags a potentially easy question when the first-attempt or quick-solve group has at least ten students and its 95% Wilson lower confidence bound exceeds 60%. This triggers a broader input search. A setter can also choose **Explore harder cases** manually. [Difficulty assessment](src/platform/Difficulty.tsx) · [Aggregation queries](supabase/migrations/20261212110619_setter_outcomes.sql)

## Architecture

| Layer | Responsibility | Source |
| --- | --- | --- |
| React, TypeScript, Vite | Setter Studio, six bundled practice problems, code editors, submission history, contests, and published releases | [Interface](src/platform/) |
| Web Workers and QuickJS | Isolated program execution, differential testing, test reduction, and recommendation verification | [Runtime and audit engine](src/lab/) |
| Supabase Edge Functions | Semantic ranking, authenticated publication, private test execution, and retry-safe official verdicts | [Functions](supabase/functions/) |
| Supabase Postgres and Auth | Email sign-in, private snapshots, release versions, review access, verdicts, standings, and outcome aggregates | [Schema and policies](supabase/migrations/) |
| Vercel | Static frontend delivery and direct routing to the workbench, practice library, and contests | [Deployment configuration](vercel.json) |

Drafts and practice history are device-local. Completed workspace audits are stored in IndexedDB. After the production service worker caches the app, the local workbench can run offline. Cloud publishing, official judging, and live student metrics require a connection.

## Run locally

Use Node.js 24 and npm. From a fresh checkout:

```sh
git clone https://github.com/nirmalya-ghosh/HOLOCRON.git
cd HOLOCRON
npm ci
npm run dev
```

Open the local URL printed by Vite and visit `/workbench`. The checked-in client points to the hosted CodeMargiN Supabase project. The bundled demo and local execution work without signing in.

### Verify the implementation

```sh
npm test
npm run build
npm run audit -- segment 42
```

The test suite checks reference agreement, replay determinism, runtime limits, test scoring, recommendations, and judge request handling. The audit command runs the public demo engine with seed 42 and prints the discovered cases as JSON.

For browser verification, install Chromium with `npx playwright install chromium`, then serve the production build with `npx vite preview --port 4188`. In a second terminal, set `CASEPROOF_TEST_URL` to `http://localhost:4188` for all browser scripts (`export CASEPROOF_TEST_URL=http://localhost:4188` in Bash or `$env:CASEPROOF_TEST_URL='http://localhost:4188'` in PowerShell).

```sh
node tests/platform-browser.mjs
node tests/workbench-panels.mjs
node tests/setter-intelligence.mjs
node tests/survivor-replay.mjs
```

The intelligence check uses the live ranking service and a simulated high-success cohort to exercise the difficulty trigger. Set `CASEPROOF_BROWSER=msedge` to use an installed Microsoft Edge browser instead of Playwright Chromium.

### Deploy a separate instance

1. Import the repository into Vercel using the Vite preset. The repository specifies `npm run build` and the `dist` output directory.
2. For an independent backend, create a Supabase project, apply the SQL migrations in filename order, and deploy the `judge` and `assumption-rank` Edge Functions. Match the hosted configuration: both functions handle their own request authentication. The judge validates user sessions; the ranker checks the project publishable key.
3. Update the project URL and publishable key in the browser client. Configure Supabase email authentication and allow the deployed origin’s `/workbench` redirect for magic-link sign-in. Rebuild the frontend after changing the client configuration. [Browser client](src/lab/cloud.ts) · [Sign-in flow](src/platform/LoginPanel.tsx)

The browser tab uses the same CM monogram as the navigation, with a 32 px PNG and a multi-size [favicon](public/favicon.ico).

[License](LICENSE)

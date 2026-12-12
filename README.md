# <img src="src/assets/codemargin-mark.svg" width="36" height="36" alt=""> CodeMargiN

**Find the test case that makes a plausible solution fail.** CodeMargiN is a competitive programming test-design platform built for Holocron Problem Statement 4. Setters can model a mistake, check it against a trusted solution, and see exactly what a new test contributes before publishing. Students can practice in the browser and submit to an official judge.

[Try the interactive demo](https://codemargin.vercel.app/#studio) · [Open Setter Studio](https://codemargin.vercel.app/workbench) · [Browse practice problems](https://codemargin.vercel.app/practice) · [View contests](https://codemargin.vercel.app/contests)

The **GitHub** link in the site navigation opens this repository in a new tab.

## Holocron Problem Statement 4

**Adversarial Test Design and Offline Solution Validation Framework**

The brief asks for a platform that helps competitive programming problem setters evaluate their intended solutions and find weaknesses in their test datasets before publication. It should identify plausible incorrect approaches, generate valid inputs that distinguish them from the intended algorithm, compare implementations offline, and reduce failures to small counterexamples. Setters should be able to explain which assumption a test exposes, stress larger inputs, and see which mistakes their suite still misses.

### Where each requirement appears in the website

| Expected capability in PS4 | Where to look | What to verify |
| --- | --- | --- |
| Intended solution analysis | **Edit problem**, **Edit solutions**, **Advanced problem rules** | Read the statement alongside the reference implementation. Supply an independent reference to cross-check expected answers. If the two references disagree, the result is inconclusive. |
| Incorrect approach modelling | **Test case designer**, **Additional candidate programs** | Inspect a proposed misconception, such as treating equality as failure. Include its executable model in scoring or supply your own candidate. The workspace supports a primary candidate and up to seven alternatives. |
| Targeted adversarial generation | **Show test coverage** | Click a surviving approach to search specifically for an input on which that implementation disagrees with the reference. |
| Constraint compliance | **More testing options → Advanced problem rules** | The validator decides whether an input is legal. Generated cases and reduction trials pass through validation before they can become evidence. Encode problem-specific constraints here when they differ from the defaults. |
| Offline differential validation | **Run tests**, **Replay saved survivor audit** | Both programs receive the same input and K. Once the production app is cached, disconnect, reload, and replay to see the outputs computed again. |
| Failure minimisation | **Find a failing input → Failure analysis** | Compare the original and reduced inputs. The reducer keeps a change only when the smaller input still produces a wrong answer. The result is a reproducible small witness; global minimality is not guaranteed. |
| Misconception reporting | **Likely student assumptions**, **Failure analysis** | Compare the stated assumption with the expected and actual outputs. For the bundled sliding-window candidate, the window trace lets you step through the decision that missed a qualifying segment. |
| Stress-testing support | **More testing options → Measure stress cases** | Run arrays of 10, 100, 500, and 1,000 elements. Inspect the verdict and elapsed time at each size. The timing includes reference execution and runtime setup. |
| Test effectiveness reporting | **Show test coverage**, **Score my tests**, **Compare coverage with tests removed** | Inspect which candidates survive, what an addition changes, and which mistakes would escape if you removed a test. |

### Judge walkthrough: which wrong solutions still pass?

1. Open **Setter Studio** and choose **Show test coverage**. Each row is one test and each column is one candidate. A fresh workspace includes a sliding-window candidate and a strict-threshold candidate.
2. Select a column marked **Survives**. The seeded search targets that implementation, reduces a failing input, and shows the expected and returned answers.
3. Choose **Add failing input to suite**. The matrix reruns every candidate and shows the new detection count beside the previous count.
4. Once **Offline replay ready** appears, disconnect Wi-Fi, reload the workbench, and select **Replay saved survivor audit**. This restores the pre-addition suite, programs, search settings, and selected candidate from this browser and executes the search again.

On the fresh starter suite, `[2, 2]` lets both candidates pass. Click **Strict threshold · Survives**. For K = 3, the reduced input `[3]` has expected length 1; the strict-threshold candidate checks for a sum *greater than* 3 and returns -1. Adding it moves detection from **0/2 to 1/2**. The sliding-window candidate still passes this particular test. Replaying the saved audit restores **0/2** first, so the judge can reproduce the change. [Offline replay browser test](tests/survivor-replay.mjs)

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

### What happens during a search

1. **Check the existing suite.** A workspace audit first runs the selected candidate on every submitted case. If one already fails, inspect that baseline verdict. New-input search begins when the candidate passes the suite.
2. **Generate legal inputs.** Under **Search settings**, choose signed values, boundaries near K, duplicates, random arrays, or a mixed strategy. Exhaustive mode enumerates short arrays over -1, 0, and 1. The seed makes generated sequences repeatable; the budget limits trials to between 1 and 5,000. A custom generator can supply inputs for a different domain.
3. **Execute and compare.** Each JavaScript program runs in a fresh QuickJS context with a memory limit and interrupt deadline. The default checker compares the returned number or string exactly. If the reference fails, the report marks the case inconclusive. A candidate error or timeout has its own verdict.
4. **Reduce a mismatch.** The default reducer tries deleting array elements and simplifying numeric values. A custom reducer can suggest smaller inputs for another format. The engine reruns each trial and keeps the failure visible. If the search exhausts its budget, a surviving candidate remains a target for another strategy.

**Input contract.** The default local suite accepts 1 to 100 tests. Each input is a nonempty array of up to 1,000 integers between -1,000 and 1,000. Both programs receive the input and the same integer K. For custom JSON, supply a validator and generator. Optional hooks also support a reducer, an independent reference, and an output checker. These local extensions are separate from the integer-array publication format. [Audit and reduction](src/lab/audit.mjs) · [Custom input contracts](src/lab/contracts.mjs)

**Reading the matrix.** A candidate is **Caught** when any row shows a wrong answer and **Survives** when every row is accepted. **Check verdict** directs you to an execution or validation issue. Expand a cell for its evidence. Under **Compare coverage with tests removed**, uncheck rows to preview which candidates would survive; the saved suite remains intact. [Detection matrix](src/platform/SurvivorMatrix.tsx)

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

**Choosing between recommendations.** *Test alone* shows what that input catches by itself. *Suite after addition* measures what it contributes to the tests already present. An individually strong case can add zero points if existing tests already catch the same candidates and cover the same outputs. Use the affected candidate names and the removal preview to decide whether that case earns its place.

## From a setter draft to a student verdict

| Page or action | How it works |
| --- | --- |
| **Homepage and audit demo** | Choose one of two public packs, compare the bundled solutions, try a custom array, and add a discovered input to the results table. **Try an example** loads a prepared failure. **Find a failing input** starts a seeded search. |
| **Private snapshots and review** | In Setter Studio, sign in by email to save a copy of the current problem and programs. Load it later, grant a reviewer access using their account ID, and exchange comments on that snapshot. |
| **Publish a scored problem** | Public practice releases expose the examples and their expected answers. Official releases also require separate hidden inputs. The server executes the supplied programs, checks test quality, rejects overlaps between public and hidden cases, and records the release when it passes. |
| **Practice library and solver** | Students filter problems by topic, difficulty or progress, bookmark a problem, edit JavaScript, and run examples. The editor saves drafts on the device. Hints and editorials are available where supplied. History retains up to 20 local practice attempts per problem. For bundled problems with a reference, **Audit this solution in Setter Studio** copies the student's code into a separate setter draft. |
| **Official judging** | On an eligible problem, a signed-in student submits to the server. The judge executes the code on the official suite and returns a verdict while keeping hidden inputs private. Retrying the same submission ID and payload reuses its recorded verdict. |
| **Contests and standings** | Open a round to view its dates and problems. A signed-in student can enter an official submission during the round window. Each solved problem earns one point; earlier final acceptance breaks ties. Refresh standings to see recorded results. |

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

### What survives a reload or a network disconnect?

| Artifact | Storage and replay |
| --- | --- |
| Editable draft, learner history, bookmarks | Stored in the current browser. Clearing site data removes these local records. |
| Targeted survivor audit | The browser saves the pre-addition problem, suite, search settings, and selected candidate. **Replay saved survivor audit** restores that state and repeats the search locally. |
| Completed workspace audit | **Show saved runs** reads reports from IndexedDB. **Download run** exports a format-2 JSON file containing the problem, programs, and configuration. **Open a downloaded run** restores it and reruns the audit. |
| Public demo replay | The homepage uses its own format-1 export for the two bundled packs. Import it through **Search and replay settings** on the demo page. |
| Published releases, snapshots, official verdicts, standings | Stored in Supabase. Sign-in, cloud saves, official judging, semantic ranking, and current student statistics use the network. The designer can fall back to local matching offline. |

For an offline demonstration, open the production site online first and wait for **Offline replay ready** after saving a survivor audit. Use the same browser profile for the disconnected replay. [Service worker and cache setup](vite.config.mjs) · [Local audit archive](src/lab/archive.ts)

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

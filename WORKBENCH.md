# Counterexample Lab workspaces

Open [the setter workbench](https://counterexample-lab.vercel.app/workbench) to edit a problem and its reference and candidate functions. Both receive the same input and K. Start with Run baseline suite, then Run audit. Open the evidence, export the replay before approving, then approve and rerun. Replay embeds both programs, cases, hooks, seed and budget. IndexedDB stores completed audit reports.

The default pack uses integer arrays. Advanced rules accept custom JSON inputs. Supply a validator and generator for another domain. An optional independent oracle can mark disagreements inconclusive. The checker may implement token comparison or numeric tolerance. A custom reducer returns JSON-encoded smaller inputs. The stress button uses arrays at four sizes and reports measured elapsed time including runtime setup.

The browser and Node CLI use QuickJS 0.32 with an 8 MiB heap, interrupt deadline, numeric or bounded string output, and no host network or filesystem bindings. Each program runs in a fresh context. Open the production site online once and let the service worker finish caching before disconnecting.

```sh
npm ci
npm test
npm run dev
npm run build
node audit-pack.mjs exported-replay.json
```

[Practice](https://counterexample-lab.vercel.app/practice) stores local draft code and the last 20 submissions per problem. Private snapshots require Supabase sign-in. Publishing explicitly shares an immutable list of public practice inputs and expected answers. Official judging for the two flagship packs uses a Supabase Edge Function. It checks the user token, loads a private versioned suite, executes submitted JavaScript, and records one verdict per submission ID. A contest entry is an official submission during the round window. Standings count accepted problems and use earliest final acceptance as the tie break.

Native CLI support requires Docker and locally installed images. Pull python:3.12-alpine and gcc:14 before going offline. Run `node native-runner.mjs native-pack.json`. A native pack contains reference and candidate objects with language (python or cpp) and source fields, plus inputs containing stdin strings. Execution uses a read-only container, disabled network, limited memory, CPU, processes, output and wall time. Docker runtime execution was unavailable on the development host. Browser and official judging support JavaScript.

The original demo remains at /#studio. Its format-1 replay uses bundled algorithms. The editable workspace uses format 2 with source snapshots. Snapshot owners can grant review access using the account ID displayed after sign-in. Reviewers can open the shared snapshot and comment. Candidate coverage supports eight named implementations and ranks discovered inputs by the number of surviving candidates they detect.


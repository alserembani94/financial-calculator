# QC helpers

Tested in the SEO step 4 follow-up (2026-12-06). Local only, like the rest of `docs/process`. Paste
these commands into briefs as written; `$S` is the round's scratch folder, `$T` this folder:
`T=/home/user/financial-calculator/docs/process/tools`.

| Script | What it does |
|---|---|
| `scratch-copy.sh <dest>` | A role's own copy of the working tree, uncommitted change included, `node_modules` linked. Records the pristine state beside it. |
| `serve.sh <source> <dir> <port>` | Builds and serves with `wrangler dev` (Cloudflare's own asset serving). `<source>` is a repository directory, or a git ref (`HEAD`, a commit) for comparing with an earlier version. Waits for the first answer. |
| `stop.sh <port>` | Stops what listens on that port only. |
| `probe.sh <port> <path>...` | Each path as a navigation and as a plain request: status, security headers (n/8), `Cache-Control`, type, `Location`, title. |
| `node mut.mjs <copy> <file> <old> <new>` | One mutation: a plain replace that must match exactly once. `--rename <from> <to>` for routes (then `bun run generate-routes` in the copy). |
| `restore.sh <copy>` | Undoes every mutation and rename, regenerates routes, and prints `PRISTINE` or fails. Run after each mutation. |

Example, QA:

```bash
$T/scratch-copy.sh $S/qa/repo
node $T/mut.mjs $S/qa/repo wrangler.jsonc '"404-page"' '"single-page-application"'
$T/serve.sh $S/qa/repo $S/qa/srv 4610 && $T/probe.sh 4610 /no-such-page; $T/stop.sh 4610
$T/restore.sh $S/qa/repo
```

A git ref served by `serve.sh` gets a worktree in `<dir>`; remove it afterwards with
`git worktree remove --force <dir>/tree-<ref>`.

Known noise and traps: wrangler logs a harmless `Unable to fetch Request.cf` stack trace behind the
proxy; wait for a lazy-loaded screen's heading, not the first paint; axe in the browser needs
`bypassCSP: true` (the CSP blocks injecting it); sort listings with `LC_ALL=C`.

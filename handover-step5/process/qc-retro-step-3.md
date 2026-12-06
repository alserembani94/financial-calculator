# Quality check retro: step 3

Step 3 is the Salary screen (issue #16). Written by the process facilitator on 6 December 2026, for the owner to review.

**Sources:** the step 3 brief, triage and known-findings file; the product pre-build check; the four reports (code review, security, product and QA), with their re-checks and process feedback; the developer's account. The release manager is running in parallel with this retro, so its report isn't in here. Any process feedback from release can be added after.

## Summary

The process worked, and it found real bugs. Every reviewer ended satisfied, and none was stuck in an unsatisfied loop. Security took one round. Product took a round and a re-check. Code review and QA each took three passes. Five fix commits went on: a5ce787, 448bec4, 35512a8, 18b5761 and 3adbe73.

The bugs that mattered were all found in a real browser, not in jsdom:
- the header covering the Details card on wide screens (CR-1);
- no visible focus ring anywhere, broken since the foundations commit (PM-S3-1);
- Clear missing the click when an error appears above it (QA-S3-1);
- the dev server reading JSON files outside the project (SEC-S3-1).

Product's pre-build check was the best value of the step. It found six traps (PB-1 to PB-6) before any screen code existed, two of them in components.

Most of the cost went on three things:
- QA's scripts stalling on Playwright's 30 s timeout;
- a fix commit landing while QA was mid-re-check;
- fixes that added global state and then needed fixes of their own.

All three can be fixed cheaply before step 4, which is a long automated run. The 30 s timeout would hurt most there.

Step 2's proposals were all applied, apart from the search patterns, which this step didn't need. They helped.

Tokens, roughly:
- code review 122k;
- security 65k;
- product 107k, plus about 45k for the pre-build;
- QA 125k.

That's about 465k for a full screen, against about 600k for step 1's round 1 on a module with no screen. Only two findings were duplicates (QA-S3-4 with PM-S3-2, and CR-7 with SEC-S3-2), against about a dozen in step 1. The role split is working.

## What worked: keep

- **The product pre-build check.** A scratch harness wired the components the way the screen would. It found PB-1 to PB-6, including the draw-in timer that started at mount (PB-2) and the figure's fill hiding the lines (PB-3). All six were closed or wired before review. Code review checked them and found nothing new. Keep it for any step that builds on components. Make the harness setup standard (see changes).
- **Re-check requests that named the commits.** Security said naming the fix commits made its re-check quick. Code review said a named commit range made fix rounds fast. QA's last delta, on one named commit, was a single pass. Keep it, and make it a template (see changes).
- **Mutation-checking new tests.** For CR-2, QA-S3-1 and D-1, the developer reverted the fix and saw the new test fail. It found nothing wrong, but it proved the tests mean something. Keep it for fixes to timing or state bugs, where a test can pass for the wrong reason.
- **Starting the triage from the carry-forward list.** All 12 of step 2's items were closed or moved on, with a line each. Nothing fell through this time.
- **The roles held.** Security measured chunk sizes, and nobody else did. Product owned the 200% matrix and the spec gaps (G1 to G4); QA left 200% text to product. Code review passed its 6-month-note question to product in one line. Keep the "who owns what" table as it is.
- **Browser passes by every role.** Each of the four roles found at least one bug that only a real browser shows. Keep a browser pass in every role for a step with a screen.
- **The Environment section and ports per role.** Nobody had to rediscover Playwright's path, the font 403s or `gh api`. No port clashes.
- **The developer's own tests caught a bug before review.** DEV-1, the error timing that looked at every field's errors, was caught by a test and noted in triage.

## What didn't work: fix

1. **QA's runs timed out a lot.** The owner noticed it. There were three causes:
   - Playwright waits 30 s per action by default, so each wrong selector stalled for 30 s (for example, text like "Gross salary" that wasn't on the screen);
   - `check()` and `click()` time out on React Aria's visually hidden radios and switches;
   - re-runs after a commit landed mid-check (item 2).

   QA and product each wrote their own Playwright helper (`qa-scripts/h.cjs`, `pm/lib.cjs`), with much the same functions. Code review wrote a third.

   **Change:** the brief says to click the radio's or switch's label, not the hidden input. That costs nothing and needs no decision. A shared helper with a 5 s timeout is proposal 1, for the owner.
2. **A fix commit arrived during a re-check.** QA was re-checking 35512a8 when the developer pushed 18b5761 (D-1), so QA re-ran its attack set. **Change:** each re-check request names one final commit. A fix that's ready mid-check waits for the next delta, unless it fixes something that blocks the check. See proposal 2.
3. **Fixes that added global state spawned follow-ups.** QA-S3-1's fix added window-level press tracking (`afterPress`). That led to D-1, a stuck press flag that could hide a keyboard user's error, then to QA-S3-7, a press ended by blur or contextmenu. Each fix was smaller than the last, but each went to every reviewer. The developer's own mistakes were in the same code: a capture-phase window blur listener that caught every field's blur, and a capture mismatch between adding and removing a listener. **Change:** a fix that adds global state (window or document listeners, module-level flags, timers shared between components) gets one focused review before the general re-check. The focused review is by code review and the role that found the bug. See proposal 4.
4. **Checks that read attributes and classes missed what the user sees.**
   - QA's keyboard walk checked `data-focus-visible`, and reported a ring at every stop. The computed `outline-style` was `none`. Only product's acceptance pass measured it (PM-S3-1).
   - The focus ring had been broken since the foundations commit. Steps 1 and 2's axe and jsdom checks can't see computed CSS.
   - CR-1's sticky header came from CSS order, so no test could catch it.
   - The new class test in `styles.test.ts` guards the class names, not the ring.

   **Change:** every step with a screen has one fixed browser pass that reads computed values. It does a Tab walk that fails any stop with `outline-style: none` or a zero outline width. It also records the `position` and top/bottom edges of sticky elements at set viewports (375×720, 375×590, 1280×900, 1280×1400), and checks that nothing focused sits under a sticky element. QA owns it. It goes into the shared helper, so every role can run it the same way.
5. **The known-findings file drifted.**
   - QA-S3-4 duplicated PM-S3-2. They arrived in parallel, and product spotted it, not the file.
   - Statuses were added as new lines, not updated, so one ID can have three lines.
   - There was no "fixed in" column. CR-7 was fixed in security's commit (a5ce787), and code review spent time finding that out.
   - Reports said QA-S3-2 and QA-S3-3 were "accepted by the owner". The owner hasn't decided them, and the developer had to correct this.

   **Change:** the file becomes one table, updated in place, with these columns: ID, one line, same as, status, fixed in, re-checked by. Status is one of:
   - open;
   - fixed;
   - accepted as a risk by the developer;
   - with the owner;
   - accepted by the owner (with the date);
   - moved to step N.

   Only the owner's own answer moves an item to "accepted by the owner". The developer merges duplicates in the table as soon as they're seen.
6. **Security's brief undersold the dev server.** The brief called `json-pick` a build-time plugin. The same plugin runs in `vite dev`, and its `load` hook got around `server.fs.allow`. Security found it anyway, but said the brief should have put it in scope. **Change:** when a step adds or changes a Vite plugin or config, the brief says the dev server is in scope for security.
7. **Product had to move rem breakpoints to step 4.** Product could set only the root font size, which doesn't move rem media queries. So the header at 200% text (G4) waits for step 4. **Change:** the shared helper sets Chromium's real text size (a persistent context with the `default_font_size` preference). Step 4 needs this anyway, because §11 asks for the browser's text size. See proposal 1.
8. **Re-check requests didn't list the changed files.** Product had to judge for itself which regression checks were still needed. **Change:** the re-check request lists the changed files (`git diff --stat <last reviewed>..<final>`), next to the commit range.
9. **The stop hook kept asking to commit and push to the work branch.** The developer declined each time, as the owner asked: quick-check first. The backup branches held the work in progress, so nothing was at risk. But each prompt was noise, and a less careful run might have pushed. **Change:** none in the process. This is the owner's call; see proposal 5.

## Useful, but not worth the cost: drop or shrink

Nothing should be dropped outright this step. Two overlaps can shrink:

- **Hostile storage was tested three times.** Security tried `__proto__`, `1e308`, a 4 MB string and an `<img onerror>` string. QA tried 15 corrupted values. Code review read `storage.load` line by line. **Shrink:** security owns hostile input (prototype keys, injection, huge values). QA owns odd but plausible values (out of range, wrong types, old formats). Code review reads the code, but doesn't test values.
- **"No third-party requests" was checked by security, product and QA.** Security owns it. **Shrink:** the shared helper logs every non-localhost request in every run and fails if there is one. Product and QA then say nothing unless it fails.

Two things looked like waste but should stay:
- **Code review's final delta on 3adbe73.** It found only a nit, but it was the focused review of a global-state fix, which item 3 asks for.
- **Product's 56-case breakdown matrix in the browser.** QA left it to the unit and golden tests. Product's check is the only one that reads the figures as they're shown on screen.

## Step 2's proposals: status

| # | Proposal | Applied? | Did it help? |
|---|---|---|---|
| 1 | Triage starts from the last carry-forward list | Yes, 12 items | Yes. All were closed or moved on, and nothing fell through. |
| 2 | Note amended commits | Not needed | No reviewed commit was amended. Fixes went on as new commits. |
| 3 | An Environment section in every brief | Yes | Yes. No set-up was rediscovered, and ports didn't clash. Hidden React Aria inputs need adding (fix 1). |
| 4 | Search patterns and sweep sizes in the brief | No | Nothing was renamed or removed. No sweep size was given; QA's runs were slow from timeouts, not size. Step 4 needs a size (see below). |
| 5 | Security owns dependencies, including imports | Yes | Yes. Security checked every new bare import, and code review didn't repeat it. |
| 6 | A known-findings file during round 1 | Yes | Partly. QA checked it first, and code review pointed to PB with one line. But it drifted (fix 5). |
| 7 | Size reviews by what changes | Yes, all four roles in full | Yes. Every role found something only it would find. |
| 8 | Product's harness and 200% matrix, product only | Yes, with a pre-build pass | Yes. PB-1 to PB-6 came before the build, and QA dropped 200% text. |
| 9 | Drop the library-build config | Yes | Yes. Security used the normal build, and got before-and-after chunk sizes in one table. |
| 10 | Reviewers report tokens used | Mostly | Yes. Security, product, the pre-build and QA gave a figure in their reports. Code review's report didn't, so its figure is the developer's. |
| 11 | A permanent live-controlled row in the showcase | Yes, in prep | QA confirmed it's there. No regression in that area. |

## Proposals for the owner

Each can be accepted or rejected on its own. 1 to 3 are the developer's.

1. **A shared Playwright helper** in the QC scratch folder, for example `qc/lib/pw.cjs`. The developer proposes:
   - a 5 s default timeout for actions, so a wrong selector costs 5 s, not 30 s. Page loads keep a longer limit, because Vite's first load and GSAP can be slow;
   - `pick(label)`, which clicks the label of a React Aria radio or switch;
   - one launcher that starts Vite on the role's port with `--strictPort`, waits until it's ready, and stops it on exit.

   From the reviewers' feedback, I'd add:
   - `textSize(percent)`, which sets Chromium's real text size (fix 7);
   - the live-region recorder, which QA and product each wrote;
   - a log of third-party requests that fails the run if there is one;
   - the computed focus-ring walk and sticky-position check (fix 4).

   The developer writes it before step 4's brief, and QA, who owns step 4's run, checks it. Step 4 runs about 2,300 renders, so a 30 s stall per missed selector would cost the most there.
2. **Name one final commit in every re-check request.** Code review, security, product and QA all asked for this in some form. The request gives the commit range, the final commit, the changed files and the finding IDs it addresses. A fix ready mid-check waits for the next delta.
3. **A time limit on each agent's script runs.** For example, wrap each run in `timeout 300`, and have the agent report what was cut short instead of retrying. For step 4's long run, see below.
4. **A focused review for fixes that add global state** (fix 3). Code review and the role that found the bug review it first. Only then does it go to the general re-check. It adds one short pass, and should save the follow-up rounds this step had.
5. **The stop hook during QC.** Either quiet it while a QC round is open, or keep it and add one line to the brief: "don't commit or push to the work branch until the owner has quick-checked; the backup branch holds the work". The second needs no settings change.

## Open questions for the owner

1. **G1 must be settled before step 4.** §11's stress test lists RM 1,000, but §2 rejects anything under RM 1,700, so the screen can't render it. Product proposes RM 1,700 in §11, with RM 1,000 left to the calculator tests.
2. **G2 / PM-S3-3,** the Gross salary row's basis line, and **G3,** whether confirming the age lasts (built as "it lasts"), need your answer.
3. **QA-S3-2** (a failed save is silent) and **QA-S3-3** (two tabs) are with you, not accepted. Reports that call them "accepted by the owner" are wrong.
4. **The home route grew by 31.1 kB gzip.** Security measured it and called it performance, not security. Splitting the design-system chunk per route would be a separate task. Do you want it tracked?

## Brief changes for step 4, the stress test

Step 4 is one long automated run (§11). The step 1 plan still fits: code review checks the test script only; product checks the plan against §11 before the run, then the failures after; QA owns the run; security is skipped unless the run adds a dependency beyond development; release as usual. Any fix to `src` that the run causes is reviewed by the roles it touches, at the usual size.

Add to the brief:

1. **The shared helper,** if proposal 1 is approved. Otherwise, at least: `context.setDefaultTimeout(5000)`, and "click the label, not the input, for radios and switches".
2. **The real browser text size.** §11 requires it. Use `textSize(200)` through a persistent context, not the root font size. With it, product checks G4: the header at 200% text on a 375px phone, and the card heading under it after Edit details.
3. **A sized run.** About 2,300 renders: 103 salaries × 5 widths × 2 themes × 2 text sizes, plus the age and Details cases. Before the full run, QA times a sample of 20 renders and gives the expected total in its plan. The run is split by width, so a failure costs one part, not all of it. A part that takes more than twice its estimate stops and reports.
4. **Results as data.** One line per render and check in a JSON or CSV file in scratch, with a screenshot only for failures. Product reads the failures from that file, not from a long report.
5. **G1's answer,** or RM 1,000 marked as skipped until the owner decides.
6. **Carry-forwards, each named so it doesn't fall through:**
   - QA-S3-6, a touch tap on See your breakdown leaving focus on the button, was moved to "step 4's touch stress test". §11's stress test has no touch case. Either add a touch pass to the plan or move it on to a named issue.
   - §4's narrow cards, measured at 375px with 200% text (the spec asks for it in the stress test).
   - G4, the header at real 200% text.
   - Screen-reader items no role could test: the positive InlineAlert read twice, the stepper announcing "21" then "20", and the Cleared wrapper's focus. These are for a real screen reader, which the stress test doesn't cover. Move them to a named issue.
   - CR-7's leftover (reserved-word keys in `json-pick`): accepted as a risk by the developer.
   - The `ResultFigure` surface slot, as the cleaner long-term fix for PB-3.
   - #18: unchanged, and still before any public deploy.
7. **The re-check request template** (proposal 2): commit range, final commit, changed files and finding IDs.
8. **The known-findings table** (fix 5), with its status list.
9. **The computed-value browser pass** (fix 4), if any fix touches the screen.

## Addendum: release manager's feedback

The release check came after this retro was written. Its result: ready, all gates pass on 3adbe73, and three commits each pass the gates on their own. It adds two points:

- **Final verdicts lived only in triage.md.** code-review.md and security.md still ended on round 1's "satisfied if fixed". **Change:** each role appends its re-check verdict to its own report.
- **"Accepted by the owner" was written before the owner answered.** QA-S3-2 and QA-S3-3 were marked that way in qa.md and known-findings.md. The developer corrected both to "for the owner". **Change:** only the owner's answer moves an item to "accepted by the owner"; until then it reads "for the owner".

## Owner's answers

On 6 December 2026 the owner took every suggestion:
- Both storage risks are accepted.
- The Gross salary line stays.
- §11 uses RM 1,700.
- Confirming the age lasts.
- The Playwright-timeout proposals go into the step 4 brief.

Step 3 is committed in three commits and pushed.

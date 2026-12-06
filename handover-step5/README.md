# Handover: SEO step 5 (#32), robots.txt and sitemap.xml

A throwaway branch for handing over work in progress between sessions. Not for merging.

- The code change (6 files) is in this commit, on top of 1d72920. It is the tree all four reviewers
  checked. No fix has been applied yet.
- `decisions.md`: the owner's open decisions, the fixes already chosen, the checks run (Playwright
  74 passed) and process feedback for the retro.
- `reports/`: code review (cr), product (pm), security (sec) and QA (qa) reports, in full.
- `brief.md`: the brief the reviewers worked from.
- `process/`: `docs/process/` from the old session (the QC checklist, every retro, and `tools/`).
  In the repo it is git-ignored through `.git/info/exclude`; copy it back to `docs/process/`.
  The scripts hard-code `/home/user/financial-calculator`.

The release commit for #32 goes on `claude/eloquent-bardeen-g6f6ng`, without `handover-step5/`, only
after the owner says "proceed" following the release manager's report.

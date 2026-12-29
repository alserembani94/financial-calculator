# The Petawang skill

[skills/petawang-malaysia-money/SKILL.md](../skills/petawang-malaysia-money/SKILL.md) is a file of instructions people can add to their own Claude (spec #609). It tells Claude when to use Petawang, what to ask, and how to give the answer. It's the only copy anyone edits.

**It hasn't launched.** Nothing on the site, in `llms.txt` or on the calculator tool's server points to it. Launch waits for the lawyer (#615).

## The ZIP

The site build makes `petawang-malaysia-money.zip` from the file, for people to upload to Claude. `SKILL_LAUNCHED` in `launch-switch.ts` decides whether it's on the site; it's `false`. At launch, raise `VERSION` in `worker/mcp.ts` too. To make one without launching, to try it in Claude:

```bash
PETAWANG_SKILL=on bun run build
```

It's then in `dist/`. Setting `PETAWANG_SKILL` in Cloudflare's build settings would launch it. So would `bun run deploy` from a computer with that build in `dist/`, so build again without it first.

## Served with the calculator tool

The same switch makes the calculator tool's server offer the skill through MCP's Skills extension, so people who add the connector get it without a file, and it changes with each deploy. According to [Claude's documentation](https://claude.com/docs/connectors/building/skills.md) (read on 29 December 2026), Claude loads it in chats on its paid plans and in Claude Code, a new one can take a day to show, and a changed one hours. Not tried in Claude yet (#614).

## What it must keep to

- **No rates, limits from the rules, or benchmarks.** People keep their copy for years and it doesn't update itself. The tools and the pages give the current figures.
- **No advice, verdicts or products** (ADR-0001).
- **The same rules as the calculator tool's own instructions** (`INSTRUCTIONS` in `worker/mcp.ts`). Read both when you change either.
- **English only,** like `llms.txt`: the assistant reads it, and answers in the person's language. The description also has the Malay words people use, so that Claude picks it for a question in Malay.
- **One file, no scripts.**

## How to change it

1. Edit the one file.
2. Raise `version` in its first lines. It's separate from the calculator tool's version. Raise the last number for wording, the middle one when it covers something new.
3. Run `bunx vitest run tests/skill.test.ts`. It checks every link, key, page address, tool name and number. If it fails on a new number, first ask whether the number can go out of date. Add it to the test's list only if it can't.
4. Ask the test questions in real Claude chats, with and without the skill (#613). Assistants read wording in ways a test can't show.

A change elsewhere can fail the same test: a renamed link key, a moved page, a new tool or a new year of rules. Change the skill in the same pull request. Copies people already have keep the old words, so don't remove a link key or a page address that the skill has given out.

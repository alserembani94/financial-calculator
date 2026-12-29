# Petawang

Petawang helps people in Malaysia understand their money: what's taken from a salary and why, what's left after commitments, what they own, tax reliefs, and EPF savings at retirement. It's in English and Malay, at [finance.alserembani.com](https://finance.alserembani.com).

It educates and never advises ([ADR-0001](docs/adr/0001-education-not-advice.md)), and what people enter stays on their device ([ADR-0002](docs/adr/0002-data-stays-on-device.md)).

## Run it

You need [Bun](https://bun.sh) 1.4 or later.

```bash
bun install
bun run dev        # http://localhost:3000
```

| Command | What it does |
|---|---|
| `bun run test` | Unit and component tests |
| `bun run test:e2e` | Browser tests on a production build. Once first: `bunx playwright install chromium` |
| `bun run test:e2e:safari` | The few of them tagged `@safari`, in Safari's engine. Once first: `bunx playwright install webkit` |
| `bun run check` | Lint and format check |
| `bunx tsc -b` | Type check |
| `bun run build` | The site, then the Worker |

GitHub runs all of these on every push. Merging to `main` deploys the site ([docs/deploy.md](docs/deploy.md)).

## Where things are

| Place | What's there |
|---|---|
| `src/breakdown` | The salary calculation: EPF, SOCSO, EIS and PCB, each year's rules with their sources |
| `src/salary`, `src/pay-changes`, `src/commitments`, `src/what-you-own`, `src/tax`, `src/simulator`, `src/map` | One folder for each tool: its calculation, storage, screens, and wording in both languages |
| `src/design-system` | Shared components, on React Aria and Tailwind CSS |
| `src/site` | What every page shares: header, footer, language, storage |
| `worker` | The Cloudflare Worker: redirects and the calculator tool for AI assistants |
| `content/articles` | The articles |

## Read before changing something

- [CONTEXT.md](CONTEXT.md): the words the project uses, in English and Malay
- [docs/adr/](docs/adr/): decisions, and why
- [docs/brand.md](docs/brand.md): voice, wording and standard text
- [docs/testing.md](docs/testing.md): how tests are written
- [docs/skill.md](docs/skill.md): the Petawang skill for AI assistants, and how to change it
- [CLAUDE.md](CLAUDE.md): the product rules
- [SECURITY.md](SECURITY.md): how to report a weakness

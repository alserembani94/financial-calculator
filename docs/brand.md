# Petawang brand

The brand core, voice rules and visual direction for Petawang. It builds on `docs/brief.md` (what the product is), `CONTEXT.md` (the words we use) and the ADRs (the lines we don't cross).

Anything marked **Proposed** is waiting for the owner's decision.

## Core

### Promise

See your whole money picture, with the sources to check it.

### Tagline

"Your money, mapped." (approved by the owner on 6 November 2026)

It explains the name to people who don't speak Malay (*peta wang*, "money map") and says what the app does without naming a product or making a promise about results.

### Mission

Make the public facts about money in Malaysia easy to find, understand and use, for anyone discovering personal finance and for the tools they use.

### Values

1. **Neutral.** Petawang has nothing to sell. It never names, ranks or recommends a product, and it takes no referral or advertising income. When a choice has to be made, the person makes it.
2. **Open.** Petawang shows the working: every figure comes with the rule or benchmark behind it, who published it and when. Anyone, person or AI, can check it.
3. **Kind.** Petawang tells the truth about where a measure stands, plainly and without shaming. It never judges the person, only describes the number.

When a decision is unclear, check it against these three, in this order.

### What Petawang is not

- **Not an adviser.** It explains and compares; it doesn't say what to do (ADR-0001).
- **Not a bank or a product comparison site.** It doesn't connect to accounts, and it doesn't list or rate funds, cards, loans or insurance.
- **Not a score.** It doesn't give the person an overall rating. Each measure gets its own signal.
- **Not a data collector.** Everything entered stays on the person's device (ADR-0002).

`/about` shows these four lines word for word, without their ADR numbers ("What it isn't", #39).

## About text

**One line** (bios, app stores):
> Petawang maps your money using Malaysia's public rules and benchmarks. Free, neutral, and private by design.

**Short** (about 50 words):
> Petawang helps you see your whole money picture. Start with your salary: see where each ringgit goes, from EPF to income tax. Then compare your figures with benchmarks published by public bodies such as EPF and Bank Negara Malaysia. It doesn't sell anything, and everything you enter stays on your device.

**Long** (about 100 words):
> Petawang ("peta wang", money map) is a free web app for anyone discovering personal finance in Malaysia. The information you need is public, but it's scattered across EPF, LHDN, PERKESO, Bank Negara Malaysia, DOSM and others. Petawang brings it together. Enter your salary and see your breakdown. Add your commitments and investments, and see how each measure compares with a published benchmark, with the source and date shown. Petawang doesn't give advice, recommend products or take referral fees, and it never sends your figures anywhere: they stay on your device.

Where they're used: the one line opens `/llms.txt`, and the long text, word for word, is the first section of `/about` ("What Petawang is", #39). Both come from `src/seo/brand.ts`, whose tests check them against this file.

## Voice

### Personality

A knowledgeable friend: warm and plain-spoken, careful and professional about money. In practice:

| Petawang is | Petawang isn't |
|---|---|
| Plain: the most widely understood words | Jargon-heavy, or so casual it sounds unsure |
| Calm: facts first, no urgency | Alarmist or hyped |
| Respectful: describes numbers, not people | Judging, preachy or shaming |
| Precise: says "about", "estimate", "if" when it should | Falsely exact, or vague to avoid commitment |
| Generous: explains a term the first time it appears | Condescending |

### Basic rules

These carry over from the design-system draft and apply everywhere:
- **Language:** British-Malaysian English in short sentences, in sentence case everywhere. No exclamation marks, no emoji, no all caps.
- **Scheme names:** plain name first, then the acronym: "Employees Provident Fund (EPF)". Where a sentence introduces the schemes, the Malay acronym can follow: "Employees Provident Fund (EPF, or KWSP)" (the Salary screen's empty state, #36). Never in titles.
- **Buttons:** start with a verb and say what happens.
- **Order:** the fact first, then the reason.
- **Errors:** say what to do, and never blame the person.
- **Translation:** strings are written to be translated whole, with no sentences built from fragments.

### Talking about a measure

Describe the measure and where it sits against a named, dated benchmark. The subject is the number, never the person.

- **Do:** "Your debt service ratio is 64%. Bank Negara Malaysia treats borrowers with a DSR above 60% as high-DSR borrowers (Source: BNM, Financial Stability Review)."
- **Don't:** "You're over-borrowed." "You have too much debt." "Your finances are unhealthy."

A signal is a short label: the position and the benchmark, nothing more.
- **Do:** "Above BNM's 60% high-DSR line". "Below EPF's Basic Savings for age 30". "Covers the RM1,000 emergency level in FEN's national strategy".
- **Don't:** "Bad", "Poor", "Danger", "Healthy", "On track", "Great job".

Only a figure published by a named public institution counts as a benchmark (`CONTEXT.md`). Lender practice and popular rules of thumb, such as "3–6 months of expenses" or a bank's DSR ceiling, aren't benchmarks. They can be mentioned as common practice, but never used as a signal.

The signal can be clear about which side is the concern, because the benchmark's publisher says so. Say what the publisher says it means ("BNM's stress tests found these borrowers more likely to default"), not what the person should feel or do.

### Talking about a projection

Follow ADR-0003. Every projection:
- **Starts with its condition.** "If your salary and contributions stay as they are..."
- **Shows scenarios, not one number.** "...your EPF savings at 60 would be about RM 310,000 to RM 420,000 in today's ringgit."
- **Names its assumptions** next to the result: the return rates used, their source and years, the salary growth and the inflation rate.
- **Never uses target words:** "you'll reach", "you need", "goal", "enough".

### Giving news that isn't good

State the fact, name the benchmark, say what the benchmark's publisher means by it, and show where the public information lives. Then stop.

- **Do:** "Your projected EPF savings at 60 are below EPF's Basic Savings for that age. EPF uses Basic Savings as the amount that supports a basic retirement. EPF explains how it's set on its retirement income adequacy page."
- **Don't:** "You're behind." "You need to save more." "Don't worry!"

No shaming, no cheerleading and no softening that hides the fact. Point to public sources, never to a product or a provider.

### Talking about sources

- **Name the publisher and the date** each time: "Source: EPF, Basic Savings 2026, checked 6 November 2026."
- **Rules:** say which year's rules the app uses: "Using 2026 rules."
- **Things that aren't law yet:** label them plainly as proposals: "Proposed in Budget 2027, not yet law. Not used in this breakdown."

### Words

| Use | Avoid | Why |
|---|---|---|
| estimate, about, if | exact, guaranteed, will | Never promise more than the app knows |
| benchmark, published by | standard, rule of thumb, target | A benchmark has a named source (`CONTEXT.md`) |
| signal | score, rating, grade, health score | One signal per measure, never for the person |
| projection, scenario | forecast, prediction, goal | A projection depends on stated assumptions |
| commitment | debt, liability | Neutral word for a regular repayment |
| you could see, compare | you should, we recommend, best | Education, not advice (ADR-0001) |
| | financial freedom, passive income, hustle, get rich | Hype that sells a lifestyle |

### Malay voice

The rules above apply to the Malay pages too. This section lists only what differs in Malay. The Malay terms themselves, and the words to avoid, are in `CONTEXT.md` (`_Malay_`, `_Avoid in Malay_`). Settled with the owner on "What are the Malay voice rules?" (#80), 7 December 2026. The owner reviewed the Malay examples and standard wording below, which launched on every page with #114 (9 December 2026).

**Rules**
- **Address:** "anda", which is polite and neutral. Leave it out where the sentence reads naturally without it: "Lihat pecahan gaji", not "Lihat pecahan gaji anda". Never "awak" or "kamu".
- **Register:** standard Malay spelling (Dewan Bahasa dan Pustaka). No English words in a Malay sentence. Loanwords are spelled as the publishers spell them: caruman, insurans, dividen, rebat. Names, acronyms and Act titles stay as published.
- **Scheme names:** Malay name first, then the Malay acronym: "Kumpulan Wang Simpanan Pekerja (KWSP)". Where a sentence introduces the schemes, the English acronym can follow: "(KWSP, atau EPF)". Never in titles. After the first mention, use only the Malay acronym. LHDN in sentences; a source note may show "LHDN (HASiL)".
- **Buttons:** the plain imperative, saying what happens: "Lihat pecahan gaji", "Kosongkan butiran yang disimpan".
- **Errors:** an instruction starts with "Sila", as English starts with "Please", and never blames the reader.
- **Money and numbers:** the same format as English: "RM 4,305.35" with a no-break space, and "11%".
- **Tagline:** "Peta wang anda." The Malay about text doesn't explain the name, because a Malay reader doesn't need "(peta wang, money map)".

**Words**

| Use | Avoid |
|---|---|
| anggaran, lebih kurang, jika | tepat, dijamin, pasti |
| penanda aras, diterbitkan oleh | piawai, petua, sasaran |
| isyarat | skor, penarafan, gred |
| unjuran, senario | ramalan, matlamat |
| komitmen | hutang, liabiliti |
| anda boleh lihat, bandingkan | anda patut, kami syorkan, terbaik, sepatutnya, sebaiknya, digalakkan, disarankan, anda perlu, anda harus |
| | kebebasan kewangan, pendapatan pasif, cepat kaya |

**Examples**

- **A measure, do:** "Nisbah khidmat hutang anda ialah 64%. Bank Negara Malaysia menganggap peminjam dengan DSR melebihi 60% sebagai peminjam DSR tinggi (Sumber: BNM, Tinjauan Kestabilan Kewangan)."
- **A measure, don't:** "Anda terlebih berhutang." "Kewangan anda tidak sihat."
- **A signal, do:** "Melebihi garis DSR tinggi 60% BNM". "Di bawah Simpanan Asas KWSP untuk umur 30".
- **A signal, don't:** "Teruk", "Lemah", "Bahaya", "Sihat", "Di landasan", "Syabas".
- **A projection:** "Jika gaji dan caruman anda kekal seperti sekarang, simpanan persaraan KWSP anda pada umur 60 lebih kurang RM 310,000 hingga RM 420,000 dalam nilai wang hari ini."
- **News that isn't good, do:** "Unjuran simpanan persaraan KWSP anda pada umur 60 di bawah Simpanan Asas KWSP untuk umur itu. KWSP menggunakan Simpanan Asas sebagai jumlah yang menyokong persaraan asas. KWSP menerangkan cara ia ditetapkan di halaman kecukupan pendapatan persaraannya."
- **News that isn't good, don't:** "Anda ketinggalan." "Anda perlu menyimpan lebih." "Jangan risau!"
- **Sources:** "Sumber: KWSP, Simpanan Asas 2026, disemak 6 November 2026." "Menggunakan peraturan tahun 2026." "Dicadangkan dalam Belanjawan 2027, belum menjadi undang-undang. Tidak digunakan dalam pecahan ini."

KWSP's Malay names (Simpanan Asas, Simpanan Mencukupi, Simpanan Dipertingkat, Kecukupan Pendapatan Persaraan) were checked against kwsp.gov.my by the owner, 9 December 2026. BNM's Malay title for the Financial Stability Review (Tinjauan Kestabilan Kewangan) and its terms nisbah khidmat hutang and pendapatan boleh guna bersih were checked on bnm.gov.my, 10 December 2026.

**Standard wording in Malay** (on the lawyer's list with the English)

- **Penafian kaki halaman** (setiap halaman):
  > Petawang memberikan anggaran berdasarkan peraturan dan penanda aras awam, untuk membantu anda memahami wang anda. Ini bukan nasihat kewangan, dan anggarannya hanya berdasarkan maklumat yang anda masukkan. Semak angka penting dengan sumber rasmi.
- **Baris privasi** (di sebelah setiap input):
  > Apa yang anda masukkan kekal pada peranti ini. Petawang tidak menghantarnya ke mana-mana.
- **Di sebelah unjuran:**
  > Ini anggaran, bukan ramalan. Ia menggunakan andaian yang ditunjukkan, dan hasil sebenar akan berbeza.

## Standard wording

**Footer disclaimer** (every page):
> Petawang gives estimates based on public rules and benchmarks, to help you understand your money. It isn't financial advice, and it only knows what you enter. Check important figures with the official source.

**Privacy line** (next to any input):
> What you enter stays on this device. Petawang doesn't send it anywhere.

**Next to a projection:**
> This is an estimate, not a prediction. It uses the assumptions shown, and real results will differ.

A Malaysian lawyer should confirm these before launch (see the questions in `docs/research/reports/Malaysia personal finance and advice line.md`).

## Section names

Agreed with the owner, following the scope stages in the brief. The first iteration builds Salary and Your map.

| Section | Malay | What it holds |
|---|---|---|
| Salary | Gaji | Breakdown and take-home |
| Commitments | Komitmen | Loans and credit and other monthly payments, what's left after them, the debt service ratio and net disposable income (#189) |
| What you own | Harta anda | Savings, investments, property and vehicles: balances, contributions, projections, net worth and liquidity. Renamed from "Savings and investments" by the owner on 2026-12-07, so a car bought with cash has a home ([commitment-types §7a](research/commitment-types.md#7a-how-commitments-fit-with-the-other-sections-structure-agreed-in-discussion-2026-12-07)) |
| Your map | Peta anda | All the measures and their signals in one place, with no overall rating |

Education pages aren't sections. Each explains one thing from its published rules. They're grouped under **Guides** ("Panduan"; decided 2026-12-10 on #191, renamed from "Deductions"), in three groups: **Deductions** ("Potongan": `/epf`, `/socso`, `/eis`, `/pcb`), **Loans and credit** ("Pinjaman dan kredit": "What is CCRIS?" and "How loan interest works", planned with Commitments) and **Savings and investments** ("Simpanan dan pelaburan": "Kinds of savings and investments", `/savings-and-investments`, #308, planned with What you own; "How to check a firm or scheme", `/check-a-firm`, #321; and "Your EPF accounts", a link to the EPF page's section, `/epf#your-epf-accounts`, #321, which the Deductions group lists too, after EPF). They're reached from the footer's "Guides" line, from each other, and from the header, which lists them as secondary pages, never as main navigation items (#119). On laptop and wider (decided 2026-12-10 on #197) they sit in the **More** dropdown ("Lagi"), a panel as wide as the header row with one column per section: "Guides: Deductions", "Guides: Loans and credit", "Guides: Savings and investments" (#308), and "Petawang" (Articles, About). This keeps the header on one row. The tools sit in a **Tools** menu ("Alatan"; decided 2026-12-12 on #289, built in #324): the header reads Salary, Tools, Your map, More, and Tools opens a panel as wide as More's with the tools as one row of cards (a lucide icon, the name and one line; wallet for Commitments), the page shown marked as in More. Commitments moved there from the top row, at the same address; Tax relief, What you own and the Simulator join it as they ship. The language link shows a short name (EN/BM, full name for screen readers) and Change display is icon-only. The Menu drawer below that has Salary and Your map as tiles, then a "Tools" group of the tools' tiles, then the same Guides groups, then Articles and About under "Petawang" (#122, #324). Built for the laptop header in #217, with "Guides: Deductions" and "Petawang"; "Guides: Loans and credit" came with "What is CCRIS?" (`/ccris`, #224), and "How loan interest works" (`/interest`, #225) joined it. The drawer heads its Guides groups and Articles and About with the same words as the More panel's sections, and the footer's Guides line has "Guides" ("Panduan") over a line for each group ("Deductions: EPF, SOCSO, EIS, PCB and tax relief.", where "tax relief" links "How tax relief works" (`/reliefs`, #334), "Loans and credit: What is CCRIS? · How loan interest works", "Savings and investments: Kinds of savings and investments · How to check a firm or scheme · Your EPF accounts" (#321); the middle dot keeps two titles apart, pending the owner).

"Your map" ties the overview back to the name. Its one rule: it lists each measure's own signal and never adds them up.

## Visual direction

**The survey map.** Petawang means money map, so the look borrows from survey maps: warm paper, deep ink, one sea-teal for anything you can act on, and ochre contour lines as the only decoration. It should feel calm and trustworthy, like a well-made map, not like a bank or a trading app.

- **Colour:**
  - paper (`#f8f6f1`) and ink (`#14212b`), turning to deep ink-teal at night;
  - sea-teal (`#0a6b6c`, `#5fcfc8` in dark mode) is the only colour of action;
  - ochre (`#b7791f`) draws the contour lines and nothing else.
- **Signals:** they have their own amber (the publisher's concern side, with a diamond icon) and blue (the other side, with a dot icon). They never use the error red or the success green, so a measure never looks like a mistake or a prize.
- **Type:** Fraunces, a soft serif like an atlas's labels, sets titles and the wordmark. Inter sets everything else. Amounts use a `font-numeric` token: dense amounts (breakdown rows, tables, chart labels) use a monospace face, while the one dominant figure stays in Inter with tabular figures. The monospace face is Geist Mono, chosen after a side-by-side comparison.
- **Mark:** contour rings around a dot, "you are here" on your own money map, beside the wordmark "petawang" in lowercase Fraunces. It's a first sketch.
- **Motif:** generated ochre contour lines on covers, the result card and Your map's hero tile (see Tile and hero), faded towards text.
- **Motion:** calm and functional for components and figures (CSS, on the motion tokens). Moving between sections doesn't animate in the first release. A chart's line draws in once when the chart first appears; when inputs change, the existing line's points slide to their new values, so every frame in between is still a true chart, and the draw-in never replays. The take-home figure shows its true value at once; only the digits that changed nudge, with no count-up and no colour flash. The tax maths walkthrough moves its blocks one step at a time, each move `--motion-step` (500ms), and every step settles within 1.5 seconds of the press. A gentle spring (about 3% overshoot) is kept for two moments, the switch thumb and the benchmark marker. Exits are faster than entrances. People choose "Same as device", "Less motion" or "Full motion" in the app: less motion keeps short fades and colour changes but drops movement. The brand layer may move a little: contour lines and map sketches draw in once and settle within 5 seconds, and the mark gives one soft ping on first load. The one exception to "nothing behind figures" is the take-home card: its contour lines draw in once when the breakdown first appears and never replay when the figure changes. Nothing loops, nothing else moves behind figures, nothing celebrates, and nothing moves under reduced motion (ADR-0005).

All text pairs pass WCAG AA (4.5:1) in light and dark mode. The five chart colours pass the colour-vision checks in both themes.

**Where it lives:**
- **The tokens:** `src/styles.css` is the source of truth.
- **The documentation:** the Petawang design-system page (tokens and brand book), synced from the code.
- **The live showcase:** `/showcase` in the app (`bun run dev`, development builds only), built from the real components.
- **The share cards:** generated at build time (`og-cards.ts`) from the mark's and contour lines' shapes in `src/design-system/brand/geometry.ts` and the dark theme's role tokens.
- **The favicon, app icons and manifest:** generated at build time (`icons.ts`) from the mark's shapes in the same geometry module and the light theme's role tokens. The apple-touch and maskable icons are full-bleed: the mark's tile colour fills the canvas, and the platform cuts the shape. `favicon.svg` switches to the dark theme's colours under `prefers-color-scheme: dark`, from a `<style>` inside the SVG. As a tab icon Chromium applies that rule, but opened directly as a document the SVG shows its light version, because the site's CSP blocks its inline style (Firefox and Safari untested).

**Settled since:** fonts are self-hosted (Fontsource), icons are Lucide (ISC licence) at a 1.5px stroke, and the mark, wordmark and contour lines are design-system components in `src/design-system/brand/`.

**Still open:**
- refine the mark and wordmark, and check them at favicon size. The favicon and app icons are generated from the mark (#34). Refining the mark refines them, with no other change. The 16, 32 and 48 px renders are shared with the owner for that check (#34);
- test the palette and signals with a few people, including someone with colour-vision deficiency.

### Tile and hero

Your map's overview is made of tiles (#419, the design system's `Tile` and `TileFigure`, placed by `BentoGrid`). The same rules hold for any future overview.

- **What a tile holds:** a card with the source page's Lucide icon beside its title, one figure, an optional short line, a small picture and an optional "See X →" link. The whole tile is its title link, so a press anywhere on it opens the page, and keyboard focus rings the whole tile. A tile holds no other control; while arranging, its title becomes the button that picks it up, and its ⋯ menu and resize corner sit above it.
- **By the tile's own width, not the screen's** (container queries): under 12rem the icon stacks above the title and "See X →" is hidden (the title still opens the page); the picture shows from 16rem; from 28rem the larger picture or the detail (Take-home's strip becomes Salary's breakdown bar, the EPF tile's notes); a one-row tile as wide as the grid (from 44rem) sets its parts side by side.
- **Figures:** "RM" stays with the amount (a no-break space), and the amount never breaks, not even after a leading minus. In a narrow tile it gets smaller to fit its line instead of being cut off. A unit ("a month", "months") wraps to the next line. The hero figure steps down from `amount-hero` (24rem tiles) to `title-lg` (16rem), `title-md` (12rem) and `title-sm`.
- **Three looks:** plain; hero; and prompt, a dashed 3:1 edge (`line-mark`) with a short line saying what to add and a link to the page where it's added.
- **Hero:** Left after commitments only, always. It's on the accent surface, with the ochre contour lines in its own top-end column (a third of the tile wide, out to its edges), shown only in tiles from 28rem wide and never behind text. It's the screen's one contour surface. If it's hidden, no other tile becomes the hero.
- **No colour on the tile itself:** no coloured tile fills, no scores, and a signal is always words with its shape (the diamond or the dot), never colour alone.

### Small pictures

- **Chart colours only inside pictures.** A tile's picture is small and plain. Outside a picture there's no chart colour; marks that aren't data are the 3:1 ink (`line-mark`).
- **Every picture:** it has a text alternative, its names and positions tell its parts apart, not colour, and none marks a target, a band of its own or "enough". Where a figure has no public benchmark, the tile says so.
- **The set** (design system, each with its own tests and showcase entry):
  - **SplitBar:** two parts with labels that wrap (Left after commitments: commitments and what's left of take-home);
  - **BenchmarkScale**, as on Commitments: the DSR against BNM's 60% line, with PIDM's range shaded and unlabelled (the sources line names PIDM);
  - **BreakdownBar's strip:** Take-home's five parts as a thin bar under 28rem, Salary's BreakdownBar from 28rem;
  - **MonthCells:** months, up to 12, partly filled, every empty cell still drawn with its 3:1 edge;
  - **MiniCurve:** the EPF projection's curve, without axes, on ProjectionChart's scale;
  - **KindBars:** amounts of a few kinds (What you owe by kind of loan), each kind's name and amount in words beside its bar;
  - **OwnOweBar:** own against owe on one scale (Net worth): the same bars, two rows, each with its amount in words;
  - **ReliefMarks:** a small count as dots: one for each limit used on Tax relief (as its Limits used lists them; a yes-or-no relief's fixed amount isn't a limit), filled (the 3:1 ink) once reached, hollow (a 3:1 ring) while it has room, so the two differ in shape. The count is said in words beside it ("2 of the 3 limits you're using still have room."), and the dots never name a relief, mark a target or say "enough".

### Arranging tiles

- **Arranging tiles (#424):** Your map's tiles can be moved, resized and hidden after "Arrange tiles", with each tile's ⋯ menu (Move earlier, Move later, its sizes each with a small shape and a tick on the current one, Hide) or the keyboard (Space picks a tile up, the arrow keys move it, Space puts it down, Escape puts it back). Nothing is dimmed while arranging, and each change is said in words. A tile is a "petak" in Malay, never "kad", which on Your map is a credit card; the Buffer tile's month cells are "kotak bulan" so a "petak" is only ever a tile. Sizes are named Small, Wide, Large, Tall and Full width (Kecil, Lebar, Besar, Tinggi, Lebar penuh). What's said names the tile and where it is now ("Net worth added back. Net worth, row 2 column 4, size small."), never only "at the end", since a tile can land in a gap higher up; a key that can't move a tile says so ("can't move any earlier"). With every tile hidden, the page says so and names "Arrange tiles" to bring them back.
- **Dragging tiles (#425):** on wider screens a mouse can drag a tile too, as an extra to the menu and the keyboard, never in their place. The dashed place it will land says "Drops here" ("Akan diletakkan di sini"). What's said names the tile at each step, as the keyboard's does: picked up with how to let go or press Escape, where it would land as it moves, then "put down" with where it is; over Hidden tiles, "Let go to hide …"; a hidden tile taken back stays hidden and says so. Escape on the corner says it's a size change ("Size change cancelled"), not a move. A drag that stops on its own says why: the screen's width changed the layout, or the tiles were changed in another tab (and they're shown as that tab left them), never "back where it was" when that isn't so. What's said asks the person to "let go" ("lepaskan"), as the keyboard's says "put down"; "Drops here" on the spot is the only "drop". The corner handle is for the pointer only; its words are in the help line, not on the handle.
- **Pressing and holding tiles (#426):** with a finger, at any width, a tile (or a hidden tile's chip) is pressed and held for half a second to pick it up, so a swipe always scrolls the page and a tap on a title still picks it up for the keyboard. Nothing buzzes. What's said as it's picked up names the finger, not Escape: "Move your finger to move it, and let go to put it down" ("Gerakkan jari untuk mengalihkannya, kemudian lepaskan untuk meletakkannya"). The help line for it starts "On a touch screen:" ("Pada skrin sentuh:"), as the mouse's starts "With a mouse:", and shows only where there's a touch screen; the mouse's line shows only where there's a mouse or trackpad too. A corner held with a finger says the same: "Move your finger to change it, and let go to keep it" ("Gerakkan jari untuk mengubah saiznya, kemudian lepaskan untuk mengekalkan saiz baharu"). Everything else is the drag's words: "Drops here", "let go", Hidden tiles.

### Wide layout and reading measure

- **Where extra width goes:** to columns, never to longer lines. The page is 42rem wide, 72rem from `lg` (1160px) and 80rem from `xl` (1360px). The header, the footer and every page's content share that width (`page-width`), so their edges line up at every screen width.
- **Reading measure:** paragraphs keep to about 68 characters (`--container-reading`, `max-w-reading`; the e2e tests hold every line of text on every page to 70ch). A cap that only wide pages need is set with the `xl:` variant (`md:` on Your map), so nothing changes below it.
- **Rows** (`PageRows`) on Salary, Commitments, What you own and the Simulator, from `lg` (#522, #523, #524, #526; Tax relief moves to it under #521): each row is full width or split 4/8, 5/7, 6/6 or 7/5, for what it holds. What's typed sits beside the result it changes, related cards sit side by side, and reference (how it's worked out, sources) comes last. Reading and keyboard order is the order on screen at every width, so phones get the same order in one column, except on Commitments: there what's left comes before the lists on phones, so a long list doesn't hide it, and Add, in the title row from `lg`, comes after them. On What you own only Add moves the same way, into the list's heading. One block at most stays in view, only while it fits the window with 2rem to spare: on Salary, the details; on the Simulator, the settings, which scroll inside themselves when they're taller than the window; on the others, nothing. A card alone in its row takes the full row.
- **A table** (`DataTable`, #525) for a list of similar things with two or more facts each, which people compare or look up: What you own's items and the Simulator's "What's in it" (#527), where a box beside each name counts it in the total and what a row's button opens runs across the table under it. Amounts line up at the right; an item's notes sit under its name; a group whose figures mean something else names that column itself ("Yours after the loan" for things). No cell is blank: it says why there's no figure. Below `lg` the same rows stack, each value under its column's name. Amounts alone keep the smaller `AmountTable`, and one list of amounts stays a list (`AmountRow`). With nothing in it yet, show the page's prompt and no column headings.
- **Two columns** (`TwoColumnPage`) on Tax relief, from `lg`: the inputs on the left; the result and its explanation on the right ("How PCB is worked out", "Limits used" and the like). The result column stays in view while it fits the window with 2rem to spare, and scrolls with the page when it doesn't. Each page keeps its own sections and order; reading and keyboard order is the inputs, then the result. Below `lg` every page is one column, as before.
- **Your map** is wider than the page from 840px to `lg` (`page-width-wide`: the screen less its gutters, up to 70rem; its header and footer keep the page's width), so the overview has room for its columns: 2 below an 840px screen, 3 from 840px and 4 from 1160px (by the grid's own width; 1 in a grid under 18rem).
- **Print:** Your map prints its tiles in the order they're seen on screen, in one column so each tile keeps its full detail, none split across pages, without the arrange controls or the contour lines. Every page prints in the light colours, whatever the theme on screen (#427).

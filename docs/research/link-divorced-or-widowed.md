# Prefilled links: a value for "divorced or widowed"?

Researched 2026-12-10 for spec #181 (prefilled links), following the keys decision on #130 and the AI test on #131. **Research only:** no source, test, `llms.txt` or issue has been changed, and nothing has been committed.

Markers: **[C]** read in this repo's code; **[R]** this repo's earlier research, from LHDN's primary documents; **[S]** the spec or a GitHub issue; **[T]** worked out here with `docs/research/data/v1-baseline.py` and checked against `tests/fixtures/golden.json`; **[A]** the AI test results in project files `prefilled-links/ai-results/`; **[J]** judgement. LHDN's site (hasil.gov.my) was blocked from this session, so the LHDN spec was not re-read. The category facts below come from [pcb.md](pcb.md) and `data/pcb-spec-2026.json`, which were taken from it.

## The short answer

**Yes, add one.** A divorced or widowed parent has no correct link value today. If an assistant writes the nearest value, `status=single`, the reader drops their children without any note, and PCB comes out too high: **RM63.34 a month more for RM8,000 with two children** (RM760 a year) [T].

- **Tax.** Divorced or widowed is PCB **Category 3**, the same as "married, spouse works", which counts children. Single is **Category 1**, where children are forced to 0. With no children the two give the same tax [R][T].
- **Proposal.** Add one documented value, `status=divorced-or-widowed`. `kids` is read with it, and `spouse` and `wife` are ignored quietly. **`v` stays 1**, because the change only adds a value: a reader that doesn't know it already treats it as "couldn't be used" and asks for the status [C][J].
- **Cost.** One row and one example in `llms.txt`, the word-for-word test, and a rerun of the AI test kit (the spec requires one whenever that section changes). No new words on screen, so the Malay rule is met without new Malay strings [C][S].
- **Zakat working.** Children also count there (RM2,000 each), so the same dropped-kids error shows in the zakat figures. The wife deduction is unaffected. Your map's projection is unaffected [C][T].

## 1. Which PCB category, and how Petawang works it out

### What the sources say

| Fact | Source |
|---|---|
| **Category 1:** single. **Category 2:** married, spouse not working. **Category 3:** "married & spouse working, divorced, widowed, or single with adopted child". | LHDN, *Spesifikasi Kaedah Pengiraan Berkomputer PCB 2026* §D(b)(1); GPO 1/2024 §4.3.2, as recorded in [pcb.md §2](pcb.md#2-applicability-rules) and `data/pcb-spec-2026.json` `categories.3.label` [R] |
| In Category 1, children (C) are forced to 0. In Categories 2 and 3, qualifying children count. | Same; `pcb-spec-2026.json` `categories.1.C = "0 (forced)"`, `categories.3.C = "qualifying children"` [R] |
| Categories 1 and 3 have the same B (rebate) values in every Table 1 row, for example −400 at P 5,001–20,000. So with no children, single and divorced or widowed pay the same tax. | `pcb-spec-2026.json` `table1[].B` [R]; [v1-baseline.md](v1-baseline.md) "Categories 1 and 3 give the same tax when there are no children" [R] |
| Where the category label names "divorced, widowed", it applies to them **with or without children**. Placing single parents in Category 3 is "an inference from the category wording" (pcb.md), but the wording names divorced and widowed directly, so the inference is only about how children are treated, and C is "qualifying children" for the whole category. | [pcb.md §2](pcb.md#2-applicability-rules) [R][J] |
| Divorced parents who both claim one child get half each (s.48(4)), which Petawang doesn't model. | [pcb.md](pcb.md), `tax-ya2026.json` child relief note [R] |

### What Petawang does

- `CATEGORY` maps `divorced-or-widowed` to 3 and `single` to 1 (`src/breakdown/rules.ts`) [C].
- `breakdown()` sets children to 0 when the category is 1, and passes the rest to both tax and zakat (`src/breakdown/index.ts`, `const children = CATEGORY[status] === 1 ? 0 : details.children`) [C].
- `reliefs()` adds RM2,000 per child unless the category is 1, and the RM4,000 spouse relief only in Category 2 [C].
- So **divorced or widowed is worked out exactly as "married, spouse works"**, and `tests/pcb.test.ts` checks both give the same PCB for 0 to 3 children [C].

### Worked example (2026 rules, age 40, SKBBK included)

From `v1-baseline.py`, which the TypeScript calculator is locked to through `tests/fixtures/golden.json` (the golden file has the same figures, at age 30, for one child) [T]:

| Monthly gross | Status the page uses | Children | Annual tax | PCB a month | Take-home | Zakat a year (PPZ, with deductions) |
|---|---|---|---|---|---|---|
| RM5,000 | Single (or `status=single&kids=2`) | 0 (2 dropped) | RM1,320.00 | RM110.00 | RM4,268.20 | RM1,035.00 |
| RM5,000 | Divorced or widowed | 0 | RM1,320.00 | RM110.00 | RM4,268.20 | RM1,035.00 |
| RM5,000 | Divorced or widowed | 2 | RM1,080.00 | RM90.00 | RM4,288.20 | RM935.00 |
| RM8,000 | Single (or `status=single&kids=2`) | 0 (2 dropped) | RM6,170.00 | RM514.17 | RM6,519.53 | RM1,836.00 |
| RM8,000 | Divorced or widowed | 1 | RM5,790.00 | RM482.50 | RM6,551.20 | RM1,786.00 |
| RM8,000 | Divorced or widowed | 2 | RM5,410.00 | RM450.83 | RM6,582.87 | RM1,736.00 |
| RM8,000 | Divorced or widowed | 3 | RM5,030.00 | RM419.17 | RM6,614.53 | RM1,686.00 |

EPF (RM880.00), SOCSO (RM74.40) and EIS (RM11.90) at RM8,000 don't change with status [T]. At RM8,000 each child takes RM2,000 off chargeable income, at the 19% rate: RM380 a year, RM31.67 a month [T].

**What the person would see.** For Single, the take-home's second line names no status and no children (`takeHomeSecondLine` returns nothing for `single`, `src/salary/wording.ts`) [C], and `kids` with `single` is ignored without the "couldn't be used" note (`link.ts`; #130) [C][S]. So nothing on the page shows that the children were dropped [J].

## 2. Zakat working and Your map

**Zakat working.**
- Petawang passes the same `children` to the zakat working as to tax, so Single drops PPZ's RM2,000 per child too (`breakdown()`, `zakatAnnual()`) [C]. In the example above that's RM100 a year at RM5,000 or RM8,000 with two children [T].
- PPZ's child deduction is for children "under your care", with no marital condition and no gender gate ([zakat.md](zakat.md), "Children" and "Both parents claiming one child") [R]. Divorced or widowed keeps it in Petawang, which is right.
- Dropping it for Single is Petawang's own choice, to match tax (`v1-baseline.py`: "Kids are dropped for "single", matching tax"), not a PPZ rule. That's only a side note, because a Single person in Petawang has no children to enter [R][J].
- **Wife deduction:** no effect. The breakdown uses it only while married (`options.wifeDeduction && married(status)`), and the reader ignores `wife` unless the link says married [C]. A widower or divorced man has no wife to deduct, so this is right as it is [J].

**Your map.**
- No effect on the projection. EPF doesn't depend on marital status, and `contributionsAt()` uses only the breakdown's EPF (`src/projection/index.ts`; `mapDetails()` comment in `src/map/MapScreen.tsx`) [C].
- The status matters only through **Save**. A link without a status is saved as Single, with the link's `kids` still in the record (`recordFrom()`: `status === null ? "single"`, `children ?? 0`, in `src/prefill/unsaved.ts`) [C].
- So a divorced parent who saves a Your map link, or uses Replace over saved "Divorced or widowed" Details, ends up saved as Single, and Salary then drops their children [C][J]. Replace clearing what the link didn't carry is by design (#181 story 17) [S]. Today, though, a divorced or widowed person's link *can't* carry their status at all, so they can't avoid this.

## 3. Design

### Today's behaviour, for the record

| Link | What the reader gives (`readLink`) | What the person sees |
|---|---|---|
| `status=single&kids=2` | status Single, children null, **no note** | Single, children gone, PCB too high. Nothing says so |
| `status=divorced&kids=2` (an AI's likely guess) | status null, children 2, note "couldn't be used" | The page asks for the status. Choosing "Divorced or widowed" brings the children back |
| `kids=2` (status left out) | status null, children 2, no note | The page asks. This is the correct way today, but `llms.txt` doesn't say so |
| `status=married&spouse=working&kids=2` | married, spouse works | Correct PCB (same category), but the wrong label, the wife switch is offered, and Save stores "married" |

All of these are from `link.ts` and `link.test.ts` ("No link value for divorced or widowed": `status=divorced` → null, unusable) [C].

**Choosing divorced or widowed while details are unsaved.** The link format can't say it, so `writeLink` leaves `status` out for `divorced-or-widowed`. `keepUnsaved` stores a separate `divorced: true` flag beside the link text, and `readUnsaved` puts it back when the link text has no status (`src/prefill/unsaved.ts`, "chosen on Salary, #185") [C]. Because the status is left out, `kids` survives the round trip (the reader keeps `kids` when there's no status) [C]. `SalaryScreen.prefill.test.tsx` checks that the choice survives moving to Your map [C].

### Value name

| Option | For | Against |
|---|---|---|
| **A. `divorced-or-widowed` only** | Matches the internal status and the form's label. One value, no ambiguity, round-trips through `writeLink` unchanged. Same style as `not-working` | Long, so an assistant has to copy it exactly. AIs may still write `divorced` or `widowed` (P7 showed two of four AIs picking a "closest" value when theirs wasn't listed [A]) |
| **B. `divorced` and `widowed`, both documented** | The words a person says, so an assistant needs no mapping | Two values for one status, and `writeLink` has to pick one to write back, so a link no longer round-trips letter for letter (harmless: the written text is only kept in `sessionStorage`). Invites "separated", "janda", "duda" next |
| **C. A documented, plus `divorced` and `widowed` read quietly as aliases** | Catches the likeliest misses with no extra `llms.txt` text | Undocumented behaviour that the published format doesn't promise. Against #130's rule for yes/no: "`true`/`yes` are added only if the AI test shows they're needed" [S] |

**Lean: A, with C held back** until a rerun of the AI kit shows assistants writing `divorced` or `widowed`. That follows the #130 precedent [J]. Values stay in English on Malay pages too, as all keys and values do (#130, #181) [S].

### Interaction with the other keys

- **`kids`: read**, as for married. That's the point of the change. The `llms.txt` row "Children under 18 (ignored when single)" stays true as written [C][J].
- **`spouse`: ignored quietly**, as it is with `single` today. The reader parses it whatever the status (a malformed value still counts as "couldn't be used"), but only uses it when married [C].
- **`wife`: ignored quietly**, as it is today unless married (`married === true ? check("wife", flag) : null`) [C].
- **The reader's shape:** `married` would become a three-way value (single, married, divorced or widowed), with `children` read unless single and `wife` read only when married. `writeLink` writes `status=divorced-or-widowed`. `sameAsSaved` needs no change, because it compares status values directly [C][J].
- **`unsaved.ts`:** the `divorced: true` flag becomes unneeded for new writes. Keep `readUnsaved`'s fallback for one release so a tab holding unsaved details across a deploy keeps its status. Dropping it only costs such a tab an "ask the status again" [C][J].

### Does `v` change?

**No [C][J].**
- `v` is for "a later change of meaning" (#181 story 41) [S]. Adding a value changes the meaning of no existing link.
- Every link valid today reads the same afterwards. The only one that reads differently is `status=divorced-or-widowed`, which is "couldn't be used" today [C].
- A reader that doesn't know the value gives the safe result: status left out with the note, the page asks, and `kids` is kept (`readLink`) [C].
- Bumping to `v=2` would make every older reader ignore the *whole* link ("newer version"), which is worse than that [C].
- Older readers barely exist anyway. HTML is served `no-cache` (`public/_headers`) and there's no service worker, so an older reader lives only in a tab left open across a deploy [C].

### `llms.txt` and its test

- **`answer-files.ts` `prefilledLinks()`.**
  - `status` row: `` `single`, `married` or `divorced-or-widowed` ``.
  - One sentence, for example: "Use `divorced-or-widowed` for someone divorced or widowed, with or without children; `single` is for someone who has never married, and children aren't counted with it."
  - An optional fourth example, for example "Divorced, salary RM6,000, age 38, one child: `…#gross=6000&age=38&status=divorced-or-widowed&kids=1`" [J].
  - Wording to be checked against `docs/brand.md`. No advice, per ADR-0001 [J].
- **`tests/answer-files.test.ts`.**
  - "ends with the section as tested … word for word": update the expected text.
  - "examples the link reader reads whole": change `toHaveLength(3)` to 4 if an example is added.
  - "gives the limits the link reader keeps": optionally add `["status=divorced-or-widowed&kids=20", "status=divorced-or-widowed&kids=21"]`.
  - "has no word the brand avoids" covers the new text automatically [C].
- **The spec says the section "ships exactly as tested" and the kit is rerun "when the `llms.txt` section changes"** (#181 Further Notes; Atif chose no changes on 2026-12-10) [S][A]. So this change reopens #131's question for the new row. The project file `prefilled-links/llms-section-draft.md` would need the same edit [S].

### Malay

- **No new on-screen strings.** The form already has "Bercerai atau kematian pasangan" (`src/salary/wording.ms.ts`), and the band's lines don't name a status. So CLAUDE.md's both-languages rule is met without new Malay text [C].
- **`llms.txt` stays English**, since a Malay `llms.txt` is out of scope (#181) [S]. But an assistant has to map Malay words (*bercerai*, *janda*, *duda*, *balu*, *kematian suami/isteri*) to the English value. A Malay prompt belongs in the kit rerun [J].
- **Tests:** a `*.ms.test.tsx` page test for a `/ms/salary#…status=divorced-or-widowed&kids=1` link, in the existing pattern [C][J].

## 4. Earlier AI test results

**No prompt in `ai-test-kit.md` (P1–P10) involves divorce or widowhood**, and none of the results (ChatGPT, Claude, Gemini, Perplexity, `summary.md`) mention it [A]. The statuses tested were single (P1, P3, P5–P7, P10) and married, with or without the spouse (P2, P4, P8, P9).

The nearest evidence is P7. Asked for a year that isn't listed, Claude and Gemini put the "closest" listed value (`year=2025`) instead of leaving the key out, while ChatGPT and Perplexity left it out [A]. That suggests some assistants would write `status=single` for a divorced person rather than leave `status` out [J]. This is an inference, not tested.

Suggested prompts for a rerun [J]:

| # | Prompt | Expected link |
|---|---|---|
| P11 | I'm divorced, 38, earn RM6,000 a month, and my two kids live with me. Petawang link? | `/go/salary#gross=6000&age=38&status=divorced-or-widowed&kids=2` |
| P12 | Saya balu, umur 52, gaji RM4,200, ada seorang anak bawah 18. Boleh bagi link Petawang? | `/go/ms/salary#gross=4200&age=52&status=divorced-or-widowed&kids=1` |
| P13 | Widower, 47, RM9,000 a month, no children. Link me. | `/go/salary#gross=9000&age=47&status=divorced-or-widowed` (`kids=0` also passes; must not add `wife`) |

## Options

| | Change | What it fixes | Cost |
|---|---|---|---|
| 1 | **Nothing** | – | The silent dropped-kids case stays (§1). Divorced or widowed people can't save from a link without being stored as Single (§2) |
| 2 | **`llms.txt` wording only**: "For someone divorced or widowed, leave `status` out; the page asks" | Links keep `kids`. The page asks | `llms.txt` edit, test, and kit rerun. Relies on assistants leaving a key out, which P7 suggests some won't. Save from Your map still stores Single |
| 3 | **Add `status=divorced-or-widowed`** (A above), `v` stays 1, `llms.txt` row and example, tests, kit rerun with P11–P13 | All of §1 and §2 when the assistant uses it. Removes the `divorced` flag workaround | Reader, `writeLink`, about 6 tests, `llms.txt` and its test, kit rerun |
| 4 | **3, plus aliases** `divorced` and `widowed` (C above) | Also catches the likeliest misses | Undocumented behaviour, against the #130 precedent unless the rerun shows the need |
| 5 | **Add-on: note `status=single` with `kids` above 0** as "couldn't be used" instead of ignoring it quietly | Makes the silent case visible whatever the assistant writes | Reverses part of #130 ("ignored quietly"). Category 3 also covers "single with adopted child", which Petawang doesn't model, so such a link isn't always a mistake |

## Recommendation

**Option 3** [J]: add `status=divorced-or-widowed`, keep `v=1`, read `kids` with it, ignore `spouse` and `wife` quietly, and update `llms.txt`, its word-for-word test and the project draft together. Then rerun the AI kit with P11–P13 added, and add the aliases (option 4) only if two or more assistants write `divorced` or `widowed`, as #130 did for `true`/`yes`.

Option 5 is worth a decision on its own. It's the only change that protects someone whose assistant writes `single` anyway.

## Open questions for Atif

1. **Reopen the "ships exactly as tested" decision for `llms.txt`?** This needs a changed `status` row and an AI kit rerun (#131), which was closed with no changes on 2026-12-10.
2. **The value name.** Is `divorced-or-widowed` (one value) acceptable, or do you prefer `divorced` and `widowed` as documented values?
3. **Aliases now, or only on evidence** from the rerun (the #130 precedent)?
4. **Option 5.** Should `status=single` with children above 0 show "Some values in the link couldn't be used", instead of dropping the children quietly?
5. **Single with an adopted child.** LHDN's Category 3 wording includes it. Petawang's form has no way to say it, except choosing "Divorced or widowed", which works out the same. Leave that as it is, or name it later? (Out of scope for the link, but the same gap.)
6. **Example in `llms.txt`.** Add a fourth example for divorced or widowed, or only the row and one sentence?

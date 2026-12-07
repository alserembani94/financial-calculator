# Malay terms and Malay formats (research for #76)

- **Researched:** 7 December 2026.
- **Question (#76):** the official Malay names and terms Petawang needs, what `Intl` gives for `ms-MY` and `ms`, and where Dewan Bahasa dan Pustaka (DBP) guidance differs from common usage.
- **Status:** findings only. This file **does not choose the glossary**; it lists candidates with their sources for a later grilling session. English terms are from `CONTEXT.md` and `docs/brand.md`.

## Access limits (read first)

The cloud proxy refused every publisher host tried in this session: `kwsp.gov.my`, `perkeso.gov.my`, `eiscentre.perkeso.gov.my`, `hasil.gov.my`, `ef.hasil.gov.my`, `bnm.gov.my`, `dosm.gov.my`, `open.dosm.gov.my`, `zakat.com.my`, `maiwp.gov.my`, `lzs.gov.my`, `prpm.dbp.gov.my`, `belanjawan.mof.gov.my`, and also `developer.mozilla.org`, `webkit.org` and `unicode-org.github.io` (HTTP 403 from the proxy, 7 Dec 2026). So:

- Publisher terms below come from **web-search extracts** of the publishers' own Malay pages and PDFs (the URL is the publisher's; the wording is the search engine's extract, not a page read). Each row says whether the wording was seen in an extract from the publisher itself, from another government page, or only from secondary sources.
- **No DBP (PRPM) entry could be read.** The DBP questions are listed as open, not answered.
- CLDR data was read directly from `unicode-org/cldr-json` on GitHub (reachable), and Firefox's and workerd's ICU sources from GitHub.

Anything marked **check** should be confirmed on the publisher page by hand before it goes into the glossary.

## 1. Names of the bodies and schemes

| English (as in `docs/brand.md`) | Malay name | Acronym in Malay | Source and what it showed | Confidence |
|---|---|---|---|---|
| Employees Provident Fund (EPF) | Kumpulan Wang Simpanan Pekerja | KWSP | KWSP's own Malay Third Schedule PDFs ("Kadar caruman bulanan", [jadual-ketiga-bm-1-okt-2025](https://www.kwsp.gov.my/documents/d/guest/jadual-ketiga-bm-1-okt-2025)); the government portal page "[Caruman KWSP sebagai hak pekerja](https://www.malaysia.gov.my/my/categories/kerjaya/hak-dan-manfaat-pekerja/caruman-kwsp-sebagai-hak-pekerja)". The Act: *Akta Kumpulan Wang Simpanan Pekerja 1991* (MIDA's Malay page, [Caruman Berkanun](https://www.mida.gov.my/ms/setting-up-content/caruman-berkanun/)). | High for the name; **check** the Act's Malay title on kwsp.gov.my |
| EPF accounts | Akaun Persaraan, Akaun Sejahtera, Akaun Fleksibel (75/15/10 split from 11 May 2024); Akaun 55, Akaun Emas at 55+ | | MOF ([mof.gov.my](https://mof.gov.my/portal/ms/berita/akhbar/akaun-fleksibel-3-4-juta-ahli-kwsp-buat-pengeluaran-rm8-9-bilion-amir-hamzah)) and RTM ([berita.rtm.gov.my](https://berita.rtm.gov.my/?p=94191)) reporting KWSP; not a kwsp.gov.my page | Medium; **check** on kwsp.gov.my |
| EPF Basic Savings | (candidate) Simpanan Asas | | Not found in any extract this session | **Unverified** |
| Social Security Organisation (SOCSO) | Pertubuhan Keselamatan Sosial | PERKESO | PERKESO's Malay booklet and leaflets ([2025-BOOKLET_PERKESO_BM.pdf](https://perkeso.gov.my/images/dokumen/risalah/2025-BOOKLET_PERKESO_BM.pdf), [Caruman page](https://www.perkeso.gov.my/perkhidmatan-kami/majikan-pekerja/caruman.html)); government portal "[Peranan PERKESO](https://www.malaysia.gov.my/my/categories/kerjaya/hak-dan-manfaat-pekerja/peranan-perkeso)" | High |
| SOCSO's Act 4 | Akta Keselamatan Sosial Pekerja 1969 (Akta 4) | | PERKESO booklet and new-employer induction notes ([Nota Penerangan Induksi Majikan](https://perkeso.gov.my/images/Induksi_Majikan/Nota_Penerangan_Induksi_Majikan_Baharu_PERKESO_CURRENT.pdf)) | High |
| Employment Injury / Invalidity schemes | Skim Bencana Kerja; Skim Keilatan | | Same PERKESO documents; PERKESO media release using "Skim Bencana Kerja" ([240420 release](https://www.perkeso.gov.my/images/kenyataan_media/240420-KENYATAAN_MEDIA_KORBAN_PERTAMA_COVID-19_YANG_LAYAK_TERIMA_FAEDAH_SKIM_BENCANA_KERJA.pdf)) | High |
| SKBBK (24-hour non-work accident cover) | Skim Kemalangan Bukan Bencana Kerja (SKBBK), now branded **LINDUNG 24 Jam** | SKBBK | PERKESO FAQ "[Skim LINDUNG 24 Jam](https://perkeso.gov.my/images/lindung/lindung-24-jam/050626-FAQSkimLINDUNG24Jam.pdf)" (June 2026); PERKESO release one month after launch ([030726](https://perkeso.gov.my/images/kenyataan_media/2026/030726%20-%20PR%20SEBULAN%20PELAKSANAAN%20LINDUNG%2024%20JAM%20Final.pdf)) | High for the brand; medium for the long name |
| Employment Insurance System (EIS) | Sistem Insurans Pekerjaan | SIP | PERKESO's Malay Act 800 text ([Akta 800 BM](https://www.perkeso.gov.my/images/akta/ACT%20800/Akta%20800%20(BM)-AKTA%20SISTEM%20INSURANS%20PEKERJAAN%20(SEBAGAIMANA%201%20SEPTEMBER%202022).pdf)), the SIP regulations P.U.(A) 452/2017, and the [EIS centre Malay pages](https://eiscentre.perkeso.gov.my/ms/majikan/) | High |
| EIS's Act 800 | Akta Sistem Insurans Pekerjaan 2017 (Akta 800) | | Same Malay Act text (as at 1 Sep 2022). `eis.md` records that the English title changed on 1 Oct 2026 to *Employment Insurance System and Employment Services Act 2017*; the new **Malay** title wasn't found | **Check** the post-Oct-2026 Malay title |
| PERKESO's 2025 brands | LINDUNG PEKERJA (Act 4), LINDUNG KERJAYA (Act 800, i.e. EIS/SIP), LINDUNG KENDIRI (self-employed, Act 789), LINDUNG KASIH (housewives, Act 838) | | RTM, "[PERKESO lancar penjenamaan 'LINDUNG'](https://berita.rtm.gov.my/?p=175364)" (22 Aug 2025), citing PERKESO's release. PERKESO's Caruman page now calls the EIS rate "SIP (LINDUNG KERJAYA)" | High that the brands exist; LINDUNG isn't an acronym |
| Monthly Tax Deduction (PCB / MTD) | Potongan Cukai Bulanan | PCB | HASiL PCB briefing slides ([T2024 slaid taklimat pengurusan PCB](https://www.hasil.gov.my/wp-content/uploads/T2024_slaid-taklimat-pengurusan-pcb.pdf)); `pcb.md` ("PCB = MTD"); government portal "[Potongan Cukai Bulanan (PCB)](https://www.malaysia.gov.my/en/topics/potongan-cukai-bulanan-pcb)" | High |
| Inland Revenue Board (LHDN) | Lembaga Hasil Dalam Negeri Malaysia | LHDN (also LHDNM); the board's own documents now often say **HASiL** | HASiL's own documents: "LEMBAGA HASIL DALAM NEGERI MALAYSIA" on its PDFs ([Borang BE 2025](https://www.hasil.gov.my/wp-content/uploads/borang-be2025-untuk-tujuan-spc.pdf)); its PCB slides say "diremitkan ke HASiL". PPZ and news still say LHDN | High for the name; the LHDN/HASiL choice is open |
| Zakat body (Wilayah Persekutuan) | Pusat Pungutan Zakat-Majlis Agama Islam Wilayah Persekutuan | PPZ-MAIWP | `zakat.md` and `data/zakat-wp.json` (authority field, from PPZ's site, Nov 2026); news quoting PPZ ([Sinar Harian](https://www.sinarharian.com.my/article/268729/edisi/selangor-kl/ppz-maiwp-sasar-kutipan-zakat-rm45-juta-menerusi-skim-pzb)) | High |
| Other state zakat bodies | e.g. Lembaga Zakat Selangor (LZS) | | Not researched (outside v1's WP scope); `lzs.gov.my` refused | **Unverified** |
| Bank Negara Malaysia (BNM) | Bank Negara Malaysia (same in Malay) | BNM | Malay news quoting BNM (Bernama, Berita Harian). The Malay title of the Financial Stability Review and the Malay for "debt service ratio" were **not** found; candidates seen only as search terms: *Laporan Kestabilan Kewangan*, *nisbah khidmat hutang* | Name high; report title and DSR term **unverified** (bnm.gov.my refused) |
| Department of Statistics (DOSM) | Jabatan Perangkaan Malaysia | DOSM (its Malay pages use the English acronym: "dijalankan oleh DOSM") | OpenDOSM Malay catalogue ([wages_sector, ms-MY](https://open.dosm.gov.my/ms-MY/data-catalogue/wages_sector)); 2022 Salaries & Wages report PDF | High |
| DOSM wage survey | Survei Gaji & Upah (SGU); *penengah* (median), *purata* (mean), "gaji & upah bulanan" | | Same OpenDOSM Malay pages: "Penengah gaji & upah bulanan; separuh daripada pekerja memperoleh kurang daripada jumlah ini" | High |

## 2. Terms used in the breakdown

| English (`CONTEXT.md`) | Candidates | Who uses each | Notes for the grilling |
|---|---|---|---|
| **Gross salary** | *gaji kasar*; *upah* (law); *gaji* alone; *gaji & upah* (DOSM) | *gaji kasar*: payslip explainers and career sites ([MauKerja](https://www.maukerja.my/career-advice/blog/ms/34017/cara-baca-slip-gaji), [RinggitPlus](https://ringgitplus.com/ms/blog/sudut-pakar/apa-itu-pcb-dan-mengapa-cukai-pendapatan-dipotong-dari-gaji-bulanan-anda.html)). *upah*: the Acts (KWSP Third Schedule "upah", PERKESO). HASiL says *saraan* (remuneration) and *pendapatan penggajian* (employment income) | No publisher page found that defines *gaji kasar*. Petawang's gross salary excludes allowances, overtime and bonus; *gaji kasar* in common use often includes them (Finco's payslip guide), so a definition would be needed either way |
| **Take-home** | *gaji bersih*; *gaji bawa pulang* | *gaji bersih*: common Malaysian usage, defined as "Gaji Kasar − Jumlah Potongan" (MauKerja, ecentral.my); Indonesia's KBBI has *gaji bersih* as pay after deductions (vs *gaji kotor*). *gaji bawa pulang*: a calque; no official use found | **Does "gaji bersih" mean net pay?** In common use, yes: gross minus *all* deductions on the payslip. Petawang's take-home is gross minus only EPF, SOCSO, EIS and PCB (zakat and other deductions not taken off), and `CONTEXT.md` avoids "net pay". So *gaji bersih* carries the meaning `CONTEXT.md` avoids. No KWSP, PERKESO or LHDN page found using either term. The SEO draft (`seo-strategy.md`) already uses "Kalkulator gaji bersih" for `/ms` because that's what people search |
| **Employer contribution** | *caruman majikan*; *bahagian majikan* (employer's share); *caruman pekerja* / *bahagian pekerja* for the employee | Government portal and MIDA's Malay pages; KWSP's Third Schedule columns ("bahagian majikan", "bahagian pekerja"); PERKESO ("0.2% bahagian majikan") | *caruman* is the publishers' word for contribution throughout |
| **Employer's total cost** | (no official term found); candidates *kos majikan*, *jumlah kos majikan* | Only search-keyword use (`seo-strategy.md` lists "kos majikan gaji") | **Open** |
| **Relief** (tax) | *pelepasan cukai* | HASiL: page path `/individu/pelepasan-cukai/`; its 2026 leaflet "[Panduan ringkas pelepasan cukai individu pemastautin](https://www.hasil.gov.my/wp-content/uploads/202602_dewan-siswa-bil-022026-panduan-ringkas-pelepasan-cukai-individu-pemastautin.pdf)"; Budget 2027 speech "Pelepasan cukai individu" (`reports/Malaysia Budget 2027 tax changes.md`) | Note the false friend: PERKESO's *Notis Pelepasan Liabiliti* uses *pelepasan* for "release from liability" (`socso.md`) |
| **Rebate** | *rebat* (*rebat cukai*) | PPZ (zakat gives "100 peratus rebat cukai") and HASiL | |
| **Dependants** | *saudara tanggungan* (dependent relatives); *anak* (child); *tanggungan* (dependants) | HASiL relief item 1: "Individu dan saudara tanggungan" (RM9,000); the child relief says *anak* ("anak belum berkahwin…"); PPZ: "di bawah tanggungan" (`zakat.md`) | Petawang's Details say "children under 18", so *anak* may cover it; *saudara tanggungan* is a fixed legal phrase in relief 1, not a word for children |
| **Financial year** | *tahun taksiran* (year of assessment); *tahun kewangan*; *tahun* alone | *tahun taksiran*: HASiL everywhere ("Tahun Taksiran 2025", "mulai tahun taksiran 2014"). *tahun kewangan*: general Malay for an accounting/fiscal year; not seen on a publisher page this session | `CONTEXT.md` avoids "tax year, assessment year" because the option is the calendar year whose rules apply to all four schemes. *tahun taksiran* would reintroduce that; *tahun kewangan* is the direct translation but often means an organisation's fiscal year. **Open** |
| Zakat on income | *zakat pendapatan*; *potongan gaji* (salary deduction); *Skim Potongan Zakat Bulanan* (PZB); *perbelanjaan asasi yang dibenarkan* (PPZ's allowed basic expenses); *nisab*, *haul* | PPZ-MAIWP via Sinar Harian ([PZB](https://www.sinarharian.com.my/article/268729/edisi/selangor-kl/ppz-maiwp-sasar-kutipan-zakat-rm45-juta-menerusi-skim-pzb), [bulanan](https://www.sinarharian.com.my/article/268762/edisi/selangor-kl/ppz-maiwp-galak-bayar-zakat-pendapatan-secara-bulanan)); `zakat.md` quotes PPZ's own page for *perbelanjaan asasi yang dibenarkan* | *nisab* and *haul* not seen in an extract this session (they're standard fiqh terms) |
| Wage ceiling | *had gaji* / *siling gaji caruman* (candidates) | PERKESO notice on the RM6,000 ceiling from 1 Oct 2024 (search extract paraphrased; exact wording not seen) | **Check** |

## 3. What `Intl` gives for Malay

### Tested

| Engine | Version | How |
|---|---|---|
| Node.js | v22.23.5, ICU 78.3, CLDR 48.0, tz 2026e | `node -e`, script below |
| Chromium (Playwright) | HeadlessChrome 158.0.8127.88 | `chromium.launch()`, same script in `page.evaluate` |

**Chromium 158 gave exactly the same output as Node for every row**, for `ms-MY` and `ms`. `ms-MY` and `ms` were also identical to each other in both: CLDR has no separate `ms-MY` locale (its Malay locales are `ms`, `ms-BN`, `ms-ID`, `ms-SG`), and `ms` is the Malaysian default, so `ms-MY` falls back to `ms`.

Input: 5 January 2026 09:30 UTC; amounts 4305.35 and 1234567.891.

| Call | `ms-MY` / `ms` | `en-MY` (what the app uses now) |
|---|---|---|
| `DateTimeFormat()` default | 5/1/2026 | 05/01/2026 |
| `dateStyle: 'full'` | Isnin, 5 Januari 2026 | Monday, 5 January 2026 |
| `dateStyle: 'long'` | 5 Januari 2026 | 5 January 2026 |
| `dateStyle: 'medium'` | 5 Jan 2026 | 5 Jan 2026 |
| `dateStyle: 'short'` | 5/01/26 | 05/01/2026 |
| `timeStyle: 'short'` | 9:30 PG (21:30 → 9:30 PTG) | 9:30 am |
| `{month:'long', year:'numeric'}` | Januari 2026 | January 2026 |
| Months, long | Januari, Februari, Mac, April, Mei, Jun, Julai, Ogos, September, Oktober, November, Disember | |
| Months, short | Jan, Feb, Mac, Apr, Mei, Jun, Jul, **Ogo**, Sep, Okt, Nov, Dis | (Sept for September) |
| Weekdays | Ahad, Isnin, Selasa, Rabu, Khamis, Jumaat, Sabtu | |
| Number | 1,234,567.891 | same |
| Two decimals | 4,305.35 | same |
| `style:'percent'` 0.11 / 0.125 (1 dp) | 11% / 12.5% | same |
| `style:'currency', currency:'MYR'` | RM 4,305.35 (U+00A0 no-break space after RM) | same, byte for byte |
| Negative | -RM 11.90 | same |
| `currencySign:'accounting'` | (RM 11.90) | same |
| `currencyDisplay:'code'` | MYR 4,305.35 | same |
| `currencyDisplay:'name'` | 4,305.35 Ringgit Malaysia | 4,305.35 Malaysian ringgits |
| `notation:'compact'` 310000 | 310K | 310K |
| compact long 1,500,000 | 1.5 juta | 1.5 million |
| `PluralRules` 0, 1, 2 | other, other, other | other, one, other |
| `RelativeTimeFormat` −1 month, `numeric:'auto'` | bulan lalu | last month |
| `ListFormat` conjunction | KWSP, PERKESO, SIP dan PCB | … and PCB |
| `DisplayNames` currency MYR / language `ms` | Ringgit Malaysia / Melayu | Malaysian Ringgit / Malay |

What this means for Petawang (facts, not decisions):
- **Money and numbers come out identical** in `ms-MY` and `en-MY`: `formatRinggit` (`src/design-system/lib/money.ts`, hard-coded `en-MY`) would print the same string under either locale. The space after RM is not in the pattern (`¤#,##0.00`); it comes from CLDR's `currencySpacing` rule, which inserts U+00A0 between a letter symbol and a digit (CLDR 49 `ms` numbers.json also has an explicit `standard-alphaNextToNumber: "¤ #,##0.00"`).
- **Dates and months differ**, and the app currently formats dates with `en-GB` (`src/salary/wording.ts`, `src/education/wording.ts`, `src/about/wording.ts`) and `SourceNote.tsx` takes a `locale`. A Malay version needs those to take `ms`.
- **Malay has no plural categories** in CLDR (everything is `other`), so Malay strings need no plural variants.
- **Compact short form keeps English letters** ("310K"; CLDR 49 `ms` uses K, J (juta), B (bilion), T (trilion)); the long form gives "juta".
- The short month **"Ogo"** (August) is CLDR's; common Malaysian usage abbreviates Ogos as "Ogos" or "Ogo" inconsistently (see section 4).

### Safari, Firefox and workerd (not run; from source and data)

Every engine below formats with ICU and CLDR data, so the output should match the table above as long as its CLDR is recent (the `ms` data checked here has been stable: CLDR 49 `ms` months, date patterns, `PG`/`PTG`, `RM` symbol and NBSP currency spacing all match what Node's CLDR 48 printed).

| Engine | Evidence | Expected `ms` output |
|---|---|---|
| **Firefox** | SpiderMonkey bundles ICU4C in the Firefox source: `intl/icu/source/common/unicode/uvernum.h` on `mozilla-firefox/firefox` main defines `U_ICU_VERSION "78.3"` (milestone 164.0a1, read 7 Dec 2026), the same ICU as the Node tested | Same as the table |
| **workerd** (Cloudflare Workers) | workerd builds V8 with **Chromium's fork of ICU** (`build/deps/v8.MODULE.bazel` in `cloudflare/workerd`: "icu (Chromium fork)"). The repo uses wrangler 4.170.0 and `compatibility_date` 2026-12-01 | Same as Chromium. Not run here: installing workerd locally was refused by the session's permission policy |
| **Safari** (JavaScriptCore) | JavaScriptCore uses the operating system's ICU on Apple platforms (Apple ships its own ICU build and CLDR with each macOS/iOS release), so output follows the OS version rather than the Safari version. webkit.org was refused, so no page was read this session | Expected same for current OS versions; older iOS/macOS may carry older CLDR. **Check on a device** if exact strings matter (e.g. snapshot tests) |

Script used (abridged; run in Node and inside `page.evaluate` in Chromium):

```js
const d = new Date(Date.UTC(2026, 0, 5, 9, 30));
for (const loc of ['ms-MY', 'ms', 'en-MY']) {
  new Intl.DateTimeFormat(loc, { dateStyle: 'full', timeZone: 'UTC' }).format(d);
  new Intl.NumberFormat(loc, { style: 'currency', currency: 'MYR' }).format(4305.35);
  // …and the other rows of the table
}
```

## 4. DBP guidance versus common usage (open)

No DBP source could be read (`prpm.dbp.gov.my` refused; searches returned no DBP ruling). These are the points where usage visibly varies and a DBP ruling (PRPM *Khidmat Nasihat*, *Pedoman Umum Ejaan Bahasa Melayu*, *Tatabahasa Dewan*) should be checked by hand:

| Point | What's seen | Source |
|---|---|---|
| Space after RM | CLDR/`Intl`: "RM 4,305.35" (NBSP). Publisher text seen this session writes no space: HASiL's relief history "daripada RM8,000 kepada RM9,000" (quoted in `research_notes/Malaysia Budget 2027 tax changes/announced_measures.md`); the Budget 2027 speech spells it out ("12,000 ringgit"). A BNM museum curator (NST, 2023) said "RM10" or "sepuluh ringgit" are both fine in writing | [NST](https://www.nst.com.my/amp/news/nation/2023/04/895090/how-do-you-say-rm10-nsttv); `Intl` test above. The English app already uses the NBSP form |
| Decimal and grouping marks | Malaysian Malay text uses the decimal point and comma grouping (PPZ "2.5 peratus"; DOSM and HASiL figures); CLDR agrees. Indonesian (comma decimal) differs, which matters if `ms-ID` were ever picked up | CLDR 49 `ms` symbols (`decimal "."`, `group ","`) |
| *peratus* vs % | Publishers write both: "2.5 peratus" in PPZ quotes, "0.2%" on PERKESO's page; `Intl` gives "%" | Sinar Harian (PPZ), PERKESO Caruman page |
| August abbreviation | CLDR "Ogo"; "Ogos" is often left unabbreviated | CLDR 49 `ms` ca-gregorian |
| am/pm | CLDR "PG"/"PTG"; everyday writing uses "pagi"/"petang" or the 24-hour clock | CLDR 49 `ms` dayPeriods |
| *survei* vs *tinjauan* | DOSM uses *survei* ("Survei Gaji & Upah") | OpenDOSM |
| *gaji bersih* | Common and widely searched; no DBP definition found (the only dictionary hit was Indonesia's KBBI) | Section 2 |
| *insurans*, *caruman*, *pelepasan*, *tanggungan* | Spelled this way by the publishers themselves; no conflicting spelling seen | Section 1 and 2 |

## 5. Open questions for the grilling

1. Take-home: *gaji bersih* (what people say and search; means "net pay", which `CONTEXT.md` avoids) or another phrase with a definition?
2. Gross salary: *gaji kasar* (common, but often includes allowances) or *gaji* / *gaji bulanan* with a definition?
3. Financial year: *tahun kewangan*, *tahun*, or HASiL's *tahun taksiran* (which `CONTEXT.md` avoids in English)?
4. LHDN or HASiL as the short name in Malay copy?
5. PERKESO's LINDUNG brands: mention (e.g. "SIP (LINDUNG KERJAYA)") or keep the Act names only?
6. Money format in Malay pages: keep `Intl`'s "RM 4,305.35" or follow publisher practice "RM4,305.35"? (The English app already uses the NBSP form.)
7. Employer's total cost: no official Malay term found.
8. Items to confirm on the publisher pages by hand: EPF *Simpanan Asas*; BNM's Malay FSR title and DSR term; the Malay title of Act 800 after 1 Oct 2026; PERKESO's wording for the wage ceiling.

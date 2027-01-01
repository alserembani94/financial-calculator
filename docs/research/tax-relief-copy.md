# Tax relief: every string in English and Malay (draft for review)

Ticket: "Tax relief: English and Malay copy" (#298), map #287. Drafted 2026-12-12. It covers the Tax relief page (`/tax-relief`), the Tools menu, the link lines on Salary, Commitments and the PCB guide, and the "How tax relief works" guide (`/reliefs`), as #303 added.

What strings exist comes from the map's decisions: layout #288, name and place #289, year #290, Commitments lines #291, first-home loan #292, the relief list and donations #293, SOCSO and EIS #294, no salary and link details #295, the calculation #297, the LHDN check #296 ([tax-relief-lhdn-check.md](tax-relief-lhdn-check.md)) and links and the guide #303. Caps and sub-limits come from [data/tax-ya2025.json](data/tax-ya2025.json) and [data/tax-ya2026.json](data/tax-ya2026.json): the build reads every figure from there, never from this file.

The Malay is written from the meaning, not line by line (brand.md, Malay voice). It uses the glossary's terms (`CONTEXT.md`, "Tax relief": *pelepasan cukai*, *rebat*, *derma*, *anggaran bayaran balik*) and LHDN's own (*pendapatan bercukai*, *derma/hadiah yang diluluskan*, *Borang TP1*). It never says "exemption" or *pengecualian*, and it reuses the site's verbs ("Tambah", "Buang", "Simpan", "Batal", "Sila …"). "File your return" is *mengisi borang cukai*, as Salary's zakat note says, and *borang nyata cukai pendapatan* where the guide first names it (as the PCB guide does).

`{x}` marks a value filled in by the app. Money shows as "RM 1,154.83", with a no-break space; the round caps below ("RM10,000") come from the year file and are shown in the app's format. Every relief's cap is a fact, shown beside it; nothing on the page says how much more to spend or claim (ADR-0001).

**Draft** marks a line I'm unsure of, beyond the whole file being a draft. Atif's answers to the owner questions are at the end.

---

## 1. Header, menus and footer

| id | English | Malay |
|---|---|---|
| nav.tools | Tools | Alatan |
| tools.commitments.name | Commitments | Komitmen |
| tools.commitments.line | Loans and other monthly payments against your take-home | Pinjaman dan bayaran bulanan lain berbanding gaji bersih |
| tools.taxRelief.name | Tax relief | Pelepasan cukai |
| tools.taxRelief.line (#289) | Your tax reliefs against each limit, and a possible refund | Pelepasan cukai anda berbanding setiap had, dan anggaran bayaran balik |
| drawer.tools (group heading) | Tools | Alatan |
| more.guide.reliefs  | How tax relief works | Memahami pelepasan cukai |
| drawer.line.reliefs | Relief, rebate and donation, and when each is claimed | Pelepasan, rebat dan derma, dan bila setiap satu dituntut |
| footer.deductions (draft) | Deductions: EPF, SOCSO, EIS, PCB and tax relief. | Potongan: KWSP, PERKESO, SIP, PCB dan pelepasan cukai. |

The header row becomes Salary, Tools, Your map, More (#289). The Tools panel and the phone menu's Tools group use the two cards above; the existing "(this page)" and "this section" words mark the current one. The guide sits in "Guides: Deductions" right after PCB. The footer's last item names the guide by its subject, linking `/reliefs` (draft).

## 2. Tax relief page: top

| id | English | Malay |
|---|---|---|
| page.title (h1) | Tax relief | Pelepasan cukai |
| page.intro | Your tax reliefs for the year against each limit, and what could come back when you file. | Pelepasan cukai anda bagi setahun berbanding setiap had, dan anggaran jumlah yang mungkin dipulangkan semasa anda mengisi borang cukai. |
| page.onlyWorking (Atif's rule, #303) | Petawang only does the working-out. It isn't e-Filing and doesn't keep your receipts or records for LHDN, and nothing here is sent to LHDN. You file your return yourself on MyTax, and keep your own receipts. | Petawang hanya membuat kiraan. Ia bukan e-Filing dan tidak menyimpan resit atau rekod anda untuk LHDN, dan tiada apa-apa di sini dihantar kepada LHDN. Anda mengisi borang cukai sendiri di MyTax, dan menyimpan resit anda sendiri. |
| page.privacy (brand.md) | What you enter stays on this device. Petawang doesn't send it anywhere. | Apa yang anda masukkan kekal pada peranti ini. Petawang tidak menghantarnya ke mana-mana. |
| page.toGuide (as built in #334, PM334-4: a link to `/reliefs` under `page.privacy`) | How tax relief works | Memahami pelepasan cukai |
| year.label (Salary's) | Financial year | Tahun |
| year.button (Salary's) | {year} rules | Peraturan tahun {year} |
| year.filingSeason (1 Jan to 30 Apr only, #290) | Most people file their {year} return by 30 April. | Kebanyakan orang mengisi borang cukai bagi tahun {year} sebelum 30 April. |
| year.resident (draft) | Worked out for a tax resident of Malaysia. | Dikira bagi pemastautin cukai Malaysia. |

`{year}` in `year.filingSeason` is the year shown (the previous calendar year in the filing season), so the line never names a year whose rules aren't law.

## 3. The result card

| id | English | Malay |
|---|---|---|
| result.title | Possible refund when you file | Anggaran bayaran balik semasa mengisi borang cukai |
| result.figure | About {refund} | Lebih kurang {refund} |
| result.pcbYear | PCB for the year | PCB setahun |
| result.pcbYear.note (draft, CR443-2: the year is the 12 deductions, not the month × 12) | From Salary: {pcb} a month; the year adds up the 12 deductions as LHDN's method works them out, each rounded up to 5 sen | Daripada Gaji: {pcb} sebulan; jumlah setahun ialah 12 potongan bulanan mengikut kaedah LHDN, setiap satu dibundarkan ke atas kepada 5 sen |
| result.pcbYear.note.link (draft, PM332-4: while a prefilled link's salary shows) | From the link's salary: {pcb} a month; the year adds up the 12 deductions as LHDN's method works them out, each rounded up to 5 sen | Daripada gaji dalam pautan: {pcb} sebulan; jumlah setahun ialah 12 potongan bulanan mengikut kaedah LHDN, setiap satu dibundarkan ke atas kepada 5 sen |
| result.pcbYear.note.tp1 (draft, #329: TP1 Yes) | {pcb} a month with the reliefs on your Form TP1; the year adds up the 12 deductions as LHDN's method works them out, each rounded up to 5 sen | {pcb} sebulan dengan pelepasan dalam Borang TP1 anda; jumlah setahun ialah 12 potongan bulanan mengikut kaedah LHDN, setiap satu dibundarkan ke atas kepada 5 sen |
| result.pcbYear.note.zakat (draft, #329: zakat taken through payroll) | {pcb} a month, less {zakat} of zakat your employer takes; the year adds up the 12 deductions as LHDN's method works them out, each rounded up to 5 sen | {pcb} sebulan, tolak zakat {zakat} yang dipotong oleh majikan; jumlah setahun ialah 12 potongan bulanan mengikut kaedah LHDN, setiap satu dibundarkan ke atas kepada 5 sen |
| result.pcbYear.note.both (draft, #329) | {pcb} a month with the reliefs on your Form TP1, less {zakat} of zakat your employer takes; the year adds up the 12 deductions as LHDN's method works them out, each rounded up to 5 sen | {pcb} sebulan dengan pelepasan dalam Borang TP1 anda, tolak zakat {zakat} yang dipotong oleh majikan; jumlah setahun ialah 12 potongan bulanan mengikut kaedah LHDN, setiap satu dibundarkan ke atas kepada 5 sen |
| result.pcbYear.note.withoutTp1 (draft, CR329-3: TP1 not Yes, and PCB worked out with a relief it counts without TP1, a disabled person's, so not Salary's figure; with payroll zakat, "less {zakat} of zakat your employer takes" before the year's clause as above) | {pcb} a month with the reliefs PCB counts without Form TP1; the year adds up the 12 deductions as LHDN's method works them out, each rounded up to 5 sen | {pcb} sebulan dengan pelepasan yang dikira dalam PCB tanpa Borang TP1; jumlah setahun ialah 12 potongan bulanan mengikut kaedah LHDN, setiap satu dibundarkan ke atas kepada 5 sen |
| result.taxAfter | Tax after reliefs | Cukai selepas pelepasan |
| result.taxAfter.note (draft, PM329-1: while zakat counts nothing) | After your reliefs, donations and rebates | Selepas pelepasan, derma dan rebat anda |
| result.taxAfter.note.zakat (draft, PM329-1: once it's answered how zakat is paid) | After your reliefs, donations and rebates, including zakat | Selepas pelepasan, derma dan rebat anda, termasuk zakat |
| result.estimate | This is an estimate. LHDN decides what counts when it assesses your return. | Ini anggaran. LHDN yang menentukan apa yang diterima semasa menilai borang cukai anda. |
| result.payslipGap | Your payslip's PCB uses LHDN's month-by-month method and rounding, so the year's real PCB can differ a little. | PCB dalam slip gaji anda dikira bulan demi bulan dengan kaedah dan pembundaran LHDN, jadi PCB sebenar bagi setahun mungkin berbeza sedikit. |
| result.none | No refund from what's entered here. | Tiada bayaran balik daripada apa yang dimasukkan di sini. |
| result.tp1Yes | Your reliefs are already in your monthly PCB through Form TP1, so a refund here comes only from donations and from zakat paid outside payroll. | Pelepasan anda sudah diambil kira dalam PCB bulanan melalui Borang TP1, jadi bayaran balik di sini hanya datang daripada derma dan zakat yang dibayar di luar potongan gaji. |
| result.tp1Yes.alimonyRebate (draft, CR328-3: in place of result.tp1Yes once alimony earns the spouse rebate, which PCB leaves out) | Your reliefs are already in your monthly PCB through Form TP1, so a refund here comes only from donations, from zakat paid outside payroll, and from the spouse rebate that alimony earns. | Pelepasan anda sudah diambil kira dalam PCB bulanan melalui Borang TP1, jadi bayaran balik di sini hanya datang daripada derma, zakat yang dibayar di luar potongan gaji, dan rebat pasangan yang diperoleh melalui alimoni. |
| result.disabledInPcb (draft, #328: under PCB for the year whenever a disabled person's relief counts, TP1 Yes or not, as it has no TP1 item, CR328-2; Malay reworded, PM328) | PCB here counts the disabled person's relief, as payroll does once your employer knows. If your employer doesn't, your payslip's PCB is higher, and more could come back when you file. | PCB di sini mengambil kira pelepasan orang kurang upaya, seperti dalam potongan gaji setelah majikan anda dimaklumkan. Jika majikan tidak dimaklumkan, PCB dalam slip gaji anda lebih tinggi, dan lebih banyak mungkin dikembalikan semasa anda mengisi borang cukai. |
| result.alimonyRebate (draft, CR328-3: under tax after reliefs once alimony earns the spouse rebate, s.6A(2)(c), outside a spouse at home) | Tax after reliefs includes the {rebate} spouse rebate, which alimony earns when chargeable income is {threshold} or less. PCB doesn't count it, so it can come back when you file. | Cukai selepas pelepasan termasuk rebat pasangan {rebate}, yang diperoleh melalui alimoni apabila pendapatan bercukai {threshold} atau kurang. PCB tidak mengambil kira rebat ini, jadi ia boleh dikembalikan semasa anda mengisi borang cukai. |
| result.mayOwe | You could still owe tax when you file, for reasons Petawang doesn't know about, such as a bonus, allowances, rent you receive, or PCB taken too low. | Cukai tambahan masih boleh dikenakan semasa anda mengisi borang cukai, atas sebab yang Petawang tidak tahu, seperti bonus, elaun, sewa yang diterima, atau PCB yang dipotong terlalu rendah. |
| result.takeHome (draft) | Salary's take-home doesn't change: it matches your payslip. | Gaji bersih di halaman Gaji tidak berubah: ia sama dengan slip gaji anda. |
| result.noSalary.title (#295) | Add your salary to see the tax | Masukkan gaji untuk melihat cukainya |
| result.noSalary.line | Your reliefs and their limits are listed below. The tax and a possible refund need your salary. | Pelepasan anda dan hadnya disenaraikan di bawah. Cukai dan anggaran bayaran balik memerlukan gaji anda. |
| result.noSalary.button (Commitments') | Add your salary | Masukkan gaji |
| result.rules (draft, as Commitments' rules line) | Uses {year} rules, from your saved salary. | Menggunakan peraturan tahun {year}, daripada gaji yang anda simpan. |
| result.rulesFromLink (draft, as copy §13; PM332-1: in place of result.rules while a prefilled link's salary shows) | Uses {year} rules, from the salary in the link. | Menggunakan peraturan tahun {year}, daripada gaji dalam pautan. |

The refund is floored at 0 and never says "pay more" (#297). `result.none` shows when it's 0 with TP1 No or Not sure; `result.tp1Yes` shows under the figure whenever TP1 is Yes, whatever the figure. `result.mayOwe` and `result.estimate` always show with a figure. The button goes to `/salary#edit`.

## 4. The TP1 question

One question for the page (#297). As built (#329, QA329-3), the question is its card's heading (h3), which names the choices.

| id | English | Malay |
|---|---|---|
| tp1.question | Did you give your employer Form TP1 for these? | Adakah anda menyerahkan Borang TP1 kepada majikan untuk pelepasan ini? |
| tp1.options | Yes · No · Not sure | Ya · Tidak · Tidak pasti |
| tp1.what | Form TP1 is the form you give your employer so that monthly PCB counts reliefs such as insurance, medical costs or childcare. | Borang TP1 ialah borang yang diserahkan kepada majikan supaya PCB bulanan mengambil kira pelepasan seperti insurans, kos perubatan atau asuhan anak. |
| tp1.notSure (draft) | Worked out as No. Your employer's payroll team can tell you. | Dikira sebagai Tidak. Bahagian gaji majikan anda boleh memberitahunya. |
| tp1.donations | Donations can't go on Form TP1, so they only count when you file. | Derma tidak boleh dimasukkan dalam Borang TP1, jadi ia hanya dikira semasa anda mengisi borang cukai. |

"Tidak pasti" stays a whole option string, as `MALAY_ALLOWED_PHRASES` allows it.

### 4.1 How zakat is paid (#329)

Asked only when there's zakat (Salary's zakat option, or a Commitments zakat line, counted once), in its own card after the TP1 question. The question is the card's heading (h3, QA329-3), then `counted.zakat` (or `zakat.amountUnanswered` while unanswered, PM329-2), then the choices with `counted.zakat.note` as their description (#326 QA, PM326-1). Unanswered, zakat counts nothing to the refund, so it's never overstated. Taken off PCB by the employer, through payroll or declared on Form TP1 (D1(a), CR329-1), PCB for the year is already lower by it (each month's PCB less that month's zakat, never below 0), and the tax after reliefs is lower by the year's zakat, so it adds nothing; paid by the person and not declared to the employer, the tax after reliefs is lower by the year's zakat, never below 0. The year's zakat is one figure both ways (QA329-2): what Commitments counts a month, in each month of the year a line hasn't ended in (a yearly RM1,000 is RM83.33 a month, RM999.96).

| id | English | Malay |
|---|---|---|
| zakat.question (draft) | How is your zakat paid? | Bagaimana zakat anda dibayar? |
| zakat.payroll (draft, CR329-1: covers zakat declared on Form TP1) | My employer takes it off my PCB (through payroll or Form TP1) | Majikan menolaknya daripada PCB saya (melalui potongan gaji atau Borang TP1) |
| zakat.self (draft: zakat not declared to the employer) | I pay it myself | Saya bayar sendiri |
| zakat.amountUnanswered (draft, PM329-2: the card's first line while unanswered, in place of `counted.zakat` and the old `zakat.unanswered` line) | Zakat: {zakat}, not counted until you choose how it's paid | Zakat: {zakat}, tidak dikira sehingga anda memilih cara ia dibayar |
| zakat.payrollNote (draft) | Your employer takes it with PCB, so your PCB is already lower by it, and it doesn't add to a refund. | Majikan anda memotongnya bersama PCB, jadi PCB anda sudah berkurang sebanyak itu, dan ia tidak menambah bayaran balik. |
| zakat.selfNote (draft) | It comes off the tax itself when you file, up to your tax for the year. | Ia ditolak terus daripada cukai semasa anda mengisi borang cukai, tetapi tidak melebihi cukai anda bagi tahun itu. |

## 5. Already counted from Salary

Folded into one line (#288). Every row is hidden without a salary (#295), never shown as RM 0.00.

| id | English | Malay |
|---|---|---|
| counted.line | {total} already counted from Salary | {total} sudah dikira daripada Gaji |
| counted.open | See what's included | Lihat apa yang termasuk |
| counted.self | Yourself | Diri sendiri |
| counted.spouse | Your spouse, who has no income | Pasangan yang tiada pendapatan |
| counted.children | {n} children under 18, {perChild} each | {n} anak bawah 18 tahun, {perChild} setiap seorang |
| counted.epf | EPF: {used} of {cap} | KWSP: {used} daripada {cap} |
| counted.socsoEis (#294) | SOCSO and EIS: {used} of {cap} | PERKESO dan SIP: {used} daripada {cap} |
| counted.socsoEis.note | Your SOCSO and EIS for the year, without LINDUNG 24 Jam. Most employers leave this relief out of PCB, so it's counted here unless you gave Form TP1. | Caruman PERKESO dan SIP anda bagi setahun, tanpa LINDUNG 24 Jam. Kebanyakan majikan tidak memasukkan pelepasan ini dalam PCB, jadi ia dikira di sini kecuali anda menyerahkan Borang TP1. |
| counted.zakat (#329: heads the zakat card, §4.1, not a row of the folded list) | Zakat, as a rebate: {zakat} | Zakat, sebagai rebat: {zakat} |
| counted.zakat.note | Zakat comes off the tax itself, once: from Salary or from Commitments, not both. | Zakat ditolak terus daripada cukai, sekali sahaja: daripada Gaji atau Komitmen, bukan kedua-duanya. |
| counted.inPcb (draft) | Yourself, your spouse, your children and EPF are already in Salary's PCB. | Diri sendiri, pasangan, anak dan KWSP sudah diambil kira dalam PCB di halaman Gaji. |
| counted.edit | Change these on Salary | Ubah di halaman Gaji |

## 6. From Commitments

Asked on this page only; unanswered lines count nothing (#291).

Superseded in part by #529: the lines are a table, with columns Line / Baris, In {year} / Pada tahun {year} and Counts as / Dikira sebagai, so a line's figure no longer says its year. A house loan says "No interest figure" / "Tiada angka faedah" until its interest is known, and "Doesn't count" / "Tidak dikira" where it has no relief (drafts). The live strings are in `src/tax/wording.ts` and its Malay twin.

### 6.1 The group

| id | English | Malay |
|---|---|---|
| commitments.heading | From Commitments | Daripada Komitmen |
| commitments.toCheck | {n} lines to check | {n} baris untuk disemak |
| commitments.toCheck(one) | 1 line to check | 1 baris untuk disemak |
| commitments.checked | Checked | Sudah disemak |
| commitments.unanswered | Not counted until you choose. | Tidak dikira sehingga anda memilih. |
| commitments.countsAs (select label; read "{line}: Counts as", the line's name unseen before it, QA330-4) | Counts as | Dikira sebagai |
| commitments.yearFigure (gone since #529) | {amount} in {year} | {amount} pada tahun {year} |
| commitments.yearFigure.monthly | {monthly} a month × 12 | {monthly} sebulan × 12 |
| commitments.yearFigure.yearly (draft, owner Q2) | {amount} a year | {amount} setahun |
| commitments.change | Change the figure for {year} | Tukar angka bagi tahun {year} |
| commitments.change.field | Paid in {year} | Dibayar pada tahun {year} |
| commitments.change.done | Changed here. Commitments still shows {monthly} a month. | Ditukar di sini. Komitmen masih menunjukkan {monthly} sebulan. |
| commitments.change.done.yearly (draft, owner Q2) | Changed here. Commitments still shows {amount} a year. | Ditukar di sini. Komitmen masih menunjukkan {amount} setahun. |
| commitments.change.reset | Use the Commitments figure | Guna angka Komitmen |
| commitments.today (earlier year, #290; shown whenever lines are listed, house loans included, CR331-1) | These are your commitments today. If {year} was different, change the figure for {year}. | Ini komitmen anda hari ini. Jika tahun {year} berbeza, tukar angka bagi tahun {year}. |
| commitments.noRelief | Car, personal and study loans, cards, buy now pay later, other loans, rent, road tax and property charges have no tax relief. | Pinjaman kereta, peribadi dan pendidikan, kad kredit, beli sekarang bayar kemudian, pinjaman lain, sewa, cukai jalan dan caj hartanah tidak mempunyai pelepasan cukai. |
| commitments.zakat (draft: names the zakat card's question, #329; not shown without a saved salary, when that card isn't, PM330-2) | Zakat lines are counted once, as a rebate, under "{zakat.question}". | Baris zakat dikira sekali, sebagai rebat, di bawah "{zakat.question}". |
| commitments.fromLink (draft, PM332-2: under the heading while a prefilled link's lines are asked about; the entries and the TP1 and zakat answers are saved as made, so the line names only these answers) | Answers here are kept with the link's details until you save them. | Jawapan di sini kekal bersama butiran pautan sehingga anda menyimpannya. |
| commitments.empty (#295) | Nothing saved in Commitments yet. | Belum ada apa-apa disimpan dalam Komitmen. |
| commitments.empty.link | Add your commitments | Masukkan komitmen |
| commitments.dropped (not used: an answer whose line is gone is dropped silently, owner Q4) | This line changed on Commitments, so it's back to check. | Baris ini berubah di halaman Komitmen, jadi ia perlu disemak semula. |

`commitments.zakat` names the zakat card's question ("How is your zakat paid?" / "Bagaimana zakat anda dibayar?"), where zakat is counted (#329). Without a saved salary that card isn't shown, so neither is this line.

### 6.2 "Counts as" choices, by line

| id | Line | English | Malay |
|---|---|---|---|
| answer.insurance.life | Insurance or takaful | Life insurance or family takaful | Insurans hayat atau takaful keluarga |
| answer.insurance.medical | Insurance or takaful | Medical or education insurance | Insurans perubatan atau pendidikan |
| answer.insurance.none | Insurance or takaful | Doesn't count: car, home, travel or other | Tidak dikira: kenderaan, rumah, perjalanan atau lain-lain |
| answer.insurance.rider (draft; shown once in the group with the notes, not under each insurance line, owner Q3) | Insurance or takaful | A life policy with a medical rider: the rider's premium counts as medical insurance. Your insurer's yearly statement shows the split. | Polisi hayat dengan rider perubatan: premium rider dikira sebagai insurans perubatan. Penyata tahunan syarikat insurans menunjukkan pecahannya. |
| answer.childcare.yes | Childcare or school fees | Childcare at a registered TASKA, TADIKA or care centre | Asuhan anak di TASKA, TADIKA atau pusat jagaan berdaftar |
| answer.childcare.none | Childcare or school fees | Doesn't count: school fees, a babysitter or an unregistered centre | Tidak dikira: yuran sekolah, pengasuh atau pusat yang tidak berdaftar |
| answer.family.parents | Family support | Parents' or grandparents' medical care, special needs or carer | Rawatan perubatan, keperluan khas atau penjaga untuk ibu bapa atau datuk nenek |
| answer.family.none | Family support | Doesn't count: money for living costs | Tidak dikira: wang sara hidup |
| answer.subscriptions.sports | Subscriptions | Sports: gym or training fees | Sukan: yuran gimnasium atau latihan |
| answer.subscriptions.lifestyle | Subscriptions | Books, gadgets and internet: internet in your name, books, magazines or newspapers | Buku, gajet dan internet: internet atas nama anda, buku, majalah atau akhbar |
| answer.subscriptions.none | Subscriptions | Doesn't count | Tidak dikira |
| answer.utilities.internet | Utilities and phone | Internet in your own name | Internet atas nama anda sendiri |
| answer.utilities.none | Utilities and phone | Doesn't count | Tidak dikira |
| answer.other  | Something else | (each main tile's name, from §8, then) Doesn't count | (nama setiap pelepasan utama, dari §8, kemudian) Tidak dikira |

The answer files the line's yearly figure under that relief, so it shows in "Limits used" with its source (§9).

### 6.3 House loan: first-home loan interest (#292)

| id | English | Malay |
|---|---|---|
| house.yes | First-home loan interest: my first home, which I live in and don't rent out, with the sale and purchase agreement signed on or after {from} | Faedah pinjaman rumah pertama: rumah pertama saya, yang saya diami dan tidak disewakan, dengan perjanjian jual beli ditandatangani pada atau selepas {from} |
| house.none | Doesn't count | Tidak dikira |
| house.who | For a Malaysian citizen, one home only. | Untuk warganegara Malaysia, bagi satu rumah sahaja. |
| house.price.question | Price in the sale and purchase agreement | Harga dalam perjanjian jual beli |
| house.price.low | Up to RM500,000: limit RM7,000 | Sehingga RM500,000: had RM7,000 |
| house.price.mid | RM500,001 to RM750,000: limit RM5,000 | RM500,001 hingga RM750,000: had RM5,000 |
| house.price.high | Above RM750,000: no relief | Melebihi RM750,000: tiada pelepasan |
| house.interest.field | Interest paid in {year} | Faedah yang dibayar pada tahun {year} |
| house.interest.hint | From your bank's yearly statement. Only the interest counts, not the whole instalment. | Daripada penyata tahunan bank anda. Hanya faedah yang dikira, bukan seluruh ansuran. |
| house.islamic | For Islamic home financing, the profit counts the same way. | Bagi pembiayaan perumahan Islam, keuntungan yang dibayar dikira dengan cara yang sama. |
| house.figure.estimate (draft, CR331-4, PM331-2: the row's figure when it's the estimate) | About {amount} (estimate) | Anggaran {amount} |
| house.estimate | Estimate: about {interest} of interest in {year}, from the amount owed, instalment and months left on Commitments. Your bank's yearly statement gives the real figure. | Anggaran: faedah lebih kurang {interest} pada tahun {year}, daripada baki terhutang, ansuran dan baki bulan dalam Komitmen. Penyata tahunan bank anda menunjukkan angka sebenar. |
| house.needed | To count this, enter the interest from your bank's yearly statement, or add the amount owed and months left on Commitments. | Untuk mengira pelepasan ini, masukkan faedah daripada penyata tahunan bank anda, atau tambah baki terhutang dan baki bulan dalam Komitmen. |
| house.needed.earlier (draft, CR331-1, PM331-1: a year before this one has no estimate) | To count this for {year}, enter the interest from your bank's statement for {year}. The estimate is only for {thisYear}, from your commitments today. | Untuk mengira pelepasan ini bagi tahun {year}, masukkan faedah daripada penyata bank anda bagi tahun {year}. Anggaran hanya dibuat bagi tahun {thisYear}, daripada komitmen anda hari ini. |
| house.shared | On a shared loan, the borrowers split the limit, each by their share of the interest paid. | Bagi pinjaman bersama, had dibahagi antara peminjam mengikut bahagian faedah yang dibayar oleh setiap orang. |
| house.before (draft) | A house loan whose agreement was signed before {from} has no relief. | Pinjaman rumah yang perjanjiannya ditandatangani sebelum {from} tidak mempunyai pelepasan. |
| house.link (draft) | Add the loan's details on Commitments | Tambah butiran pinjaman dalam Komitmen |

`{from}` is "1 January 2025" / "1 Januari 2025", a constant in the code checked against s.46B(1) (the year file has the date only in its free-text note, CR331-3). `house.who` (or `house.before` after "Doesn't count") is the "Counts as" field's description, read with it (CR331-5). The estimate is made for the current year only; for an earlier year only the statement's figure counts (`house.needed.earlier`). `house.islamic` and `house.shared` show only with a band that has a relief (QA331-3). The window's end date isn't shown: for 2025 and 2026 an agreement signed in the year is inside it, and the date would put "2027" in a string (the build's not-law check). The three-year limit isn't asked (#292).

## 7. Paid in the year: the list and the add sheet

| id | English | Malay |
|---|---|---|
| entries.heading | Paid in {year} | Dibayar pada tahun {year} |
| entries.empty | Nothing added yet. Add what you paid in {year} for medical bills, courses, books and gadgets, donations and more. | Belum ada apa-apa. Tambah bayaran pada tahun {year} untuk rawatan perubatan, kursus, buku dan gajet, derma dan lain-lain. |
| entries.add | Add a relief | Tambah pelepasan |
| entries.notThisYear (#293) | Not a relief in {year} | Bukan pelepasan bagi tahun {year} |
| entries.notThisYear.note | Kept, but not counted for {year}. | Disimpan, tetapi tidak dikira bagi tahun {year}. |
| entries.edit (screen readers) | Edit {name} | Edit {name} |
| sheet.title | Add a relief | Tambah pelepasan |
| sheet.question | What did you pay for? | Apa yang anda bayar? |
| sheet.other | Other reliefs | Pelepasan lain |
| sheet.back (screen readers) | Back to the reliefs | Kembali ke senarai pelepasan |
| sheet.kind | What kind? | Jenis apa? |
| sheet.amount | Paid in {year} | Dibayar pada tahun {year} |
| sheet.name | Name (optional) | Nama (pilihan) |
| sheet.name.hint | Only for you, such as "Klinik gigi". | Untuk rujukan anda sahaja, contohnya "Klinik gigi". |
| sheet.limit | Limit {cap} a year | Had {cap} setahun |
| sheet.fixed (draft, CR328-6, PM328-3: in place of sheet.limit on a yes or no relief's tile and form) | Fixed amount {amount} a year | Jumlah tetap {amount} setahun |
| sheet.spouseNotApplied (draft, CR328-1: the disabled spouse's form, with a salary saved whose status has no spouse relief) | Spouse relief doesn't apply to the status saved on Salary, so a yes here counts nothing. | Pelepasan pasangan tidak terpakai bagi status yang disimpan dalam Gaji, jadi jawapan ya di sini tidak dikira. |
| sheet.spouseFromSalary (draft, PM328-4: alimony's form, with a spouse at home on Salary; s.47(3)) | Your spouse relief from Salary already uses the whole {cap}, so alimony adds nothing to your reliefs. | Pelepasan pasangan anda daripada Gaji sudah menggunakan keseluruhan {cap}, jadi alimoni tidak menambah pelepasan anda. |
| sheet.spouseFromSalary.part (draft, PM328-4: the same, should spouse relief ever use only part of the limit) | Your spouse relief from Salary already uses {used} of the {cap}. | Pelepasan pasangan anda daripada Gaji sudah menggunakan {used} daripada {cap}. |
| sheet.subLimit | Within it, {kind} up to {cap} | Dalam had itu, {kind} sehingga {cap} |
| sheet.fromCommitments (#291) | Your {name} from Commitments already counts here. | {name} anda daripada Komitmen sudah dikira di sini. |
| sheet.save | Save | Simpan |
| sheet.saveChanges | Save changes | Simpan perubahan |
| sheet.cancel | Cancel | Batal |
| sheet.remove | Remove this entry | Buang catatan ini |
| sheet.remove.confirm | Remove {name}? | Buang {name}? |
| sheet.remove.buttons | Remove · Keep | Buang · Kekalkan |
| error.empty | Please enter the amount | Sila masukkan jumlahnya |
| error.zero | Please enter an amount above RM 0.00 | Sila masukkan jumlah melebihi RM 0.00 |
| error.tooLarge | Please enter an amount up to RM 1,000,000.00 | Sila masukkan jumlah sehingga RM 1,000,000.00 |
| error.kind | Please choose what kind | Sila pilih jenisnya |
| error.full (draft) | You've added 50 entries, the most this list holds. Remove one to add another. | Anda sudah menambah 50 catatan, had maksimum senarai ini. Buang satu untuk menambah yang lain. |

The list's limit (50) is a guess; the build sets it. Each entry's line in the list is its name, or its relief's name with no name given, then the amount and kind. A disabled spouse answered yes where Salary's status has no spouse relief shows RM 0.00 in the list, with `limits.notApplied` under it, as Limits used does (CR328-1).

Each year keeps its own entries (spec story 64, owner decision on #328): what's added for 2026 is listed and counted for 2026 only, and switching to 2025 shows 2025's own list. `entries.notThisYear` is for an entry saved under a year whose relief list no longer has its relief or kind (after a data update, or a kind moved): it stays in that year's list, counting nothing, and can be removed.

## 8. The reliefs (12 main tiles, 7 under "Other reliefs")

From #293. Each tile: name, one-line hint, and the cap as a fact (`sheet.limit`; on a yes or no relief, `sheet.fixed`, draft). The names and hints live in the year's relief list, so a year can change one without code. Where 2025 and 2026 differ, both are given. Legal references are for the builder, not shown.

### 8.1 Main tiles

| id (year file) | Part | English | Malay |
|---|---|---|---|
| medical (s.46(1)(g), (h), (ha)) | Name | Medical treatment | Rawatan perubatan |
| | Hint | For you, your spouse or your child: serious illness, fertility, vaccination, dental, check-ups and mental health, and a child's learning disability. | Untuk anda, pasangan atau anak: penyakit serius, rawatan kesuburan, vaksinasi, pergigian, pemeriksaan dan kesihatan mental, serta masalah pembelajaran anak. |
| | Kind | Serious illness | Penyakit serius |
| | Kind | Fertility treatment, for a married couple | Rawatan kesuburan, bagi pasangan berkahwin |
| | Kind | Vaccination, up to RM1,000 | Vaksinasi, sehingga RM1,000 |
| | Kind | Dental check-ups and treatment, up to RM1,000 | Pemeriksaan dan rawatan pergigian, sehingga RM1,000 |
| | Kind | Full check-ups, mental health, disease-detection tests and self-test kits, up to RM1,000 | Pemeriksaan penuh, kesihatan mental, ujian pengesanan penyakit dan kit ujian kendiri, sehingga RM1,000 |
| | Kind | A child's learning disability, 18 or under: diagnosis, early intervention or therapy, up to {cap} (RM6,000 in 2025, RM10,000 in 2026) | Masalah pembelajaran anak berumur 18 tahun dan ke bawah: diagnosis, intervensi awal atau terapi, sehingga {cap} |
| parentsMedical (s.46(1)(c)) | Name | Parents' and grandparents' care | Penjagaan ibu bapa dan datuk nenek |
| | Hint | Medical treatment, special needs and carer costs. Money for their living costs doesn't count. | Rawatan perubatan, keperluan khas dan kos penjaga. Wang sara hidup mereka tidak dikira. |
| | Kind | Treatment, special needs or a carer | Rawatan, keperluan khas atau penjaga |
| | Kind | Full check-up or vaccination, up to RM1,000 | Pemeriksaan penuh atau vaksinasi, sehingga RM1,000 |
| educationSelf (s.46(1)(f)) | Name | Course fees for yourself | Yuran pengajian sendiri |
| | Hint | Fees for your own studies at a recognised institution or body. | Yuran pengajian anda sendiri di institusi atau badan yang diiktiraf. |
| | Kind | A course up to degree level in law, accounting, Islamic finance, or a technical, vocational, industrial, scientific or technology field | Kursus hingga peringkat ijazah dalam bidang undang-undang, perakaunan, kewangan Islam, teknikal, vokasional, industri, sains atau teknologi |
| | Kind | A master's degree or doctorate, any field | Ijazah sarjana atau doktor falsafah, apa-apa bidang |
| | Kind | An up-skilling course recognised by the Department of Skills Development, up to RM2,000 | Kursus peningkatan kemahiran yang diiktiraf oleh Jabatan Pembangunan Kemahiran, sehingga RM2,000 |
| lifestyle (s.46(1)(p)) | Name | Books, gadgets and internet | Buku, gajet dan internet |
| | Hint | Books, magazines and newspapers, a computer, phone or tablet for your own use, internet in your name, and self-enrichment courses. For you, your spouse or your child. | Buku, majalah dan akhbar, komputer, telefon pintar atau tablet untuk kegunaan sendiri, internet atas nama anda, dan kursus peningkatan diri. Untuk anda, pasangan atau anak. |
| sports (s.46(1)(u)) | Name | Sports | Sukan |
| | Hint | Equipment, facility rental, competition fees, and gym or training fees. For you, your spouse, your child or your parents. | Peralatan, sewa kemudahan, yuran pertandingan, dan yuran gimnasium atau latihan. Untuk anda, pasangan, anak atau ibu bapa. |
| childcare (s.46(1)(r)) | Name | Childcare | Asuhan anak |
| | Hint, 2026 | Fees at a registered TASKA or TADIKA for a child 6 or under, or at a registered care centre for a child 12 or under. | Yuran di TASKA atau TADIKA berdaftar bagi anak berumur 6 tahun dan ke bawah, atau di pusat jagaan berdaftar bagi anak berumur 12 tahun dan ke bawah. |
| | Hint, 2025 | Fees at a registered TASKA or TADIKA for a child 6 or under. | Yuran di TASKA atau TADIKA berdaftar bagi anak berumur 6 tahun dan ke bawah. |
| lifeInsurance (s.49(1)(a)) | Name | Life insurance or family takaful | Insurans hayat atau takaful keluarga |
| | Hint, 2026 | Premiums for you, your spouse or your child, for policies not on Commitments. | Premium untuk anda, pasangan atau anak, bagi polisi yang tiada dalam Komitmen. |
| | Hint, 2025 | Premiums for you or your spouse, for policies not on Commitments. | Premium untuk anda atau pasangan, bagi polisi yang tiada dalam Komitmen. |
| educationMedicalInsurance (s.49(1B)) | Name | Medical or education insurance | Insurans perubatan atau pendidikan |
| | Hint | Premiums for you, your spouse or your child, for policies not on Commitments. For a medical rider, only the rider's premium counts. | Premium untuk anda, pasangan atau anak, bagi polisi yang tiada dalam Komitmen. Bagi rider perubatan, hanya premium rider yang dikira. |
| sspn (s.46(1)(k)) | Name | SSPN savings | Simpanan SSPN |
| | Hint | Deposits in the year less withdrawals, for your own child. Withdrawals for the child's higher education don't reduce it. | Simpanan pada tahun itu tolak pengeluaran, untuk anak anda sendiri. Pengeluaran untuk pengajian tinggi anak tidak mengurangkannya. |
| | Note | The limit is the same however many children. A married couple assessed separately: only one of them can claim it. | Hadnya sama walau berapa ramai anak. Pasangan suami isteri yang ditaksir berasingan: hanya seorang boleh menuntutnya. |
| prsDeferredAnnuity (s.49(1D)) | Name | Private Retirement Scheme (PRS) | Skim Persaraan Swasta (PRS) |
| | Hint | Contributions to a PRS, and deferred annuity premiums. | Caruman kepada PRS, dan premium anuiti tertangguh. |
| voluntaryEpf (s.49(1)(a), (b)) | Name | Voluntary EPF | Caruman sukarela KWSP |
| | Hint | Shares the EPF relief's RM4,000 with the EPF from your salary. Above that, it can use life insurance's RM3,000. | Berkongsi had RM4,000 pelepasan KWSP dengan caruman KWSP daripada gaji anda. Selebihnya boleh menggunakan had RM3,000 insurans hayat. |
| | Limit line (replaces `sheet.limit`) | Shares RM4,000 with your EPF, then RM3,000 with life insurance | Berkongsi RM4,000 dengan KWSP anda, kemudian RM3,000 dengan insurans hayat |
| | With salary | Your EPF from Salary already uses {used} of the RM4,000. | Caruman KWSP anda daripada Gaji sudah menggunakan {used} daripada RM4,000. |
| | No salary (draft, #327) | Worked out as if no EPF comes from a salary. Save your salary to see the full split. | Dikira seolah-olah tiada KWSP daripada gaji. Simpan gaji anda untuk melihat pembahagian penuh. |
| donations (s.44(6)) | Name | Donations | Derma |
| | Hint | Money given to a body LHDN has approved, or to the government. Only counted when you file. | Wang yang diberi kepada badan yang diluluskan LHDN, atau kepada kerajaan. Hanya dikira semasa anda mengisi borang cukai. |
| | Choice 1 | To an LHDN-approved body (up to 10% of your taxed pay for the year) | Kepada badan yang diluluskan LHDN (sehingga 10% daripada gaji bercukai setahun) |
| | Choice 2 | To the government or a local council (no limit) | Kepada kerajaan atau pihak berkuasa tempatan (tiada had) |
| | Limit line (approved body) | 10% of {salaryYear} is {cap} | 10% daripada {salaryYear} ialah {cap} |
| | Limit line, no salary | The 10% limit is worked out once your salary is saved. | Had 10% dikira setelah gaji anda disimpan. |
| | Note | Money given to a person, or to a fund LHDN hasn't approved, doesn't count. Keep the official receipt. | Wang yang diberi kepada individu, atau kepada tabung yang tidak diluluskan LHDN, tidak dikira. Simpan resit rasmi. |

### 8.2 Other reliefs

| id (year file) | Part | English | Malay |
|---|---|---|---|
| disabledSelf (s.46(1)(e)) | Name | You're a registered disabled person (OKU) | Anda orang kurang upaya (OKU) berdaftar |
| | Hint | Registered with the Department of Social Welfare (JKM). On top of the relief for yourself. | Berdaftar dengan Jabatan Kebajikan Masyarakat (JKM). Tambahan kepada pelepasan untuk diri sendiri. |
| | Answer (#293: yes or no, no amount) | Yes, I'm registered | Ya, saya berdaftar |
| disabledSpouse (s.45A(1), s.47(1)(b)) | Name | Your spouse is a registered disabled person (OKU) | Pasangan anda orang kurang upaya (OKU) berdaftar |
| | Hint | Only where spouse relief applies: your spouse has no income, or you're assessed jointly. | Hanya jika pelepasan pasangan dibenarkan: pasangan tiada pendapatan, atau anda ditaksir bersama. |
| | Answer | Yes, registered | Ya, berdaftar |
| supportingEquipment (s.46(1)(d)) | Name | Equipment for a disabled family member | Peralatan sokongan untuk ahli keluarga OKU |
| | Hint | Basic supporting equipment for you, your spouse, your child or a parent who is disabled. | Peralatan sokongan asas untuk anda, pasangan, anak atau ibu bapa yang kurang upaya. |
| breastfeeding (s.46(1)(q)) | Name | Breastfeeding equipment | Peralatan penyusuan susu ibu |
| | Hint | For a working mother with a child 2 or under. Not claimed in the year right after a claim. | Untuk ibu yang bekerja dengan anak berumur 2 tahun dan ke bawah. Tidak boleh dituntut pada tahun selepas tuntutan sebelumnya. |
| evChargingCompost (s.46(1)(v), (1A)) | Name, 2026 | EV charger, composter, food-waste grinder or home CCTV | Pengecas EV, mesin kompos, pengisar sisa makanan atau CCTV rumah |
| | Name, 2025 | EV charger or composter | Pengecas EV atau mesin kompos |
| | Hint, 2026 | Buying, installing, renting or subscribing to EV charging at home, or buying a household food-waste composter or grinder, or home CCTV. | Membeli, memasang, menyewa atau melanggan kemudahan pengecasan EV di rumah, atau membeli mesin kompos atau pengisar sisa makanan isi rumah, atau CCTV rumah. |
| | Hint, 2025 | Buying, installing, renting or subscribing to EV charging at home, or buying a household food-waste composter. | Membeli, memasang, menyewa atau melanggan kemudahan pengecasan EV di rumah, atau membeli mesin kompos sisa makanan isi rumah. |
| | Note (draft) | A composter, grinder or CCTV can be claimed in one year only while the relief runs. | Mesin kompos, pengisar atau CCTV boleh dituntut pada satu tahun sahaja sepanjang tempoh pelepasan ini. |
| tourismAdmission (s.46(1)(sa), 2026 only) | Name | Tourist attractions and cultural events | Tarikan pelancongan dan acara kebudayaan |
| | Hint | Entrance fees to tourist attractions, and tickets to cultural or arts events. Only in {year}. | Bayaran masuk ke tarikan pelancongan, dan tiket acara kebudayaan atau kesenian. Bagi tahun {year} sahaja. |
| alimony (s.47(1)(a), (3)) | Name | Alimony to a former wife | Alimoni kepada bekas isteri |
| | Hint | Shares the RM4,000 limit with spouse relief. | Berkongsi had RM4,000 dengan pelepasan pasangan. |

## 9. The "Limits used" card

One card beside the result (#288). Facts only: what's used against each limit, never what's left to spend.

Every amount in the card, a limit too, shows with its sen (RM 7,000.00), so no row mixes two formats (#327, PM327-2).

| id | English | Malay |
|---|---|---|
| limits.title | Limits used | Had yang digunakan |
| limits.row | {used} of {cap} | {used} daripada {cap} |
| limits.reached | Limit reached | Had dicapai |
| limits.over | {over} above the limit isn't counted | {over} yang melebihi had tidak dikira |
| limits.subReached (#293: only once reached) | {kind}: its {cap} limit reached | {kind}: had {cap} dicapai |
| limits.spouseFromSalary (draft, #328: alimony's row, s.47(3)) | Your spouse relief from Salary already uses {used} of the {cap}. | Pelepasan pasangan anda daripada Gaji sudah menggunakan {used} daripada {cap}. |
| limits.notApplied (draft, #328: a disabled spouse where spouse relief doesn't apply) | Not counted: spouse relief doesn't apply to the status saved on Salary. | Tidak dikira: pelepasan pasangan tidak terpakai bagi status yang disimpan dalam Gaji. |
| limits.source.commitments | From Commitments: {name}, {amount} | Daripada Komitmen: {name}, {amount} |
| limits.source.commitments.estimate (draft, #331, PM331-2: a house loan's estimated interest) | From Commitments: {name}, about {amount} (estimate) | Daripada Komitmen: {name}, anggaran {amount} |
| limits.source.here | Added here: {name}, {amount} | Ditambah di sini: {name}, {amount} |
| limits.shared (s.49) | EPF and life insurance share {cap} in all | KWSP dan insurans hayat berkongsi {cap} kesemuanya |
| limits.epfRow (draft, #327: the EPF relief's row, which voluntary EPF shares with the salary's EPF) | EPF (salary and voluntary) | KWSP (gaji dan sukarela) |
| limits.spilled (draft, #327: on life insurance's row) | From voluntary EPF, above the EPF relief's limit: {amount} | Daripada caruman sukarela KWSP, melebihi had pelepasan KWSP: {amount} |
| limits.epfNoSalary (draft, #327: on the EPF relief's row without a saved salary; the same line as voluntaryEpf's "No salary" in §8) | Worked out as if no EPF comes from a salary. Save your salary to see the full split. | Dikira seolah-olah tiada KWSP daripada gaji. Simpan gaji anda untuk melihat pembahagian penuh. |
| limits.empty | Nothing added yet. Each relief shows here with its limit once you add it. | Belum ada apa-apa. Setiap pelepasan dipaparkan di sini bersama hadnya setelah anda menambahnya. |
| limits.donations | Donations to approved bodies: {used} of {cap} (10% of taxed pay for the year) | Derma kepada badan yang diluluskan: {used} daripada {cap} (10% daripada gaji bercukai setahun) |
| limits.donations.gov (PM329-4: named as its choice is) | Donations to the government or a local council: {amount}, no limit | Derma kepada kerajaan atau pihak berkuasa tempatan: {amount}, tiada had |
| limits.donations.noSalary (draft, #329: without a salary, under it the §8 "Limit line, no salary") | Donations to approved bodies: {amount} | Derma kepada badan yang diluluskan: {amount} |

A yes or no relief shows in the card as its fixed amount alone, with no bar and no "Limit reached" (#328).

On a relief with kinds, a kind's `limits.subReached` comes before `limits.over`, so what's above reads as above that sub-limit; and `limits.source.here` names an entry by its kind's short name when it has no name of its own ("Added here: Vaccination, RM 1,500.00"), not by the relief the row already names (draft, PM328-2).

## 10. How this is worked out (folded; decided)

Not in the decisions as its own part; it's the DSR card's "How this is worked out" pattern, so the working is shown (brand.md, Open). Every figure from the calculation module.

| id | English | Malay |
|---|---|---|
| working.title | How this is worked out | Cara ia dikira |
| working.salary | Salary for the year ({gross} × 12) | Gaji setahun ({gross} × 12) |
| working.donations | Less donations | Tolak derma |
| working.totalIncome (draft, #329) | Total income | Jumlah pendapatan |
| working.reliefs | Less tax reliefs | Tolak pelepasan cukai |
| working.chargeable | Chargeable income | Pendapatan bercukai |
| working.tax | Tax at {year} rates | Cukai mengikut kadar tahun {year} |
| working.rebates (draft, CR329-4: the rebates in brackets only when they take something off) | Less rebates | Tolak rebat |
| working.rebates.self (draft) | Less rebates (RM400) | Tolak rebat (RM400) |
| working.rebates.withSpouse (draft: a spouse at home) | Less rebates (RM800) | Tolak rebat (RM800) |
| working.rebates.zakat (draft) | Less rebates (zakat) | Tolak rebat (zakat) |
| working.rebates.selfZakat (draft) | Less rebates (RM400 and zakat) | Tolak rebat (RM400 dan zakat) |
| working.rebates.withSpouseZakat (draft) | Less rebates (RM800 and zakat) | Tolak rebat (RM800 dan zakat) |
| working.taxAfter | Tax after reliefs | Cukai selepas pelepasan |
| working.pcb | PCB for the year | PCB setahun |
| working.refund | Possible refund | Anggaran bayaran balik |
| working.salaryOnly (draft, matches guide.walk.petawang) | Salary only: no bonus, allowances or other income. | Gaji sahaja: tanpa bonus, elaun atau wang lain yang diterima. |

As built (#329): the tax row is at the year's rates, before rebates, and `working.rebates` is the RM400 (RM800 with a spouse at home, up to RM35,000 chargeable) and zakat together, as far as the tax goes, so the tax after reliefs is the one less the other. Every row always shows, RM 0.00 included. Each row is an amount row (QA329-1): the amount never breaks inside, and drops under its label when the two don't fit side by side.

## 11. Good to know

| id | English | Malay |
|---|---|---|
| know.title | Good to know | Untuk makluman |
| know.receipts | Keep receipts for 7 years after the end of the year they're for. LHDN can ask to see them, and a relief without them can be disallowed. | Simpan resit selama 7 tahun selepas tamat tahun yang berkenaan. LHDN boleh meminta untuk melihatnya, dan pelepasan tanpa resit boleh tidak dibenarkan. |
| know.donations | Donations only count when you file. They can't go on Form TP1. | Derma hanya dikira semasa anda mengisi borang cukai. Ia tidak boleh dimasukkan dalam Borang TP1. |
| know.whoClaims | A relief goes to the person who paid. A couple can't both claim the same child's relief in full. | Pelepasan diberi kepada orang yang membayar. Pasangan suami isteri tidak boleh kedua-duanya menuntut pelepasan anak yang sama sepenuhnya. |
| know.resident | Petawang works this out for a tax resident of Malaysia. A non-resident has no reliefs. | Petawang mengiranya bagi pemastautin cukai Malaysia. Bukan pemastautin tidak mendapat pelepasan. |

`page.onlyWorking` (§2) repeats at the head of this card on laptop if the layout drops it from the top (draft).

Since #528 the page has two sections, "What counts for {year}" / "Yang dikira bagi tahun {year}" and "How your tax was paid" / "Cara cukai anda dibayar" (Malay drafts), and with a result this card opens with the two notes on a payslip's differences that were on the result card (§3, `payslipGap` and `takeHome`).

## 12. Sources

| id | English | Malay |
|---|---|---|
| sources.act | LHDN, Income Tax Act 1967, online version as at 1 January 2026 | LHDN, Akta Cukai Pendapatan 1967, versi dalam talian setakat 1 Januari 2026 (dalam bahasa Inggeris) |
| sources.act874 | Finance Act 2025 (Act 874) | Akta Kewangan 2025 (Akta 874) (dalam bahasa Inggeris) |
| sources.tp1 | LHDN, Explanatory notes for Form TP1, 2026 | LHDN, Nota Penerangan Borang TP1, 2026 |
| sources.pr | LHDN, Public Ruling No. 7/2025, Taxation of a Resident Individual Part I, 5 December 2025 | LHDN, Ketetapan Umum No. 7/2025, Pencukaian Individu Bermastautin Bahagian I, 5 Disember 2025 |
| sources.reliefs | LHDN, Tax reliefs page | LHDN, halaman Pelepasan Cukai |
| sources.checked | Checked 12 December 2026. | Disemak 12 Disember 2026. |
| sources.ppz (draft, #329: Salary's PPZ source; PM329-3: only with zakat, after the line above, then `sources.checked` with PPZ's own day, 5 November 2026) | PPZ, Zakat on income, and the nisab for each year | PPZ, Zakat pendapatan dan nisab tahunan |

Source titles in Malay where LHDN publishes one; the Malay titles of PR 7/2025 and the Act's language need checking against hasil.gov.my (draft). "(dalam bahasa Inggeris)" follows `GUIDE_TEXT.englishOnly`.

## 13. Saving, clearing and links

| id | English | Malay |
|---|---|---|
| storage.saved | Saved on this device. | Disimpan pada peranti ini. |
| storage.blocked | This browser isn't saving details, so what you add here lasts only while this tab is open. | Pelayar ini tidak menyimpan butiran, jadi apa yang anda tambah di sini kekal selagi tab ini dibuka sahaja. |
| clear.confirm (replaces copy §11's) | This clears everything Petawang keeps about you on this device: your salary, savings, commitments and tax reliefs. Language and display settings stay. | Ini mengosongkan semua yang Petawang simpan tentang anda pada peranti ini: gaji, simpanan, komitmen dan pelepasan cukai. Tetapan bahasa dan paparan kekal. |
| band (#295) | (the existing UnsavedBand: `BAND` in src/prefill/wording.ts, unchanged) | (sama: `BAND` dalam src/prefill/wording.ms.ts) |
| band.answersNote (not used, PM332-2: the band is shared and its "They" is the link's details; `commitments.fromLink` says it on the From Commitments card instead, so the band never reads as covering the entries or TP1) | Your answers for this link's commitments are kept until you save or discard them. | Jawapan anda bagi komitmen daripada pautan ini disimpan sehingga anda menyimpan atau membuangnya. |

## 14. Link lines on other pages (#303)

Each is one whole string; `[ ]` marks the link text, which goes to `/tax-relief` (`/ms/tax-relief`).

| id | Where | English | Malay |
|---|---|---|---|
| salary.toTaxRelief | Salary, under the tax result, with or without a salary | PCB counts only some reliefs. See what else counts for {year} on [Tax relief]. | PCB hanya mengambil kira sebahagian pelepasan. Lihat pelepasan lain bagi tahun {year} di halaman [Pelepasan cukai]. |
| commitments.toTaxRelief | Commitments, at the foot | Some of these may count for tax relief. See [Tax relief]. | Sesetengah komitmen ini mungkin dikira untuk pelepasan cukai. Lihat [Pelepasan cukai]. |
| pcb.toTaxRelief | PCB guide, under "Reliefs PCB counts" | Other reliefs are claimed when you file, or on Form TP1. See [Tax relief]. | Pelepasan lain dituntut semasa mengisi borang cukai, atau melalui Borang TP1. Lihat [Pelepasan cukai]. |

## 15. Guide page: "How tax relief works" (`/reliefs`)

The shared guide frame (as `/ccris` and `/interest`): headed sections, sources, licence line, "Updated" line. No calculator, no limits table, no tips, nothing from Budget 2027 (#303).

| id | English | Malay |
|---|---|---|
| guide.title | How tax relief works | Memahami pelepasan cukai |
| **Three ways** | | |
| guide.ways.heading | Three ways tax comes down | Tiga cara cukai berkurang |
| guide.ways.relief | A tax relief is taken off your income for the year before the tax is worked out, so your chargeable income is lower. Each kind has its own limit, such as RM3,000 for life insurance. | Pelepasan cukai ditolak sebelum cukai dikira, jadi pendapatan bercukai anda lebih rendah. Setiap jenis mempunyai hadnya sendiri, contohnya RM3,000 untuk insurans hayat. |
| guide.ways.rebate (draft, PM334-3: "tetapi tidak kurang daripada itu", for "tetapi tidak lebih") | A rebate is taken off the tax itself, ringgit for ringgit. The common ones are RM400 when chargeable income is RM35,000 or less, and zakat. Rebates can bring the tax down to zero, but not below: the rest isn't refunded. Every kind of zakat you pay in the year counts together, fitrah included, when you have the receipt. | Rebat ditolak terus daripada cukai, ringgit demi ringgit. Yang biasa ialah RM400 jika pendapatan bercukai RM35,000 atau kurang, dan zakat. Rebat boleh mengurangkan cukai hingga sifar, tetapi tidak kurang daripada itu: bakinya tidak dipulangkan. Semua jenis zakat yang anda bayar dalam tahun itu dikira bersama, termasuk fitrah, jika anda mempunyai resitnya. |
| guide.ways.donation | A donation to a body LHDN has approved is taken off even earlier, before reliefs, up to 10% of your income for the year. A donation to the government has no limit. Donations only count when you file. | Derma kepada badan yang diluluskan LHDN ditolak lebih awal lagi, sebelum pelepasan, sehingga 10% daripada pendapatan agregat anda. Derma kepada kerajaan tiada had. Derma hanya dikira semasa anda mengisi borang cukai. |
| **Example** | | |
| guide.example.heading | The same RM1,000, three ways | RM1,000 yang sama, tiga cara |
| guide.example.base (draft, CR334-1: says it counts only what PCB counts, so not the SOCSO and EIS relief the Tax relief page adds) | With {year} rules, and counting only the reliefs PCB already counts, someone single earning RM6,000 a month has chargeable income of RM59,000 and tax of RM2,490 for the year. | Dengan peraturan tahun {year} dan hanya pelepasan yang sudah dikira oleh PCB, seorang bujang bergaji RM6,000 sebulan mempunyai pendapatan bercukai RM59,000 dan cukai RM2,490 setahun. |
| guide.example.relief | RM1,000 more of tax relief lowers the tax by RM110, because the rate on the top part of their chargeable income is 11%. | Pelepasan cukai tambahan RM1,000 mengurangkan cukai sebanyak RM110, kerana kadar bagi bahagian teratas pendapatan bercukai itu ialah 11%. |
| guide.example.donation (draft, PM334-3: "juga" moved before the verb) | RM1,000 to an approved body lowers it by the same RM110. | Derma RM1,000 kepada badan yang diluluskan juga mengurangkannya sebanyak RM110. |
| guide.example.rebate | RM1,000 of zakat lowers it by RM1,000. | Zakat RM1,000 mengurangkannya sebanyak RM1,000. |
| guide.example.edge | Near RM35,000 it's different. On chargeable income of RM36,000 the tax is RM660. RM1,000 of relief brings it to RM35,000, where the RM400 rebate applies, so the tax falls to RM200: RM460 less. | Berhampiran RM35,000, kesannya berbeza. Bagi pendapatan bercukai RM36,000, cukainya RM660. Pelepasan RM1,000 menurunkannya kepada RM35,000, iaitu had rebat RM400, jadi cukai turun kepada RM200: kurang RM460. |
| **One year's tax, step by step** (spec #370, #371: replaces "The order it's worked out in"; every figure from `walkthroughFigures`, shown here for 2026; the sums cells list each line as "label: amount", the step's total marked "(total)"; the Malay is a draft until Atif reviews the copy doc) | | |
| guide.walk.heading | One year's tax, step by step | Cukai setahun, langkah demi langkah |
| guide.walk.intro | Follow one year's tax as it's worked out. The example is someone single, aged 30, who earns RM6,000 a month and gets a RM6,000 bonus, under {year} rules. | Ikuti cara cukai setahun dikira. Contohnya seorang bujang berumur 30 tahun yang bergaji RM6,000 sebulan dan menerima bonus RM6,000, mengikut peraturan tahun {year}. |
| guide.walk.counter | Step {n} of {total} | Langkah {n} daripada {total} |
| guide.walk.back | Back | Kembali |
| guide.walk.next | Next | Seterusnya |
| guide.walk.again | Start again | Mula semula |
| guide.walk.announce | Step {n} of {total}, {heading}. | Langkah {n} daripada {total}, {heading}. |
| guide.walk.textVersion | See every step as text | Lihat setiap langkah sebagai teks |
| guide.walk.size.zoomed | Zoomed in size | Saiz dibesarkan |
| guide.walk.size.actual | Actual size | Saiz sebenar |
| guide.walk.size.toActual (spoken after the label) | Switch to actual size. | Tukar kepada saiz sebenar. |
| guide.walk.size.toZoomed (spoken after the label) | Switch to zoomed in size. | Tukar kepada saiz dibesarkan. |
| guide.walk.note (draft, #371: Malay says "PCB dalam slip gaji anda" because the Malay checks keep "slip gaji" from standing alone; copy doc had "Slip gaji sebenar"; last sentence draft, CR443-4) | Example figures under {year} rules. PCB on the bonus is shown as the extra tax for the year that the bonus brings, which is how LHDN's method works it out at this salary. PCB on salary is the 12 deductions LHDN's method makes, each rounded up to 5 sen; a real payslip can still differ slightly. | Angka contoh mengikut peraturan tahun {year}. PCB atas bonus ditunjukkan sebagai cukai tambahan setahun yang dibawa oleh bonus itu, iaitu cara kaedah LHDN mengiranya bagi gaji ini. PCB atas gaji ialah 12 potongan bulanan mengikut kaedah LHDN, setiap satu dibundarkan ke atas kepada 5 sen; PCB dalam slip gaji anda masih mungkin sedikit berbeza. |
| guide.walk.petawang | Petawang's Tax relief page starts from the pay you enter on Salary, without bonus or other income. | Halaman Pelepasan cukai Petawang bermula daripada gaji, elaun dan bayaran tambahan yang anda masukkan di halaman Gaji, tanpa bonus atau wang lain yang diterima. |
| guide.walk.income.heading (draft, #371: Malay uses LHDN's "Pendapatan agregat"; copy doc had "Pendapatan setahun", and bare "pendapatan" fails the Malay checks) | Income for the year | Pendapatan agregat |
| guide.walk.income.sentence (draft, #371: "12 months" in figures so English and Malay carry the same numbers; copy doc had "Twelve months") | 12 months of salary plus the bonus make the income for the year. | Gaji 12 bulan ditambah bonus ialah pendapatan agregat bagi tahun itu. |
| guide.walk.income.sums (draft, #371: Malay total "Pendapatan agregat", as the heading) | Salary, 12 × RM6,000: RM72,000 · Bonus: RM6,000 · Income for the year: RM78,000 (total) | Gaji, 12 × RM6,000: RM72,000 · Bonus: RM6,000 · Pendapatan agregat: RM78,000 (total) |
| guide.walk.donations.heading | Less donations | Tolak derma |
| guide.walk.donations.sentence (draft, #371: Malay ends "daripada pendapatan agregat", as the income heading) | A donation to a body LHDN has approved comes off first, before any relief, up to 10% of income. | Derma kepada badan yang diluluskan LHDN ditolak dahulu, sebelum sebarang pelepasan, sehingga 10% daripada pendapatan agregat. |
| guide.walk.donations.sums (draft, #371: Malay first line "Pendapatan agregat", as the income heading) | Income for the year: RM78,000 · Donation to an approved body: − RM1,000 · After donations: RM77,000 (total) | Pendapatan agregat: RM78,000 · Derma kepada badan yang diluluskan: − RM1,000 · Selepas derma: RM77,000 (total) |
| guide.walk.reliefs.heading | Less tax reliefs | Tolak pelepasan cukai |
| guide.walk.reliefs.sentence | Each relief comes off, up to its own limit. What's left is chargeable income, the amount the tax rates apply to. | Setiap pelepasan ditolak, hingga hadnya sendiri. Yang tinggal ialah pendapatan bercukai, iaitu jumlah yang dikenakan kadar cukai. |
| guide.walk.reliefs.sums | After donations: RM77,000 · Yourself: − RM9,000 · EPF, up to RM4,000: − RM4,000 · SOCSO and EIS, up to RM350: − RM350 · Life insurance, up to RM3,000: − RM3,000 · Chargeable income: RM60,650 (total) | Selepas derma: RM77,000 · Diri sendiri: − RM9,000 · KWSP, had RM4,000: − RM4,000 · PERKESO dan SIP, had RM350: − RM350 · Insurans hayat, had RM3,000: − RM3,000 · Pendapatan bercukai: RM60,650 (total) |
| guide.walk.bands.heading | Cut into the year's bands | Dibahagi mengikut banjaran |
| guide.walk.bands.sentence | Chargeable income is cut into slices, one for each band of the year's rates. Each rate applies only to the slice inside its band, never to the whole amount. | Pendapatan bercukai dibahagi kepada beberapa bahagian, satu bagi setiap banjaran kadar tahun itu. Setiap kadar hanya dikenakan pada bahagian dalam banjarannya, bukan pada keseluruhan jumlah. |
| guide.walk.bands.sums | First RM5,000: 0% · Next RM15,000: 1% · Next RM15,000: 3% · Next RM15,000: 6% · Last RM10,650: 11% | RM5,000 pertama: 0% · RM15,000 berikutnya: 1% · RM15,000 berikutnya: 3% · RM15,000 berikutnya: 6% · RM10,650 terakhir: 11% |
| guide.walk.slice-1.heading | The 0% slice | Bahagian 0% |
| guide.walk.slice-1.sentence | The first RM5,000 is taxed at 0%, so it adds no tax. | RM5,000 pertama dikenakan 0%, jadi tiada cukai bagi bahagian ini. |
| guide.walk.slice-1.sums | This slice: RM5,000 · Rate: 0% · Tax on this slice: RM0 · Tax so far: RM0 (total) | Bahagian ini: RM5,000 · Kadar: 0% · Cukai bagi bahagian ini: RM0 · Cukai setakat ini: RM0 (total) |
| guide.walk.slice-2.heading | The 1% slice | Bahagian 1% |
| guide.walk.slice-2.sentence | The next RM15,000 is taxed at 1%: 1% of RM15,000 is RM150. | RM15,000 berikutnya dikenakan 1%: 1% daripada RM15,000 ialah RM150. |
| guide.walk.slice-2.sums | This slice: RM15,000 · Rate: 1% · Tax on this slice: RM150 · Tax so far: RM150 (total) | Bahagian ini: RM15,000 · Kadar: 1% · Cukai bagi bahagian ini: RM150 · Cukai setakat ini: RM150 (total) |
| guide.walk.slice-3.heading | The 3% slice | Bahagian 3% |
| guide.walk.slice-3.sentence | The next RM15,000 is taxed at 3%: 3% of RM15,000 is RM450. | RM15,000 berikutnya dikenakan 3%: 3% daripada RM15,000 ialah RM450. |
| guide.walk.slice-3.sums | This slice: RM15,000 · Rate: 3% · Tax on this slice: RM450 · Tax so far: RM600 (total) | Bahagian ini: RM15,000 · Kadar: 3% · Cukai bagi bahagian ini: RM450 · Cukai setakat ini: RM600 (total) |
| guide.walk.slice-4.heading | The 6% slice | Bahagian 6% |
| guide.walk.slice-4.sentence | The next RM15,000 is taxed at 6%: 6% of RM15,000 is RM900. | RM15,000 berikutnya dikenakan 6%: 6% daripada RM15,000 ialah RM900. |
| guide.walk.slice-4.sums | This slice: RM15,000 · Rate: 6% · Tax on this slice: RM900 · Tax so far: RM1,500 (total) | Bahagian ini: RM15,000 · Kadar: 6% · Cukai bagi bahagian ini: RM900 · Cukai setakat ini: RM1,500 (total) |
| guide.walk.slice-5.heading | The 11% slice | Bahagian 11% |
| guide.walk.slice-5.sentence | The last RM10,650 is the only part taxed at 11%: 11% of RM10,650 is RM1,171.50. | RM10,650 terakhir sahaja yang dikenakan 11%: 11% daripada RM10,650 ialah RM1,171.50. |
| guide.walk.slice-5.sums | This slice: RM10,650 · Rate: 11% · Tax on this slice: RM1,171.50 · Tax so far: RM2,671.50 (total) | Bahagian ini: RM10,650 · Kadar: 11% · Cukai bagi bahagian ini: RM1,171.50 · Cukai setakat ini: RM2,671.50 (total) |
| guide.walk.added.heading | The slices added up | Semua bahagian dicampurkan |
| guide.walk.added.sentence | Added together, the tax on each slice is the tax at the rates. No rebate has come off yet. | Cukai bagi setiap bahagian, apabila dicampurkan, ialah cukai mengikut kadar. Belum ada rebat yang ditolak. |
| guide.walk.added.sums | 0% × RM5,000: RM0 · 1% × RM15,000: RM150 · 3% × RM15,000: RM450 · 6% × RM15,000: RM900 · 11% × RM10,650: RM1,171.50 · Tax at the rates: RM2,671.50 (total) | 0% × RM5,000: RM0 · 1% × RM15,000: RM150 · 3% × RM15,000: RM450 · 6% × RM15,000: RM900 · 11% × RM10,650: RM1,171.50 · Cukai mengikut kadar: RM2,671.50 (total) |
| guide.walk.rebates.heading | Less rebates | Tolak rebat |
| guide.walk.rebates.sentence | A rebate comes off the tax itself, ringgit for ringgit, and zakat is one. The RM400 rebate doesn't apply here, because it's only for chargeable income of RM35,000 or less. | Rebat ditolak terus daripada cukai, ringgit demi ringgit, dan zakat ialah salah satunya. Rebat RM400 tidak terpakai di sini, kerana ia hanya untuk pendapatan bercukai RM35,000 atau kurang. |
| guide.walk.rebates.sums | Tax at the rates: RM2,671.50 · Zakat: − RM600 · Tax for the year: RM2,071.50 (total) | Cukai mengikut kadar: RM2,671.50 · Zakat: − RM600 · Cukai setahun: RM2,071.50 (total) |
| guide.walk.pcb.heading | Compared with PCB | Dibandingkan dengan PCB |
| guide.walk.pcb.sentence | Without Form TP1, the PCB taken each month counted only relief for yourself and for EPF. The donation, life insurance, SOCSO and EIS, and zakat weren't counted, so more was taken than the year's tax. The difference is a refund, paid after the return is filed. If PCB had been less than the year's tax, the difference would be a balance, paid on filing. | Tanpa Borang TP1, PCB yang dipotong setiap bulan hanya mengambil kira pelepasan diri sendiri dan KWSP. Derma, insurans hayat, PERKESO dan SIP, serta zakat tidak dikira, jadi potongannya lebih banyak daripada cukai setahun. Bezanya ialah bayaran balik, yang dibayar selepas borang nyata difailkan. Jika PCB kurang daripada cukai setahun, bezanya ialah baki cukai, yang dibayar semasa borang nyata difailkan. |
| guide.walk.pcb.sums (draft, CR443-4: the first label) | PCB on salary, 12 months of about RM207.50: RM2,490 · PCB on the bonus: RM660 · PCB taken in the year: RM3,150 · Tax for the year: − RM2,071.50 · Refund: RM1,078.50 (total) | PCB atas gaji, 12 bulan, lebih kurang RM207.50 sebulan: RM2,490 · PCB atas bonus: RM660 · PCB dipotong dalam setahun: RM3,150 · Cukai setahun: − RM2,071.50 · Bayaran balik: RM1,078.50 (total) |
| guide.walk.pcb.small | LHDN's client charter gives 30 working days to pay a refund after an e-Filed return, and 90 after a paper one, when filed by the deadline. (Source: LHDN, Tax refund, checked 13 December 2026.) | Piagam Pelanggan LHDN menetapkan 30 hari bekerja untuk bayaran balik selepas borang nyata dihantar melalui e-Filing, dan 90 hari bekerja bagi borang kertas, jika dihantar dalam tempoh. (Sumber: LHDN, Cukai terlebih bayar, disemak 13 Disember 2026.) |
| guide.walk.drawing.key (#373, Atif approved 2026-12-13: the name of the colour key under the drawing, read by screen readers, CR373-5) | In the drawing | Dalam rajah |
| guide.walk.drawing.income (labels on the drawing, #372: each followed by its amount; the drawing is hidden from screen readers, which get its labels as one line of text after the sums, also shown in the text version. Atif approved 2026-12-13, PM372-3: the copy doc's part labels "Salary · Bonus" and "On salary · On the bonus" aren't drawn, the parts differ by shade and their amounts are in the sums) | Salary and bonus | Gaji dan bonus |
| guide.walk.drawing.afterDonations (#372, Atif approved 2026-12-13: the top bar's label on step 2, as the step's sums say it) | After donations | Selepas derma |
| guide.walk.drawing.chargeable | Chargeable income | Pendapatan bercukai |
| guide.walk.drawing.donation | Donation | Derma |
| guide.walk.drawing.reliefs | Reliefs | Pelepasan |
| guide.walk.drawing.zakat | Zakat | Zakat |
| guide.walk.drawing.taxSoFar (#372, Atif approved 2026-12-13: the tax bar's name on the slice steps, PM372-2; the slices' own sums line) | Tax so far | Cukai setakat ini |
| guide.walk.drawing.atRates (#372, Atif approved 2026-12-13: the tax bar's name on the adding-up step, PM372-2; the copy doc's "Tax pieces, added up") | Tax at the rates | Cukai mengikut kadar |
| guide.walk.drawing.year | Tax for the year | Cukai setahun |
| guide.walk.drawing.notYet | not worked out yet | belum dikira |
| guide.walk.drawing.pcb | PCB taken in the year | PCB dipotong dalam setahun |
| guide.walk.drawing.refund | Refund | Bayaran balik |
| guide.walk.drawing.share | {pct} of {income} | {pct} daripada {income} |
| guide.walk.drawing.shareBefore | {pct} of {income}, before rebates | {pct} daripada {income}, sebelum rebat |
| **PCB and TP1** | | |
| guide.pcb.heading | What PCB already counts, and Form TP1 | Apa yang sudah dikira oleh PCB, dan Borang TP1 |
| guide.pcb.counts | Monthly PCB already counts relief for yourself, for a spouse with no income, for each child, and for EPF up to RM4,000. | PCB bulanan sudah mengambil kira pelepasan untuk diri sendiri, pasangan yang tiada pendapatan, setiap anak, dan KWSP sehingga RM4,000. |
| guide.pcb.tp1 (draft, PM334-2: "dan bukannya dipulangkan selepas tahun berakhir") | Most other reliefs, and zakat paid outside payroll, can be given to your employer on Form TP1. PCB then counts them each month, so less tax is taken during the year instead of coming back after it. | Kebanyakan pelepasan lain, serta zakat yang dibayar di luar potongan gaji, boleh dimaklumkan kepada majikan melalui Borang TP1. PCB kemudian mengambil kiranya setiap bulan, jadi cukai yang dipotong sepanjang tahun lebih rendah, dan bukannya dipulangkan selepas tahun berakhir. |
| guide.pcb.same | Form TP1 is a choice. The tax for the year is the same either way. Donations can't go on it. | Borang TP1 ialah pilihan. Cukai bagi setahun tetap sama. Derma tidak boleh dimasukkan dalamnya. |
| **When** | | |
| guide.when.heading | When reliefs are claimed | Bila pelepasan dituntut |
| guide.when.filing | Reliefs not given on Form TP1 are claimed when you file your return for the year: Form BE for most employees, on LHDN's MyTax portal. | Pelepasan yang tidak dimaklumkan melalui Borang TP1 dituntut semasa anda menghantar borang nyata cukai pendapatan bagi tahun itu: Borang BE bagi kebanyakan pekerja, di portal MyTax LHDN. |
| guide.when.dates | LHDN opens e-Filing for each year's return early in the next year, usually around March, and announces the dates. For employees, the return is usually due by 30 April, as LHDN announces each year. | LHDN membuka e-Filing bagi borang nyata setiap tahun pada awal tahun berikutnya, biasanya sekitar Mac, dan mengumumkan tarikhnya. Bagi pekerja, borang nyata biasanya perlu dihantar sebelum 30 April, seperti yang diumumkan LHDN setiap tahun. |
| guide.when.finalTax (Atif: guide only, not the page; Malay draft, PM334-1: "Jika anda hanya menerima gaji daripada seorang majikan") | If your only income is your salary from one employer, with PCB taken every month, you can choose not to file. PCB is then your final tax, and reliefs not on Form TP1, donations and any refund aren't counted. | Jika anda hanya menerima gaji daripada seorang majikan, dengan PCB dipotong setiap bulan, anda boleh memilih untuk tidak mengisi borang cukai. PCB kemudiannya menjadi cukai muktamad, dan pelepasan yang tiada dalam Borang TP1, derma serta apa-apa bayaran balik tidak dikira. |
| **Receipts** | | |
| guide.receipts.heading | Keeping receipts | Menyimpan resit |
| guide.receipts.text | Keep receipts and other proof for 7 years after the end of the year they're for. LHDN can ask to see them, and a relief without proof can be disallowed (Income Tax Act 1967, s.82A(1)). | Simpan resit dan bukti lain selama 7 tahun selepas tamat tahun yang berkenaan. LHDN boleh meminta untuk melihatnya, dan pelepasan tanpa bukti boleh tidak dibenarkan (Akta Cukai Pendapatan 1967, seksyen 82A(1)). |
| **Petawang** | | |
| guide.petawang.heading (draft, PM334-3: "lakukan", for "buat") | What Petawang does | Apa yang Petawang lakukan |
| guide.petawang.text | (as §2 `page.onlyWorking`) | (as §2 `page.onlyWorking`) |
| guide.toTool | See your reliefs against each limit on Tax relief | Lihat pelepasan anda berbanding setiap had di halaman Pelepasan cukai |
| **Sources** | | |
| guide.sources (draft, #372: LHDN's tax refund page added, for the walkthrough's refund line; Atif agreed 13 December 2026) | LHDN, Income Tax Act 1967, online version as at 1 January 2026. LHDN, Public Ruling No. 7/2025. LHDN, Tax reliefs page. Each checked 12 December 2026. LHDN, Tax refund page, checked 13 December 2026. | LHDN, Akta Cukai Pendapatan 1967, versi dalam talian setakat 1 Januari 2026 (dalam bahasa Inggeris). LHDN, Ketetapan Umum No. 7/2025. LHDN, halaman Pelepasan Cukai. Setiap satu disemak 12 Disember 2026. LHDN, halaman Cukai Terlebih Bayar, disemak 13 Disember 2026. |
| guide.licence | (as copy §14: "This text is shared under CC BY 4.0.") | (sama: "Teks ini dikongsi di bawah CC BY 4.0.") |

As built (#334): every figure in the guide (the limits, RM400 and RM35,000, 10%, and the whole worked example) comes from the latest year's rules through `reliefsGuideFigures` (src/guides/relief-example.ts), and shows in the app's format, whole ringgit with a no-break space ("RM 2,490"; sen only where there are any). The order of the working is a numbered list. The sources are listed by the guide frame one per line, each with its own "Checked" day. Each also has a "check again by" date of 31 March 2027 (when LHDN has opened e-Filing for the 2026 return, spec #305), which isn't shown on the page: it's a build-time reminder (`guideWarnings`), as on /ccris and /interest. On the Malay page the frame marks every source whose link is English only "(dalam bahasa Inggeris)", so Public Ruling No. 7/2025 reads "Ketetapan Umum No. 7/2025 (dalam bahasa Inggeris)" there, which the Malay `guide.sources` above doesn't say (draft: drop it if LHDN's Malay ruling is linked instead).

`guide.when.dates`'s 30 April is the date LHDN gives for Form BE . The worked example's figures come from `annualTax()` with the year's rules, as the interest guide's come from `flatExample()`, never typed in (RM2,490, RM2,380, RM660 and RM200 were confirmed in [tax-relief-lhdn-check.md](tax-relief-lhdn-check.md) for 2026; the RM2,380 is RM2,490 less RM110).

## 16. Search and share text (src/seo/pages.ts)

Descriptions are at most 155 characters; card names at most 24.

| id | English | Malay |
|---|---|---|
| seo.taxRelief.title (`pageTitle`) | Tax relief | Pelepasan cukai |
| seo.taxRelief.description (148 / 149 chars with a year) | Add up your tax reliefs for {year} against each limit, and see an estimate of what could come back when you file. What you enter stays on your device. | Pelepasan cukai anda bagi tahun {year} berbanding setiap had, dan anggaran bayaran balik semasa mengisi borang cukai. Semuanya kekal pada peranti anda. |
| seo.taxRelief.name | Tax relief | Pelepasan cukai |
| seo.taxRelief.line | Your tax reliefs against each limit, and a possible refund. | Pelepasan cukai anda berbanding setiap had, dan anggaran bayaran balik. |
| seo.taxRelief.alt | Petawang: Tax relief. Your tax reliefs against each limit, and a possible refund. | Petawang: pelepasan cukai. Pelepasan cukai anda berbanding setiap had, dan anggaran bayaran balik. |
| seo.taxRelief.app | Petawang tax relief estimate | Anggaran pelepasan cukai Petawang |
| seo.taxRelief.llms (English only) | Sources: the Income Tax Act 1967, LHDN's Form TP1 notes and Public Ruling 7/2025. | (none) |
| seo.reliefs.headline | How tax relief works | Memahami pelepasan cukai |
| seo.reliefs.description (129 / 145 chars) | Relief, rebate and donation: how each lowers income tax, what PCB already counts, what Form TP1 is, and when reliefs are claimed. | Pelepasan, rebat dan derma: cara setiap satu mengurangkan cukai, apa yang sudah dikira oleh PCB, apa itu Borang TP1, dan bila pelepasan dituntut. |
| seo.reliefs.line | Relief, rebate and donation | Pelepasan, rebat dan derma |

The Malay headline is exactly 24 characters, so it fits a card without a short name.

---

## Notes for the builder

- **Malay checks** (`src/site/malay-wording.test.ts`). Avoided words are kept out: no *perbelanjaan* (medical costs are *rawatan perubatan* or *kos perubatan*), no *bil*, no *keputusan*, no *pasti* but the whole option "Tidak pasti", no *panduan* (the guide's Malay title doesn't use it), no *pengecualian*, no *penjimatan cukai*. *Pendapatan* appears only in phrases already allowed (*pendapatan bercukai*, *cukai pendapatan*, *tiada pendapatan*, and *Akta Cukai Pendapatan*), except **in the guide** (`guide.ways.donation`, and the walkthrough's `guide.walk.income.*`, `guide.walk.donations.*`), which use LHDN's term *pendapatan agregat*. That needs one new allowed phrase, `/\bpendapatan agregat\b/giu`, with its reason (LHDN's term for aggregate income, a tax term, not gross salary). Everywhere else the page says *gaji setahun*, since it reads salary only.
- **Doubled words** (*apa-apa*, *undang-undang*, *kedua-duanya*, *lain-lain*) are written here with a plain hyphen; in code they take the hyphen and word joiner (`-⁠`), as the test requires.
- **Figures match** between each English and Malay string. Where the English repeats a figure the Malay says once, it's listed in `SAID_ONCE_IN_MALAY`; none is expected here.
- **No "2027"** appears in any string. The first-home window shows only its start date (`{from}`); SSPN's, the EV relief's and the up-skilling course's end years aren't shown.
- **English avoid words** (`avoidedWords`): none used ("should", "best", "exact" and the rest).
- **Names:** no insurer, bank, PRS provider or charity is named (ADR-0001). MyTax, e-Filing, TASKA, TADIKA, JKM, OKU, SSPN, PRS, EV and CCTV are names or acronyms as their publishers write them; if the identical-string check flags one, it goes in `SAME_IN_MALAY` with its reason.

## Decisions (Atif, 2026-12-12: all as recommended)

1. Malay guide title: "Memahami pelepasan cukai".
2. The More menu labels the guide "How tax relief works", not "Tax relief" (the Tools card's name).
3. The folded "How this is worked out" table stays on the page.
4. The "PCB as final tax" fact (s.77C) is in the guide only, not on the page (on the page it could read as "no need to file").
5. The guide names 30 April, hedged: "usually ..., as LHDN announces each year".
6. A Commitments "Something else" line offers every main relief as its "Counts as", then "Doesn't count".
7. *pendapatan agregat* (LHDN's term) is allowed in the guide's Malay: one new allowed phrase in the wording test.
8. "File your return" in Malay is *mengisi borang cukai*, as Salary says.

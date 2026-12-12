# What you own and the Simulator: every string in English and Malay (draft for review)

Ticket: "What do What you own and the Simulator say, in English and Malay?" (#300), map #275. Drafted 2026-12-12 from the layouts settled in #284 (What you own layout A, Simulator layout B) and the decisions in #276 to #284.

The Malay is written from the meaning, not line by line (brand.md, Malay voice). It uses the glossary's Malay terms (`CONTEXT.md`) and the site's existing verbs ("Simpan", "Buang", "Batal", "Tutup", "Kosongkan butiran yang disimpan"). It avoids brand.md's avoid words (sepatutnya, sebaiknya, digalakkan, disarankan, anda perlu, anda harus) and the glossary's _Avoid in Malay_ words (portfolio, kekayaan, pegangan, produk pelaburan, kecairan, tahap risiko, wang lebihan, matlamat).

`{x}` marks a value filled in by the app. Money is shown as "RM 1,154.83" with a no-break space. Rows marked **(Q)** were questions in §15. Owner review 2026-12-12: all six answered as recommended.

No string names a platform, app, broker or fund house (owner's rule, 2026-12-12). Only official public schemes are named: EPF, ASNB, Tabung Haji, PRS, SSPN.

---

## 1. Tools menu and footer

| Where | English | Malay |
|---|---|---|
| Tools card | What you own | Harta anda |
| Tools card line | Savings, investments and things you own, against what you owe | Simpanan, pelaburan dan barang milik anda, berbanding hutang anda |
| Tools card | Simulator | Simulator |
| Tools card line | Try a retirement age and your own figures | Cuba umur persaraan dan angka anda sendiri |
| More: new guides section | Guides: Savings and investments | Panduan: Simpanan dan pelaburan |
| Footer line | Savings and investments: {guide links} | Simpanan dan pelaburan: {guide links} |

## 2. What you own: top

| Where | English | Malay |
|---|---|---|
| Page title (h1) | What you own | Harta anda |
| Intro | What you have in accounts, schemes and investments, and the things you own, against what you owe. | Apa yang anda ada dalam akaun, skim dan pelaburan, serta barang milik anda, berbanding hutang anda. |
| Privacy line | What you enter stays on this device. Petawang doesn't send it anywhere. | Apa yang anda masukkan kekal pada peranti ini. Petawang tidak menghantarnya ke mana-mana. |
| Add button | Add what you own | Tambah harta |
| Empty state (only EPF, not entered) | Start with EPF, then add a bank account or anything else you own. | Mulakan dengan KWSP, kemudian tambah akaun bank atau apa-apa lagi milik anda. |

## 3. Hero: net worth (sticky on laptop)

| Where | English | Malay |
|---|---|---|
| Label | Net worth | Nilai bersih |
| Under the figure | What you own {own}, minus what you owe {owe} | Harta anda {own}, tolak hutang anda {owe} |
| Second line | Without EPF | Tanpa KWSP |
| Monthly line | Left after saving and investing, this month | Baki selepas simpanan dan pelaburan, bulan ini |
| Negative net worth | You owe more than you've listed as owned. | Hutang anda lebih daripada harta yang anda senaraikan. |
| Loans not counted | {n} loan without an amount owed isn't counted. / {n} loans without an amount owed aren't counted. | {n} pinjaman tanpa baki hutang tidak dikira. |
| Link | Add it on Commitments / Add them on Commitments | Tambah di Komitmen |

## 4. Split by when it can be used

| Where | English | Malay |
|---|---|---|
| Card heading | By when you can use it | Mengikut bila boleh digunakan |
| Group | Available now | Boleh guna sekarang |
| Group | Set purposes or later | Untuk tujuan tertentu atau kemudian |
| Group | Locked until 55 or 60 | Terkunci hingga umur 55 atau 60 |
| Group | Property and things | Hartanah dan barang |
| Bar text alternative | Of {own} you own: available now {a} ({pa}), set purposes or later {b} ({pb}), locked until 55 or 60 {c} ({pc}), property and things {d} ({pd}). | Daripada harta {own}: boleh guna sekarang {a} ({pa}), untuk tujuan tertentu atau kemudian {b} ({pb}), terkunci hingga umur 55 atau 60 {c} ({pc}), hartanah dan barang {d} ({pd}). |
| Group note: available now | Money you could take out or sell within days. | Wang yang boleh dikeluarkan atau dijual dalam beberapa hari. |
| Group note: set purposes | Can be used for set purposes, such as housing or education, or after a wait. | Boleh digunakan untuk tujuan tertentu seperti perumahan atau pendidikan, atau selepas tempoh tertentu. |
| Group note: locked | Can't be taken out until 55 or 60, except in cases the scheme sets. | Tidak boleh dikeluarkan sehingga umur 55 atau 60, kecuali dalam keadaan yang ditetapkan skim. |
| Group note: things | Worth what you could sell them for, at your own estimate. | Bernilai harga jualannya, mengikut anggaran anda sendiri. |

## 5. The list

| Where | English | Malay |
|---|---|---|
| Card heading | What you own | Harta anda |
| Edit link | Edit | Ubah |
| Edit link (screen readers) | Edit {name} | Ubah {name} |
| As at | As at {month year} | Pada {month year} |
| Stale (> 6 months) | Last updated {month year}. Worth checking. | Kemas kini terakhir {month year}. Elok disemak. |
| EPF accounts line | Persaraan {p} · Sejahtera {s} · Fleksibel {f} | Persaraan {p} · Sejahtera {s} · Fleksibel {f} |
| EPF not entered | Not entered yet | Belum dimasukkan |
| Units line | {units} units at {price} | {units} unit pada harga {price} |
| Gold line | {grams} g at {price} a gram | {grams} g pada harga {price} segram |
| Monthly line | Adding {amount} a month | Menambah {amount} sebulan |
| Linked loan | Yours after the loan: {equity} (owed {owed}) | Milik anda selepas pinjaman: {equity} (baki hutang {owed}) |
| Matured deposit | Matured on {date}; assumed renewed at the same rate | Matang pada {date}; dianggap diperbaharui pada kadar yang sama |
| Projection | At {age}: about {amount} in today's money | Pada umur {age}: kira-kira {amount} dalam nilai wang hari ini |
| Projection, own rate | At {age}: about {amount} in today's money, at your rate of {rate} a year | Pada umur {age}: kira-kira {amount} dalam nilai wang hari ini, pada kadar anda {rate} setahun |
| No rate | Add your own rate to see it at {age} | Masukkan kadar anda untuk melihatnya pada umur {age} |
| Latest declared (one scheme only, #281) | {scheme} paid {rate} for {year} ({body}, {date}) | {scheme} membayar {rate} bagi {year} ({body}, {date}) |
| Under the list | Projections use retirement age {age}. | Unjuran menggunakan umur persaraan {age}. |
| Simulator link | Try your own figures in the Simulator | Cuba angka anda sendiri dalam Simulator |
| List full (50) | You've added 50 items, the most this page keeps. Remove one to add another. | Anda telah menambah 50 item, had maksimum halaman ini. Buang satu untuk menambah yang lain. |

## 6. What you owe

| Where | English | Malay |
|---|---|---|
| Card heading | What you owe | Hutang anda |
| No amount owed | Amount owed not given | Baki hutang tidak dimasukkan |
| Link (all counted) | Change these on Commitments | Ubah di Komitmen |
| No commitments | Nothing owed is listed. Loans and cards you add on Commitments show here. | Tiada hutang disenaraikan. Pinjaman dan kad yang anda tambah di Komitmen dipaparkan di sini. |

## 7. Against your commitments (measures)

| Where | English | Malay |
|---|---|---|
| Card heading | Against your commitments | Berbanding komitmen anda |
| Months covered | Months of commitments covered | Bulan komitmen yang boleh ditampung |
| Months value | {n} months | {n} bulan |
| Months working | Available now {a} ÷ commitments {c} a month. | Boleh guna sekarang {a} ÷ komitmen {c} sebulan. |
| AKPK note (explainer) | AKPK's guidance is to keep 3 to 6 months of all your spending aside ({source}, {date}). This figure counts commitments only. | Panduan AKPK ialah menyimpan 3 hingga 6 bulan perbelanjaan ({source}, {date}). Angka ini mengira komitmen sahaja. |
| Households heading | Beside Malaysian households overall | Berbanding isi rumah Malaysia keseluruhan |
| Column | Yours | Anda |
| Column | Households | Isi rumah |
| Ratio 1 | Financial assets to debt | Aset kewangan berbanding hutang |
| Ratio 2 | Liquid financial assets to debt | Aset kewangan cair berbanding hutang |
| Households source | Households: Bank Negara Malaysia, Financial Stability Review {edition} ({date}). A reference, not a target. | Isi rumah: Bank Negara Malaysia, Tinjauan Kestabilan Kewangan {edition} ({date}). Sebagai rujukan sahaja. |
| Waterfall: take-home | Take-home pay | Gaji bersih |
| Waterfall: commitments | Commitments | Komitmen |
| Waterfall: saving | Saving and investing ({share} of take-home) | Simpanan dan pelaburan ({share} daripada gaji bersih) |
| Waterfall: last line | Left after saving and investing | Baki selepas simpanan dan pelaburan |
| Waterfall negative | Your commitments and saving add up to more than your take-home. | Komitmen dan simpanan anda melebihi gaji bersih. |
| No salary | Add your salary to see this against your take-home. | Masukkan gaji untuk melihatnya berbanding gaji bersih. |
| No salary link | Add your salary | Masukkan gaji |

## 8. How it's worked out

| Where | English | Malay |
|---|---|---|
| Disclosure title | How it's worked out | Cara ia dikira |
| Line | Each value is the one you typed, at its own date. Petawang doesn't grow it to today or look up prices. | Setiap nilai ialah yang anda taip, pada tarikhnya sendiri. Petawang tidak menaikkannya ke hari ini atau mencari harga. |
| Line | What you owe comes from Commitments: the amount still owed on each loan and card. | Hutang anda diambil daripada Komitmen: baki hutang setiap pinjaman dan kad. |
| Line | EPF is split by account: Fleksibel is available now, Sejahtera is for set purposes, Persaraan is locked until 55. | KWSP dibahagi mengikut akaun: Fleksibel boleh guna sekarang, Sejahtera untuk tujuan tertentu, Persaraan terkunci hingga umur 55. |
| Line | PRS is split 70% locked until 55 and 30% for set purposes, as the scheme keeps it. | PRS dibahagi 70% terkunci hingga umur 55 dan 30% untuk tujuan tertentu, seperti yang ditetapkan skim. |
| Line | "Liquid", as Bank Negara Malaysia counts it: deposits, unit trusts and shares. Not EPF. | "Cair", seperti dikira Bank Negara Malaysia: deposit, unit amanah dan saham. Bukan KWSP. |
| Line | Projections are in today's money, using the scheme's own last 10 years where it publishes them, or your own rate. | Unjuran dalam nilai wang hari ini, menggunakan rekod 10 tahun skim itu sendiri jika diterbitkan, atau kadar anda sendiri. |

## 9. Picker: "Add what you own"

| Where | English | Malay |
|---|---|---|
| Sheet title | What do you want to add? | Apa yang anda mahu tambah? |
| Group | Money and schemes | Wang dan skim |
| Group | Investments | Pelaburan |
| Group | Things | Barang |
| Note button | What is this? | Apa ini? |
| Note button (screen readers) | What is {kind}? | Apa itu {kind}? |
| Guides link in every note | More in the Savings and investments guides | Lagi dalam panduan Simpanan dan pelaburan |
| Cancel | Cancel | Batal |

Each choice: name · line, then its "What is this?" note.

| Choice | English | Malay |
|---|---|---|
| Bank account | Bank account · Savings or current account | Akaun bank · Akaun simpanan atau semasa |
| note | Money in a savings or current account. You can take it out any day. PIDM protects deposits up to RM 250,000 per person at each member bank. | Wang dalam akaun simpanan atau semasa. Boleh dikeluarkan bila-bila masa. PIDM melindungi deposit sehingga RM 250,000 bagi setiap orang di setiap bank ahli. |
| check | Is the bank licensed? Bank Negara Malaysia's list | Adakah bank ini berlesen? Senarai Bank Negara Malaysia |
| Fixed deposit | Fixed deposit · Money placed for a fixed time | Deposit tetap · Wang disimpan untuk tempoh tetap |
| note | Money placed with a bank for a fixed time at a fixed rate. Taking it out early can cost some of the interest or profit. | Wang disimpan di bank untuk tempoh dan kadar yang tetap. Mengeluarkannya lebih awal boleh mengurangkan faedah atau keuntungan. |
| EPF | EPF · Persaraan, Sejahtera and Fleksibel | KWSP · Persaraan, Sejahtera dan Fleksibel |
| note | Your EPF savings, by account, as the KWSP app shows them. Your salary's contributions are worked out from Salary. | Simpanan KWSP anda, mengikut akaun, seperti dalam aplikasi KWSP. Caruman daripada gaji dikira daripada Gaji. |
| ASNB | ASNB unit trust · ASB, ASM and other ASNB funds | Unit amanah ASNB · ASB, ASM dan dana ASNB lain |
| note | Units in a fund run by Amanah Saham Nasional Berhad. Fixed-price funds stay at RM 1 a unit and pay a yearly distribution. | Unit dalam dana Amanah Saham Nasional Berhad. Dana harga tetap kekal RM 1 seunit dan membayar agihan tahunan. |
| Tabung Haji | Tabung Haji · Savings with Lembaga Tabung Haji | Tabung Haji · Simpanan dengan Lembaga Tabung Haji |
| note | Savings with Lembaga Tabung Haji, which pays a yearly profit. Part may be kept for the hajj. | Simpanan dengan Lembaga Tabung Haji, yang membayar keuntungan tahunan. Sebahagiannya mungkin dikhaskan untuk haji. |
| SSPN | SSPN · Education savings with PTPTN | SSPN · Simpanan pendidikan dengan PTPTN |
| note | Savings for a child's higher education, run by PTPTN. It pays a yearly dividend, and what you put in can count for tax relief. | Simpanan untuk pengajian tinggi anak, dikendalikan oleh PTPTN. Ia membayar dividen tahunan, dan simpanan anda boleh dikira untuk pelepasan cukai. |
| PRS | PRS · Private Retirement Scheme | PRS · Skim Persaraan Swasta |
| note | A voluntary retirement fund. 70% stays until 55; 30% can be taken out once a year, with an 8% tax penalty. What you put in can count for tax relief. | Dana persaraan sukarela. 70% disimpan hingga umur 55; 30% boleh dikeluarkan setahun sekali, dengan penalti cukai 8%. Caruman anda boleh dikira untuk pelepasan cukai. |
| check | PRS providers: the Private Pension Administrator's list | Penyedia PRS: senarai Pentadbir Pencen Swasta |
| Unit trust | Unit trust · Other unit trust funds | Unit amanah · Dana unit amanah lain |
| note | Units in a fund that pools many people's money. Its price goes up and down with what the fund holds. | Unit dalam dana yang menghimpunkan wang ramai orang. Harganya naik turun mengikut aset dana. |
| check | Check a firm: the Securities Commission's Investment Checker | Semak syarikat: Investment Checker Suruhanjaya Sekuriti |
| Shares, ETFs or REITs | Shares, ETFs or REITs · On Bursa Malaysia or abroad | Saham, ETF atau REIT · Di Bursa Malaysia atau luar negara |
| note | A part of a company, a fund or a property trust, bought and sold on a stock exchange. The price changes every trading day. | Sebahagian syarikat, dana atau amanah hartanah, yang dibeli dan dijual di bursa saham. Harganya berubah setiap hari dagangan. |
| check | Check a firm: the Securities Commission's Investment Checker | Semak syarikat: Investment Checker Suruhanjaya Sekuriti |
| Gold | Gold · Bars, coins or a gold account | Emas · Jongkong, syiling atau akaun emas |
| note | Gold you hold, or gold kept for you in an account. Enter the grams and today's price a gram as you see it. | Emas dalam simpanan anda, atau emas yang disimpan untuk anda dalam akaun. Masukkan gram dan harga segram hari ini seperti yang anda lihat. |
| Property | Property · House, flat or land | Hartanah · Rumah, pangsapuri atau tanah |
| note | A home or land you own, at your own estimate of what it would sell for today. If it has a loan on Commitments, link it. | Rumah atau tanah milik anda, mengikut anggaran anda sendiri harga jualannya hari ini. Jika ada pinjaman di Komitmen, pautkannya. |
| Vehicle | Vehicle · Car or motorbike | Kenderaan · Kereta atau motosikal |
| note | A car or motorbike you own, at your own estimate of what it would sell for today. | Kereta atau motosikal milik anda, mengikut anggaran anda sendiri harga jualannya hari ini. |
| Other investment | Other investment · Anything not listed above | Pelaburan lain · Apa-apa yang tiada di atas |
| note | An investment not in this list, such as crypto or a share in a private business. | Pelaburan yang tiada dalam senarai ini, seperti kripto atau saham syarikat persendirian. |
| check | Before you pay anyone: the Securities Commission's Investor Alert List | Sebelum membuat bayaran: Senarai Amaran Pelabur Suruhanjaya Sekuriti |
| Other thing you own | Other thing you own · Jewellery, money lent and more | Barang lain milik anda · Barang kemas, wang dipinjamkan dan lain-lain |
| note | Something else you could sell, or money someone owes you. | Barang lain yang boleh dijual, atau wang yang orang lain berhutang kepada anda. |

## 10. Forms

### 10.1 Shared

| Where | English | Malay |
|---|---|---|
| Sheet title, adding | {kind} | {kind} |
| Name | Name (optional) | Nama (pilihan) |
| Name help | Anything that helps you tell it apart. | Apa-apa yang membantu anda mengenalinya. |
| Value | Value | Nilai |
| Value, things | What it would sell for today | Harga jualannya hari ini |
| Value help, things | Your own estimate. | Anggaran anda sendiri. |
| As at | As at | Pada |
| As at help | The month this value was true. This month unless you change it. | Bulan nilai ini betul. Bulan ini, kecuali anda mengubahnya. |
| Monthly | Adding a month (optional) | Ditambah sebulan (pilihan) |
| Monthly help | What you put in each month, if you do. | Jumlah yang anda masukkan setiap bulan, jika ada. |
| Own rate | Your rate a year (optional) | Kadar anda setahun (pilihan) |
| Own rate help, no record | Petawang doesn't suggest one. Without it, this isn't projected. | Petawang tidak mencadangkan kadar. Tanpanya, item ini tidak diunjurkan. |
| Own rate help, with record | Leave empty to use {scheme}'s own last 10 years. | Biarkan kosong untuk menggunakan rekod 10 tahun {scheme} sendiri. |
| Back to record | Use the published record | Guna rekod yang diterbitkan |
| Paid this year | Paid in so far in {year} (optional) | Dibayar setakat ini pada {year} (pilihan) |
| Paid this year help | Used on the Tax relief page. | Digunakan di halaman Pelepasan cukai. |
| Save | Save | Simpan |
| Remove | Remove | Buang |
| Remove (screen readers) | Remove {name} | Buang {name} |
| Cancel | Cancel | Batal |

### 10.2 Per kind

| Where | English | Malay |
|---|---|---|
| EPF intro | As your KWSP app shows them. Akaun Persaraan is the same figure as on Your map. | Seperti dalam aplikasi KWSP anda. Akaun Persaraan ialah angka yang sama di Peta anda. |
| EPF fields | Akaun Persaraan / Akaun Sejahtera / Akaun Fleksibel | Akaun Persaraan / Akaun Sejahtera / Akaun Fleksibel |
| EPF, 55 and over | Akaun 55 / Akaun Emas | Akaun 55 / Akaun Emas |
| EPF note | EPF always stays on the list. If an account is empty, leave it at 0.00. | KWSP sentiasa kekal dalam senarai. Jika akaun kosong, biarkan pada 0.00. |
| EPF age, none saved | Your age | Umur anda |
| EPF age help | EPF's accounts change at 55, so the form needs it. | Akaun KWSP berubah pada umur 55, jadi borang ini memerlukannya. |
| EPF monthly | Voluntary contribution a month (optional) | Caruman sukarela sebulan (pilihan) |
| EPF monthly help | Only what you add yourself, on top of your salary's EPF, which comes from Salary. | Hanya yang anda tambah sendiri, selain KWSP daripada gaji yang diambil daripada Gaji. |
| Total | Total | Jumlah |
| Units | Units | Unit |
| Grams | Grams | Gram |
| Price a unit | Price a unit | Harga seunit |
| Price a gram | Price a gram | Harga segram |
| Units help | Up to 4 decimal places. Type the price you see today: Petawang doesn't look prices up. | Sehingga 4 tempat perpuluhan. Taip harga yang anda lihat hari ini: Petawang tidak mencari harga. |
| ASNB question | Class B, paid after zakat? | Kelas B, dibayar selepas zakat? |
| ASNB help | Some ASNB accounts receive their distribution after zakat is deducted. | Sesetengah akaun ASNB menerima agihan selepas zakat ditolak. |
| FD rate | Rate a year | Kadar setahun |
| FD matures | Matures on | Matang pada |
| FD matured note | After it matures, Petawang assumes it's renewed at the same rate. You can change it. | Selepas matang, Petawang menganggap ia diperbaharui pada kadar yang sama. Anda boleh mengubahnya. |
| Property loan question | Is there a loan on it? | Adakah ia mempunyai pinjaman? |
| No loan option | No loan | Tiada pinjaman |
| Loan option | {name} (owed {owed}) | {name} (baki hutang {owed}) |
| Share | Your share | Bahagian anda |
| Share help | If you own it with someone, the part that's yours. | Jika dimiliki bersama, bahagian milik anda. |
| After saving a house or car loan (on Commitments) | Add this {property/vehicle} to What you own? | Tambah {hartanah/kenderaan} ini ke Harta anda? |
| SSPN withdrawn | Taken out so far in {year} (optional) | Dikeluarkan setakat ini pada {year} (pilihan) |

### 10.3 Errors

| Where | English | Malay |
|---|---|---|
| Value empty | Please enter the value, or remove this item. | Sila masukkan nilai, atau buang item ini. |
| Value 0 (not EPF) | Please enter an amount above RM 0.00, or remove this item. | Sila masukkan jumlah melebihi RM 0.00, atau buang item ini. |
| Value too high | {typed} is more than this page can keep (RM 100,000,000.00 an item). | {typed} melebihi had halaman ini (RM 100,000,000.00 setiap item). |
| EPF account too high | {typed} is more than this page can keep (RM 5,000,000.00 an account). | {typed} melebihi had halaman ini (RM 5,000,000.00 setiap akaun). |
| Units not a number | Please enter a number, such as 20 or 12.5. | Sila masukkan nombor, contohnya 20 atau 12.5. |
| Too many decimals | Please use up to 4 decimal places. | Sila gunakan sehingga 4 tempat perpuluhan. |
| As at in the future | Please choose this month or earlier. | Sila pilih bulan ini atau lebih awal. |
| Matures before start | Please choose a date after the deposit was placed. | Sila pilih tarikh selepas deposit dibuat. |
| Rate out of range, market | Please enter a rate from −50.00% to 50.00% a year. | Sila masukkan kadar antara −50.00% hingga 50.00% setahun. |
| Rate out of range, deposit or scheme | Please enter a rate of 0.00% or more. | Sila masukkan kadar 0.00% atau lebih. |
| EPF Konvensional below 2.50% | EPF Konvensional savings have a legal minimum dividend of 2.50% a year. | Simpanan KWSP Konvensional mempunyai dividen minimum 2.50% setahun mengikut undang-undang. |
| Rate below inflation | In today's money this falls, because {rate} is below the inflation figure used ({inflation}). | Dalam nilai wang hari ini, jumlah ini menurun kerana {rate} lebih rendah daripada inflasi yang digunakan ({inflation}). |

## 11. Simulator: top and settings

| Where | English | Malay |
|---|---|---|
| Page title (h1) | Simulator | Simulator |
| Intro | Try a retirement age, a salary increase and an amount to compare with, using what you've added on What you own. Everything is in today's money. Your map keeps EPF's own assumptions. | Cuba umur persaraan, kenaikan gaji dan jumlah untuk dibandingkan, menggunakan apa yang anda tambah di Harta anda. Semuanya dalam nilai wang hari ini. Peta anda kekal dengan andaian KWSP sendiri. |
| Settings heading | Your settings | Tetapan anda |
| Retirement age | Retirement age | Umur persaraan |
| Retirement age help | Above your age ({age}), up to 100. | Melebihi umur anda ({age}), sehingga 100. |
| Salary increase | Salary increase a year | Kenaikan gaji setahun |
| Salary increase help | For reference: the median monthly wage of Malaysian citizens rose from {a} in {y1} to {b} in {y2}, about {r} a year (DOSM). Not a forecast. | Sebagai rujukan: gaji bulanan median warganegara Malaysia naik daripada {a} pada {y1} kepada {b} pada {y2}, kira-kira {r} setahun (DOSM). Bukan ramalan. |
| Amount to compare | Amount to compare with (optional) | Jumlah untuk dibandingkan (pilihan) |
| Amount to compare help | Any amount you have in mind, such as what you'd like to have by then, in today's money. The chart marks it and shows the age it's reached. Petawang doesn't say whether it's enough. | Apa-apa jumlah yang anda fikirkan, contohnya jumlah yang anda harap ada pada masa itu, dalam nilai wang hari ini. Carta menandakannya dan menunjukkan umur ia dicapai. Petawang tidak menilai sama ada ia mencukupi. |
| Remove amount | Remove the amount | Buang jumlah |
| Inflation | Inflation a year | Inflasi setahun |
| Inflation help | Used to show everything in today's money. Starts at {rate}: the average of DOSM's yearly inflation rates from {y1} to {y2}. | Digunakan untuk menunjukkan semuanya dalam nilai wang hari ini. Bermula pada {rate}: purata kadar inflasi tahunan DOSM dari {y1} hingga {y2}. |
| Reset what-ifs | Go back to What you own's figures | Kembali kepada angka Harta anda |
| Rules line | Assumes today's EPF rules for every year. Nothing is taken out before the retirement age. | Menganggap peraturan KWSP hari ini untuk setiap tahun. Tiada pengeluaran sebelum umur persaraan. |
| No salary | Add your salary to include EPF contributions. Items that don't depend on salary still show. | Masukkan gaji untuk mengira caruman KWSP. Item yang tidak bergantung pada gaji masih dipaparkan. |
| Nothing to project | Add what you own to see it here. | Tambah harta anda untuk melihatnya di sini. |

## 12. Simulator: result, chart and table

| Where | English | Malay |
|---|---|---|
| Figure label | At {age}, in today's money | Pada umur {age}, dalam nilai wang hari ini |
| Range | Between {low} and {high} | Antara {low} dan {high} |
| Amount line | Amount to compare: {amount} | Jumlah untuk dibandingkan: {amount} |
| Reached earlier | Reached at {age} in the middle scenario. | Dicapai pada umur {age} dalam senario pertengahan. |
| Not reached | Not reached by {age} in the middle scenario. | Tidak dicapai sebelum umur {age} dalam senario pertengahan. |
| Retiring before 55 | EPF keeps growing by dividends only: about {a} at 55 and {b} at 60, when it can be taken out. | KWSP terus bertambah dengan dividen sahaja: kira-kira {a} pada umur 55 dan {b} pada umur 60, apabila boleh dikeluarkan. |
| Benchmark only at 60 | EPF's benchmark is for age 60, so it shows only when the retirement age is 60. | Penanda aras KWSP adalah untuk umur 60, jadi ia hanya dipaparkan apabila umur persaraan ialah 60. |
| Age not above | Your retirement age has to be above your age. Change it to see a projection. | Umur persaraan anda mesti melebihi umur anda. Ubahnya untuk melihat unjuran. |
| Above 75 | EPF contributions stop at 75; after that it grows by dividends only. | Caruman KWSP berhenti pada umur 75; selepas itu ia bertambah dengan dividen sahaja. |
| Chart name | Projection to {age} | Unjuran hingga umur {age} |
| Chart label | Retire at {age} | Bersara pada umur {age} |
| Chart label | Your amount | Jumlah anda |
| Legend | Everything included, middle | Semua yang dimasukkan, pertengahan |
| Legend | Low to high | Rendah hingga tinggi |
| Legend | EPF on its own | KWSP sahaja |
| Benchmark source | EPF's benchmarks at 60 (KWSP, {year} figure) | Penanda aras KWSP pada umur 60 (KWSP, angka {year}) |
| Benchmark names | Basic Savings / Adequate Savings / Enhanced Savings | Simpanan Asas / Simpanan Mencukupi / Simpanan Dipertingkat |
| Table caption | By age, in today's money | Mengikut umur, dalam nilai wang hari ini |
| Columns | Age / Low / Middle / High | Umur / Rendah / Pertengahan / Tinggi |
| Future ringgit line | In ringgit of that year: about {amount} | Dalam ringgit tahun tersebut: kira-kira {amount} |

## 13. Simulator: what's in it

| Where | English | Malay |
|---|---|---|
| Card heading | What's in it | Kandungannya |
| Include box (screen readers) | Include {name} | Masukkan {name} |
| Now line | Now {value} | Kini {value} |
| Monthly part | , adding {amount} a month | , menambah {amount} sebulan |
| Basis: EPF | EPF's last 10 years of dividends | Dividen KWSP 10 tahun lepas |
| Basis: scheme | {scheme}'s own last 10 years | Rekod 10 tahun {scheme} sendiri |
| Basis: savings | Bank Negara Malaysia's average savings rates, last 10 years | Purata kadar simpanan Bank Negara Malaysia, 10 tahun lepas |
| Basis: own rate | At your rate of {rate} a year | Pada kadar anda {rate} setahun |
| Basis: what-if rate | At a what-if rate of {rate} a year | Pada kadar andaian {rate} setahun |
| No record | No public record: add a rate here or on What you own | Tiada rekod awam: masukkan kadar di sini atau di Harta anda |
| Not projected | Not projected: a thing you own | Tidak diunjurkan: barang milik anda |
| Edit link | Edit on What you own | Ubah di Harta anda |
| What-if disclosure | Try other numbers here | Cuba angka lain di sini |
| What-if: extra | Extra a month | Tambahan sebulan |
| What-if: rate | Rate a year | Kadar setahun |
| What-if note | Only for trying out here: What you own keeps its own figures. | Hanya untuk dicuba di sini: Harta anda kekal dengan angkanya sendiri. |

## 14. Your map, Commitments and storage

| Where | English | Malay |
|---|---|---|
| Your map, EPF field note | Also shown on What you own, with your other EPF accounts. | Juga dipaparkan di Harta anda, bersama akaun KWSP anda yang lain. |
| Your map card | Net worth | Nilai bersih |
| Your map card line | Without EPF: {amount} | Tanpa KWSP: {amount} |
| Your map card link | See What you own | Lihat Harta anda |
| Your map link to Simulator | Try your own figures in the Simulator | Cuba angka anda sendiri dalam Simulator |
| Storage blocked | This browser isn't saving details, so what you add here stays only while this tab is open. | Pelayar ini tidak menyimpan butiran, jadi apa yang anda tambah di sini kekal hanya selagi tab ini dibuka. |
| Clear saved details (adds) | Also clears What you own and the Simulator's settings. | Turut mengosongkan Harta anda dan tetapan Simulator. |
| January prompt | It's a new year: add what you've paid in for {year}. | Tahun baharu: tambah jumlah yang anda bayar untuk {year}. |
| Prefilled link band | From a link: {n} items. Save to replace what you've added on What you own. | Daripada pautan: {n} item. Simpan untuk menggantikan apa yang anda tambah di Harta anda. |

## 15. Questions for the owner (answered 2026-12-12: all as recommended)

1. **(Q1) Access-group labels in Malay.** Drafts: "Boleh guna sekarang", "Untuk tujuan tertentu atau kemudian", "Terkunci hingga umur 55 atau 60", "Hartanah dan barang". Recommended: keep. The second is long; a shorter "Bertujuan atau kemudian" reads unnaturally.
2. **(Q2) "Net worth" in Malay.** "Nilai bersih" is in the glossary but unconfirmed. "Kekayaan bersih" is common in news but "kekayaan" is on the avoid list. Recommended: "Nilai bersih".
3. **(Q3) "Amount to compare with" in Malay.** "Jumlah untuk dibandingkan" (literal but clear) or "Jumlah perbandingan" (shorter, more formal). Recommended: "Jumlah untuk dibandingkan".
4. **(Q4) Shariah status in the ASNB note.** ASNB's own pages say its funds are declared "harus" by the fatwa councils; they never say "Shariah-compliant". Recommended: leave it out of the short note and cover it in the guide with ASNB's own wording and source, so the picker stays short and no scheme gets a religious label from Petawang.
5. **(Q5) "Simulator" in Malay.** "Simulator" is used as is in Malay (Kamus Dewan lists "simulator"); "Simulasi" names the activity, not the tool. Recommended: "Simulator" in both.
6. **(Q6) One term for the monthly figure.** The prototype's hero said "Left this month after commitments and saving", but the glossary term is "Left after saving and investing". Recommended: use the glossary term everywhere, with "this month" only in the hero, so the same figure never has two names.

## Notes for the builder

- Every string ships in both languages together; add the new modules to `malay-wording.test.ts` MODULES/SAMPLES.
- The PIDM figure (RM 250,000), PRS 8% penalty and 70/30 split, DOSM figures and BNM ratios are checked again in "Check the figures the build will use against their sources" (#302) before code.
- Link targets for "check" lines are in what-you-own-proposal.md §8a; use the final addresses from what-you-own-source-check.md (BNM's list of regulatees now redirects to /directories/; PPA's providers page to /prs-fund/list-of-schemes-funds/prs-providers/).
- Source check (#302) changes: the 61% emergency-cash figure is BNM's Financial Capability and Inclusion Demand Side Survey 2024 (in BNM's Annual Report 2024), credit BNM, not FEN; the inflation start figure is Petawang's average of DOSM's yearly rates, never called a DOSM figure; the wage range needs both years in the same scope (citizens) before it ships; the AKPK "3 to 6 months" line is pending the owner (see #302).

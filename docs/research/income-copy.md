# Income: every new or changed string in English and Malay

Ticket: [Income: English and Malay copy](https://github.com/alserembani94/financial-calculator/issues/688), on the map [one Income page for everyone](https://github.com/alserembani94/financial-calculator/issues/676). Approved by Atif on 3 January 2027, with no changes to the draft. What strings exist comes from the map's closed tickets.

The Malay is written from the meaning, not line by line (brand.md, Malay voice). `{x}` marks a value the app fills in. Lines not listed stay as they are today. An employee sees today's words, apart from the page's name and the first question.

For the build: a test checks the Malay against the words CONTEXT.md avoids. "Pendapatan" (avoided only for a salary) and "tip" (avoided only for an Insight) need allowing here.

## 1. The page's name

| Where | English | Malay |
| --- | --- | --- |
| Menu, heading | Income | Pendapatan |
| In a sentence | your Income page | halaman Pendapatan |
| Line in the menu | What you have each month, and what comes off it | Duit yang anda ada setiap bulan, dan apa yang ditolak |
| Title in search results | Salary and self-employed income calculator for Malaysia | Kalkulator gaji dan pendapatan bekerja sendiri |
| Description in search results | See what you have each month in Malaysia: take-home pay after EPF, SOCSO, EIS and PCB, or what's in hand after costs if you work for yourself. Uses {2027} rules. | Lihat wang yang anda ada setiap bulan: gaji bersih selepas KWSP, PERKESO, SIP dan PCB, atau baki selepas kos jika anda bekerja sendiri. Menggunakan peraturan tahun {2027}. |
| About text, one sentence | Enter your salary, or what you earn working for yourself, and see your breakdown. | Masukkan gaji, atau pendapatan jika anda bekerja sendiri, dan lihat pecahannya. |

## 2. The form

| Where | English | Malay |
| --- | --- | --- |
| First question | How are you paid? | Bagaimana anda bekerja? |
| Answer | By an employer | Dengan majikan |
| Answer | I work for myself | Bekerja sendiri |
| Under it, for both | Have both a job and your own work? Petawang can't add them together yet, and the tax shown for one alone would be too low. | Bekerja dengan majikan dan bekerja sendiri juga? Petawang belum boleh mengira kedua-duanya sekali, dan cukai yang ditunjukkan untuk satu sahaja terlalu rendah. |
| Under the year | Each year keeps its own income, costs, EPF and SOCSO plan. | Pendapatan, kos, KWSP dan pelan PERKESO disimpan berasingan bagi setiap tahun. |
| A year not filled in yet | Same as {2026} for now. Change it if {2027} is different. | Buat masa ini, sama seperti tahun {2026}. Ubah jika tahun {2027} berbeza. |
| Question | How do you get your work? | Dari mana datangnya kerja anda? |
| Under it | This decides which SOCSO rule applies. | Jawapan ini menentukan peraturan PERKESO yang digunakan. |
| Answer | Customers or clients pay me directly | Pelanggan atau klien membayar saya terus |
| Answer | Driving or delivery, through an app | Memandu atau membuat penghantaran, melalui aplikasi |
| Answer | Other work through an app, such as cleaning | Kerja lain melalui aplikasi, seperti pembersihan |
| Answer | Taxi, bus, goods transport or hawking, without an app | Teksi, bas, mengangkut barang atau menjaja, tanpa aplikasi |
| Hint for two kinds of work | Do more than one? Choose one that requires a SOCSO plan, if any does. Other work can need a plan of its own, which isn't counted here. | Buat lebih daripada satu? Pilih yang mewajibkan pelan PERKESO, jika ada. Kerja yang lain mungkin memerlukan pelan sendiri, yang tidak dikira di sini. |
| Question | Enter your figures for | Masukkan angka untuk |
| Answers | A usual month · A whole year | Bulan biasa · Setahun |
| Under it, month | If your income goes up and down, use an average. It's counted 12 times for the year's tax. | Jika pendapatan anda tidak tetap, gunakan purata. Angka ini dikira 12 kali untuk cukai setahun. |
| Under it, year | Each month shows a twelfth of it. | Setiap bulan menunjukkan satu perdua belas daripadanya. |
| Field | Income a month · Income a year | Pendapatan sebulan · Pendapatan setahun |
| Under it | What customers pay you, before costs. | Apa yang dibayar oleh pelanggan, sebelum ditolak kos. |
| Under it, app work | What the apps pay you after their commission, with tips and bonuses. Add all your apps together. | Apa yang dibayar oleh aplikasi selepas komisen mereka, termasuk tip dan bonus. Jumlahkan semua aplikasi anda. |
| Field | Costs of the work a month · a year | Kos kerja sebulan · setahun |
| Under it | Such as stock, rent and tools: the work part only. Leave out your own pay, and loan payments, which go in Commitments. | Seperti stok, sewa dan alatan: bahagian untuk kerja sahaja. Jangan masukkan bayaran kepada diri sendiri, atau ansuran pinjaman, yang dimasukkan di Komitmen. |
| Under it, app work | Such as petrol, servicing and insurance: the work part only. Leave out loan payments, which go in Commitments. | Seperti petrol, servis dan insurans: bahagian untuk kerja sahaja. Jangan masukkan ansuran pinjaman, yang dimasukkan di Komitmen. |
| Error | Please enter RM10,000,000 a year or less | Sila masukkan jumlah tidak melebihi RM10,000,000 setahun |
| Error, nothing typed | Please enter your income | Sila masukkan pendapatan anda |

### The EPF and SOCSO card

| Where | English | Malay |
| --- | --- | --- |
| Heading | EPF and SOCSO | KWSP dan PERKESO |
| Field | EPF you put in a month · a year | Caruman KWSP anda sebulan · setahun |
| Under it | Voluntary. Leave it at RM0 if you don't contribute. | Sukarela. Biarkan RM0 jika anda tidak mencarum. |
| Error | EPF takes up to RM100,000 a year in voluntary contributions | KWSP menerima caruman sukarela sehingga RM100,000 setahun |
| Field | SOCSO plan | Pelan PERKESO |
| Choices | No plan · Plan {1}: {RM157.20} a year | Tiada pelan · Pelan {1}: {RM157.20} setahun |
| Under it, paid directly | PERKESO treats its self-employed scheme (LINDUNG Kendiri) as voluntary for this work. | PERKESO menganggap skim untuk orang yang bekerja sendiri (LINDUNG Kendiri) sebagai sukarela bagi kerja ini. |
| Under it, app work | Required for work through an app. Apps that have started take 1.25% of each job toward it, and that can run ahead of the plan's yearly price. | Wajib bagi kerja melalui aplikasi. Aplikasi yang sudah memulakannya memotong 1.25% daripada setiap tugasan untuk pelan ini, dan jumlah potongan boleh melebihi harga pelan setahun. |
| Under it, without an app | Required for this work. You choose the plan and pay PERKESO yourself. | Wajib bagi kerja ini. Anda memilih pelan dan membayar PERKESO sendiri. |
| Other app work, 2025 | It was voluntary in 2025. It's required from 31 March 2026. | Sukarela pada tahun 2025. Wajib mulai 31 Mac 2026. |

## 3. The result on Income

| Where | English | Malay |
| --- | --- | --- |
| Main figure | In hand, before tax | Baki sebelum cukai |
| With its unit | In hand, before tax, in a usual month | Baki sebelum cukai pada bulan biasa |
| Under it | After costs · {2027} rules | Selepas kos · peraturan tahun {2027} |
| Under it, SOCSO required | After costs and SOCSO · {2027} rules | Selepas kos dan PERKESO · peraturan tahun {2027} |
| The year's tax | The year's tax of about {RM5,833.00} is still to be paid from this. | Cukai setahun, lebih kurang {RM5,833.00}, belum ditolak daripada baki ini. |
| No tax | No tax to pay for the year on these figures. | Tiada cukai untuk tahun ini berdasarkan angka ini. |
| Link after it | See how it's worked out on Tax relief | Lihat cara ia dikira di Pelepasan cukai |
| Costs above income, title | Your costs are more than your income | Kos anda melebihi pendapatan |
| Its line | There's no tax on a loss. SOCSO still counts if you have a plan. | Tiada cukai jika rugi. PERKESO masih dikira jika anda ada pelan. |
| List | Income · Costs of the work · SOCSO | Pendapatan · Kos kerja · PERKESO |
| By SOCSO | Required for this work. Plan {1} is {RM157.20} a year. | Wajib bagi kerja ini. Pelan {1} berharga {RM157.20} setahun. |
| By the total | Commitments starts from this. | Komitmen bermula daripada angka ini. |
| Second card | What you choose to put aside | Apa yang anda pilih untuk ketepikan |
| EPF | Your own EPF savings. No employer adds a share for this work. | Simpanan KWSP anda sendiri. Tiada caruman majikan bagi kerja ini. |
| EPF, under 60 | Once you've registered for i-Saraan, the government can add 20%, up to RM500 a year and RM5,000 in a lifetime. It isn't counted here. | Jika anda mendaftar i-Saraan, kerajaan boleh menambah 20%, sehingga RM500 setahun dan RM5,000 seumur hidup. Jumlah ini tidak dikira di sini. |
| SOCSO, a plan chosen | Plan {2} is {RM232.80} a year. | Pelan {2} berharga {RM232.80} setahun. |
| SOCSO, no plan | No plan, so no SOCSO cover for a work injury. | Tiada pelan, jadi tiada perlindungan PERKESO untuk kecederaan kerja. |
| Second total | In hand after these, before tax | Baki selepas ini, sebelum cukai |
| Under it | These are your choice, so DSR doesn't count them. | Ini pilihan anda, jadi DSR tidak mengambil kira jumlah ini. |

## 4. When nothing is saved

| Where | English | Malay |
| --- | --- | --- |
| Buttons and links, every page | Add your income | Masukkan pendapatan |
| Commitments, title | Add your income to compare | Masukkan pendapatan untuk membandingkan |
| Commitments, line | Your commitments are listed with their totals. Add your income to see what's left after them. | Komitmen anda disenaraikan bersama jumlahnya. Masukkan pendapatan untuk melihat baki selepas semuanya dibayar. |
| Tax relief, title | Add your income to see the tax | Masukkan pendapatan untuk melihat cukainya |
| Tax relief, line | Your reliefs and their limits are listed below. The tax needs your income. | Pelepasan anda dan hadnya disenaraikan di bawah. Cukai hanya dapat dikira dengan pendapatan anda. |
| What you own | Add your income to see this against what you have each month. | Masukkan pendapatan untuk membandingkannya dengan wang yang anda ada setiap bulan. |
| Simulator, title | Add your income for EPF | Masukkan pendapatan untuk mengira KWSP |
| Simulator, line | Add your income to include EPF contributions. Items that don't depend on it still show. | Caruman KWSP hanya dikira jika pendapatan dimasukkan. Item lain tetap dipaparkan. |
| Your map, welcome | Your map brings together what you add on each page. Start with Income. | Peta anda menghimpunkan apa yang anda masukkan di setiap halaman. Mulakan dengan Pendapatan. |
| Your map, left | Add your income and age to see what's left after commitments. | Masukkan pendapatan dan umur untuk melihat baki selepas komitmen. |
| Your map, take-home | Add your income and age to see what you have each month. | Masukkan pendapatan dan umur untuk melihat wang yang anda ada setiap bulan. |
| Your map, EPF | Add your income to see where your EPF retirement savings could be at 60. | Masukkan pendapatan untuk melihat anggaran simpanan persaraan KWSP anda pada umur 60. |
| Your map, tax | Add your income and age to see your tax for the year. | Masukkan pendapatan dan umur untuk melihat cukai setahun anda. |

## 5. Commitments, for people who work for themselves

| Where | English | Malay |
| --- | --- | --- |
| What's left | From {RM8,500.00} in hand, before tax, after {RM2,620.00} of commitments | Daripada baki sebelum cukai {RM8,500.00}, selepas komitmen {RM2,620.00} |
| More than what's in hand | Your commitments are {RM200.00} a month more than you have in hand. | Komitmen anda {RM200.00} sebulan lebih daripada baki sebelum cukai. |
| The year's tax | The year's tax of about {RM5,833.00} isn't taken off. That's about {RM486.00} a month. | Cukai setahun, lebih kurang {RM5,833.00}, belum ditolak. Itu kira-kira {RM486.00} sebulan. |
| Where it comes from | Uses {2027} rules and your figures on your Income page. | Menggunakan peraturan tahun {2027} dan angka anda di halaman Pendapatan. |
| Counting twice | Leave out work costs you've already entered on your Income page. | Jangan masukkan kos kerja yang sudah ada di halaman Pendapatan. |
| DSR, the figure | {32.69%} of what you have in hand, after a twelfth of the year's tax, goes to loans and credit. | {32.69%} daripada baki anda, selepas ditolak satu perdua belas cukai setahun, digunakan untuk pinjaman dan kredit. |
| DSR, how it's worked out | Loans and credit a month ({RM2,620.00}) divided by what you have in hand after a twelfth of the year's tax ({RM8,013.92}). BNM and PIDM use net income, which is after tax. The tax is counted before zakat. EPF you choose to pay isn't taken off. | Pinjaman dan kredit sebulan ({RM2,620.00}) dibahagi dengan baki anda selepas ditolak satu perdua belas cukai setahun ({RM8,013.92}). BNM dan PIDM menggunakan pendapatan selepas cukai. Cukai dikira sebelum ditolak zakat. Caruman KWSP yang anda pilih sendiri tidak ditolak. |
| DSR, lenders | Lenders count self-employed income in their own ways, so their DSR can differ. | Setiap pemberi pinjaman ada cara sendiri untuk mengira pendapatan orang yang bekerja sendiri, jadi DSR mereka boleh berbeza. |
| NDI, how it's worked out | What you have in hand after a twelfth of the year's tax ({RM8,013.92}), minus loans and credit a month ({RM2,620.00}). | Baki anda selepas ditolak satu perdua belas cukai setahun ({RM8,013.92}), tolak pinjaman dan kredit sebulan ({RM2,620.00}). |
| No measures | DSR and NDI need an amount above RM0 in hand. | DSR dan NDI hanya dapat dikira jika baki anda melebihi RM0. |

## 6. Tax relief, for people who work for themselves

| Where | English | Malay |
| --- | --- | --- |
| Result | Tax to pay when you file | Cukai yang perlu dibayar semasa mengisi borang cukai |
| Result, some paid | Tax left to pay when you file | Baki cukai yang perlu dibayar semasa mengisi borang cukai |
| Result, too much paid | Possible refund when you file | Anggaran bayaran balik semasa mengisi borang cukai |
| Under it | Form B for {2027} is due by 30 June {2028}. | Borang B bagi tahun {2027} perlu dihantar sebelum atau pada 30 Jun {2028}. |
| Year passed | Form B for {2025} was due by 30 June {2026}. | Tarikh akhir Borang B bagi tahun {2025} ialah 30 Jun {2026}. |
| No tax | Form B still needs filing if you have business income. | Borang B masih perlu dihantar jika anda ada pendapatan perniagaan. |
| Where it comes from | Uses {2027} rules, and your {2027} figures on your Income page. | Menggunakan peraturan tahun {2027}, dan angka tahun {2027} di halaman Pendapatan. |
| The steps | Income for the year · Less costs of the work · Profit for the year | Pendapatan setahun · Tolak kos kerja · Untung setahun |
| The steps, last | Less CP500 paid · Tax left to pay | Tolak CP500 yang sudah dibayar · Baki cukai yang perlu dibayar |
| Already counted | {RM18,150.00} already counted from your Income page | {RM18,150.00} sudah dikira daripada halaman Pendapatan |
| EPF | What you chose to put in, up to RM4,000. | Caruman pilihan anda, sehingga RM4,000. |
| EPF above RM4,000 | Up to RM4,000. The rest shares life insurance's RM3,000. | Sehingga RM4,000. Selebihnya berkongsi had RM3,000 insurans hayat. |
| SOCSO row | SOCSO's self-employed scheme | Skim bekerja sendiri PERKESO |
| SOCSO, required transport, delivery, hawking | New from 2027. Shares the RM350 limit with SOCSO and EIS from a job. | Baharu mulai tahun 2027. Berkongsi had RM350 dengan PERKESO dan SIP daripada gaji. |
| SOCSO, other work | New from 2027, up to RM150. | Baharu mulai tahun 2027, sehingga RM150. |
| SOCSO before 2027 | SOCSO's self-employed scheme has no relief for {2026}. It starts from 2027. | Tiada pelepasan bagi skim bekerja sendiri PERKESO pada tahun {2026}. Ia bermula pada tahun 2027. |
| Link | Change these on your Income page | Ubah di halaman Pendapatan |
| Question | Have you paid any of it already? | Sudah bayar sebahagian daripadanya? |
| Field | CP500 instalments paid for {2027} | Ansuran CP500 yang dibayar bagi tahun {2027} |
| Under it | Leave it at RM0 if LHDN didn't send you a CP500. An instalment due on 1 January {2028} counts for {2027}. | Biarkan RM0 jika LHDN tidak menghantar CP500. Ansuran yang perlu dibayar pada 1 Januari {2028} dikira bagi tahun {2027}. |
| Card | How the tax gets paid | Cara cukai ini dibayar |
| Its first line | Nobody takes it from your income each month, as an employer does with PCB. | Tiada sesiapa memotongnya daripada pendapatan anda setiap bulan, seperti majikan memotong PCB. |
| Part | If LHDN sends you a CP500 | Jika LHDN menghantar CP500 |
| Its line | It's LHDN's estimate of your tax, usually paid in six instalments from March. You can ask LHDN to change the amount by 30 June, and again by 31 October. | Ini anggaran cukai anda oleh LHDN, biasanya dibayar dalam enam ansuran mulai Mac. Anda boleh memohon pindaan jumlahnya sebelum atau pada 30 Jun, dan sekali lagi sebelum atau pada 31 Oktober. |
| Part | If you didn't get one | Jika anda tidak menerimanya |
| Its line | This can happen in your first year. The whole year's tax is then due with Form B. | Ini boleh berlaku pada tahun pertama. Seluruh cukai setahun perlu dibayar bersama Borang B. |
| Part | Paying a balance in parts | Membayar baki secara ansuran |
| Its line | LHDN's e-Ansuran, on MyTax, can split RM300 or more into two to six payments. LHDN can still add its increase for paying late. | e-Ansuran LHDN di MyTax boleh membahagikan baki RM300 atau lebih kepada dua hingga enam bayaran. LHDN masih boleh mengenakan kenaikan cukai kerana lewat bayar. |
| Part | After your first year | Selepas tahun pertama |
| Its line | The first whole bill and the next year's CP500 can come close together. | Bayaran penuh yang pertama dan CP500 tahun berikutnya boleh tiba hampir serentak. |

## 7. What you own, Simulator, Your map and Pay changes

| Where | English | Malay |
| --- | --- | --- |
| What you own, EPF form | You put in {RM500.00} a month, from your Income page. | Anda mencarum {RM500.00} sebulan, daripada halaman Pendapatan. |
| Link | Change it on your Income page | Ubah di halaman Pendapatan |
| EPF projection | Counts what you put in yourself each year. There's no employer's share, and i-Saraan isn't counted. | Mengambil kira caruman anda sendiri setiap tahun. Tiada caruman majikan, dan i-Saraan tidak dikira. |
| EPF projection, RM0 | You're not putting anything in, so only what's there now grows. | Anda tidak mencarum, jadi hanya baki sedia ada yang bertambah. |
| Saving's share | Saving and investing ({5.88%} of what's in hand) | Simpanan dan pelaburan ({5.88%} daripada baki sebelum cukai) |
| Simulator, in place of the salary increase | Your own EPF contributions stay at today's buying power. | Kuasa beli caruman KWSP anda dianggap kekal seperti hari ini. |
| Your map, tile | In hand, before tax | Baki sebelum cukai |
| Under it | The year's tax of about {RM5,833.00} isn't taken off | Cukai setahun, lebih kurang {RM5,833.00}, belum ditolak |
| Your map, tax tile | Tax to pay when you file for {2027}. An estimate from what's saved. | Anggaran cukai yang perlu dibayar bagi tahun {2027}, dikira daripada apa yang anda simpan. |
| Your map, from 60 | No projection from 60: EPF's tiers are measured at 60. | Tiada unjuran mulai umur 60, kerana tahap simpanan KWSP diukur pada umur itu. |
| Pay changes, title | Pay changes is for a salary from an employer | Perubahan gaji adalah untuk gaji daripada majikan |
| Its line | For {2027}, you chose "I work for myself". Any changes you saved here are kept. | Bagi tahun {2027}, anda memilih "Bekerja sendiri". Perubahan yang anda simpan di sini masih ada. |
| Button | Go to your Income page | Pergi ke halaman Pendapatan |

## 8. Links, guides, the article and the AI tools

| Where | English | Malay |
| --- | --- | --- |
| Link band, for someone who works for themselves | These details are for someone paid by an employer. Saving them switches {2027} to "By an employer". Your own-work figures are kept. | Butiran ini untuk orang yang bekerja dengan majikan. Jika disimpan, tahun {2027} bertukar kepada "Dengan majikan". Angka kerja sendiri anda masih disimpan. |
| SOCSO guide | Work for yourself? You choose a plan and pay PERKESO yourself. Some kinds of work require one. | Bekerja sendiri? Anda memilih pelan dan membayar PERKESO sendiri. Sesetengah kerja mewajibkannya. |
| EIS guide | EIS is for employees only. There's none to pay if you work for yourself. | SIP hanya untuk pekerja yang ada majikan. Tiada caruman SIP jika anda bekerja sendiri. |
| PCB guide | Work for yourself? There's no PCB. Your tax is worked out for the whole year, and paid when you file or through CP500. | Bekerja sendiri? Tiada PCB. Cukai anda dikira untuk setahun, dan dibayar semasa mengisi borang cukai atau melalui CP500. |
| Link after each | See your Income page | Lihat halaman Pendapatan |
| Budget 2027 article | … when the Income page tells you … | The page's name only: "halaman Pendapatan" |
| AI tools | This is for people paid by an employer. It can't work out figures for someone who works for themselves. Petawang's Income page can: {link}. | Alat ini untuk orang yang bekerja dengan majikan. Ia tidak dapat mengira bagi orang yang bekerja sendiri. Halaman Pendapatan Petawang boleh: {pautan}. |

## 9. Sources shown

| Fact | Publisher and page | Last read |
| --- | --- | --- |
| SOCSO plans and prices | PERKESO, LINDUNG Kendiri | 2 January 2027 |
| SOCSO for app work | Gig Workers Act 2025 (Act 872) and PERKESO's FAQ 2/2026 | 30 December 2026 |
| i-Saraan | KWSP, i-Saraan | 30 December 2026 |
| CP500 and paying a balance | LHDN | 30 December 2026 |
| SOCSO relief from 2027 | Finance Act 2026 (Act 890), s.6(a)(v) | 2 January 2027 |

Read each again before the build, and show that day's date.

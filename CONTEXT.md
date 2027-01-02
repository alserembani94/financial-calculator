# Petawang

A personal finance discovery web app that helps people discover their own financial picture from public, scattered information, starting with their salary. It educates and compares; it doesn't advise or sell.

## Language

Each term also gives the Malay term the Malay pages use (_Malay_) and the Malay words to avoid. A Malay term means exactly what its English definition says, even where common use is broader.

### Salary

**Income**:
The page now called Salary, once it also serves people who work for themselves. It names the page, never an amount: in a sentence, "your Income page". An employee's amounts keep their own words below. Decided (#677), not built yet.
_Malay_: pendapatan (in a sentence, "halaman Pendapatan")

**Details**:
The facts about the person that a breakdown or projection is worked out from: gross salary, other pay, age, marital status, children under 18, and their EPF retirement savings now (optional; only a projection uses it).
_Avoid_: inputs, profile, settings
_Malay_: butiran
_Avoid in Malay_: profil, tetapan, input

**Option**:
A choice about how a breakdown is worked out, rather than a fact about the person: the financial year, whether SKBBK is included, whether zakat is shown, and whether zakat counts PPZ's deduction for a wife. Options sit with the breakdown, not in the Details. A projection has its own option: whether the EPF savings are conventional or Syariah, which sets the dividend record it uses. It sits beside the EPF savings it describes, so it can be chosen before a figure is entered.
_Avoid_: setting, preference, toggle
_Malay_: pilihan
_Avoid in Malay_: tetapan, suis, keutamaan

**Gross salary**:
A person's regular monthly salary before deductions, without allowances, overtime or bonus.
_Avoid_: basic pay, income, wage
_Malay_: gaji kasar (as defined here: without allowances, overtime or bonus, though common use often includes them)
_Avoid in Malay_: upah, saraan, pendapatan, gaji pokok

**Other pay**:
What an employer usually pays every month on top of the gross salary: allowances, usual overtime and usual commission. Not a bonus, a one-off payment, or claims for money already spent.
_Avoid_: extras, additional income, benefits
_Malay_: elaun dan bayaran tambahan; the button that adds it is just "Tambah bayaran tambahan" (draft; not "tambahan gaji", which reads as a pay rise, and never "bayaran lain", which Commitments uses for payments going out)
_Avoid in Malay_: pendapatan sampingan

**Usual month**:
A typical month for someone whose pay varies: the month other pay is entered for, and the month the breakdown shows once there's other pay.
_Avoid_: average month, normal month
_Malay_: bulan biasa (draft)

**Usual overtime**, **Usual commission**:
The overtime or commission of a usual month, entered as one amount each. EPF isn't taken from overtime; every deduction counts commission.
_Avoid_: OT, incentive
_Malay_: bayaran kerja lebih masa, komisen (draft; "kerja lebih masa" alone only as a payslip line)

**Total pay**:
Gross salary and all other pay, a month. Each deduction counts its own part of it: overtime isn't in EPF's, and an allowance is in or out as its payslip says.
_Avoid_: total income, gross pay
_Malay_: jumlah gaji (draft)
_Avoid in Malay_: jumlah pendapatan

**Prefilled link**:
A link to a Petawang page that carries Details, Options, commitments and what the person owns after the `#`, so the page opens already filled in. Anyone can make one, an AI included; Petawang doesn't check where the values came from. A link carries only the crucial part of each commitment, its kind and amount, and of each thing owned, its type and value; the person adds the rest on the page.
_Avoid_: share link, deep link, magic link, AI link
_Malay_: pautan isi awal
_Avoid in Malay_: pautan kongsi, pautan pintas

**Unsaved details**:
Details, Options, commitments and what the person owns that a prefilled link brought into this browser tab and the person hasn't saved. They're shown in place of saved Details (and of the saved commitments, or the saved What you own list or EPF accounts, when the link carried any) until the person saves or discards them, and they're never saved without being asked.
_Avoid_: draft, preview session, temporary details, shared details
_Malay_: butiran belum disimpan
_Avoid in Malay_: draf, butiran sementara, butiran dikongsi

**Calculator tool**:
Petawang's breakdown offered to AI assistants as a tool they call with the figures a person gave them. Petawang works the breakdown out, sends it back and keeps nothing. It's the only way a person's figures reach Petawang; what anyone types on Petawang's own pages never leaves their device.
_Avoid_: API, endpoint, MCP (in anything people read), AI feature, integration
_Malay_: alat pengiraan (a draft for Atif's review; not "kalkulator", which reads as Petawang's pages)

**Petawang skill**:
A file of instructions a person adds to their own AI assistant. It tells the assistant when to use Petawang, what to ask, and how to give the answer: with the calculator tool, a prefilled link or a page's address. It works nothing out and holds no rates.
_Avoid_: plugin, extension, prompt pack, AI feature
_Malay_: kemahiran Petawang (a draft for Atif's review)

**Breakdown**:
The split of a gross salary, and any other pay, into the employee's statutory deductions (EPF, SOCSO, EIS, PCB), take-home, and the employer's contributions.
_Avoid_: payslip, summary
_Malay_: pecahan gaji
_Avoid in Malay_: slip gaji, ringkasan

**Take-home**:
Total pay less the employee's EPF, SOCSO, EIS and PCB for the month. With no other pay, total pay is the gross salary.
_Avoid_: net pay, net income, bring-home
_Malay_: gaji bersih (as defined here: only EPF, SOCSO, EIS and PCB taken off, though common use takes off every payslip deduction)
_Avoid in Malay_: gaji bawa pulang, pendapatan bersih

**In hand, before tax**:
What someone who works for themselves has in a usual month: income less the costs of the work, and less SOCSO when their work requires a plan. The year's tax hasn't been taken off, because nobody deducts it monthly. EPF or SOCSO they choose to pay isn't taken off either. Decided for the Income page (#679), not built yet.
_Avoid_: take-home, net income, left after deductions, profit (which is before SOCSO)
_Malay_: baki sebelum cukai
_Avoid in Malay_: pendapatan bersih

**Works for themselves**:
Someone whose income comes from their own business, freelance work, trade or gig work, not from an employer. On the Income page they choose "I work for myself", for each year. Decided (#688), not built yet.
_Avoid_: self-employed user, non-employee, side hustler
_Malay_: bekerja sendiri

**Costs of the work**:
What someone who works for themselves spends to earn their income, the work part only. Loan payments are Commitments, and what they pay themselves isn't a cost. Decided (#688), not built yet.
_Avoid_: expenses, deductions, overheads
_Malay_: kos kerja

**SOCSO plan**:
One of the four plans in SOCSO's self-employed scheme (LINDUNG Kendiri), each with its own yearly price. Some kinds of work require one; for the rest, PERKESO treats it as voluntary. Decided (#688), not built yet.
_Avoid_: SOCSO package, SOCSO tier, insurance
_Malay_: pelan PERKESO

**Employer's total cost**:
Total pay plus the employer's EPF, SOCSO and EIS for the month: what employing the person costs the employer.
_Avoid_: cost to company, CTC, total package
_Malay_: jumlah kos majikan
_Avoid in Malay_: kos kepada syarikat, CTC, pakej

**Financial year**:
The calendar year whose statutory rules a breakdown uses. It's an option, and only years whose rules are law can be picked.
_Avoid_: tax year, assessment year
_Malay_: tahun ("peraturan tahun 2026")
_Avoid in Malay_: tahun taksiran, tahun kewangan, tahun cukai

**Education page**:
A page that explains one statutory scheme (EPF, SOCSO, EIS or PCB) from its published rules: who pays, how much, its publisher and when it was checked. It isn't a section, and it never advises.
_Avoid_: guide, article, blog
_Malay_: halaman penerangan
_Avoid in Malay_: panduan, blog
Not "artikel" either: that is an Article's Malay term (#166).
The menus group these pages under **Guides** ("Panduan", #191): the group's name, never one page's.

**Article**:
A dated piece by one or more named authors on personal finance in Malaysia, written for people who use Petawang. It may explain a change, such as a budget, and how it affects Petawang's numbers, or any other topic that helps readers understand their money. It educates and never advises: quoted advice is attributed and never the article's own. An education page is not an article.
_Avoid_: blog post, news
_Malay_: artikel
_Avoid in Malay_: catatan blog, berita

### Pay changes

**Pay changes**:
What was different about a person's pay in one calendar year, and the page that shows it. If next January's payslip will still have it, it belongs on Salary; if not, it belongs here. It never changes another page (ADR-0012).
_Avoid_: your year, pay history, salary timeline
_Malay_: perubahan gaji (draft)
_Avoid in Malay_: sejarah gaji

**Earlier salary**:
A gross salary the person had before today's, in the same calendar year, up to a last month.
_Avoid_: old salary, previous job
_Malay_: gaji terdahulu (draft)

**Planned salary**:
A gross salary that starts later in the same calendar year, called "New salary" on the page. Salary keeps today's until it starts.
_Avoid_: target salary, expected salary, offer
_Malay_: gaji baharu (draft)
_Avoid in Malay_: gaji sasaran

**Months without pay**:
Months of a year on Pay changes with no pay at all, from no job or unpaid leave. They can be any months, and the salary around them goes on after. A salary of RM0 counts as them too, whether it's earlier, new or, with no other pay, today's (#593, #596). A line of them in the year reads "No pay".
_Avoid_: unemployed, gap, RM0 salary (as a name for these months)
_Malay_: bulan tanpa gaji (draft)
_Avoid in Malay_: menganggur

**New employer**:
On Pay changes, a salary that came with a move to another employer. It has its own allowances, and its PCB depends on Form TP3 (#580).
_Avoid_: new company, job hop
_Malay_: majikan baharu (draft)

**Form TP3**:
The LHDN form that tells a new employer what someone was paid earlier in the year, and the EPF and PCB taken from it. Petawang says what it does and never whether to hand it in (ADR-0001).
_Malay_: Borang TP3

**Bonus**:
Pay in one month of a year on Pay changes, counted for EPF and PCB and not for SOCSO or EIS. One paid more than once a year is entered as commission (#582).
_Avoid_: extra pay, 13th month
_Malay_: bonus

**Side by side**:
Two months of a year next to each other, like two payslips, with the reason each line differs. After months without pay, the last paid month is the one compared with.
_Avoid_: before and after, versus
_Malay_: bersebelahan (draft)

**If nothing had changed**:
The year's take-home had January's pay stayed for all 12 months. What each change adds is counted from it. In a year that starts without pay, it's the first pay for all 12 months, and the months without it are a change like any other (#583, #593).
_Avoid_: baseline, projected
_Malay_: jika tiada perubahan (draft)

**Year to date**:
A month's payslip total for each deduction since January, with the same employer or not, to set beside a payslip's own (#584).
_Avoid_: YTD, cumulative
_Malay_: jumlah setakat ini (draft)

### Insights

**Insight**:
A value computed from the user's own inputs, sometimes projected over time, and compared with a published benchmark.
_Avoid_: advice, recommendation, tip, score
_Malay_: dapatan
_Avoid in Malay_: nasihat, cadangan, tip, skor

**Measure**:
One figure about the user's finances that can be compared with a benchmark, such as the debt service ratio or EPF savings. A measure may have no published benchmark yet (take-home, for example); its signal then says so.
_Avoid_: metric, KPI, indicator
_Malay_: ukuran
_Avoid in Malay_: metrik, KPI, penunjuk

**Signal**:
A short label saying where one measure sits against its benchmark, such as "Above BNM's 60% high-DSR line". There is one signal per measure, never one for the whole person.
_Avoid_: rating, score, grade, verdict, health score
_Malay_: isyarat
_Avoid in Malay_: penarafan, skor, gred, keputusan

**Concern side**:
The side of a benchmark that its publisher marks for care, such as above BNM's 60% debt service ratio marker or below EPF's Basic Savings. A measure on the concern side gets a concern signal; the publisher's own words say why.
_Avoid_: bad side, danger zone, red zone, failing
_Malay_: sisi perhatian
_Avoid in Malay_: sisi buruk, zon bahaya, zon merah, gagal

**Clear side**:
The other side of a benchmark from its concern side. A measure there gets a clear signal, which says where it sits, not that the person is doing well.
_Avoid_: good side, safe zone, passing, healthy
_Malay_: sisi jelas
_Avoid in Malay_: sisi baik, zon selamat, lulus, sihat

**Your map**:
The overview that lists each measure with its own signal, as tiles the person can hide, add back and reorder on their own device. It never combines them into an overall rating.
_Avoid_: dashboard, score page, summary
_Malay_: peta anda
_Avoid in Malay_: papan pemuka, halaman skor, ringkasan

**Projection**:
An estimate of a value at a future date, worked out from the user's inputs and stated assumptions. It's shown as a range of scenarios, never one figure.
_Avoid_: forecast, prediction, target
_Malay_: unjuran
_Avoid in Malay_: ramalan, jangkaan, sasaran

**Retirement age**:
The age a projection runs to. On Your map it's fixed at 60, the age EPF's adequacy tiers are measured at.
_Avoid_: pension age, withdrawal age
_Malay_: umur persaraan
_Avoid in Malay_: umur pencen, umur pengeluaran

**Today's money**:
An amount adjusted for inflation so it buys what that amount buys today. Projections are shown in today's money as well as in ringgit of the year itself.
_Avoid_: real terms, present value, inflation-adjusted value
_Malay_: nilai wang hari ini
_Avoid in Malay_: nilai sebenar, nilai kini, nilai diselaraskan inflasi

**EPF retirement savings**:
The part of a person's EPF set aside for retirement: Akaun Persaraan before 55; Akaun 55 and Akaun Emas from 55. A projection runs on it, and EPF's Basic Savings is set against it, rather than the total of every account.
_Avoid_: EPF balance, retirement account, total EPF
_Malay_: simpanan persaraan KWSP
_Avoid in Malay_: baki KWSP, akaun persaraan, jumlah KWSP

**Akaun Persaraan**:
The EPF account that receives 75% of contributions before 55 and can't be withdrawn early. Basic Savings by age is measured in it up to 55. It doesn't exist after 55.
_Avoid_: Account 1, retirement account
_Malay_: Akaun Persaraan
_Avoid in Malay_: Akaun 1

**Voluntary contribution**:
Money a person pays into EPF on top of the compulsory contribution, through their employer's payroll (i-Topup) or on their own (i-Simpan). Optional, and never part of take-home's deductions.
_Avoid_: top-up savings, extra EPF, self contribution
_Malay_: caruman sukarela

**Akaun 55**:
The account all three EPF accounts merge into at 55. It can be withdrawn at any time.
_Avoid_: Account 55 savings, lump sum
_Malay_: Akaun 55
_Avoid in Malay_: simpanan sekaligus

**Akaun Emas**:
The account that receives every contribution from 55 to 60. It's locked until 60.
_Avoid_: gold account
_Malay_: Akaun Emas

**Dividend scenario**:
One of three EPF dividend rates (low, middle, high) taken from EPF's published dividend record, that a projection is worked out at. Past dividends don't promise future ones.
_Avoid_: return, growth rate, expected return
_Malay_: senario dividen
_Avoid in Malay_: pulangan, kadar pertumbuhan, pulangan dijangka

**Benchmark**:
A figure published by a named public institution, with its source and date, that an insight is compared with. A figure the user sets themselves is never a benchmark.
_Avoid_: standard, rule of thumb, target
_Malay_: penanda aras
_Avoid in Malay_: piawai, petua, sasaran

**Commitment**:
A regular payment the user has agreed to keep making: a loan or credit repayment, or another fixed payment such as rent or insurance. Day-to-day spending, such as food and petrol, isn't a commitment.
_Avoid_: debt, expense, liability, bill
_Malay_: komitmen
_Avoid in Malay_: hutang, perbelanjaan, liabiliti

**Loans and credit**:
The commitments that repay borrowed money: house, car or motorbike, personal and study loans, credit cards, buy now pay later and other loans. Only these count toward the debt service ratio.
_Avoid_: debts, borrowings
_Malay_: pinjaman dan kredit
_Avoid in Malay_: hutang-piutang

**Other monthly payment**:
A commitment that isn't a loan or credit, such as rent, insurance or takaful, or family support. Counted a month (a payment every 3 months ÷ 3, every 6 months ÷ 6, a yearly one ÷ 12), and never in the debt service ratio. One that isn't monthly can have the next month it's due, which doesn't change what it counts.
_Avoid_: expense, bill, regular payment
_Malay_: bayaran bulanan lain
_Avoid in Malay_: perbelanjaan, bil

**Left after commitments**:
Take-home less every commitment, counted a month: loans and credit and other monthly payments together. Unlike net disposable income, which takes off loans and credit only.
_Avoid_: disposable income, spare cash, savings
_Malay_: baki selepas komitmen
_Avoid in Malay_: pendapatan boleh guna, wang lebihan

**Left after saving and investing**:
Left after commitments less the monthly amounts the user puts into what they own. It can be negative. Not net disposable income, and not a spending allowance.
_Avoid_: left to spend, spare cash, disposable income
_Malay_: baki selepas simpanan dan pelaburan
_Avoid in Malay_: wang lebihan

### What you own

**What you own**:
The section that lists the user's assets and works out their net worth. Owned things are entered here; what's owed is read from Commitments, never entered twice.
_Avoid_: savings and investments, portfolio, wealth
_Malay_: Harta anda
_Avoid in Malay_: portfolio, kekayaan

**Asset**:
Something the user owns that has a value in ringgit at a date: money in an account or scheme, an investment, property, a vehicle or another thing. An instrument is named by its kind, never by the platform, app or firm that holds it.
_Avoid_: holding, investment product, possession
_Malay_: aset
_Avoid in Malay_: pegangan, produk pelaburan

**What you owe**:
The amounts still owed on the user's commitments, read from Commitments. A commitment with no amount still owed given isn't counted, and the count of those is shown.
_Avoid_: liability, debt, outstanding
_Malay_: jumlah yang anda berhutang
_Avoid in Malay_: liabiliti

**Net worth**:
Every asset's value less what the user owes, at the "as at" dates given. It can be negative, and it carries no signal.
_Avoid_: wealth, financial health, balance sheet, equity
_Malay_: nilai bersih
_Avoid in Malay_: kekayaan, kesihatan kewangan

**Safety buffer**:
The money in What you own's "available now" group, counted as how many months of commitments it would cover. Months only, never a target, and it carries no signal.
_Avoid_: emergency fund, rainy-day fund
_Malay_: simpanan kecemasan
_Avoid in Malay_: dana kecemasan

**As at date**:
The date an asset's value or an amount owed was true, entered with it.
_Avoid_: last updated, valuation date
_Malay_: pada (tarikh)

**Access group**:
One of four groups that say when an asset's money can be used, as fact, never as a suggestion: available now, for set purposes or later, locked until 55 or 60, and property and things. Worked out from the kind of asset, never chosen by the user.
_Avoid_: liquidity, risk level
_Malay_: kumpulan akses (labels: boleh guna sekarang; untuk tujuan tertentu atau kemudian; terkunci hingga umur 55 atau 60; hartanah dan barang; owner-approved 2026-12-12)
_Avoid in Malay_: kecairan, tahap risiko

**Amount to compare with**:
One amount in today's money that the user types on the Simulator, shown on the chart with the age it's reached. It's the user's own figure, never a benchmark, and Petawang never says whether it's enough or what would reach it.
_Avoid_: own line, target, goal
_Malay_: jumlah untuk dibandingkan
_Avoid in Malay_: matlamat

**What-if figure**:
A figure the user changes on the Simulator only (an extra amount a month, a rate, inflation) to see its effect. It is never saved back to What you own.
_Avoid_: scenario, plan
_Malay_: angka andaian

### Tax relief

**Tax relief**:
An amount taken off a year's income before income tax is worked out, each kind up to its own limit, such as life insurance or childcare fees. Also the name of the page that adds them up.
_Avoid_: exemption, tax deduction, rebate, claimable
_Malay_: pelepasan cukai
_Avoid in Malay_: pengecualian cukai

**Rebate**:
An amount taken off the tax itself, ringgit for ringgit: the RM400 for chargeable income of RM35,000 or less, and zakat. Unlike a tax relief, which lowers the income the tax is worked out on.
_Avoid_: relief, refund, offset
_Malay_: rebat
_Avoid in Malay_: diskaun cukai

**Zakat**:
An obligatory payment some Muslims make, in one or more kinds. For tax it's a rebate, never a tax relief. Always optional to enter, and Petawang never asks for religion.
_Avoid_: donation, tax relief, religious tax
_Malay_: zakat (not *derma* or *sedekah*, which are gifts)

**Kind of zakat**:
What a zakat is for, such as income, fitrah or savings. "Harta" covers several kinds, so it isn't one itself.
_Avoid_: type, category
_Malay_: jenis zakat

**Zakat through the employer**:
Zakat taken from salary, or declared to the employer on Form TP1. Both lower PCB. The other way is zakat the person pays themselves.
_Avoid_: payroll zakat
_Malay_: zakat melalui majikan

**Covered by lower PCB**:
The part of zakat through the employer that is no more than Salary's PCB. Commitments doesn't count it, because take-home already has the full PCB taken off.
_Avoid_: refunded, free, offset
_Malay_: ditampung oleh PCB yang lebih rendah (not *ditolak*, which could read as zakat taken off twice)

**Zakat paid once**:
Zakat that isn't a regular payment, such as on an EPF withdrawal. It's entered on Tax relief and is never a commitment.
_Avoid_: one-off zakat
_Malay_: zakat yang dibayar sekali

**Donation**:
A gift of money to a body LHDN has approved, taken off the year's income before tax reliefs, up to 10% of it, and only counted when the person files. The law calls it a gift.
_Avoid_: charity, sedekah, tax relief
_Malay_: derma
_Avoid in Malay_: sedekah

**Possible refund**:
PCB for the year less the tax after the person's tax reliefs, donations and rebates, never below zero: an estimate of what could come back when they file. It never changes take-home, which matches the payslip.
_Avoid_: tax saving, rebate, money back guaranteed
_Malay_: anggaran bayaran balik
_Avoid in Malay_: penjimatan cukai

**Refund**:
In a worked example (not the person's own figures), PCB for the year less the year's tax: what comes back when the return is filed. Plain "refund", not "possible refund", because it is not an estimate of the person's own money. When PCB is less than the year's tax, the difference is a **balance** paid on filing.
_Avoid_: rebate, tax saving, money back
_Malay_: bayaran balik (balance: baki cukai)

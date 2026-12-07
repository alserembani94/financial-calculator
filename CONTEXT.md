# Petawang

A personal finance discovery web app that helps people discover their own financial picture from public, scattered information, starting with their salary. It educates and compares; it doesn't advise or sell.

## Language

### Salary

**Details**:
The facts about the person that a breakdown or projection is worked out from: gross salary, age, marital status, children under 18, and their EPF retirement savings now (optional; only a projection uses it).
_Avoid_: inputs, profile, settings

**Option**:
A choice about how a breakdown is worked out, rather than a fact about the person: the financial year, whether SKBBK is included, whether zakat is shown, and whether zakat counts PPZ's deduction for a wife. Options sit with the breakdown, not in the Details. A projection has its own option: whether the EPF savings are conventional or Syariah, which sets the dividend record it uses.
_Avoid_: setting, preference, toggle

**Gross salary**:
A person's regular monthly salary before deductions, without allowances, overtime or bonus.
_Avoid_: basic pay, income, wage

**Breakdown**:
The split of a gross salary into the employee's statutory deductions (EPF, SOCSO, EIS, PCB), take-home, and the employer's contributions.
_Avoid_: payslip, summary

**Take-home**:
Gross salary less the employee's EPF, SOCSO, EIS and PCB for the month.
_Avoid_: net pay, net income, bring-home

**Employer's total cost**:
Gross salary plus the employer's EPF, SOCSO and EIS for the month: what employing the person costs the employer.
_Avoid_: cost to company, CTC, total package

**Financial year**:
The calendar year whose statutory rules a breakdown uses. It's an option, and only years whose rules are law can be picked.
_Avoid_: tax year, assessment year

**Education page**:
A page that explains one statutory scheme (EPF, SOCSO, EIS or PCB) from its published rules: who pays, how much, its publisher and when it was checked. It isn't a section, and it never advises.
_Avoid_: guide, article, blog

### Insights

**Insight**:
A value computed from the user's own inputs, sometimes projected over time, and compared with a published benchmark.
_Avoid_: advice, recommendation, tip, score

**Measure**:
One figure about the user's finances that can be compared with a benchmark, such as the debt service ratio or EPF savings. A measure may have no published benchmark yet (take-home, for example); its signal then says so.
_Avoid_: metric, KPI, indicator

**Signal**:
A short label saying where one measure sits against its benchmark, such as "Above BNM's 60% high-leverage marker". There is one signal per measure, never one for the whole person.
_Avoid_: rating, score, grade, verdict, health score

**Concern side**:
The side of a benchmark that its publisher marks for care, such as above BNM's 60% debt service ratio marker or below EPF's Basic Savings. A measure on the concern side gets a concern signal; the publisher's own words say why.
_Avoid_: bad side, danger zone, red zone, failing

**Clear side**:
The other side of a benchmark from its concern side. A measure there gets a clear signal, which says where it sits, not that the person is doing well.
_Avoid_: good side, safe zone, passing, healthy

**Your map**:
The overview that lists each measure with its own signal. It never combines them into an overall rating.
_Avoid_: dashboard, score page, summary

**Projection**:
An estimate of a value at a future date, worked out from the user's inputs and stated assumptions. It's shown as a range of scenarios, never one figure.
_Avoid_: forecast, prediction, target

**Retirement age**:
The age a projection runs to. On Your map it's fixed at 60, the age EPF's adequacy tiers are measured at.
_Avoid_: pension age, withdrawal age

**Today's money**:
An amount adjusted for inflation so it buys what that amount buys today. Projections are shown in today's money as well as in ringgit of the year itself.
_Avoid_: real terms, present value, inflation-adjusted value

**EPF retirement savings**:
The part of a person's EPF set aside for retirement: Akaun Persaraan before 55; Akaun 55 and Akaun Emas from 55. A projection runs on it, and EPF's Basic Savings is set against it, rather than the total of every account.
_Avoid_: EPF balance, retirement account, total EPF

**Akaun Persaraan**:
The EPF account that receives 75% of contributions before 55 and can't be withdrawn early. Basic Savings by age is measured in it up to 55. It doesn't exist after 55.
_Avoid_: Account 1, retirement account

**Akaun 55**:
The account all three EPF accounts merge into at 55. It can be withdrawn at any time.
_Avoid_: Account 55 savings, lump sum

**Akaun Emas**:
The account that receives every contribution from 55 to 60. It's locked until 60.
_Avoid_: gold account

**Dividend scenario**:
One of three EPF dividend rates (low, middle, high) taken from EPF's published dividend record, that a projection is worked out at. Past dividends don't promise future ones.
_Avoid_: return, growth rate, expected return

**Benchmark**:
A figure published by a named public institution, with its source and date, that an insight is compared with. A figure the user sets themselves is never a benchmark.
_Avoid_: standard, rule of thumb, target

**Commitment**:
A regular repayment the user owes, such as a loan or an instalment plan.
_Avoid_: debt, expense, liability

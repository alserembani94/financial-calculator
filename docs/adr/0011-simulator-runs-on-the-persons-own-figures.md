# The Simulator runs on the person's own figures, with no signal and no goal-seeking

ADR-0007 fixed Your map's retirement projection at 60, with EPF's published rules and Basic Savings, and foresaw "a later section" where people try other ages and their own figures. That section is the **Simulator** (`/simulator`, a card in the Tools menu). It covers EPF and every What you own item that can be projected, all at one retirement age, and lets the person set a retirement age, a yearly salary increase, their own rates and their own line.

Because every one of those is the person's own figure, the Simulator never turns them into a judgement:

- **Retirement age is open**, from the person's age + 1 up to 100 (a typing guard), default 60. EPF's law still applies inside the working: contributions stop at the chosen age or at 75, whichever comes first, and after 60 a Malaysian employee pays 0% and the employer 4%. Retiring before 55 also shows EPF at 55 and 60, when it can be withdrawn. When the person's age reaches their saved retirement age, there's no projection until they change it; Petawang never changes it for them.
- **EPF's Basic Savings, Adequate and Enhanced show only at retirement age 60**, where EPF defines them. At any other age the only comparison is the person's own line.
- **Salary increase is the person's own figure**, 0.00% to 20.00% a year, default 0%. It's worked in today's money (DOSM's inflation average taken off), and EPF is worked out again each year from the grown salary under today's rules, so a threshold such as RM5,000.00 is crossed only by real growth. DOSM's median wage growth may sit beside the control as a dated fact, never as a default or target.
- **Rates** follow ADR-0003 as amended on 2026-12-12: a published record's range where one exists, otherwise only a rate the person types.
- **The person's own line** is one amount in today's money (above RM0.00, at most RM100,000,000.00), compared at the retirement age ("At 50: RM X. Your line: RM Y", plus the age the middle scenario reaches it, if earlier). It is never a benchmark and gets no signal colour.
- **No goal-seeking.** Petawang never works out what the person would need to pay, earn or change to reach a line. Analysing someone's circumstances and providing a plan can be licensed financial planning (ADR-0001); the person moves the inputs and sees the result instead.
- **No drawdown.** The Simulator stops at the retirement age (or 55 and 60 for EPF when earlier). How long money lasts after retirement isn't modelled.
- **A combined total** at the retirement age labels each part's basis (published record or own rate), and own-rate parts can be switched off.
- **Settings are saved on the device** with the person's details and cleared with them (ADR-0002). Without a saved salary it asks for one first, as Your map does; items that don't depend on salary still project.

## Considered options

- Put the controls on Your map: mixes official assumptions and signals with the person's own, so a figure on the same card could read as either.
- Solve for the monthly amount that reaches the line: the most asked-for feature, and the closest to a plan.
- Default salary increase to DOSM's median wage growth: a prediction about the person's career, presented as ours.
- Keep 55 to 75 as the retirement-age range: the formal ages, but people outside formal employment can stop earlier, and the owner asked for it open.

## Consequences

- Your map keeps ADR-0007 unchanged and links to the Simulator ("Try your own figures").
- Every new projected item must say which basis it uses, so the combined total can label it.
- A Malaysian lawyer should confirm the own-line, own-rate and salary-increase controls before launch, with ADR-0003's guardrails.

// The Commitments calculator tool (ADR-0010), called as an assistant calls it. What's counted and
// how is proved by the module's own tests (tests/commitments*.test.ts, src/commitments); here, that
// the tool sends the right things to it, warns or refuses as ADR-0010 says, and gives a link that
// opens the same figures.

import { describe, expect, it, vi } from "vitest";
import { breakdown, DEFAULT_OPTIONS } from "../src/breakdown";
import { commitments, type Line } from "../src/commitments";
import { takeHomeOf } from "../src/commitments/take-home";
import { KIND_NAMES } from "../src/commitments/wording";
import { readLink } from "../src/prefill/link";
import { shownStatus } from "../src/salary/shown";
import { MAX_BODY } from "../worker/mcp";
import { ask, callCommitments } from "./calculator-tool-setup";

const SALARY = { gross: 5000, age: 30, status: "single" } as const;
const PAYMENTS = [
	{ kind: "car-loan", amount: 850 },
	{ kind: "personal-loan", amount: "400.00" },
	{ kind: "bnpl", amount: 150, every: "two-weeks", paymentsLeft: 3 },
	{ kind: "rent", amount: 900 },
	{ kind: "insurance", amount: 1200, every: "year" },
];
const plain = (text: string | undefined) => text?.replaceAll("\u00a0", " ");

/** What the page shows for a link: its totals, and DSR and NDI from its own salary. */
function onPage(link: string | null) {
	const read = readLink(new URL(link ?? "").hash);
	if (read.kind !== "values") throw new Error("the link wasn't read");
	expect(read.notes).toEqual({ unusable: false, askedYear: null });
	const { salary, age, status, children, skbbk } = read.values;
	const lines = (read.lines ?? []).map(
		(line, id): Line => ({ ...line, id: id + 1, name: "", enteredIn: "" }),
	);
	const takeHome = takeHomeOf(
		{
			salary,
			otherPay: [],
			age,
			status: shownStatus(status),
			children: children ?? 0,
		},
		{ ...DEFAULT_OPTIONS, skbbk: skbbk ?? DEFAULT_OPTIONS.skbbk },
	);
	return commitments(lines, takeHome?.amount ?? null);
}

describe("commitments_breakdown", () => {
	it("counts each payment a month, with the totals, what's left, DSR and NDI", async () => {
		const out = await callCommitments({
			payments: PAYMENTS,
			cardsOwed: [3200],
			salary: SALARY,
		});
		// By hand: BNPL 3 x 150 over 2 months, insurance 1,200 / 12, the card 5% of 3,200.
		expect(
			out.lines.map((l) => [l.kind, l.name, l.group, l.monthly.sen]),
		).toEqual([
			["car-loan", "Car or motorbike loan", "loans", 85_000],
			["personal-loan", "Personal loan", "loans", 40_000],
			["bnpl", "Buy now, pay later", "loans", 22_500],
			["rent", "Rent", "payments", 90_000],
			["insurance", "Insurance or takaful", "payments", 10_000],
			["card", "Credit card", "loans", 16_000],
		]);
		expect(out.loansAndCredit.sen).toBe(163_500);
		expect(out.otherPayments.sen).toBe(100_000);
		expect(out.total.sen).toBe(263_500);
		expect(out.takeHome?.sen).toBe(426_820);
		expect(out.leftAfterCommitments?.sen).toBe(163_320);
		expect(out.dsr?.basisPoints).toBe(3831);
		expect(out.dsr?.text).toBe("38.31%");
		expect(out.ndi?.sen).toBe(263_320);
		expect(out.rulesYear).toBe(2026);
		expect(out.warnings).toEqual([]);
		// How each amount that isn't the one sent was worked out.
		expect(out.lines.map((l) => plain(l.basis))).toEqual([
			undefined,
			undefined,
			"RM 150.00 every two weeks, 3 payments left, counted as RM 225.00 a month for 2 months.",
			undefined,
			"RM 1,200.00 a year, counted as RM 100.00 a month.",
			expect.stringContaining("Counted as the minimum payment: 5%"),
		]);
	});

	it("gives each benchmark with its publisher and the day it was checked, and what it means only on the side it marks", async () => {
		const loans = async (amount: number) =>
			callCommitments({
				payments: [{ kind: "house-loan", amount }],
				salary: SALARY,
			});
		const below = await loans(1000);
		expect(
			below.dsr?.benchmarks.map((b) => [b.id, b.source.publisher, b.meaning]),
		).toEqual([
			["bnm-high-dsr", "BNM", undefined],
			["pidm-advisable", "PIDM", undefined],
		]);
		for (const { source } of [
			...(below.dsr?.benchmarks ?? []),
			...(below.ndi?.benchmarks ?? []),
		]) {
			expect(source.checkedOn).toMatch(/^\d{4}-\d\d-\d\d$/);
			expect(source.href).toMatch(/^https:\/\/www\.(bnm|pidm)\.gov\.my\//);
		}
		expect(plain(below.ndi?.benchmarks[0].text)).toContain(
			"NDI under RM 1,000 together with a DSR above 60%",
		);
		expect(plain(below.dsr?.basis)).toContain(
			"(RM 1,000.00) divided by take-home (RM 4,268.20)",
		);
		expect(plain(below.ndi?.basis)).toContain(
			"Take-home (RM 4,268.20) minus loans and credit a month (RM 1,000.00)",
		);
		expect(below.notAdvice).toContain("isn't financial advice");
		expect(below.assumptions[0]).toContain("Only the payments given");
		// Under RM1,000 with a DSR under 60%: BNM's finding is about both together.
		const low = await callCommitments({
			payments: [{ kind: "house-loan", amount: 800 }],
			salary: { ...SALARY, gross: 1900 },
		});
		expect(low.ndi?.sen).toBeLessThan(100_000);
		expect(low.dsr?.basisPoints).toBeLessThan(6000);
		expect(low.ndi?.benchmarks[0]).not.toHaveProperty("meaning");
		// 3,300 of 4,268.20 is 77.32%, and leaves 968.20: over 60% and under RM1,000.
		const above = await loans(3300);
		expect(above.dsr?.text).toBe("77.32%");
		expect(above.dsr?.benchmarks[0].text).toBe("Above BNM's 60% high-DSR line");
		expect(above.dsr?.benchmarks[0].meaning).toContain("5.5 times");
		expect(above.ndi?.sen).toBe(96_820);
		expect(above.ndi?.benchmarks[0].meaning).toContain("arrears");
	});

	it("calls each kind what the page does", async () => {
		const kinds = {
			"house-loan": "House loan",
			"study-loan": "PTPTN or study loan",
			"other-loan": "Other loan",
			"other-payment": "Other regular payment",
		};
		const out = await callCommitments({
			payments: Object.keys(kinds).map((kind) => ({ kind, amount: 100 })),
			cardsOwed: [40.05],
		});
		expect(out.lines.slice(0, 4).map((l) => l.name)).toEqual(
			Object.values(kinds),
		);
		// Under RM50, a card's whole balance.
		expect(out.lines[4].monthly.sen).toBe(4005);
		expect(plain(out.lines[4].basis)).toContain("The whole RM 40.05 owed");
		const at = await callCommitments({
			payments: [
				{ kind: "bnpl", amount: 100, every: "two-weeks", paymentsLeft: 1 },
			],
			cardsOwed: [50],
		});
		expect(at.lines.map((l) => plain(l.basis))).toEqual([
			"RM 100.00 every two weeks, 1 payment left, counted as RM 100.00 a month for 1 month.",
			expect.stringContaining("Counted as the minimum payment"),
		]);
	});

	it("counts a payment every 3 or 6 months by its share a month, and says so in both languages (#640)", async () => {
		const payments = [
			{ kind: "insurance", amount: 100, every: "three-months" },
			{ kind: "other-payment", amount: 300, every: "six-months" },
		];
		const out = await callCommitments({ payments });
		expect(out.lines.map((l) => [l.monthly.sen, plain(l.basis)])).toEqual([
			[3_333, "RM 100.00 every 3 months, counted as RM 33.33 a month."],
			[5_000, "RM 300.00 every 6 months, counted as RM 50.00 a month."],
		]);
		const ms = await callCommitments({ payments, language: "ms" });
		expect(plain(ms.lines[1].basis)).toBe(
			"RM 300.00 setiap 6 bulan, dikira sebagai RM 50.00 sebulan.",
		);
	});

	it("without a salary gives the totals alone, and says so", async () => {
		const out = await callCommitments({ payments: PAYMENTS });
		expect(out.total.sen).toBe(247_500);
		for (const key of [
			"takeHome",
			"leftAfterCommitments",
			"dsr",
			"ndi",
			"rulesYear",
		])
			expect(out).not.toHaveProperty(key);
		expect(out.warnings.map((w) => w.id)).toEqual(["no-salary"]);
		expect(onPage(out.link).total).toBe(out.total.sen);
	});

	it("has no DSR or NDI without a loan or card", async () => {
		const out = await callCommitments({
			payments: [{ kind: "rent", amount: 900 }],
			salary: SALARY,
		});
		expect(out.leftAfterCommitments?.sen).toBe(336_820);
		expect(out).not.toHaveProperty("dsr");
		expect(out).not.toHaveProperty("ndi");
		expect(out.warnings).toEqual([]);
	});

	it("says what overtime and commission change, and that the link leaves other pay out", async () => {
		const out = await callCommitments({
			payments: [{ kind: "car-loan", amount: 850 }],
			salary: { ...SALARY, otherPay: [{ kind: "overtime", amount: 300 }] },
		});
		expect(out.takeHome?.sen).toBe(454_340);
		const without = out.withoutOvertimeAndCommission;
		expect(without?.takeHome.sen).toBe(426_820);
		expect(without?.leftAfterCommitments.sen).toBe(341_820);
		expect(without?.dsr?.text).toBe("19.91%");
		expect(without?.ndi?.sen).toBe(341_820);
		expect(out.warnings.map((w) => w.id)).toEqual(["link-salary-only"]);
		expect(onPage(out.link).leftAfter?.takeHome).toBe(426_820);
		// The page it opens is Commitments, not Salary, and the words say so.
		expect(out.warnings[0].text).toContain("The link opens these commitments");
	});

	it("follows the LINDUNG 24 Jam choice", async () => {
		const out = await callCommitments({
			payments: [{ kind: "rent", amount: 900 }],
			salary: { ...SALARY, skbbk: false },
		});
		const { takeHome } = breakdown(
			{ salary: 500_000, otherPay: [], age: 30, status: "single", children: 0 },
			{ ...DEFAULT_OPTIONS, skbbk: false },
		);
		expect(takeHome).toBeGreaterThan(426_820);
		expect(out.takeHome?.sen).toBe(takeHome);
	});

	it("takes the person's own take-home, and says the link leaves it out", async () => {
		const out = await callCommitments({
			payments: [
				{ kind: "car-loan", amount: 700 },
				{ kind: "rent", amount: 900 },
			],
			cardsOwed: [2000],
			takeHome: "4100.50",
		});
		expect(out.takeHome?.sen).toBe(410_050);
		expect(out.leftAfterCommitments?.sen).toBe(240_050);
		expect(out.dsr).toMatchObject({ basisPoints: 1951 });
		expect(plain(out.dsr?.basis ?? "")).toContain("take-home (RM 4,100.50)");
		expect(out.ndi?.sen).toBe(330_050);
		expect(out.warnings.map((w) => w.id)).toEqual(["take-home-as-given"]);
		expect(out.warnings[0].text).toContain("the take-home given");
		expect(out.link).toMatch(
			/commitments#loan=car:700&pay=rent:900&card=2000$/,
		);
		expect(out).not.toHaveProperty("rulesYear");
	});

	it("gives no DSR or NDI for a take-home of RM0 or less, and says why", async () => {
		const out = await callCommitments({
			payments: [{ kind: "car-loan", amount: 850 }],
			// One sen of commission, less the least SOCSO.
			salary: {
				...SALARY,
				gross: 0,
				otherPay: [{ kind: "commission", amount: 0.01 }],
			},
		});
		expect(out.takeHome?.sen).toBeLessThanOrEqual(0);
		expect(out).not.toHaveProperty("dsr");
		expect(out).not.toHaveProperty("ndi");
		expect(out.warnings.map((w) => w.id)).toEqual([
			"below-minimum-wage",
			"link-salary-only",
			"no-measures",
		]);
	});

	it("warns, and still answers, about a salary the page would warn about or not take", async () => {
		const payments = [{ kind: "car-loan", amount: 300 }];
		const ids = async (salary: Record<string, unknown>) => {
			const out = await callCommitments({ payments, salary });
			return [out.warnings.map((w) => w.id), out.link === null];
		};
		expect(await ids({ ...SALARY, gross: 1500, spouse: "working" })).toEqual([
			["below-minimum-wage", "spouse-ignored"],
			false,
		]);
		expect(await ids({ ...SALARY, gross: 150_000 })).toEqual([
			["no-page-link"],
			true,
		]);
	});

	it.each([
		["everything", { payments: PAYMENTS, cardsOwed: [3200, "40.05"] }],
		[
			"every kind",
			{
				payments: [
					"house-loan",
					"car-loan",
					"personal-loan",
					"study-loan",
					"bnpl",
					"other-loan",
					"rent",
					"insurance",
					"other-payment",
				].map((kind, i) => ({ kind, amount: 100.5 + i })),
			},
		],
		[
			"amounts that round",
			{
				payments: [
					{ kind: "insurance", amount: 99.99, every: "year" },
					{ kind: "insurance", amount: 100.01, every: "three-months" },
					{ kind: "bnpl", amount: 33.33, every: "two-weeks" },
				],
			},
		],
	])("gives a link that opens the same figures: %s", async (_, args) => {
		const salary = {
			gross: 6500.5,
			age: 41,
			status: "married",
			spouse: "not-working",
			kids: 2,
			skbbk: false,
		};
		const out = await callCommitments({ ...args, salary });
		const page = onPage(out.link);
		// The page's list, line by line: the same kinds, for the same amounts.
		expect(
			[...page.groups.loans, ...page.groups.payments].map((counted) => [
				KIND_NAMES[counted.line.kind],
				counted.monthly,
			]),
		).toEqual(
			["loans", "payments"].flatMap((group) =>
				out.lines
					.filter((line) => line.group === group)
					.map((line) => [line.name, line.monthly.sen]),
			),
		);
		expect(page.totals.loans).toBe(out.loansAndCredit.sen);
		expect(page.totals.payments).toBe(out.otherPayments.sen);
		expect(page.leftAfter?.takeHome).toBe(out.takeHome?.sen);
		expect(page.measures?.dsr?.basisPoints).toBe(out.dsr?.basisPoints);
	});

	it("answers in Malay, with the Malay page's link", async () => {
		const args = {
			payments: PAYMENTS,
			cardsOwed: [3200],
			salary: { ...SALARY, gross: 1500 },
		};
		const out = await callCommitments({ ...args, language: "ms" });
		const english = await callCommitments(args);
		expect(out.link).toBe(
			english.link?.replace("/go/commitments", "/go/ms/commitments"),
		);
		expect(out.total).toEqual(english.total);
		expect(out.lines[3].name).toBe("Sewa");
		expect(plain(out.lines[2].basis)).toContain(
			"setiap dua minggu, tinggal 3 bayaran, dikira sebagai RM 225.00 sebulan selama 2 bulan.",
		);
		const said = JSON.stringify(out);
		for (const word of ["take-home", "Counted as", "Below BNM", "a month"])
			expect(said).not.toContain(word);
	});

	it("warns once the calendar has passed the latest rules", async () => {
		vi.setSystemTime(new Date("2027-01-01T00:30:00+08:00"));
		const args = { payments: [{ kind: "rent", amount: 900 }] };
		const out = await callCommitments({ ...args, salary: SALARY });
		expect(out.warnings.map((w) => w.id)).toEqual(["year-not-available"]);
		// The rules only give the take-home, so without a salary they don't matter.
		const totals = await callCommitments(args);
		expect(totals.warnings.map((w) => w.id)).toEqual(["no-salary"]);
	});
});

describe("what commitments_breakdown refuses (ADR-0010)", () => {
	const car = { kind: "car-loan", amount: 4321.09 };
	it.each<[string, Record<string, unknown>, string]>([
		["nothing to count", { salary: SALARY }, "payments"],
		["empty lists", { payments: [], cardsOwed: [] }, "payments"],
		[
			"21 between the two lists",
			{ payments: Array(11).fill(car), cardsOwed: Array(10).fill(4321.09) },
			"payments",
		],
		[
			"a salary without age",
			{ payments: [car], salary: { gross: 4321.09, status: "single" } },
			"salary.age",
		],
		[
			"a salary without status",
			{ payments: [car], salary: { gross: 4321.09, age: 30 } },
			"salary.status",
		],
		[
			"married without spouse",
			{
				payments: [car],
				salary: { gross: 4321.09, age: 30, status: "married" },
			},
			"salary.spouse",
		],
		[
			"a take-home beside a salary",
			{
				payments: [car],
				takeHome: 4321.09,
				salary: { gross: 5000, age: 30, status: "single" },
			},
			"takeHome: the take-home",
		],
		[
			"a take-home of RM0",
			{ payments: [car], takeHome: 0 },
			"takeHome: the take-home",
		],
		[
			"a negative take-home",
			{ payments: [car], takeHome: -4321.09 },
			"takeHome: the take-home",
		],
		[
			"a take-home with three decimals",
			{ payments: [car], takeHome: 4321.098 },
			"takeHome: the take-home",
		],
		[
			"a take-home over the limit",
			{ payments: [car], takeHome: 43210987 },
			"takeHome: the take-home",
		],
		["a salary as a number", { payments: [car], salary: 4321.09 }, "salary"],
		[
			"a card among the payments",
			{ payments: [{ ...car, kind: "card" }] },
			"payments.0.kind",
		],
		[
			"a loan paid yearly",
			{ payments: [{ ...car, every: "year" }] },
			"payments.0.every",
		],
		[
			"a loan paid every 3 months",
			{ payments: [{ ...car, every: "three-months" }] },
			"payments.0.every",
		],
		[
			"rent every 6 months",
			{ payments: [{ ...car, kind: "rent", every: "six-months" }] },
			"payments.0.every",
		],
		[
			"a due month, which it doesn't take",
			{
				payments: [
					{
						kind: "insurance",
						amount: 4321.09,
						every: "six-months",
						nextDue: "2027-02",
					},
				],
			},
			"nextDue",
		],
		[
			"rent every two weeks",
			{ payments: [{ ...car, kind: "rent", every: "two-weeks" }] },
			"payments.0.every",
		],
		[
			"payments left on a loan",
			{ payments: [{ ...car, paymentsLeft: 12 }] },
			"payments.0.paymentsLeft",
		],
		[
			"a few sen a year, nothing a month",
			{ payments: [{ kind: "insurance", amount: 0.05, every: "year" }] },
			"payments.0.amount",
		],
		[
			"an amount of 0",
			{ payments: [{ ...car, amount: 0 }] },
			"payments.0.amount",
		],
		[
			"a minus amount",
			{ payments: [{ ...car, amount: -4321.09 }] },
			"payments.0.amount",
		],
		[
			"three decimal places",
			{ payments: [{ ...car, amount: 4321.098 }] },
			"payments.0.amount",
		],
		[
			"more a month than the page takes",
			{ payments: [{ kind: "bnpl", amount: 654321.09, every: "two-weeks" }] },
			"payments.0.amount",
		],
		["a card owing 0", { cardsOwed: [0] }, "cardsOwed.0"],
		["a loan's balance", { payments: [{ ...car, owed: 4321.09 }] }, "owed"],
	])("%s, naming the field and never the value", async (_, args, field) => {
		const result = await ask("commitments_breakdown", args);
		expect(result.isError).toBe(true);
		expect(result.structuredContent).toBeUndefined();
		const text = JSON.stringify(result);
		expect(text).toContain(field);
		for (const value of ["4321", "654321"]) expect(text).not.toContain(value);
	});

	it("says where a take-home goes when it's sent inside salary", async () => {
		const refusal = async (salary: Record<string, unknown>) =>
			JSON.stringify(
				await ask("commitments_breakdown", { payments: [car], salary }),
			);
		const hint = "send takeHome and leave salary out";
		const text = await refusal({ takeHome: 4321.09, bonus: 4321.09 });
		expect(text).toContain(hint);
		expect(text).toContain("bonus");
		expect(text).not.toContain("4321");
		expect(await refusal({ ...SALARY, bonus: 4321.09 })).not.toContain(hint);
	});

	it("keeps the answer short for a list with many wrong items", async () => {
		const wrong = { kind: "x", amount: "x", every: "x", paymentsLeft: 0 };
		for (const args of [
			{ payments: Array(20).fill(wrong) },
			{ cardsOwed: Array(1500).fill("x"), payments: Array(500).fill({}) },
		]) {
			const result = await ask("commitments_breakdown", args);
			expect(result.isError).toBe(true);
			expect(JSON.stringify(result).length).toBeLessThan(20_000);
		}
	});

	it("takes the largest request within the size limit", async () => {
		const args = {
			payments: Array(20).fill({
				kind: "bnpl",
				amount: "123456.78",
				every: "two-weeks",
				paymentsLeft: 60,
			}),
			salary: {
				...SALARY,
				gross: "100000.00",
				status: "divorced-or-widowed",
				kids: 20,
				otherPay: [
					...["overtime", "commission"].map((kind) => ({
						kind,
						amount: "100000.00",
					})),
					...["travel", "meal", "parking", "childcare"].map((kind) => ({
						kind,
						amount: "100000.00",
						epf: false,
						taxed: false,
					})),
					...Array(5).fill({
						kind: "allowance",
						amount: "100000.00",
						epf: false,
						taxed: false,
					}),
				],
				skbbk: false,
			},
			language: "ms",
		};
		// Room left for the envelope an app adds.
		expect(JSON.stringify(args).length).toBeLessThan(MAX_BODY / 2);
		const out = await callCommitments(args);
		expect(onPage(out.link).totals.loans).toBe(out.loansAndCredit.sen);
	});
});

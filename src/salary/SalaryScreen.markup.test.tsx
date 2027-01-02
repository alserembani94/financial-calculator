// Stable names, ids and figure data for agents and scripts (#233, decisions on #209): every field
// on Salary (and Your map's, until its EPF field went in #421) has its prefilled-link key as its name and a fixed id, in English on the
// Malay pages too, and every figure carries its key and its value in whole sen. Nothing shown or
// read out changes, so these are checked on the DOM itself.

import { cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { breakdown, DEFAULT_OPTIONS, YEARS } from "#/breakdown";
import { formatRinggit } from "#/design-system/lib/money";
import { dropUnsaved } from "#/prefill/unsaved";
import { clear } from "#/salary/storage";
import { visit } from "#/site/test/visit";

vi.mock("#/devtools", () => ({ default: () => null }));

beforeEach(() => {
	vi.useFakeTimers({ toFake: ["Date"] });
	vi.setSystemTime(new Date("2027-12-07T09:00:00"));
});
afterEach(() => {
	vi.useRealTimers();
	clear();
	dropUnsaved();
	localStorage.clear();
	sessionStorage.clear();
});

const input = (root: ParentNode, selector: string) =>
	root.querySelector<HTMLInputElement>(selector);

/** Opens the form and the year choice, so every field is on the page. */
async function openAll(container: HTMLElement) {
	const user = userEvent.setup();
	const edit = screen
		.queryAllByRole("button", { name: /^(Edit details|Edit butiran)$/ })
		.at(-1);
	if (edit) await user.click(edit);
	const year = container.querySelector<HTMLElement>(
		'button[aria-expanded="false"][aria-label*="20"]',
	);
	if (year) await user.click(year);
	expect(container.querySelectorAll('input[name="year"]')).toHaveLength(
		YEARS.length,
	);
}

const noDuplicateIds = (root: ParentNode) => {
	const ids = [...root.querySelectorAll("[id]")].map((el) => el.id);
	expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
};

const LINK =
	"gross=8000&age=40&status=married&spouse=working&kids=2&zakat=1&wife=1";
const expected = breakdown(
	{
		salary: 800000,
		otherPay: [],
		age: 40,
		status: "married-spouse-working",
		children: 2,
	},
	{ ...DEFAULT_OPTIONS, zakat: true, wifeDeduction: true },
);

describe.each(["/salary", "/ms/salary"])("Salary's fields at %s", (path) => {
	it("carry the link keys as names and fixed ids", async () => {
		const { container } = await visit(`${path}#${LINK}`);
		await openAll(container);
		expect(input(container, 'input[name="gross"]')?.id).toBe("salary");
		expect(input(container, "#age")?.name).toBe("age");
		const statuses = container.querySelectorAll<HTMLInputElement>(
			'input[type="radio"][name="status"]',
		);
		expect([...statuses].map((radio) => radio.value)).toEqual([
			"single",
			"married-spouse-working",
			"married-spouse-not-working",
			"divorced-or-widowed",
		]);
		expect(input(container, 'input[name="status"]:checked')?.value).toBe(
			"married-spouse-working",
		);
		// The stepper's visible box has the id; React Aria puts the name on a hidden input.
		expect(input(container, "#kids")?.type).toBe("text");
		expect(input(container, 'input[name="kids"]')?.value).toBe("2");
		for (const key of ["skbbk", "zakat", "wife"]) {
			const box = input(container, `#${key}`);
			expect(box?.name).toBe(key);
			expect(box?.getAttribute("role")).toBe("switch");
			expect(box?.checked).toBe(true);
		}
		expect(input(container, 'input[name="year"]:checked')?.value).toBe("2027");
		noDuplicateIds(container);
	});

	it("carry each figure's key and whole-sen value", async () => {
		const { container } = await visit(`${path}#${LINK}`);
		const sen = (key: string) =>
			[...container.querySelectorAll(`[data-figure="${key}"]`)].map((el) =>
				Number(el.getAttribute("data-sen")),
			);
		expect(sen("take-home")).toEqual([expected.takeHome]);
		expect(sen("gross")).toEqual([expected.grossSalary]);
		expect(sen("epf")).toEqual([expected.epf.employee]);
		expect(sen("socso")).toEqual([expected.socso.employee]);
		expect(sen("eis")).toEqual([expected.eis.employee]);
		expect(sen("pcb")).toEqual([expected.pcb.amount]);
		expect(sen("total-deductions")).toEqual([expected.totalDeductions]);
		expect(sen("zakat-monthly")).toEqual([expected.zakat?.monthly]);
		expect(sen("zakat-left")).toEqual([expected.zakat?.leftAfterZakat]);
		expect(sen("zakat-annual")).toEqual([expected.zakat?.annual]);
		expect(sen("zakat-rebate")).toEqual([expected.zakat?.rebate]);
		// The employer table, and its stacked form for narrow cards: both carry the figure.
		for (const scheme of ["epf", "socso", "eis"] as const) {
			expect(new Set(sen(`${scheme}-you`))).toEqual(
				new Set([expected[scheme].employee]),
			);
			expect(new Set(sen(`${scheme}-employer`))).toEqual(
				new Set([expected[scheme].employer]),
			);
		}
		// Every figure's data matches the amount it shows.
		for (const el of container.querySelectorAll("[data-figure]")) {
			const shown = formatRinggit(Number(el.getAttribute("data-sen")));
			expect(el.textContent?.replace(/\s+/g, " ")).toContain(
				shown.replace(/\s+/g, " "),
			);
		}
	});
});

describe("Salary's figures beside their words", () => {
	it("shows each amount beside its own name, in the rows, the bar's legend and the employer's table", async () => {
		// Zakat above the year's tax, so the row for what isn't refunded shows too, and no two parts
		// the same, so a figure in another's place is seen.
		const b = breakdown(
			{
				salary: 500000,
				otherPay: [],
				age: 30,
				status: "married-spouse-not-working",
				children: 1,
			},
			{ ...DEFAULT_OPTIONS, zakat: true },
		);
		const zakat = b.zakat as NonNullable<typeof b.zakat>;
		expect(zakat.notRefunded).toBeGreaterThan(0);
		const { container } = await visit(
			"/salary#gross=5000&age=30&status=married&spouse=not-working&kids=1&zakat=1",
		);
		const text = (el: Element | null | undefined) =>
			(el?.textContent ?? "").replace(/\s/g, " ").trim();
		const rm = (sen: number) => formatRinggit(sen).replace(/\s/g, " ");

		const rows = [...container.querySelectorAll('[data-slot="amount-row"]')];
		expect(
			rows.map((row) => [text(row.children[0]), text(row.children[1])]),
		).toEqual([
			["Gross salary", rm(b.grossSalary)],
			["Employees Provident Fund (EPF)", rm(b.epf.employee)],
			["Social Security (SOCSO)", rm(b.socso.employee)],
			["Employment Insurance (EIS)", rm(b.eis.employee)],
			["Income tax (PCB)", rm(b.pcb.amount)],
			["Total deductions", rm(b.totalDeductions)],
			["Zakat a month", rm(zakat.monthly)],
			["Left after paying zakat, a month", rm(zakat.leftAfterZakat)],
			["Zakat for the year", rm(zakat.annual)],
			["Claimable as a tax rebate, for the year", rm(zakat.rebate)],
			["Not refunded, for the year", rm(zakat.notRefunded)],
		]);

		const legend = [
			...container.querySelectorAll('[data-slot="legend-value"]'),
		];
		expect(
			legend.map((value) => [
				text(value.previousElementSibling),
				text(value).split(" ·")[0],
			]),
		).toEqual([
			["Take-home", rm(b.takeHome)],
			["EPF", rm(b.epf.employee)],
			["SOCSO", rm(b.socso.employee)],
			["EIS", rm(b.eis.employee)],
			["PCB", rm(b.pcb.amount)],
		]);

		const table = [...container.querySelectorAll("table tbody tr")];
		expect(
			table.map((row) => [...row.children].map((cell) => text(cell))),
		).toEqual([
			["EPF", rm(b.epf.employee), rm(b.epf.employer)],
			["SOCSO", rm(b.socso.employee), rm(b.socso.employer)],
			["EIS", rm(b.eis.employee), rm(b.eis.employer)],
		]);
	});
});

describe("Salary's zakat figures below nisab", () => {
	it("say zakat a month is 0 and carry no other zakat figure", async () => {
		const { container } = await visit(
			"/salary#gross=2000&age=30&status=single&zakat=1",
		);
		const zakat = [...container.querySelectorAll('[data-figure^="zakat-"]')];
		expect(
			zakat.map((el) => [
				el.getAttribute("data-figure"),
				el.getAttribute("data-sen"),
			]),
		).toEqual([["zakat-monthly", "0"]]);
	});
});

describe("Salary's zakat in a year whose nisab PPZ hasn't announced", () => {
	const NOTE =
		/PPZ hasn't announced the nisab for 2027 yet, so this uses 2026's/;
	it("says whose nisab is used, and nothing in a year with its own", async () => {
		await visit("/salary#gross=8000&age=30&status=single&zakat=1");
		expect(screen.getByText(NOTE)).toBeInTheDocument();
		cleanup();
		dropUnsaved();
		await visit("/salary#gross=8000&age=30&status=single&zakat=1&year=2026");
		expect(screen.queryByText(/hasn't announced the nisab/)).toBeNull();
	});
});

describe.each(["/map", "/ms/map"])("Your map's EPF figure at %s", (path) => {
	// Your map's EPF field and its choice went in #421 (EPF is entered on What you own); a link's
	// `epf` and `epftype` still give the EPF retirement savings tile its figure, which carries its
	// key and its values in whole sen.
	it("carries its key, the median in whole sen, and the low and high scenarios, the low to the high shown (Q-B)", async () => {
		const { container } = await visit(
			`${path}#gross=8000&age=40&epf=120000&epftype=syariah`,
		);
		const figure = container.querySelector('[data-figure="retire"]');
		const [median, low, high] = ["data-sen", "data-low", "data-high"].map(
			(name) => Number(figure?.getAttribute(name)),
		);
		expect(figure?.textContent?.replace(/\s+/g, " ")).toBe(
			formatRinggit(low, { whole: true }).replace(/\s+/g, " "),
		);
		expect(
			container
				.querySelector('[data-figure="retire-high"]')
				?.textContent?.replace(/\s+/g, " "),
		).toBe(formatRinggit(high, { whole: true }).replace(/\s+/g, " "));
		expect(low).toBeGreaterThan(12000000);
		expect(low).toBeLessThan(median);
		expect(median).toBeLessThan(high);
		noDuplicateIds(container);
		// The link's Syariah savings: lower than conventional for the same figures.
		cleanup();
		dropUnsaved();
		const { container: conventional } = await visit(
			`${path}#gross=8000&age=40&epf=120000&epftype=conventional`,
		);
		expect(
			Number(
				conventional
					.querySelector('[data-figure="retire"]')
					?.getAttribute("data-sen"),
			),
		).toBeGreaterThan(median);
	});
});

describe.each([
	["/salary", "/map"],
	["/ms/salary", "/ms/map"],
])("Commitments' figures on %s and %s (#228)", (salary, map) => {
	it("carry their keys and whole-sen or basis-point values, as on Commitments", async () => {
		localStorage.setItem(
			"petawang-salary",
			JSON.stringify({
				salary: 500000,
				age: 30,
				status: "single",
				children: 0,
				skbbk: true,
				zakat: false,
				wifeDeduction: false,
				savedOn: "2027-12-01",
			}),
		);
		localStorage.setItem(
			"petawang-commitments",
			JSON.stringify({
				lines: [
					{
						id: 1,
						kind: "car",
						amount: 115_483,
						name: "",
						enteredIn: "2027-12",
					},
					{
						id: 2,
						kind: "rent",
						amount: 100_000,
						name: "",
						enteredIn: "2027-12",
					},
				],
			}),
		);
		const onSalary = await visit(salary);
		const figure = (key: string) =>
			onSalary.container.querySelector(`[data-figure="${key}"]`);
		expect(figure("loans-total")?.getAttribute("data-sen")).toBe("115483");
		expect(figure("payments-total")?.getAttribute("data-sen")).toBe("100000");
		expect(figure("left-after")?.getAttribute("data-sen")).toBe("212837");
		for (const el of onSalary.container.querySelectorAll("[data-sen]"))
			expect(el.textContent?.replace(/\s+/g, " ")).toContain(
				formatRinggit(Number(el.getAttribute("data-sen"))).replace(/\s+/g, " "),
			);
		noDuplicateIds(onSalary.container);
		onSalary.unmount();

		const onMap = await visit(map);
		const dsr = onMap.container.querySelector('[data-figure="dsr"]');
		expect(dsr?.getAttribute("data-basis-points")).toBe("2696");
		expect(dsr?.textContent).toContain("26.96%");
		const ndi = onMap.container.querySelector('[data-figure="ndi"]');
		expect(ndi?.getAttribute("data-sen")).toBe("312837");
		expect(ndi?.textContent?.replace(/\s+/g, " ")).toContain("RM 3,128.37");
		noDuplicateIds(onMap.container);
	});
});

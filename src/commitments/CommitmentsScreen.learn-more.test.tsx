// Commitments: the links to learn more from (#227).

import { act, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { norm, read } from "#/design-system/test/text";
import { stubResizableWidth } from "#/design-system/test/width";
import { TELLS_THE_PERSON } from "#/guides/test/names";
import { arrive } from "#/prefill/unsaved";
import { load } from "#/salary/storage";
import {
	EXAMPLE,
	freshCommitments,
	HERO,
	list,
	PAYMENTS,
	savedLines,
	savedSalary,
	taxReliefLine,
	visit,
} from "./test/commitments-screen";

freshCommitments();

vi.mock("#/devtools", () => ({ default: () => null }));

describe("Commitments: where to learn more (#227)", () => {
	const TITLE = "Where to learn more";
	const learnMore = () => screen.getByRole("region", { name: TITLE });
	/** The card beside it from 1160px, and not on the page below that. */
	const ccrisCard = () =>
		screen.queryByRole("region", { name: "What lenders can see in CCRIS" });

	it("keeps the focus on a link as the page crosses 1160px, both ways (#418)", async () => {
		const width = stubResizableWidth(true);
		savedSalary();
		savedLines(EXAMPLE);
		await visit();
		const second = () => within(learnMore()).getAllByRole("link")[1];
		act(() => second().focus());
		width.resize(false);
		expect(ccrisCard()).toBeNull();
		expect(second()).toHaveFocus();
		width.resize(true);
		expect(ccrisCard()).not.toBeNull();
		expect(second()).toHaveFocus();
	});
	/** The card's links, in order: text as read, address, tab and rel (copy §10, typed here). */
	const LINKS = [
		[
			"AKPK, set up by Bank Negara Malaysia, offers free counselling on managing money and debt. (opens in a new tab)",
			"https://www.akpk.org.my/",
		],
		[
			"eCCRIS, from Bank Negara Malaysia, shows your own CCRIS report for free. (opens in a new tab)",
			"https://eccris.bnm.gov.my/eccris/",
		],
		[
			"PIDM's financial literacy pages explain loans, cards and DSR. (opens in a new tab)",
			"https://www.pidm.gov.my/finlit/manage-your-financial-commitments",
		],
		[
			"BNMLINK takes questions and complaints about banks and other financial service providers. (opens in a new tab)",
			"https://www.bnm.gov.my/contact-us/enquiries-or-complaints/",
		],
		[
			"The Financial Markets Ombudsman Service (FMOS) settles disputes with banks and insurers, for free. (opens in a new tab)",
			"https://www.fmos.org.my/",
		],
	];
	const CHECKED = "Links checked 11 December 2026.";
	const linksIn = (card: HTMLElement) =>
		within(card)
			.getAllByRole("link")
			.map((link) => [norm(link.textContent ?? ""), link.getAttribute("href")]);
	/** The card, whole: its heading, each line, and the day the links were checked. */
	const expectCard = () => {
		const card = learnMore();
		expect(
			within(card).getByRole("heading", { level: 2, name: TITLE }),
		).toBeInTheDocument();
		expect(linksIn(card)).toEqual(LINKS);
		for (const link of within(card).getAllByRole("link")) {
			expect(link).toHaveAttribute("target", "_blank");
			expect(link).toHaveAttribute("rel", "noreferrer");
		}
		expect(within(card).getAllByRole("listitem")).toHaveLength(5);
		// Each link says it opens a new tab, to screen readers.
		expect(read(card)).toBe(
			[TITLE, ...LINKS.map(([text]) => text), CHECKED].join(" "),
		);
		// Says what each body offers, never what the person should do (ADR-0001).
		expect(read(card)).not.toMatch(TELLS_THE_PERSON);
		return card;
	};
	const follows = (a: Element, b: Element) =>
		Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
	/** The last block on the page holds it: nothing comes after it. */
	const isLast = (block: Element) =>
		screen.getByRole("main").lastElementChild?.contains(block) ?? false;

	it.each([
		["a phone", false],
		["a laptop", true],
	])("on %s: shows whole, with no axe violations", async (_, wide) => {
		if (wide) stubResizableWidth(true);
		savedSalary();
		savedLines(EXAMPLE);
		const { container } = await visit();
		expectCard();
		expect(await axe(container)).toHaveNoViolations();
	});

	it.each([
		["a phone", false],
		["a laptop", true],
	])(
		"on %s with no salary and no lines: still shown, after Add your salary to compare and the empty list",
		async (_, wide) => {
			if (wide) stubResizableWidth(true);
			const { container } = await visit();
			expect(
				screen.queryByRole("region", { name: "Debt service ratio (DSR)" }),
			).toBeNull();
			const card = expectCard();
			expect(
				follows(
					screen.getByRole("region", { name: "Add your salary to compare" }),
					card,
				),
			).toBe(true);
			expect(isLast(card)).toBe(true);
			expect(await axe(container)).toHaveNoViolations();
		},
	);

	it.each([
		["a phone", false],
		["a laptop", true],
	])(
		"on %s with lines and no salary: still shown, the same",
		async (_, wide) => {
			if (wide) stubResizableWidth(true);
			savedLines(EXAMPLE);
			await visit();
			expect(screen.queryByRole("region", { name: HERO })).toBeNull();
			expectCard();
			expect(follows(list(PAYMENTS), learnMore())).toBe(true);
		},
	);

	it.each([
		// RM 4,268.20 take-home throughout but for the last two (RM 1,489.10).
		["no lines", undefined, []],
		[
			"no loans: DSR asks for one, no NDI",
			undefined,
			[{ kind: "rent", amount: 90_000 }],
		],
		[
			"DSR below 60%, NDI outside the group BNM's analysis flags",
			undefined,
			EXAMPLE,
		],
		[
			"DSR above 60%, NDI over RM 1,000",
			undefined,
			[{ kind: "house", amount: 300_000 }],
		],
		[
			"DSR above 60% and NDI under RM 1,000: the pair BNM's analysis flags, commitments above take-home",
			{ salary: 170_000 },
			[
				{ kind: "house", amount: 150_000 },
				{ kind: "rent", amount: 50_000 },
			],
		],
		[
			"NDI under RM 1,000 with DSR below 60%: the neutral line",
			{ salary: 170_000 },
			[{ kind: "personal", amount: 60_000 }],
		],
	] as const)(
		"is the same card whatever the signals: %s",
		async (_, salary, lines) => {
			savedSalary(salary);
			savedLines([...lines]);
			await visit();
			expectCard();
			// Last but the page's foot, the line to Tax relief, which shows with lines (#333).
			const foot = taxReliefLine();
			expect(foot !== null).toBe(lines.length > 0);
			if (foot) expect(follows(learnMore(), foot)).toBe(true);
			expect(isLast(foot ?? learnMore())).toBe(true);
		},
	);

	it("no link carries what the person entered or saved, nor unsaved values from a prefilled link", async () => {
		savedSalary({ salary: 612_345 });
		savedLines([
			{ kind: "car", amount: 70_671, name: "Myvi Kuning" },
			{
				kind: "card",
				amount: 312_399,
				statement: "2026-11",
			},
			{ kind: "rent", amount: 91_234, name: "Bilik Setapak" },
		]);
		arrive("#gross=9876&age=41&status=single", load());
		for (const wide of [false, true]) {
			vi.unstubAllGlobals();
			if (wide) stubResizableWidth(true);
			const { container, unmount } = await visit();
			const hrefs = within(learnMore())
				.getAllByRole("link")
				.map((link) => link.getAttribute("href") ?? "");
			expect(hrefs).toEqual(LINKS.map(([, href]) => href));
			for (const href of hrefs) {
				const url = new URL(href);
				expect(url.protocol).toBe("https:");
				expect(url.search).toBe("");
				expect(url.hash).toBe("");
				expect(href).not.toMatch(
					/Myvi|Kuning|Bilik|Setapak|6123|612345|707|3123|912|9876|41|single/i,
				);
			}
			// Every link out of Petawang on the page is as plain.
			for (const link of container.querySelectorAll("a[href^='http']"))
				expect(link.getAttribute("href")).not.toMatch(
					/Myvi|Kuning|Bilik|Setapak|612345|9876/i,
				);
			unmount();
		}
	});
});

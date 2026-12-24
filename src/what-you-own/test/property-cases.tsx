// Tests only (#314): a property's or vehicle's share and its link to a house or car loan, across
// What you own and Commitments, the whole pages in one language: the form's share and loan choice,
// "Yours after the loan", the counted value in net worth, Commitments' offer after a new house or
// car loan (and not after other kinds, nor an edit), and removing either side, which keeps the
// other and unlinks. WhatYouOwnScreen.property.test.tsx runs it in English and
// .property.ms.test.tsx in Malay, each with every expected word typed from
// docs/research/what-you-own-copy.md (§5, §9, §10.2 and §23's drafts) and Commitments' copy, never
// imported from the wording modules, so a change of words fails here first.

import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import type { Line } from "#/commitments";
import { clearCommitments, commitmentsStorageKey } from "#/commitments/storage";
import { getRouter } from "#/router";
import { clear } from "#/salary/storage";
import { inEnglish } from "#/site/test/in-english";
import { dropHeldLoan, handOverLoan, heldLoan } from "../from-loan";
import { clearWhatYouOwn, whatYouOwnStorageKey } from "../storage";

/** The words a language's run expects, typed from the copy. */
export interface PropertyWords {
	ownPath: string;
	commitmentsPath: string;
	/** What you own's Add, its picker's kinds, and the form's fields (copy §9, §10). */
	addOwn: string;
	property: string;
	vehicle: string;
	/** Property's "What is this?" note (copy §9), with its loan sentence back (#314). */
	noteButton: (kind: string) => string;
	propertyNote: string;
	valueThing: string;
	share: string;
	shareHelp: string;
	shareValue: string;
	loanQuestion: string;
	noLoan: string;
	loanOption: (name: string, owed: string) => string;
	loanOptionNotGiven: (name: string) => string;
	noLoans: { property: string; vehicle: string };
	afterLoan: string;
	/** In the loan choice's place while Commitments holds a line this build can't read (§23). */
	loansUnreadable: string;
	save: string;
	editLabel: (name: string, value: string) => string;
	remove: string;
	removeConfirm: (name: string) => string;
	removeLabel: (name: string, value: string) => string;
	/** The list's lines (copy §5 and §23). */
	shareLine: (share: string, value: string) => string;
	edit: string;
	/** Under what's the person's after the loan (#525). */
	owed: (owed: string) => string;
	afterLoanNotGiven: string;
	errorShareNotNumber: string;
	errorShareDecimals: string;
	errorShareRange: string;
	/** Net worth's label (copy §3). */
	hero: string;
	/** Commitments' words (its copy), and the offer (§10.2 and §23). */
	addCommitment: string;
	houseLoan: string;
	carLoan: string;
	personalLoan: string;
	/** A house loan's Edit, and the form's Remove and its confirmation. */
	editHouseLoan: string;
	removeCommitment: string;
	removeYes: string;
	/** Commitments' question before it removes the house loan. */
	removeHouseLoan: string;
	offerQuestion: { property: string; vehicle: string };
	offerHelp: string;
	offerAdd: string;
	offerClose: string;
}

const norm = (value: string) =>
	value.replace(/\s+/g, " ").replaceAll("⁠", "").trim();
/** A name matcher that reads a no-break space as a space: amounts have one after "RM". */
const named = (text: string) => (name: string) => norm(name) === norm(text);
/** A node's text as it reads, each part apart from the next, hidden parts left out. */
const read = (node: Element | null) => {
	if (!node) return "";
	const copy = node.cloneNode(true) as Element;
	for (const hidden of copy.querySelectorAll('[aria-hidden="true"]'))
		hidden.remove();
	for (const part of copy.querySelectorAll(
		"caption, th, td, span, p, li, div, h1, h2, h3, a, button",
	))
		part.append(" ");
	return norm(copy.textContent ?? "");
};
const figure = (name: string) =>
	document.querySelector(`[data-figure="${name}"]`);

const own = (items: unknown[]) =>
	localStorage.setItem(
		whatYouOwnStorageKey,
		JSON.stringify({ version: 3, items }),
	);
const keptItems = () =>
	(
		JSON.parse(localStorage.getItem(whatYouOwnStorageKey) ?? "null") as {
			items: Record<string, unknown>[];
		} | null
	)?.items ?? [];
const commitments = (lines: Partial<Line>[]) =>
	localStorage.setItem(
		commitmentsStorageKey,
		JSON.stringify({
			lines: lines.map((line, i) => ({
				id: i + 1,
				kind: "house",
				amount: 185_000,
				name: "",
				enteredIn: "2026-12",
				...line,
			})),
		}),
	);
const keptLines = () =>
	(
		JSON.parse(localStorage.getItem(commitmentsStorageKey) ?? "null") as {
			lines: Line[];
		} | null
	)?.lines ?? [];
/** Another tab's change to storage, as the browser tells this one. */
const fromOtherTab = (key: string, value: string) =>
	act(() => {
		localStorage.setItem(key, value);
		window.dispatchEvent(new StorageEvent("storage", { key }));
	});

/** A house of RM 900,000.00 and a car of RM 45,000.00, with RM 382,000.00 owed on the house. */
const HOUSE = {
	id: 1,
	kind: "property",
	name: "Rumah Kajang",
	asAt: "2026-12",
	value: 90_000_000,
};
const LOANS: Partial<Line>[] = [
	{ name: "Rumah Kajang", owed: 38_200_000 },
	{ kind: "car", name: "Myvi", amount: 65_000, owed: 2_740_000 },
	{ kind: "personal", amount: 42_000, owed: 1_000_000 },
	{ name: "", amount: 50_000 },
];

export function propertyCases(W: PropertyWords) {
	const behaviour = inEnglish(W.ownPath);
	beforeEach(() => {
		vi.useFakeTimers({ toFake: ["Date"] });
		vi.setSystemTime(new Date("2026-12-10T09:00:00"));
	});
	afterEach(() => {
		vi.useRealTimers();
		vi.unstubAllGlobals();
		clear();
		clearWhatYouOwn();
		clearCommitments();
		dropHeldLoan();
		localStorage.clear();
		sessionStorage.clear();
	});

	async function visit(path: string) {
		const router = getRouter(createMemoryHistory({ initialEntries: [path] }));
		await act(() => router.load());
		const view = render(<RouterProvider router={router} />);
		await screen.findByRole("heading", { level: 1 });
		await act(async () => {});
		return { router, ...view };
	}
	const sheet = () => screen.getByRole("dialog");
	const row = (kind: string) =>
		document.querySelector(`[data-row][data-kind="${kind}"]`);
	async function openKind(
		user: ReturnType<typeof userEvent.setup>,
		kind: string,
	) {
		await user.click(screen.getByRole("button", { name: W.addOwn }));
		await user.click(
			within(sheet()).getByRole("button", { name: new RegExp(`^${kind} `) }),
		);
		return sheet();
	}
	const field = (form: HTMLElement, label: string) =>
		within(form).getByRole("textbox", { name: label });

	describe(`${W.ownPath}: a property's share and its loan (#314)`, () => {
		it("adds a house with a share, linked to its house loan: the share's value counts, and the row says what's yours after the loan", async () => {
			commitments(LOANS);
			const { container } = await visit(W.ownPath);
			const user = userEvent.setup();
			const form = await openKind(user, W.property);
			await user.type(field(form, W.valueThing), "900000");
			// "Your share", 100 until changed, with its help.
			const share = field(form, W.share);
			expect(share).toHaveValue("100");
			expect(share).toHaveAccessibleDescription(W.shareHelp);
			expect(figure("share-value")).toBeNull();
			await user.clear(share);
			await user.type(share, "50");
			expect(read(figure("share-value"))).toBe(
				norm(`${W.shareValue} RM 450,000.00`),
			);
			// The house loans only, each with what's owed, and No loan, chosen.
			const choice = within(form).getByRole("radiogroup", {
				name: W.loanQuestion,
			});
			expect(
				within(choice)
					.getAllByRole("radio")
					.map((radio) => norm(radio.closest("label")?.textContent ?? "")),
			).toEqual(
				[
					W.loanOption("Rumah Kajang", "RM 382,000.00"),
					W.loanOptionNotGiven(W.houseLoan),
					W.noLoan,
				].map(norm),
			);
			expect(
				within(choice).getByRole("radio", { name: W.noLoan }),
			).toBeChecked();
			expect(figure("after-loan")).toBeNull();
			await user.click(
				within(choice).getByRole("radio", {
					name: named(W.loanOption("Rumah Kajang", "RM 382,000.00")),
				}),
			);
			// RM 450,000.00 less RM 382,000.00.
			expect(read(figure("after-loan"))).toBe(
				norm(`${W.afterLoan} RM 68,000.00`),
			);
			expect(await axe(container)).toHaveNoViolations();
			await user.click(within(form).getByRole("button", { name: W.save }));
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
			// The row: the share's value, the share of the whole, and what's yours after the loan.
			expect(read(row("property"))).toContain(
				norm(
					`RM 450,000.00 RM 68,000.00 ${W.owed("RM 382,000.00")} ${W.edit} ${W.shareLine("50", "RM 900,000.00")}`,
				),
			);
			expect(
				row("property")?.querySelector('[data-figure="value"]'),
			).toHaveAttribute("data-sen", "45000000");
			// Net worth counts the share, and the loan once, in what's owed: RM 450,000.00 less
			// RM 382,000.00, RM 27,400.00 and RM 10,000.00.
			expect(figure("own")).toHaveAttribute("data-sen", "45000000");
			expect(figure("net-worth")).toHaveAttribute("data-sen", "3060000");
			// Kept: the share with the item, the link on the loan.
			expect(keptItems()).toEqual([
				{
					id: 1,
					kind: "property",
					name: "",
					asAt: "2026-12",
					value: 90_000_000,
					share: 5000,
				},
			]);
			expect(keptLines().map(({ assetId }) => assetId)).toEqual([
				1,
				undefined,
				undefined,
				undefined,
			]);
			// Opened again, it's as saved.
			await user.click(
				screen.getByRole("button", {
					name: named(W.editLabel(W.property, "RM 450,000.00")),
				}),
			);
			expect(field(sheet(), W.share)).toHaveValue("50");
			expect(
				within(sheet()).getByRole("radio", {
					name: named(W.loanOption("Rumah Kajang", "RM 382,000.00")),
				}),
			).toBeChecked();
			// No loan takes the link off; the loan stays on Commitments.
			await user.click(within(sheet()).getByRole("radio", { name: W.noLoan }));
			await user.click(within(sheet()).getByRole("button", { name: W.save }));
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
			expect(row("property")?.querySelector("[data-after-loan]")).toBeNull();
			expect(keptLines()).toHaveLength(4);
			expect(keptLines().filter((line) => "assetId" in line)).toEqual([]);
		});

		it("says what's wrong with a share, and focuses it on Save", async () => {
			await visit(W.ownPath);
			const user = userEvent.setup();
			const form = await openKind(user, W.property);
			await user.type(field(form, W.valueThing), "900000");
			for (const [typed, error] of [
				["0", W.errorShareRange],
				["100.5", W.errorShareRange],
				["33.333", W.errorShareDecimals],
				["half", W.errorShareNotNumber],
			]) {
				const share = field(form, W.share);
				await user.clear(share);
				if (typed) await user.type(share, typed);
				await user.click(within(form).getByRole("button", { name: W.save }));
				expect(share).toHaveFocus();
				expect(share).toBeInvalid();
				expect(share).toHaveAccessibleDescription(
					expect.stringContaining(error),
				);
			}
			expect(keptItems()).toEqual([]);
		});

		it("offers a vehicle the car loans only, and says how to link one when there's none", async () => {
			commitments([{ kind: "personal" }]);
			await visit(W.ownPath);
			const user = userEvent.setup();
			let form = await openKind(user, W.vehicle);
			expect(within(form).queryByRole("radiogroup")).toBeNull();
			expect(within(form).getByText(W.noLoans.vehicle)).toBeInTheDocument();
			await user.keyboard("{Escape}");
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
			form = await openKind(user, W.property);
			expect(within(form).getByText(W.noLoans.property)).toBeInTheDocument();
			await user.keyboard("{Escape}");
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
			// Of a house loan, a car loan and a personal loan, only the car's.
			commitments(LOANS);
			await fromOtherTab(
				commitmentsStorageKey,
				localStorage.getItem(commitmentsStorageKey) ?? "",
			);
			form = await openKind(user, W.vehicle);
			expect(
				within(form)
					.getAllByRole("radio")
					.map((radio) => norm(radio.closest("label")?.textContent ?? "")),
			).toEqual([W.loanOption("Myvi", "RM 27,400.00"), W.noLoan].map(norm));
		});

		it("says a linked loan with no amount owed has nothing to take off", async () => {
			own([HOUSE]);
			commitments([{ assetId: 1 }]);
			await visit(W.ownPath);
			expect(read(row("property"))).toContain(norm(W.afterLoanNotGiven));
			expect(figure("own")).toHaveAttribute("data-sen", "90000000");
		});

		it("shows the property's note with its loan sentence", async () => {
			await visit(W.ownPath);
			const user = userEvent.setup();
			await user.click(screen.getByRole("button", { name: W.addOwn }));
			await user.click(
				within(sheet()).getByRole("button", { name: W.noteButton(W.property) }),
			);
			expect(within(sheet()).getByText(W.propertyNote)).toBeInTheDocument();
		});

		it("removing the house keeps its loan on Commitments, unlinked", async () => {
			own([HOUSE]);
			commitments([{ name: "Rumah Kajang", owed: 38_200_000, assetId: 1 }]);
			await visit(W.ownPath);
			const user = userEvent.setup();
			await user.click(
				screen.getByRole("button", {
					name: named(W.editLabel("Rumah Kajang", "RM 900,000.00")),
				}),
			);
			await user.click(
				within(sheet()).getByRole("button", {
					name: named(W.removeLabel("Rumah Kajang", "RM 900,000.00")),
				}),
			);
			await user.click(
				within(
					within(sheet()).getByRole("group", {
						name: W.removeConfirm("Rumah Kajang"),
					}),
				).getByRole("button", { name: W.remove }),
			);
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
			expect(keptItems()).toEqual([]);
			expect(keptLines()).toEqual([
				{
					id: 1,
					kind: "house",
					amount: 185_000,
					name: "Rumah Kajang",
					enteredIn: "2026-12",
					owed: 38_200_000,
				},
			]);
			// Still owed, in What you owe.
			expect(figure("owe")).toHaveAttribute("data-sen", "38200000");
		});

		behaviour(
			"a loan removed on Commitments in another tab leaves the house, unlinked, and free to link again",
			async () => {
				own([HOUSE]);
				commitments([
					{ name: "Rumah Kajang", owed: 38_200_000, assetId: 1 },
					{ name: "Refinance", owed: 30_000_000 },
				]);
				await visit(W.ownPath);
				expect(read(row("property"))).toContain(
					norm(`RM 518,000.00 ${W.owed("RM 382,000.00")}`),
				);
				const rest = keptLines().slice(1);
				await fromOtherTab(
					commitmentsStorageKey,
					JSON.stringify({ lines: rest }),
				);
				expect(row("property")).not.toBeNull();
				expect(row("property")?.querySelector("[data-after-loan]")).toBeNull();
				expect(figure("own")).toHaveAttribute("data-sen", "90000000");
				const user = userEvent.setup();
				await user.click(
					screen.getByRole("button", {
						name: named(W.editLabel("Rumah Kajang", "RM 900,000.00")),
					}),
				);
				expect(
					within(sheet()).getByRole("radio", { name: W.noLoan }),
				).toBeChecked();
				expect(
					within(sheet()).getByRole("radio", {
						name: named(W.loanOption("Refinance", "RM 300,000.00")),
					}),
				).toBeInTheDocument();
			},
		);
	});

	describe(`${W.ownPath}: a link is written only when it can be kept (#314 review)`, () => {
		const keptCommitments = () => localStorage.getItem(commitmentsStorageKey);
		async function editHouseToRefinance(
			user: ReturnType<typeof userEvent.setup>,
		) {
			await user.click(
				screen.getByRole("button", {
					name: named(W.editLabel("Rumah Kajang", "RM 900,000.00")),
				}),
			);
			await user.click(
				within(sheet()).getByRole("radio", {
					name: named(W.loanOption("Refinance", "RM 300,000.00")),
				}),
			);
		}
		const twoLoans = () =>
			commitments([
				{ name: "Rumah Kajang", owed: 38_200_000, assetId: 1 },
				{ name: "Refinance", owed: 30_000_000 },
			]);

		behaviour(
			"an edit saved after another tab removed the item links nothing (CR314-2)",
			async () => {
				own([HOUSE]);
				twoLoans();
				await visit(W.ownPath);
				const user = userEvent.setup();
				await editHouseToRefinance(user);
				const before = keptCommitments();
				// Removed in another tab, its storage event not yet here.
				own([]);
				await user.click(within(sheet()).getByRole("button", { name: W.save }));
				await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
				expect(keptCommitments()).toBe(before);
			},
		);

		behaviour(
			"under a newer build's record, Save and Remove leave Commitments as it was (CR314-3)",
			async () => {
				localStorage.setItem(
					whatYouOwnStorageKey,
					JSON.stringify({ version: 6, items: [HOUSE] }),
				);
				twoLoans();
				const before = keptCommitments();
				await visit(W.ownPath);
				const user = userEvent.setup();
				// Save: the item stays for this tab only, so no loan is linked to it.
				await editHouseToRefinance(user);
				await user.click(within(sheet()).getByRole("button", { name: W.save }));
				await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
				expect(keptCommitments()).toBe(before);
				// Remove: the item is still kept, so its loan keeps its link.
				await user.click(
					screen.getByRole("button", {
						name: named(W.editLabel("Rumah Kajang", "RM 900,000.00")),
					}),
				);
				await user.click(
					within(sheet()).getByRole("button", {
						name: named(W.removeLabel("Rumah Kajang", "RM 900,000.00")),
					}),
				);
				await user.click(
					within(
						within(sheet()).getByRole("group", {
							name: W.removeConfirm("Rumah Kajang"),
						}),
					).getByRole("button", { name: W.remove }),
				);
				await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
				expect(keptCommitments()).toBe(before);
			},
		);

		behaviour(
			"with What you own's saves refused, Save and Remove leave Commitments as it was (CR314-3)",
			async () => {
				own([HOUSE]);
				twoLoans();
				const before = keptCommitments();
				const real = localStorage;
				vi.stubGlobal("localStorage", {
					getItem: (key: string) => real.getItem(key),
					setItem: (key: string, value: string) => {
						if (key === whatYouOwnStorageKey) throw new Error("full");
						real.setItem(key, value);
					},
					removeItem: (key: string) => real.removeItem(key),
					clear: () => real.clear(),
					key: (index: number) => real.key(index),
					get length() {
						return real.length;
					},
				});
				await visit(W.ownPath);
				const user = userEvent.setup();
				await editHouseToRefinance(user);
				await user.click(within(sheet()).getByRole("button", { name: W.save }));
				await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
				expect(real.getItem(commitmentsStorageKey)).toBe(before);
				await user.click(
					screen.getByRole("button", {
						name: named(W.editLabel("Rumah Kajang", "RM 900,000.00")),
					}),
				);
				await user.click(
					within(sheet()).getByRole("button", {
						name: named(W.removeLabel("Rumah Kajang", "RM 900,000.00")),
					}),
				);
				await user.click(
					within(
						within(sheet()).getByRole("group", {
							name: W.removeConfirm("Rumah Kajang"),
						}),
					).getByRole("button", { name: W.remove }),
				);
				await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
				expect(real.getItem(commitmentsStorageKey)).toBe(before);
			},
		);

		it("says a loan can't be linked while Commitments holds a line it can't read, and leaves the link as it is (CR314-4)", async () => {
			own([HOUSE]);
			localStorage.setItem(
				commitmentsStorageKey,
				JSON.stringify({
					lines: [
						{
							id: 1,
							kind: "house",
							amount: 185_000,
							name: "Rumah Kajang",
							enteredIn: "2026-12",
							owed: 38_200_000,
							assetId: 1,
						},
						{
							id: 2,
							kind: "boat",
							amount: 100,
							name: "",
							enteredIn: "2026-12",
						},
					],
				}),
			);
			const before = keptCommitments();
			const { container } = await visit(W.ownPath);
			const user = userEvent.setup();
			await user.click(
				screen.getByRole("button", {
					name: named(W.editLabel("Rumah Kajang", "RM 900,000.00")),
				}),
			);
			const form = sheet();
			expect(within(form).queryByRole("radiogroup")).toBeNull();
			expect(within(form).getByText(W.loansUnreadable)).toBeInTheDocument();
			expect(figure("after-loan")).toBeNull();
			expect(await axe(container)).toHaveNoViolations();
			await user.click(within(form).getByRole("button", { name: W.save }));
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
			expect(keptCommitments()).toBe(before);
			// A new vehicle's form says so too, in place of "add it on Commitments first".
			const vehicle = await openKind(user, W.vehicle);
			expect(within(vehicle).getByText(W.loansUnreadable)).toBeInTheDocument();
			expect(within(vehicle).queryByText(W.noLoans.vehicle)).toBeNull();
		});
	});

	describe(`${W.commitmentsPath}: the offer after a new house or car loan (#314)`, () => {
		async function addLoan(
			user: ReturnType<typeof userEvent.setup>,
			kind: string,
		) {
			await user.click(screen.getByRole("button", { name: W.addCommitment }));
			await user.click(
				within(sheet()).getByRole("button", { name: new RegExp(`^${kind}`) }),
			);
			await user.type(within(sheet()).getAllByRole("textbox")[0], "1850");
			await user.click(
				within(sheet()).getByRole("button", { name: /^(Save|Simpan)/ }),
			);
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		}
		const offer = () => document.querySelector("[data-offer]");

		it("offers a property after a new house loan, which opens What you own's form with the loan linked", async () => {
			const { router, container } = await visit(W.commitmentsPath);
			const user = userEvent.setup();
			await addLoan(user, W.houseLoan);
			expect(
				screen.getByRole("heading", { name: W.offerQuestion.property }),
			).toBeInTheDocument();
			// Focus back on Add, as after any new line, with the offer next; its question is heard.
			await waitFor(() =>
				expect(
					screen.getByRole("button", { name: W.addCommitment }),
				).toHaveFocus(),
			);
			expect(
				screen
					.getAllByRole("status")
					.some((status) => status.textContent === W.offerQuestion.property),
			).toBe(true);
			expect(read(offer())).toBe(
				norm(
					`${W.offerQuestion.property} ${W.offerHelp} ${W.offerAdd} ${W.offerClose}`,
				),
			);
			expect(await axe(container)).toHaveNoViolations();
			await user.click(screen.getByRole("link", { name: W.offerAdd }));
			await waitFor(() =>
				expect(router.state.location.pathname).toBe(W.ownPath),
			);
			const form = await screen.findByRole("dialog");
			expect(form).toHaveAccessibleName(W.property);
			expect(
				within(form).getByRole("radio", {
					name: W.loanOptionNotGiven(W.houseLoan),
				}),
			).toBeChecked();
			await user.type(field(form, W.valueThing), "600000");
			await user.click(within(form).getByRole("button", { name: W.save }));
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
			expect(keptItems()).toMatchObject([
				{ id: 1, kind: "property", value: 60_000_000 },
			]);
			expect(keptLines()).toMatchObject([{ id: 1, kind: "house", assetId: 1 }]);
			// Handed over once: back on What you own later, no form opens.
			expect(sessionStorage.length).toBe(0);
		});

		it("offers a vehicle after a new car loan, and none after another kind or an edit; Close takes it away", async () => {
			await visit(W.commitmentsPath);
			const user = userEvent.setup();
			await addLoan(user, W.carLoan);
			expect(
				screen.getByRole("heading", { name: W.offerQuestion.vehicle }),
			).toBeInTheDocument();
			await user.click(screen.getByRole("button", { name: W.offerClose }));
			expect(offer()).toBeNull();
			await addLoan(user, W.personalLoan);
			expect(offer()).toBeNull();
			await addLoan(user, W.houseLoan);
			expect(offer()).not.toBeNull();
			// Editing the house loan: no offer.
			await user.click(screen.getByRole("button", { name: W.editHouseLoan }));
			await user.click(
				within(sheet()).getByRole("button", { name: /^(Save|Simpan)/ }),
			);
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
			expect(offer()).toBeNull();
		});

		behaviour(
			"announces a second offer of the same kind: the offer goes as Add opens the sheet (CR314-6)",
			async () => {
				await visit(W.commitmentsPath);
				const user = userEvent.setup();
				const announced = () =>
					screen
						.getAllByRole("status")
						.some((status) => status.textContent === W.offerQuestion.property);
				await addLoan(user, W.houseLoan);
				expect(announced()).toBe(true);
				await user.click(screen.getByRole("button", { name: W.addCommitment }));
				expect(offer()).toBeNull();
				expect(announced()).toBe(false);
				await user.keyboard("{Escape}");
				await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
				await addLoan(user, W.houseLoan);
				expect(announced()).toBe(true);
			},
		);

		behaviour("Close by mouse gives focus back to Add (QA314-5)", async () => {
			await visit(W.commitmentsPath);
			const user = userEvent.setup();
			await addLoan(user, W.carLoan);
			await user.click(screen.getByRole("button", { name: W.offerClose }));
			expect(offer()).toBeNull();
			await waitFor(() =>
				expect(
					screen.getByRole("button", { name: W.addCommitment }),
				).toHaveFocus(),
			);
		});

		behaviour(
			"offers nothing while What you own's list is full (QA314-4)",
			async () => {
				own(
					Array.from({ length: 50 }, (_, i) => ({
						id: i + 1,
						kind: "other",
						name: "",
						asAt: "2026-12",
						value: 100,
					})),
				);
				await visit(W.commitmentsPath);
				const user = userEvent.setup();
				await addLoan(user, W.houseLoan);
				expect(offer()).toBeNull();
			},
		);

		behaviour(
			"hands the loan over only on a plain press: Ctrl or Cmd opens another tab, and leaves nothing held here (CR314-5)",
			async () => {
				await visit(W.commitmentsPath);
				const user = userEvent.setup();
				await addLoan(user, W.houseLoan);
				const link = screen.getByRole("link", { name: W.offerAdd });
				// Kept from opening anything in the test's window: the browser would open a new tab.
				link.addEventListener("click", (event) => event.preventDefault());
				for (const key of ["Control", "Meta", "Shift"]) {
					await user.keyboard(`{${key}>}`);
					await user.click(link);
					await user.keyboard(`{/${key}}`);
					expect(heldLoan()).toBeNull();
				}
			},
		);

		behaviour(
			"drops a hand-off that wasn't taken when Commitments shows again, so What you own opens no form later (CR314-5)",
			async () => {
				commitments([{ name: "Rumah Kajang" }]);
				handOverLoan({ kind: "property", loanId: 1 });
				const { unmount } = await visit(W.commitmentsPath);
				expect(heldLoan()).toBeNull();
				unmount();
				await visit(W.ownPath);
				expect(screen.queryByRole("dialog")).toBeNull();
			},
		);

		it("keeps a loan's link through an edit, and removing the loan leaves the house on What you own, unlinked", async () => {
			own([HOUSE]);
			commitments([{ name: "", owed: 38_200_000, assetId: 1 }]);
			await visit(W.commitmentsPath);
			const user = userEvent.setup();
			await user.click(screen.getByRole("button", { name: W.editHouseLoan }));
			const amount = within(sheet()).getAllByRole("textbox")[0];
			await user.clear(amount);
			await user.type(amount, "1900");
			await user.click(
				within(sheet()).getByRole("button", { name: /^(Save|Simpan)/ }),
			);
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
			expect(keptLines()).toMatchObject([{ amount: 190_000, assetId: 1 }]);
			await user.click(screen.getByRole("button", { name: W.editHouseLoan }));
			await user.click(
				within(sheet()).getByRole("button", { name: W.removeCommitment }),
			);
			await user.click(
				within(
					within(sheet()).getByRole("group", { name: W.removeHouseLoan }),
				).getByRole("button", { name: W.removeYes }),
			);
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
			expect(keptLines()).toEqual([]);
			expect(keptItems()).toEqual([HOUSE]);
		});
	});
}

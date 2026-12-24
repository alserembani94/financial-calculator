// Tests only (#309): each kind's "What is this?" note in What you own's picker. Run by
// WhatYouOwnScreen.test.tsx in English and WhatYouOwnScreen.ms.test.tsx in Malay.

import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { norm, read } from "#/design-system/test/text";
import { type PageWords, pageSetup, REGISTER_HREFS } from "./page-setup";

export function notesCases(W: PageWords) {
	describe(`${W.path}: the notes in What you own's picker (#309)`, () => {
		const { behaviour, visit, addButton, sheet, tileName } = pageSetup(W);

		describe('the picker\'s "What is this?" notes (#309)', () => {
			/** Every kind's name, with its line, in the picker's order. */
			const KIND_NAMES = W.groups.flatMap(([, kinds]) =>
				kinds.map(([name]) => name),
			);
			const noteButton = (name: string) =>
				within(sheet()).getByRole("button", { name: W.noteName(name) });
			/** A kind's choice: its tile, its note button and its note, in one list item. */
			const choiceOf = (button: HTMLElement) =>
				button.closest("li") as HTMLElement;

			it("each kind's note opens and closes by keyboard, focus staying on its button, with its words, its register and the guides", async () => {
				const user = userEvent.setup();
				await visit();
				await user.click(addButton());
				expect(Object.keys(W.notes)).toEqual(KIND_NAMES);
				for (const name of KIND_NAMES) {
					const button = noteButton(name);
					const choice = choiceOf(button);
					const kind = choice.getAttribute("data-kind-choice") as string;
					// Beside the tile, in its list item, never inside the tile's button.
					expect(button.closest("[data-kind]")).toBeNull();
					expect(
						within(choice)
							.getAllByRole("button")
							.map((b) => b.getAttribute("data-kind")),
					).toEqual([kind, null]);
					// It shows "What is this?", and its name starts with those words, for voice control
					// (WCAG 2.5.3, CR309-1), then names the kind for screen readers alone.
					expect(button).toHaveAccessibleName(W.noteName(name));
					expect(W.noteName(name).startsWith(`${W.noteButton} `)).toBe(true);
					const shown = button.cloneNode(true) as HTMLElement;
					for (const hidden of shown.querySelectorAll(
						'.sr-only, [aria-hidden="true"]',
					))
						hidden.remove();
					expect(norm(shown.textContent ?? "")).toBe(W.noteButton);
					expect(button).not.toHaveAttribute("aria-label");
					expect(button).toHaveAttribute("aria-expanded", "false");
					expect(button).not.toHaveAttribute("aria-controls");
					expect(within(choice).queryAllByRole("link")).toEqual([]);

					act(() => button.focus());
					await user.keyboard("{Enter}");
					expect(button).toHaveAttribute("aria-expanded", "true");
					expect(button).toHaveFocus();
					const note = document.getElementById(
						button.getAttribute("aria-controls") ?? "",
					) as HTMLElement;
					expect(choice).toContainElement(note);
					const { note: words, check } = W.notes[name];
					expect(read(note)).toBe(
						norm(
							[
								words,
								...(check ? [check[0], check[1], W.newTab] : []),
								W.guides,
							].join(" "),
						),
					);
					const links = within(note).getAllByRole("link");
					const guides = links[links.length - 1];
					expect(guides).toHaveAccessibleName(W.guides);
					expect(guides).toHaveAttribute("href", W.guidesHref);
					expect(guides).not.toHaveAttribute("target");
					if (check) {
						expect(links).toHaveLength(2);
						expect(links[0]).toHaveAccessibleName(
							norm(`${check[1]} ${W.newTab}`),
						);
						expect(links[0]).toHaveAttribute("href", REGISTER_HREFS[kind]);
						expect(links[0]).toHaveAttribute("target", "_blank");
						expect(links[0]).toHaveAttribute("rel", "noreferrer");
					} else {
						expect(links).toHaveLength(1);
						expect(REGISTER_HREFS[kind]).toBeUndefined();
					}

					await user.keyboard(" ");
					expect(button).toHaveAttribute("aria-expanded", "false");
					expect(button).toHaveFocus();
					expect(note).not.toBeInTheDocument();
				}
				// Each register goes to the kind the guide gives it to.
				expect(
					[...document.querySelectorAll("[data-kind-choice]")]
						.map((choice) => choice.getAttribute("data-kind-choice") as string)
						.filter((kind) => REGISTER_HREFS[kind]),
				).toEqual(["bank", "fd", "prs", "unittrust", "shares", "otherinvest"]);
			});

			behaviour(
				"a note's button comes right after its tile, and opening one moves nothing: Tab goes on to the note's links, then the next tile",
				async () => {
					const user = userEvent.setup();
					await visit();
					await user.click(addButton());
					const [bankName, fdName] = KIND_NAMES;
					const bankTile = within(sheet()).getByRole("button", {
						name: tileName(bankName),
					});
					act(() => bankTile.focus());
					await user.tab();
					expect(noteButton(bankName)).toHaveFocus();
					await user.keyboard("{Enter}");
					await user.tab();
					expect(document.activeElement).toHaveAttribute(
						"href",
						REGISTER_HREFS.bank,
					);
					await user.tab();
					expect(document.activeElement).toHaveAttribute("href", W.guidesHref);
					await user.tab();
					expect(document.activeElement).toHaveAccessibleName(tileName(fdName));
				},
			);

			behaviour(
				"Escape with a note open closes the sheet, as before, and focus goes back to Add",
				async () => {
					const user = userEvent.setup();
					await visit();
					await user.click(addButton());
					const [bankName] = KIND_NAMES;
					await user.click(noteButton(bankName));
					expect(noteButton(bankName)).toHaveAttribute("aria-expanded", "true");
					await user.keyboard("{Escape}");
					await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
					await waitFor(() => expect(addButton()).toHaveFocus());
					// It opens closed again.
					await user.click(addButton());
					expect(noteButton(bankName)).toHaveAttribute(
						"aria-expanded",
						"false",
					);
				},
			);

			it("the guides link goes to the Savings and investments guide in the page's language", async () => {
				const user = userEvent.setup();
				const { router } = await visit();
				await user.click(addButton());
				const [bankName] = KIND_NAMES;
				await user.click(noteButton(bankName));
				await user.click(within(sheet()).getByRole("link", { name: W.guides }));
				await waitFor(() =>
					expect(router.state.location.pathname).toBe(W.guidesHref),
				);
			});

			it("has no axe violations with notes open, with and without a register", async () => {
				const user = userEvent.setup();
				await visit();
				await user.click(addButton());
				for (const name of KIND_NAMES) await user.click(noteButton(name));
				expect(await axe(document.body)).toHaveNoViolations();
				if (W.englishIn) expect(W.englishIn(read(document.body))).toEqual([]);
			});
		});
	});
}

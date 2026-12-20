// Where a kind's "What is this?" note says to check a firm (#309): the guide's own "Where to check"
// for the kind (§16), read from the guide's `KIND_SOURCES`, never a second list, so the picker and
// the guide can't differ (CR309-2). Each register is on its public body's own site, at the final
// address the source check found (what-you-own-source-check.md §11 and row 21); the words are the
// guide's `SAVINGS.kinds[kind].check`, which registers.test.ts checks every register has.

import { KIND_SOURCES } from "#/guides/savings-kinds";
import type { SavingsSource } from "#/guides/savings-sources";
import { KINDS, type Kind } from "./index";

export const REGISTERS: Partial<Record<Kind, SavingsSource>> =
	Object.fromEntries(
		KINDS.flatMap((kind) => {
			const check = KIND_SOURCES[kind].check;
			return check ? [[kind, check]] : [];
		}),
	);

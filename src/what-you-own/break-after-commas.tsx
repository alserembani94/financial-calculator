// An amount that may wrap only between its digit groups (QA307-5): What you own's list and forms,
// and Your map's EPF figure from 55 (#311), which What you own keeps.

import { Fragment, type ReactNode } from "react";

/**
 * Text with a line break offered after each comma, so an amount at a narrow width with large text
 * breaks only between its digit groups, "RM 100,000,/000.00", never inside one (QA307-5). For an
 * amount alone; a line or a message with figures among its words goes through `withFigures`.
 */
export function breakAfterCommas(text: string): ReactNode {
	const parts = text.split(",");
	return parts.map((part, i) => (
		// biome-ignore lint/suspicious/noArrayIndexKey: the parts of one fixed text, never reordered.
		<Fragment key={i}>
			{part}
			{i < parts.length - 1 ? (
				<>
					,<wbr />
				</>
			) : null}
		</Fragment>
	));
}

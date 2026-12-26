import { useWords } from "#/site/page-language";
import { PAY_CHANGES_WORDS } from "./words";
import type { Stretch } from "./year";

/** From the first salary, faint, to the last, solid: the list beside the picture uses the same. */
const SHADES = [
	"bg-interactive-primary/30",
	"bg-interactive-primary/40",
	"bg-interactive-primary/50",
	"bg-interactive-primary/60",
	"bg-interactive-primary/75",
	"bg-interactive-primary",
];
export const shade = (at: number, of: number) =>
	SHADES[Math.max(0, SHADES.length - of + at)];

/** The tallest block, in rem. */
const TALLEST = 3.5;

/**
 * The year in blocks (#578): a block's width is its months and its height is the salary. Decorative,
 * since the list or the form beside it says the same in words.
 */
export function YearBlocks({ list }: { list: readonly Stretch[] }) {
	const { SHEET } = useWords(PAY_CHANGES_WORDS);
	const most = Math.max(1, ...list.map(({ pay }) => pay));
	return (
		<div aria-hidden="true" className="@container" data-slot="year-blocks">
			<div className="grid grid-cols-12 items-end">
				{list.map(({ id, from, to, pay }, at) => (
					<span
						key={`${id}-${from}`}
						style={{
							gridColumn: `span ${to - from + 1}`,
							height: `${Math.max(0.2, (pay / most) * TALLEST)}rem`,
						}}
						className="block px-px"
					>
						<span
							className={`block h-full rounded-bar ${shade(at, list.length)}`}
						/>
					</span>
				))}
			</div>
			{/* Large text on a phone has no room for twelve letters. */}
			<div className="mt-1 hidden grid-cols-12 text-center text-caption text-content-secondary @3xs:grid">
				{Array.from({ length: 12 }, (_, i) => {
					const name = SHEET.monthName(i + 1);
					return <span key={name}>{name.charAt(0)}</span>;
				})}
			</div>
		</div>
	);
}

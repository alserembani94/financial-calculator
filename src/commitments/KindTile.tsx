import type { LucideIcon } from "lucide-react";
import { useId } from "react";
import { Button as RACButton } from "react-aria-components";
import { PickTileBody, pickTile } from "#/site/sheet/sheet";

/** One choice in a sheet's `PickList`: a kind of commitment, or a kind of zakat (#651). */
export function KindTile({
	kind,
	icon,
	name,
	line,
	autoFocus,
	onPick,
}: {
	/** The kind's key, as `data-kind`. */
	kind: string;
	icon: LucideIcon;
	name: string;
	/** Under the name; none when the name says it. */
	line?: string;
	autoFocus: boolean;
	onPick: () => void;
}) {
	const nameId = useId();
	const lineId = useId();
	return (
		<RACButton
			className={pickTile()}
			autoFocus={autoFocus}
			aria-labelledby={nameId}
			aria-describedby={line ? lineId : undefined}
			data-kind={kind}
			onPress={onPick}
		>
			<PickTileBody icon={icon}>
				<span id={nameId} className="text-body font-semibold">
					{name}
				</span>
				{line ? (
					<span id={lineId} className="text-small text-content-secondary">
						{line}
					</span>
				) : null}
			</PickTileBody>
		</RACButton>
	);
}

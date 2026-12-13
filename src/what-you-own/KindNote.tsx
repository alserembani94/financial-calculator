// A picker kind's "What is this?" note (copy §9, #309): what the kind is, in plain facts that agree
// with the guide; where §9 gives one, the register to check a firm in, on its public body's site in
// a new tab; then the Savings and investments guide, in the app.

import { Link } from "#/design-system";
import { SourceLink } from "#/guides/SourceLink";
import type { KindWords } from "#/guides/wording";
import { GUIDE_WORDS } from "#/guides/words";
import { usePageHref, useWords } from "#/site/page-language";
import { TileNote } from "#/site/sheet/TileNote";
import { sitePath } from "#/site/site-pages";
import type { Kind } from "./index";
import { REGISTERS } from "./registers";
import { WHAT_YOU_OWN_WORDS } from "./words";

const GUIDE = sitePath("savings-and-investments");

export function KindNote({ kind }: { kind: Kind }) {
	const { PICKER, KINDS, NOTES } = useWords(WHAT_YOU_OWN_WORDS);
	const { SAVINGS } = useWords(GUIDE_WORDS);
	const href = usePageHref();
	const register = REGISTERS[kind];
	const words: KindWords = SAVINGS.kinds[kind];
	const { check } = words;
	if (register && !check) throw new Error(`No check line for ${kind}`);
	return (
		<TileNote label={PICKER.note} name={PICKER.noteName(KINDS[kind].name)}>
			<p>{NOTES[kind]}</p>
			{register && check ? (
				<p data-register={kind}>
					{check.text} <SourceLink source={register}>{check.link}</SourceLink>
				</p>
			) : null}
			<p>
				<Link href={href(GUIDE)}>{PICKER.guides}</Link>
			</p>
		</TileNote>
	);
}

import { SourceNote } from "#/design-system";
import { useWords } from "#/site/page-language";
import { SITE_WORDS } from "#/site/words";

/** A source note in the site's words. */
export function Source(props: {
	publisher: string;
	title: string;
	checkedOn: string | undefined;
	href: string;
}) {
	const { CONTROLS } = useWords(SITE_WORDS);
	return (
		<SourceNote
			{...props}
			sourceLabel={CONTROLS.source}
			checkedLabel={CONTROLS.checked}
			newTabLabel={CONTROLS.newTab}
		/>
	);
}

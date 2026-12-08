import { PPZ_SOURCE, sources, type Year } from "#/breakdown";
import { SourceNote } from "#/design-system";
import { useWords } from "#/site/page-language";
import { SITE_WORDS } from "#/site/words";
import { SALARY_WORDS } from "./words";

/** The sources card (spec #13 §4.2 item 8): the year's publishers, and PPZ while zakat shows. */
export function SourcesSection({
	year,
	zakat,
}: {
	year: Year;
	zakat: boolean;
}) {
	const { CONTROLS, sourcePublisher, sourceTitle } = useWords(SITE_WORDS);
	const { SOURCES } = useWords(SALARY_WORDS);
	return (
		<section aria-labelledby="sources-heading" className="flex flex-col gap-3">
			<h2 id="sources-heading" className="text-title-sm">
				{SOURCES.heading}
			</h2>
			{[...sources(year), ...(zakat ? [PPZ_SOURCE] : [])].map((source) => (
				<SourceNote
					key={source.publisher}
					publisher={sourcePublisher(source.id)}
					title={sourceTitle(source.id, year)}
					checkedOn={source.checkedOn}
					href={source.href}
					sourceLabel={CONTROLS.source}
					checkedLabel={CONTROLS.checked}
					newTabLabel={CONTROLS.newTab}
				/>
			))}
		</section>
	);
}

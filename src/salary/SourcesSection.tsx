import { PPZ_SOURCE, sources, type Year } from "#/breakdown";
import { SourceNote } from "#/design-system";
import { CONTROLS, sourceTitle } from "#/site/wording";
import { SOURCES } from "./wording";

/** The sources card (spec #13 §4.2 item 8): the year's publishers, and PPZ while zakat shows. */
export function SourcesSection({
	year,
	zakat,
}: {
	year: Year;
	zakat: boolean;
}) {
	return (
		<section aria-labelledby="sources-heading" className="flex flex-col gap-3">
			<h2 id="sources-heading" className="text-title-sm">
				{SOURCES.heading}
			</h2>
			{[...sources(year), ...(zakat ? [PPZ_SOURCE] : [])].map((source) => (
				<SourceNote
					key={source.publisher}
					publisher={source.publisher}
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

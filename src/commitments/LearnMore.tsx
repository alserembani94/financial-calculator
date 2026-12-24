// "Where to learn more" (#227, spec #205 stories 61 and 62, copy §10): the public bodies that
// explain or help with loans and credit, each saying what it offers. Always shown, last before the page's
// foot, whatever the person has entered: no signal, no figure and no salary decides it, so it
// never reads as a reply to their numbers (ADR-0001). Every link is a plain address from
// ./sources.ts: nothing the person entered is ever added to it.

import { useId } from "react";
import { Card, Link, ownLineLink } from "#/design-system";
import { useLang, useWords } from "#/site/page-language";
import { SITE_WORDS } from "#/site/words";
import { LEARN_MORE, LEARN_MORE_IDS } from "./sources";
import { COMMITMENTS_WORDS } from "./words";

export function LearnMore() {
	const { LEARN_MORE: WORDS } = useWords(COMMITMENTS_WORDS);
	const { CONTROLS } = useWords(SITE_WORDS);
	const lang = useLang();
	const headingId = useId();
	return (
		<section id="commitment-learn-more" aria-labelledby={headingId}>
			<Card>
				<h2 id={headingId} className="text-title-sm">
					{WORDS.title}
				</h2>
				<ul className="flex flex-col gap-2">
					{LEARN_MORE_IDS.map((id) => {
						const link = LEARN_MORE.links[id];
						return (
							// Alone in its row (nothing listed yet), the card is wider than a line should be.
							<li key={id} className="max-w-reading text-body">
								<Link
									href={link.href[lang]}
									target="_blank"
									newTabLabel={CONTROLS.newTab}
									className={ownLineLink}
								>
									{WORDS.lines[id]}
								</Link>
							</li>
						);
					})}
				</ul>
				<p className="text-small text-content-secondary">
					{WORDS.checked(LEARN_MORE.checkedOn)}
				</p>
			</Card>
		</section>
	);
}

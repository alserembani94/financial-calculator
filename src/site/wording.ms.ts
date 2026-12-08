// Malay words for the site's own words (the footer, Change display, the design system's labels, React Aria's words, not-found, source titles) (#105, #108). Stubbed with the English until the Malay copy is
// written (#110) and Atif has reviewed it; Malay pages stay behind the launch switch until then
// (launch-switch.ts). Each export is typed as its English one with every string widened
// (`Words`), so a Malay string that's missing, or a function with other arguments, fails `tsc`.
// To translate one, replace its English value with the Malay, keeping the type.

import type { Words } from "#/site/language";
import * as en from "./wording";

export const FOOTER: Words<typeof en.FOOTER> = en.FOOTER;
export const DISPLAY: Words<typeof en.DISPLAY> = en.DISPLAY;
export const NAV: Words<typeof en.NAV> = en.NAV;
export const CONTROLS: Words<typeof en.CONTROLS> = en.CONTROLS;
export const NOT_FOUND: Words<typeof en.NOT_FOUND> = en.NOT_FOUND;
export const HOME: Words<typeof en.HOME> = en.HOME;
// The languages' own names, the same in every language (wording.ts).
export const LANGUAGE_NAMES: Words<typeof en.LANGUAGE_NAMES> =
	en.LANGUAGE_NAMES;
export const sourceTitle: Words<typeof en.sourceTitle> = en.sourceTitle;

/**
 * React Aria's own words in Malay, in the shape of the English table (`REACT_ARIA` in wording.ts),
 * which is the shape React Aria reads. Every package the English table has is required here, as
 * React Aria throws for one that's missing. The stepper names come from this module's `CONTROLS`.
 */
export const REACT_ARIA: Words<typeof en.REACT_ARIA> = {
	"react-aria-components": { selectPlaceholder: CONTROLS.choose },
	"@react-aria/overlays": { dismiss: "Dismiss" },
	"@react-aria/menu": {
		longPressMessage: "Long press or press Alt + ArrowDown to open menu",
	},
	"@react-aria/spinbutton": { Empty: "Empty" },
	"@react-aria/numberfield": {
		numberField: "Number field",
		increase: ({ fieldLabel }) => CONTROLS.increase(fieldLabel),
		decrease: ({ fieldLabel }) => CONTROLS.decrease(fieldLabel),
	},
};

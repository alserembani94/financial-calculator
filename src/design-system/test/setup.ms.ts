import { supplyReactAriaStrings } from "#/site/react-aria-strings";
import { REACT_ARIA } from "#/site/wording.ms";

// After ./setup.ts, for the Malay tests: React Aria's Malay words, before anything renders. React
// Aria keeps the first words it reads, and these files share an app (vitest.config.ts), so one that
// left the English words in place would pass them on to the next.
supplyReactAriaStrings("ms", REACT_ARIA);

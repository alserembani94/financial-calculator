// Your map's tiles from a prefilled link (#423) in English: every expected word typed from #180's
// band copy.

import { expect, vi } from "vitest";
import { mapPrefillTileCases } from "./test/prefill-tile-cases";

vi.mock("#/devtools", () => ({ default: () => null }));

mapPrefillTileCases({
	prefix: "",
	band: "These details came from a link",
	save: "Save as my details",
	replace: "Replace my details",
	discard: "Discard",
	discarded: ["Link details discarded.", "Showing your saved details."],
	oneLanguage: (page) => expect(page).not.toMatch(/\b(Lihat|Simpan|Buang)\b/),
	noPersaraan: "Add your Akaun Persaraan balance on What you own to see this.",
});

// Pressing and holding Your map's tiles with a finger (#426), in Malay. The cases are in
// ./test/hold-cases.tsx, the words in ./test/drag-words.ts.

import { vi } from "vitest";
import { MS } from "./test/drag-words";
import { mapHoldCases } from "./test/hold-cases";

vi.mock("#/devtools", () => ({ default: () => null }));

mapHoldCases(MS);

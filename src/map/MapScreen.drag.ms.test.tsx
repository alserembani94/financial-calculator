// Dragging Your map's tiles with a mouse (#425), in Malay. The cases are in ./test/drag-cases.tsx
// and ./test/drag-stop-cases.tsx, the words in ./test/drag-words.ts.

import { vi } from "vitest";
import { mapDragCases } from "./test/drag-cases";
import { mapDragStopCases } from "./test/drag-stop-cases";
import { MS } from "./test/drag-words";

vi.mock("#/devtools", () => ({ default: () => null }));

mapDragCases(MS);
mapDragStopCases(MS);

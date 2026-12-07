// A page script that imports only law: the bundle check lets it through (QA11-2).

import { table1 } from "../../../docs/research/data/pcb-spec-2026.json";

export const law: unknown = table1;

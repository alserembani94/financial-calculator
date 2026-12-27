// The benchmarks' figures as both languages write them (#220, CR220-6): written once here, so the
// English and Malay cards can't show a benchmark differently. Figures only; each wording module
// writes its own sentences around them.

import { formatRinggit } from "#/design-system/lib/money";
import type { Sen } from "./index";
import { BENCHMARKS } from "./sources";

/** A benchmark's whole percent, from hundredths: 6000 is "60%". */
const wholePercent = (bp: number) => `${bp / 100}%`;
/** A benchmark's whole ringgit: "RM 1,000". */
export const wholeRinggit = (sen: Sen) => formatRinggit(sen, { whole: true });

const { dsrHigh, ndiLow, pidmAdvisable } = BENCHMARKS;
/** BNM's high-DSR line: "60%". */
export const HIGH = wholePercent(dsrHigh.basisPoints);
/** The NDI BNM pairs with it: "RM 1,000". */
export const LOW = wholeRinggit(ndiLow.sen);
/** PIDM's "advisable" range's ends: "30%" and "40%". */
export const PIDM_FROM = wholePercent(pidmAdvisable.from);
export const PIDM_TO = wholePercent(pidmAdvisable.to);

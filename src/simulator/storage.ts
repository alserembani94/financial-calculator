// What the Simulator keeps on this device (spec #306, story 82; ADR-0002, ADR-0011): its settings
// (retirement age, salary increase, inflation, the amount to compare with, and the entries left out
// of the total by their include boxes, #318), in local storage only and never sent anywhere.
// What-if figures (an extra amount a month, a rate) are never kept, here or anywhere: they live only
// while the page is open (#284, 9; spec #306, "Item shape").
//
// The key was named first (#315), so "Clear saved details" clears it; #317 reads and saves it.
//
// Everything read back is checked, since storage can hold anything: a setting that fails its check
// is left out on its own, and the page uses its default (./project.ts, `SIMULATOR_DEFAULTS`). A
// record saved by a newer build (a larger `version`, or one this build doesn't know) is read as far
// as its settings pass, and never written: that build may keep more than this one knows, so a change
// here stays in this tab, as when storage is blocked or full. A save keeps every field it doesn't
// know as it's stored, and writes only the settings the person has changed: one left alone is never
// written, so it follows its default when that moves (inflation, when DOSM's next year comes in;
// CR317-4).
//
// This tab's copy: when a save isn't kept, the page shows this tab's settings only while the record
// in storage is exactly as it was when the save was refused; once it changes (another tab saved, or
// Clear saved details removed it), what's kept wins, as What you own's list does (RE307-1).
//
// Kept light, with nothing but this file: Salary's "Clear saved details" imports `clearSimulator`.

export const simulatorStorageKey = "petawang-simulator";

/**
 * The record's shape, saved with it. A record with a larger one was saved by a newer build, and is
 * read-only here: a later build that adds a setting raises it, so an older build never writes such
 * a record back without it. 2 (#318) added `compare` and `off`; a version 1 record reads as before.
 */
export const SIMULATOR_VERSION = 2;

/**
 * Which entry an include box is for: a What you own entry by its id (never given again once
 * removed), or "epf" for EPF, whether it's What you own's EPF entry or EPF from the salary alone.
 */
export type PartKey = number | "epf";

/** The settings as kept: whole years, whole basis points and whole sen. */
export interface SavedSimulator {
	/** Retirement age, whole years, 1 to 100. Whether it's above the person's age is the page's. */
	retire: number;
	/** Salary increase a year, basis points, 0.00% to 20.00%. */
	raise: number;
	/** Inflation a year, basis points, 0.00% to 20.00%. */
	inflation: number;
	/**
	 * The amount to compare with (#318; ADR-0011), whole sen, above RM 0.00 up to RM 100,000,000.00;
	 * null for none. Never a benchmark: the person's own figure.
	 */
	compare: number | null;
	/** The entries whose include box is off (#284, 7): left out of the total and the chart. */
	off: readonly PartKey[];
}

/** The settings that are one number each. */
export type NumberSetting = "retire" | "raise" | "inflation" | "compare";

/** The limits a setting is kept within: typing guards (ADR-0011; decision #280, 4 and 15). */
export const SETTING_LIMITS: Readonly<
	Record<NumberSetting, readonly [min: number, max: number]>
> = {
	retire: [1, 100],
	raise: [0, 2_000],
	inflation: [0, 2_000],
	compare: [1, 10_000_000_000],
};

/**
 * The most entries `off` holds: What you own's 50 and EPF. A longer list isn't this build's, and
 * is read as none.
 */
export const OFF_MAX = 51;

export interface LoadedSimulator {
	/** The settings kept that pass their checks; the page fills in the rest with its defaults. */
	settings: Partial<SavedSimulator>;
	/**
	 * True when what shows isn't kept: storage blocked or full, or a newer build's record. A change
	 * lasts only while the page is open.
	 */
	blocked: boolean;
	/**
	 * True when what's kept was saved by a newer build: the browser is saving, but this build won't
	 * write over that record (QA317-3). Always with `blocked`.
	 */
	newer: boolean;
}

/** Whether a setting is within its limits: a whole number. */
export const settingFits = (key: NumberSetting, value: unknown) =>
	typeof value === "number" &&
	Number.isSafeInteger(value) &&
	value >= SETTING_LIMITS[key][0] &&
	value <= SETTING_LIMITS[key][1];

/** Whether a list of entries left out is this build's: ids from 1 and "epf", each once. */
export const offFits = (value: unknown): value is PartKey[] =>
	Array.isArray(value) &&
	value.length <= OFF_MAX &&
	new Set(value).size === value.length &&
	value.every(
		(key) =>
			key === "epf" ||
			(typeof key === "number" && Number.isSafeInteger(key) && key >= 1),
	);

/** The settings that are one number each, in the order they're kept. */
export const NUMBER_KEYS: readonly NumberSetting[] = [
	"retire",
	"raise",
	"inflation",
	"compare",
];
const KEYS: readonly (keyof SavedSimulator)[] = [...NUMBER_KEYS, "off"];

const isRecord = (value: unknown): value is Record<string, unknown> =>
	value !== null && typeof value === "object" && !Array.isArray(value);

/** The settings in a stored record that pass their checks, each on its own. */
export function settingsFrom(raw: unknown): Partial<SavedSimulator> {
	if (!isRecord(raw)) return {};
	const settings: Partial<SavedSimulator> = Object.fromEntries(
		NUMBER_KEYS.filter((key) => settingFits(key, raw[key])).map((key) => [
			key,
			raw[key],
		]),
	);
	return offFits(raw.off) ? { ...settings, off: [...raw.off] } : settings;
}

/**
 * Whether a record's `version` is this build's or older: a whole number from 1 to
 * `SIMULATOR_VERSION`, or none. Anything else is a newer or unknown build's.
 */
function isOurs(raw: unknown): boolean {
	if (!isRecord(raw)) return true;
	const { version } = raw;
	return (
		version === undefined ||
		(typeof version === "number" &&
			Number.isSafeInteger(version) &&
			version >= 1 &&
			version <= SIMULATOR_VERSION)
	);
}

/** What's kept, as text: null for nothing, undefined when storage can't be read. */
function storedText(): string | null | undefined {
	try {
		return localStorage.getItem(simulatorStorageKey);
	} catch {
		return undefined;
	}
}

/** A stored text parsed: null for nothing kept or text that isn't JSON. */
function parse(text: string | null | undefined): unknown {
	if (text === null || text === undefined) return null;
	try {
		return JSON.parse(text);
	} catch {
		return null;
	}
}

/** A copy of some settings, its list of entries left out too, so no caller shares it. */
const copied = (settings: Partial<SavedSimulator>): Partial<SavedSimulator> =>
	settings.off ? { ...settings, off: [...settings.off] } : { ...settings };

/** Whether some settings hold a field version 2 added (#318): an amount to compare with, or boxes off. */
const hasVersion2 = (settings: Partial<SavedSimulator>) =>
	(settings.compare !== undefined && settings.compare !== null) ||
	(settings.off !== undefined && settings.off.length > 0);

/** This tab's settings when a save wasn't kept, with the stored text they were refused over. */
let held: {
	settings: Partial<SavedSimulator>;
	over: string | null | undefined;
	newer: boolean;
} | null = null;

/** The saved settings (see the top of this file). */
export function loadSimulator(): LoadedSimulator {
	const text = storedText();
	if (held && held.over === text)
		return {
			settings: copied(held.settings),
			blocked: true,
			newer: held.newer,
		};
	held = null;
	if (text === undefined) return { settings: {}, blocked: true, newer: false };
	const raw = parse(text);
	const newer = !isOurs(raw);
	return { settings: settingsFrom(raw), blocked: newer, newer };
}

/**
 * Saves the settings the person has changed, keeping every field this build doesn't know; a
 * setting left out isn't written, and one kept before is taken off, so it follows its default
 * again (RE317-4: the page leaves out a setting put back to its default). Returns false when they weren't kept (storage
 * blocked or full, or a newer build's record): this tab shows them until what's kept changes.
 */
export function saveSimulator(settings: Partial<SavedSimulator>): boolean {
	const text = storedText();
	const raw = parse(text);
	const ours = isOurs(raw);
	if (text !== undefined && ours) {
		try {
			localStorage.setItem(
				simulatorStorageKey,
				JSON.stringify({
					...Object.fromEntries(
						Object.entries(isRecord(raw) ? raw : {}).filter(
							([key]) => !(KEYS as readonly string[]).includes(key),
						),
					),
					// Version 2 only with a version 2 field: a record of retire, raise and inflation
					// alone stays version 1, which a #317 build still writes (CR318-8).
					version: hasVersion2(settings) ? SIMULATOR_VERSION : 1,
					...Object.fromEntries(
						KEYS.filter(
							(key) => settings[key] !== undefined && settings[key] !== null,
						).map((key) => [key, settings[key]]),
					),
				}),
			);
			held = null;
			return true;
		} catch {
			// Full: held below.
		}
	}
	held = { settings: copied(settings), over: text, newer: !ours };
	return false;
}

/** Clears the Simulator's saved settings ("Clear saved details"). */
export function clearSimulator(): void {
	held = null;
	try {
		localStorage.removeItem(simulatorStorageKey);
	} catch {
		// Nothing was kept.
	}
}

/**
 * Takes include boxes left off back on (#320), when a prefilled link's What you own list replaced
 * the one they were about, so an old id can't match one of its entries (#318, owner question 2).
 * Those for `keep` stay off: "epf" when the link left EPF as it's saved (CR320-9). The other
 * settings stay as they're kept. Nothing when none of them is off, or the record is a newer build's.
 * A link's own entries never have their boxes here: those are held in the tab (src/prefill/held.ts).
 */
export function dropLeftOut(keep: readonly PartKey[] = []): void {
	const { settings, newer } = loadSimulator();
	if (newer || !settings.off || settings.off.length === 0) return;
	const { off, ...rest } = settings;
	const kept = off.filter((key) => keep.includes(key));
	if (kept.length === off.length) return;
	saveSimulator(kept.length > 0 ? { ...rest, off: kept } : rest);
}

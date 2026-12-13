// What the Simulator keeps on this device (spec #306, story 82; ADR-0002, ADR-0011): its settings
// (retirement age, salary increase, inflation), in local storage only and never sent anywhere.
// What-if figures are never kept (#318).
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
 * read-only here: a later build that adds a setting raises it (#318's include boxes and amount to
 * compare), so this build never writes such a record back without it.
 */
export const SIMULATOR_VERSION = 1;

/** The settings as kept: whole years and whole basis points. */
export interface SavedSimulator {
	/** Retirement age, whole years, 1 to 100. Whether it's above the person's age is the page's. */
	retire: number;
	/** Salary increase a year, basis points, 0.00% to 20.00%. */
	raise: number;
	/** Inflation a year, basis points, 0.00% to 20.00%. */
	inflation: number;
}

/** The limits a setting is kept within: typing guards (ADR-0011; decision #280, 4). */
export const SETTING_LIMITS: Readonly<
	Record<keyof SavedSimulator, readonly [min: number, max: number]>
> = {
	retire: [1, 100],
	raise: [0, 2_000],
	inflation: [0, 2_000],
};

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
export const settingFits = (key: keyof SavedSimulator, value: unknown) =>
	typeof value === "number" &&
	Number.isSafeInteger(value) &&
	value >= SETTING_LIMITS[key][0] &&
	value <= SETTING_LIMITS[key][1];

const KEYS: readonly (keyof SavedSimulator)[] = [
	"retire",
	"raise",
	"inflation",
];

const isRecord = (value: unknown): value is Record<string, unknown> =>
	value !== null && typeof value === "object" && !Array.isArray(value);

/** The settings in a stored record that pass their checks, each on its own. */
export function settingsFrom(raw: unknown): Partial<SavedSimulator> {
	if (!isRecord(raw)) return {};
	return Object.fromEntries(
		KEYS.filter((key) => settingFits(key, raw[key])).map((key) => [
			key,
			raw[key],
		]),
	);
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
		return { settings: { ...held.settings }, blocked: true, newer: held.newer };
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
					version: SIMULATOR_VERSION,
					...Object.fromEntries(
						KEYS.filter((key) => settings[key] !== undefined).map((key) => [
							key,
							settings[key],
						]),
					),
				}),
			);
			held = null;
			return true;
		} catch {
			// Full: held below.
		}
	}
	held = { settings: { ...settings }, over: text, newer: !ours };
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

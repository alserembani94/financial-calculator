// The Salary screen's state (spec #13 §2, §4.1, §6): what's typed, what's settled, the last
// valid breakdown, and what's kept on the device.

import { useEffect, useEffectEvent, useRef, useState } from "react";
import {
	type Breakdown,
	breakdown,
	checkDetails,
	DEFAULT_OPTIONS,
	type Details,
	type DetailsInput,
	isComplete,
	type MaritalStatus,
	type Options,
	type OtherPay,
	type Sen,
	withoutVarying,
	type Year,
} from "#/breakdown";
import { commitmentsStorageKey } from "#/commitments/storage";
import { savedTakeHome, takeHomeOf } from "#/commitments/take-home";
import { useShownCommitments } from "#/commitments/useShownCommitments";
import {
	dropUnsaved,
	editUnsaved,
	editUnsavedOtherPay,
	readUnsaved,
	saveUnsaved,
	type Unsaved,
} from "#/prefill/unsaved";
import { varyingIn } from "./facts";
import { shownDetails, shownStatus } from "./shown";
import {
	clear,
	heldInTab,
	isStale,
	type Saved,
	salaryStorageKey,
	saveSalaryParts,
	today,
} from "./storage";
import { afterPress, useSettled } from "./timing";

const sameDetails = (a: Details | null, b: Details) =>
	a !== null &&
	a.salary === b.salary &&
	a.otherPay === b.otherPay &&
	a.age === b.age &&
	a.status === b.status &&
	a.children === b.children;

const fieldBad = (input: DetailsInput, field: "salary" | "age") =>
	checkDetails(input).some((e) => e.startsWith(`${field}-`));

/** Marital status as the form holds it: "" until chosen, when a link said married but not more. */
export type StatusInput = MaritalStatus | "";

/** What the form starts from. */
interface Start {
	salary: Sen | null;
	otherPay: readonly OtherPay[];
	age: number | null;
	status: StatusInput;
	children: number;
	options: Options;
}

/** Saved Details and Options, or a new form's. */
function fromSaved(saved: Saved | null): Start {
	return {
		salary: saved?.salary ?? null,
		otherPay: saved?.otherPay ?? [],
		age: saved?.age ?? null,
		status: saved?.status ?? "single",
		children: saved?.children ?? 0,
		options: saved
			? {
					...DEFAULT_OPTIONS,
					skbbk: saved.skbbk,
					zakat: saved.zakat,
					wifeDeduction: saved.wifeDeduction,
				}
			: { ...DEFAULT_OPTIONS },
	};
}

/**
 * Unsaved details from a prefilled link (#185). What the link left out starts as a new form does,
 * never from saved Details; "married" without the spouse leaves the status for the person to choose.
 */
function fromUnsaved({ values, otherPay }: Unsaved): Start {
	return {
		salary: values.salary,
		// What was added here since, never what's saved (#565).
		otherPay: otherPay ?? [],
		age: values.age,
		status: shownStatus(values.status),
		children: values.children ?? 0,
		options: {
			...DEFAULT_OPTIONS,
			skbbk: values.skbbk ?? DEFAULT_OPTIONS.skbbk,
			zakat: values.zakat ?? DEFAULT_OPTIONS.zakat,
			wifeDeduction: values.wifeDeduction ?? DEFAULT_OPTIONS.wifeDeduction,
			year: values.year ?? DEFAULT_OPTIONS.year,
		},
	};
}

/**
 * The form's other values as a link's: one the link left out, still as Salary starts, stays left
 * out. Written, it would make a link with no salary clear the saved one (`keepsSavedSalary`).
 */
function linkValues(
	link: Unsaved["values"],
	{
		status,
		children,
		skbbk,
		zakat,
		wifeDeduction,
	}: Pick<Start, "status" | "children"> &
		Pick<Options, "skbbk" | "zakat" | "wifeDeduction">,
) {
	const kept = <T>(carried: T | null, value: T, starts: T): T | null =>
		carried === null && value === starts ? null : value;
	return {
		status:
			status === ""
				? ("married" as const)
				: link.status === null && status === "single"
					? null
					: status,
		children: kept(link.children, children, 0),
		skbbk: kept(link.skbbk, skbbk, DEFAULT_OPTIONS.skbbk),
		zakat: kept(link.zakat, zakat, DEFAULT_OPTIONS.zakat),
		wifeDeduction: kept(
			link.wifeDeduction,
			wifeDeduction,
			DEFAULT_OPTIONS.wifeDeduction,
		),
	};
}

function restoredDetails({
	salary,
	otherPay,
	age,
	status,
	children,
}: Start): Details | null {
	const input: DetailsInput = { salary, otherPay, age, status, children };
	// Never call `breakdown` without this check: storage can hold anything.
	return isComplete(input) ? input : null;
}

export function useSalary() {
	// Unsaved details from a prefilled link first, then what's saved (#185).
	const [{ saved: loaded, unsaved: arrived }] = useState(shownDetails);
	// With storage blocked, this tab's copy: what was entered before going to Your map and back.
	const saved = loaded.kind === "empty" ? null : loaded.saved;
	const blocked = loaded.kind === "blocked";
	/**
	 * What shows isn't kept: storage is blocked, or refused the last save (full), so this tab's copy
	 * is in use and the privacy line says so (CR218-2). Read again after each save.
	 */
	const [notKept, setNotKept] = useState(blocked || loaded.kind === "full");
	/** This tab's unsaved details while they show: edits go to them, and nothing is saved. */
	const [unsaved, setUnsaved] = useState(arrived);
	/**
	 * Everything the link brought (#229), and the commitments the card shows: the link's while they
	 * show, else what's saved. Read again after Save, Discard and Clear.
	 */
	const {
		link,
		lines,
		salaryPaid,
		setLines,
		replacingCommitments,
		refresh,
		reload,
	} = useShownCommitments();
	const [start] = useState(() =>
		arrived ? fromUnsaved(arrived) : fromSaved(saved),
	);

	const [salary, setSalary] = useState<Sen | null>(start.salary);
	const [otherPay, setOtherPay] = useState(start.otherPay);
	const [age, setAge] = useState<number | null>(start.age);
	const [status, setStatus] = useState<StatusInput>(start.status);
	const [children, setChildren] = useState(start.children);
	const [options, setOptions] = useState<Options>(start.options);
	/** Whether the person has changed anything since the page loaded or they cleared. */
	const [touched, setTouched] = useState(false);
	const [hasSaved, setHasSaved] = useState(saved !== null);
	/**
	 * The take-home Commitments compares with, read from what's saved, this year's (#228, story 53):
	 * read again after each save, so Salary's commitments card follows what's kept, never what's only
	 * typed or what a link brought.
	 */
	const [takeHome, setTakeHome] = useState(() =>
		savedTakeHome({ saved: loaded, unsaved: null }),
	);
	/** The breakdown shown on load came from saved Details: no motion, no announcement (§6). */
	// Checked once: the breakdown shown on load, if the saved Details pass.
	const [restored] = useState(() => restoredDetails(start));
	const returnVisit = restored !== null;
	/** Counts clears, so values typed before one never settle after it. */
	const [epoch, setEpoch] = useState(0);
	/** Counts the times another tab cleared the saved details while they showed here (#504). */
	const [emptied, setEmptied] = useState(0);

	const live: DetailsInput = { salary, otherPay, age, status, children };
	const settledSalary = useSettled(salary, undefined, epoch);
	const settledAge = useSettled(age, undefined, epoch);
	const settled: DetailsInput = {
		salary: settledSalary,
		otherPay,
		age: settledAge,
		status,
		children,
	};

	// The last valid Details: the breakdown stays on them while a value is invalid or half-typed.
	const [shown, setShown] = useState<Details | null>(restored);
	// Both must be valid: the settled values can be whole while a value is being retyped, and
	// a value cut short mid-typing is complete but not what the person means.
	if (isComplete(settled) && isComplete(live) && !sameDetails(shown, settled))
		setShown(settled);

	const result: Breakdown | null = shown ? breakdown(shown, options) : null;
	/** The take-home in a month without overtime and commission (#569), or null with neither. */
	const kinds = shown ? varyingIn(shown.otherPay) : null;
	const varying =
		shown && kinds
			? { kinds, without: breakdown(withoutVarying(shown), options).takeHome }
			: null;
	const errors = checkDetails(live);
	const salaryBad = errors.some((e) => e.startsWith("salary-"));
	const ageBad = errors.some((e) => e.startsWith("age-"));

	// Save quietly once the person has changed something. A salary or age that isn't valid keeps
	// its last valid saved value; the financial year isn't saved. Your map's parts are kept as they
	// are now (`saveSalaryParts`). With storage blocked or full, the save is this tab's copy only,
	// and Clear is offered for it once there is one, as on Your map (QA89-3).
	// While unsaved details show, the same goes to them instead, and nothing is saved (#185).
	const lastSaved = useRef<{ salary: Sen | null; age: number | null } | null>(
		unsaved ? start : saved,
	);
	const settledSalaryOk = !fieldBad(settled, "salary");
	const settledAgeOk = !fieldBad(settled, "age");
	useEffect(() => {
		if (!touched) return;
		if (unsaved) {
			const kept = {
				salary: settledSalaryOk
					? settledSalary
					: (lastSaved.current?.salary ?? null),
				age: settledAgeOk ? settledAge : (lastSaved.current?.age ?? null),
			};
			lastSaved.current = kept;
			editUnsavedOtherPay(otherPay);
			editUnsaved({
				...kept,
				...linkValues(unsaved.values, {
					status,
					children,
					skbbk: options.skbbk,
					zakat: options.zakat,
					wifeDeduction: options.wifeDeduction,
				}),
			});
			return;
		}
		const record = saveSalaryParts({
			salary: settledSalaryOk
				? settledSalary
				: (lastSaved.current?.salary ?? null),
			otherPay,
			age: settledAgeOk ? settledAge : (lastSaved.current?.age ?? null),
			// Only unsaved details leave the status unchosen.
			status: status === "" ? "single" : status,
			children,
			skbbk: options.skbbk,
			zakat: options.zakat,
			wifeDeduction: options.wifeDeduction,
			savedOn: today(),
		});
		lastSaved.current = record;
		setHasSaved(true);
		setNotKept(blocked || heldInTab());
		// The record just written: its take-home without reading storage again (CR228-2).
		setTakeHome(
			savedTakeHome({ saved: { kind: "saved", saved: record }, unsaved: null }),
		);
	}, [
		unsaved,
		touched,
		settledSalary,
		settledSalaryOk,
		otherPay,
		settledAge,
		settledAgeOk,
		status,
		children,
		options.skbbk,
		options.zakat,
		options.wifeDeduction,
		blocked,
	]);

	// Leaving the page before what was last typed settles still keeps it (#504): the back button or
	// a reload, with a field still in use. Leaving a field settles it at once (`settleNow`).
	const keepTyped = useEffectEvent(() => {
		const kept = lastSaved.current;
		const last = {
			salary: fieldBad(live, "salary") ? (kept?.salary ?? null) : salary,
			age: fieldBad(live, "age") ? (kept?.age ?? null) : age,
		};
		if (!touched || (last.salary === kept?.salary && last.age === kept?.age))
			return;
		if (unsaved) {
			// Not once another link is held in the tab: these fields are the last one's.
			const held = readUnsaved()?.values;
			if (held?.salary === kept?.salary && held?.age === kept?.age)
				editUnsaved(last);
		} else
			lastSaved.current = saveSalaryParts({
				...last,
				otherPay,
				status: status === "" ? "single" : status,
				children,
				skbbk: options.skbbk,
				zakat: options.zakat,
				wifeDeduction: options.wifeDeduction,
				savedOn: today(),
			});
	});
	useEffect(() => {
		const onHide = () => keepTyped();
		window.addEventListener("pagehide", onHide);
		return () => {
			window.removeEventListener("pagehide", onHide);
			keepTyped();
		};
	}, []);

	// Another tab saved the details, or Clear saved details cleared them (#504): show what's kept
	// now, so an edit here never brings back what was cleared. A salary or age still being typed
	// here stays. Not while a link's unsaved details show: they don't read what's saved. A `null`
	// key is all of storage cleared.
	const onStorage = useEffectEvent(({ key }: StorageEvent) => {
		if (key === null || key === commitmentsStorageKey) refresh();
		if (key !== null && key !== salaryStorageKey) return;
		const now = shownDetails().saved;
		const record = now.kind === "empty" ? null : now.saved;
		setHasSaved(record !== null);
		setNotKept(blocked || heldInTab());
		setTakeHome(savedTakeHome({ saved: now, unsaved: null }));
		if (unsaved) return;
		const typing = {
			salary: salaryBad || salary !== settledSalary,
			age: ageBad || age !== settledAge,
		};
		const kept = fromSaved(record);
		const next: Start = {
			...kept,
			salary: typing.salary ? salary : kept.salary,
			age: typing.age ? age : kept.age,
			options: { ...kept.options, year: options.year },
		};
		lastSaved.current = record;
		setSalary(next.salary);
		setOtherPay(next.otherPay);
		setAge(next.age);
		setStatus(next.status);
		setChildren(next.children);
		setOptions(next.options);
		setShown(restoredDetails(next));
		setTouched(typing.salary || typing.age);
		setEpoch((n) => n + 1);
		if (record === null) setEmptied((n) => n + 1);
	});
	useEffect(() => {
		const listen = (event: StorageEvent) => onStorage(event);
		window.addEventListener("storage", listen);
		return () => window.removeEventListener("storage", listen);
	}, []);

	const edit =
		<T>(set: (value: T) => void) =>
		(value: T) => {
			set(value);
			setTouched(true);
		};

	/**
	 * Starts the form again from what's saved now: after Discard, or after Save, which keeps the
	 * year shown for the rest of the visit, unsaved as ever (CR185-2). Returns whether the saved
	 * Details are whole, so the page shows them as on a return visit.
	 */
	const startFromSaved = (year?: Year): boolean => {
		const now = shownDetails().saved;
		const record = now.kind === "empty" ? null : now.saved;
		const fresh = fromSaved(record);
		const next = year
			? { ...fresh, options: { ...fresh.options, year } }
			: fresh;
		lastSaved.current = record;
		setUnsaved(null);
		reload();
		setSalary(next.salary);
		setOtherPay(next.otherPay);
		setAge(next.age);
		setStatus(next.status);
		setChildren(next.children);
		setOptions(next.options);
		const whole = restoredDetails(next);
		setShown(whole);
		setTouched(false);
		setHasSaved(record !== null);
		setNotKept(blocked || heldInTab());
		setTakeHome(savedTakeHome());
		setEpoch((n) => n + 1);
		return whole !== null;
	};

	/** The unsaved details as edited so far: the status as chosen here, "married" until it is. */
	const edited: Unsaved | null =
		unsaved === null
			? null
			: {
					...unsaved,
					otherPay,
					values: {
						...unsaved.values,
						...linkValues(unsaved.values, {
							status,
							children,
							skbbk: options.skbbk,
							zakat: options.zakat,
							wifeDeduction: options.wifeDeduction,
						}),
					},
				};
	/** The link's commitments, kept with its edited details for the band. */
	const linkLines =
		link?.commitments != null ? { commitments: link.commitments } : {};

	return {
		/**
		 * This tab's unsaved details while they show, as edited so far (#185): the status as chosen
		 * here, "married" until it is.
		 */
		unsaved: edited,
		/**
		 * Everything this tab's link brought, for the band (#229): the details as edited here, and its
		 * commitments. Null once saved or discarded.
		 */
		link: link === null ? null : edited ? { ...edited, ...linkLines } : link,
		/** Saved commitments exist, which the link's would replace (#229). */
		savedCommitments: replacingCommitments,
		/** The commitments the card shows: the link's while they show, else what's saved (#229). */
		lines,
		salaryPaid,
		/** Saves the unsaved details, with every edit, as the person's details on this device. */
		saveLinkDetails: () => {
			// What the fields hold now, where valid: an edit may not have settled yet (RE184-1).
			// A link of commitments only has no details here to edit (CR229-4).
			const valid = (field: "salary" | "age") => !fieldBad(live, field);
			if (unsaved) {
				editUnsavedOtherPay(otherPay);
				editUnsaved({
					...(valid("salary") && { salary }),
					...(valid("age") && { age }),
					...linkValues(unsaved.values, {
						status,
						children,
						skbbk: options.skbbk,
						zakat: options.zakat,
						wifeDeduction: options.wifeDeduction,
					}),
				});
			}
			saveUnsaved();
			return startFromSaved(options.year);
		},
		/** Drops the unsaved details; the form shows what's saved, as it was. */
		discardLinkDetails: () => {
			dropUnsaved();
			return startFromSaved();
		},
		live,
		/** What's wrong with the Details as typed (§2). */
		errors,
		status,
		children,
		salaryBad,
		ageBad,
		options,
		result,
		varying,
		/** The Details the breakdown shows, which may be older than what's typed. */
		shown,
		stale: result !== null && (salaryBad || ageBad),
		blocked,
		notKept,
		hasSaved,
		emptied,
		/**
		 * The take-home this year for the commitments card (#228): the saved salary's, or while a
		 * link's unsaved details show, theirs as shown here, with their Options (#229). Null with none.
		 */
		takeHome: unsaved ? shown && takeHomeOf(shown, options, true) : takeHome,
		returnVisit,
		touched,
		/** The day the Details were saved, when that's more than 6 months ago (§6). */
		staleSince:
			saved && !arrived && isStale(saved.savedOn) && saved.age !== null
				? saved.savedOn
				: null,
		/**
		 * The age, unchanged, confirmed through "Edit your age" (§10.4): saved again with today's
		 * date, so the 6-month note doesn't return on the next visit.
		 */
		confirmAge: () => setTouched(true),
		/** Leaving the salary or age: what's typed settles now, not after the pause (#504). */
		settleNow: () => afterPress(() => setEpoch((n) => n + 1)),
		setSalary: edit(setSalary),
		setOtherPay: edit(setOtherPay),
		setAge: edit(setAge),
		setStatus: edit(setStatus),
		setChildren: edit(setChildren),
		setOption: <K extends keyof Options>(key: K, value: Options[K]) => {
			setOptions((o) => ({ ...o, [key]: value }));
			// The year isn't saved, so changing it alone saves nothing. While unsaved details show,
			// it stays with them for the tab, as the link's own year does.
			if (key === "year" && unsaved) editUnsaved({ year: value as Year });
			if (key !== "year") setTouched(true);
		},
		/** Clears the device and the form (§6). The appearance and motion choices stay. */
		clearAll: () => {
			clear();
			setNotKept(blocked);
			lastSaved.current = null;
			setSalary(null);
			setOtherPay([]);
			setAge(null);
			setStatus("single");
			setChildren(0);
			setOptions({ ...DEFAULT_OPTIONS });
			setShown(null);
			setTouched(false);
			setHasSaved(false);
			setTakeHome(null);
			setLines([]);
			setEpoch((n) => n + 1);
		},
	};
}

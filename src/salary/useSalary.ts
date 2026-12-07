// The Salary screen's state (spec #13 §2, §4.1, §6): what's typed, what's settled, the last
// valid breakdown, and what's kept on the device.

import { useEffect, useRef, useState } from "react";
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
	type Sen,
} from "#/breakdown";
import {
	clear,
	isStale,
	type Loaded,
	load,
	type Saved,
	save,
	today,
} from "./storage";
import { useSettled } from "./timing";

const sameDetails = (a: Details | null, b: Details) =>
	a !== null &&
	a.salary === b.salary &&
	a.age === b.age &&
	a.status === b.status &&
	a.children === b.children;

const fieldBad = (input: DetailsInput, field: "salary" | "age") =>
	checkDetails(input).some((e) => e.startsWith(`${field}-`));

const optionsFrom = (saved: Saved | null): Options =>
	saved
		? {
				...DEFAULT_OPTIONS,
				skbbk: saved.skbbk,
				zakat: saved.zakat,
				wifeDeduction: saved.wifeDeduction,
			}
		: { ...DEFAULT_OPTIONS };

function restoredDetails(saved: Saved | null): Details | null {
	if (!saved) return null;
	const input: DetailsInput = {
		salary: saved.salary,
		age: saved.age,
		status: saved.status,
		children: saved.children,
	};
	// Never call `breakdown` without this check: storage can hold anything.
	return isComplete(input) ? input : null;
}

export function useSalary() {
	const [loaded] = useState<Loaded>(load);
	// With storage blocked, this tab's copy: what was entered before going to Your map and back.
	const saved = loaded.kind === "empty" ? null : loaded.saved;
	const blocked = loaded.kind === "blocked";

	const [salary, setSalary] = useState<Sen | null>(saved?.salary ?? null);
	const [age, setAge] = useState<number | null>(saved?.age ?? null);
	const [status, setStatus] = useState<MaritalStatus>(
		saved?.status ?? "single",
	);
	const [children, setChildren] = useState(saved?.children ?? 0);
	const [options, setOptions] = useState<Options>(() => optionsFrom(saved));
	/** Whether the person has changed anything since the page loaded or they cleared. */
	const [touched, setTouched] = useState(false);
	const [hasSaved, setHasSaved] = useState(saved !== null);
	/** The breakdown shown on load came from saved Details: no motion, no announcement (§6). */
	// Checked once: the breakdown shown on load, if the saved Details pass.
	const [restored] = useState(() => restoredDetails(saved));
	const returnVisit = restored !== null;
	/** Counts clears, so values typed before one never settle after it. */
	const [epoch, setEpoch] = useState(0);

	const live: DetailsInput = { salary, age, status, children };
	const settledSalary = useSettled(salary, undefined, epoch);
	const settledAge = useSettled(age, undefined, epoch);
	const settled: DetailsInput = {
		salary: settledSalary,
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
	const errors = checkDetails(live);
	const salaryBad = errors.some((e) => e.startsWith("salary-"));
	const ageBad = errors.some((e) => e.startsWith("age-"));

	// Save quietly once the person has changed something. A salary or age that isn't valid keeps
	// its last valid saved value; the financial year isn't saved. EPF retirement savings now is
	// Your map's (#89) and its Option (#90), kept as they are now: read at save time, since Your map
	// in another tab may have saved either since this screen opened (QA89-2, CR90-1). With storage
	// blocked or full, the save is this tab's copy only, and Clear is offered for it once there is
	// one, as on Your map (QA89-3).
	const lastSaved = useRef<Saved | null>(saved);
	const settledSalaryOk = !fieldBad(settled, "salary");
	const settledAgeOk = !fieldBad(settled, "age");
	useEffect(() => {
		if (!touched) return;
		const now = load();
		const map = now.kind === "empty" ? null : now.saved;
		const next: Saved = {
			salary: settledSalaryOk
				? settledSalary
				: (lastSaved.current?.salary ?? null),
			age: settledAgeOk ? settledAge : (lastSaved.current?.age ?? null),
			status,
			children,
			skbbk: options.skbbk,
			zakat: options.zakat,
			wifeDeduction: options.wifeDeduction,
			savedOn: today(),
			savingsNow: map?.savingsNow ?? null,
			savingsType: map?.savingsType ?? "conventional",
		};
		lastSaved.current = next;
		save(next);
		setHasSaved(true);
	}, [
		touched,
		settledSalary,
		settledSalaryOk,
		settledAge,
		settledAgeOk,
		status,
		children,
		options.skbbk,
		options.zakat,
		options.wifeDeduction,
	]);

	const edit =
		<T>(set: (value: T) => void) =>
		(value: T) => {
			set(value);
			setTouched(true);
		};

	return {
		live,
		/** What's wrong with the Details as typed (§2). */
		errors,
		status,
		children,
		salaryBad,
		ageBad,
		options,
		result,
		/** The Details the breakdown shows, which may be older than what's typed. */
		shown,
		stale: result !== null && (salaryBad || ageBad),
		blocked,
		hasSaved,
		returnVisit,
		touched,
		/** The day the Details were saved, when that's more than 6 months ago (§6). */
		staleSince:
			saved && isStale(saved.savedOn) && saved.age !== null
				? saved.savedOn
				: null,
		/**
		 * The age, unchanged, confirmed through "Edit your age" (§10.4): saved again with today's
		 * date, so the 6-month note doesn't return on the next visit.
		 */
		confirmAge: () => setTouched(true),
		setSalary: edit(setSalary),
		setAge: edit(setAge),
		setStatus: edit(setStatus),
		setChildren: edit(setChildren),
		setOption: <K extends keyof Options>(key: K, value: Options[K]) => {
			setOptions((o) => ({ ...o, [key]: value }));
			// The year isn't saved, so changing it alone saves nothing.
			if (key !== "year") setTouched(true);
		},
		/** Clears the device and the form (§6). The appearance and motion choices stay. */
		clearAll: () => {
			clear();
			lastSaved.current = null;
			setSalary(null);
			setAge(null);
			setStatus("single");
			setChildren(0);
			setOptions({ ...DEFAULT_OPTIONS });
			setShown(null);
			setTouched(false);
			setHasSaved(false);
			setEpoch((n) => n + 1);
		},
	};
}

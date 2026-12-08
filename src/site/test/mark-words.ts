// Tests only. Some Malay wording modules hold the English text until their Malay copy is written
// (#111, #112), so a Malay page and an English one can read the same. `markWords` turns a module
// into one whose every string starts with a mark, so a test can tell which language's words a
// screen read:
//
//   vi.mock("#/salary/wording.ms", async (actual) => markWords(await actual()));
//
// Then a Malay page's heading reads "‹ms›Pecahan gaji", and an English one "Salary breakdown".

/** The mark `markWords` puts before each string. */
export const MS_MARK = "‹ms›";

const isElement = (value: object) => "$$typeof" in value;

/**
 * `words` with every string marked: in objects and arrays, and in what functions return. React
 * elements, numbers and the rest are kept as they are.
 */
export function markWords<T>(words: T, mark: string = MS_MARK): T {
	const walk = (value: unknown): unknown => {
		if (typeof value === "string") return `${mark}${value}`;
		if (typeof value === "function")
			return (...args: unknown[]) => walk(value(...args));
		if (Array.isArray(value)) return value.map(walk);
		if (value !== null && typeof value === "object" && !isElement(value))
			return Object.fromEntries(
				Object.entries(value).map(([key, inner]) => [key, walk(inner)]),
			);
		return value;
	};
	return walk(words) as T;
}

/** A name inside a sentence: "Travel allowance" as "travel allowance". An acronym stays as it is. */
export const lowerFirst = (name: string) =>
	/^\p{Lu}(?!\p{Lu})/u.test(name)
		? name.charAt(0).toLowerCase() + name.slice(1)
		: name;

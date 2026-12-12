// PROTOTYPE (What you own and Simulator, #284), throwaway: not for main, no tests. Copy in English and
// Malay is draft. Shared by WhatYouOwnPrototype and SimulatorPrototype: the example person, their
// items and loans, and rough projection maths. RATES HERE ARE ILLUSTRATIVE, not the published records
// the real build reads (#278); they only make the shapes visible.
import { formatRinggit } from "#/design-system/lib/money";
import type { Sen } from "#/design-system";
import { useLang } from "#/site/page-language";

export type L = { en: string; ms: string };
export const l = (en: string, ms: string): L => ({ en, ms });
export function useT() {
	const lang = useLang();
	return (x: L) => x[lang];
}
export const rm = (n: number): Sen => Math.round(n * 100);
export const money = (s: Sen) => formatRinggit(s);

// ————— kinds (#276: 14 choices) —————

export type Kind =
	| "bank"
	| "fd"
	| "epf"
	| "asnb"
	| "th"
	| "unittrust"
	| "prs"
	| "sspn"
	| "shares"
	| "gold"
	| "property"
	| "vehicle"
	| "otherinvest"
	| "other";
export type Group = "now" | "set" | "locked" | "things";
export type Shape = "amount" | "units" | "epf";

export const GROUP_NAME: Record<Group, L> = {
	now: l("Available now", "Boleh guna sekarang"),
	set: l("Set purposes or later", "Untuk tujuan tertentu atau kemudian"),
	locked: l("Locked until 55 or 60", "Terkunci hingga umur 55 atau 60"),
	things: l("Property and things", "Hartanah dan barang"),
};
export const GROUP_COLOUR: Record<Group, string> = {
	now: "var(--app-chart-takehome)",
	set: "var(--app-chart-socso)",
	locked: "var(--app-chart-epf)",
	things: "var(--app-chart-pcb)",
};
export const GROUPS: Group[] = ["now", "set", "locked", "things"];

export const KIND: Record<
	Kind,
	{
		name: L;
		short: L;
		about: L;
		check?: { label: L; href: string };
		shape: Shape;
		group: Group;
		/** Illustrative yearly rate in basis points for a published record; null = no public record. */
		record: { low: number; mid: number; high: number } | null;
		projects: boolean;
	}
> = {
	bank: {
		name: l("Bank account", "Akaun bank"),
		short: l("Savings or current account", "Akaun simpanan atau semasa"),
		about: l(
			"Money in a savings or current account at a bank. You can take it out any day. Deposits are protected by PIDM up to RM250,000 per bank.",
			"Wang dalam akaun simpanan atau semasa di bank. Boleh dikeluarkan bila-bila masa. Deposit dilindungi PIDM sehingga RM250,000 bagi setiap bank.",
		),
		check: {
			label: l("Is the bank licensed? BNM's list", "Adakah bank berlesen? Senarai BNM"),
			href: "https://www.bnm.gov.my/list-of-regulatees",
		},
		shape: "amount",
		group: "now",
		record: { low: 25, mid: 50, high: 100 },
		projects: true,
	},
	fd: {
		name: l("Fixed deposit", "Deposit tetap"),
		short: l("Money placed for a fixed time", "Wang disimpan untuk tempoh tetap"),
		about: l(
			"Money placed with a bank for a fixed time at a fixed rate. Taking it out early can lose some of the profit or interest.",
			"Wang disimpan di bank untuk tempoh tetap pada kadar tetap. Mengeluarkannya lebih awal boleh mengurangkan faedah atau keuntungan.",
		),
		shape: "amount",
		group: "set",
		record: null,
		projects: true,
	},
	epf: {
		name: l("EPF", "KWSP"),
		short: l("Persaraan, Sejahtera, Fleksibel", "Persaraan, Sejahtera, Fleksibel"),
		about: l(
			"Your EPF savings, entered per account as the KWSP app shows them. The Persaraan figure is the same one Your map uses.",
			"Simpanan KWSP anda, dimasukkan mengikut akaun seperti dalam aplikasi KWSP. Angka Persaraan sama dengan yang digunakan di Peta anda.",
		),
		shape: "epf",
		group: "locked",
		record: { low: 500, mid: 550, high: 630 },
		projects: true,
	},
	asnb: {
		name: l("ASNB unit trust", "Unit amanah ASNB"),
		short: l("ASB, ASM and other ASNB funds", "ASB, ASM dan dana ASNB lain"),
		about: l(
			"Units in a fund run by Amanah Saham Nasional Berhad. Fixed-price funds keep RM1 a unit and pay a yearly distribution.",
			"Unit dalam dana Amanah Saham Nasional Berhad. Dana harga tetap kekal RM1 seunit dan membayar agihan tahunan.",
		),
		shape: "amount",
		group: "now",
		record: { low: 450, mid: 525, high: 600 },
		projects: true,
	},
	th: {
		name: l("Tabung Haji", "Tabung Haji"),
		short: l("Savings with Lembaga Tabung Haji", "Simpanan dengan Lembaga Tabung Haji"),
		about: l(
			"Savings with Lembaga Tabung Haji. Part of it may be kept for the hajj; the rest can be taken out.",
			"Simpanan dengan Lembaga Tabung Haji. Sebahagiannya mungkin dikhaskan untuk haji; selebihnya boleh dikeluarkan.",
		),
		shape: "amount",
		group: "now",
		record: { low: 300, mid: 325, high: 400 },
		projects: true,
	},
	unittrust: {
		name: l("Unit trust", "Unit amanah"),
		short: l("Other unit trust funds, robo portfolios", "Dana unit amanah lain, portfolio robo"),
		about: l(
			"Units in a fund that pools money from many people. The price goes up and down with what the fund holds.",
			"Unit dalam dana yang mengumpul wang ramai orang. Harganya naik turun mengikut pegangan dana.",
		),
		check: {
			label: l("Check a firm on the SC's lists", "Semak syarikat dalam senarai SC"),
			href: "https://www.sc.com.my/investment-checker",
		},
		shape: "units",
		group: "now",
		record: null,
		projects: true,
	},
	prs: {
		name: l("PRS", "PRS"),
		short: l("Private Retirement Scheme", "Skim Persaraan Swasta"),
		about: l(
			"A voluntary retirement fund. 70% of what you put in is kept until 55; 30% can be taken out once a year, with a tax penalty.",
			"Dana persaraan sukarela. 70% simpanan disimpan hingga umur 55; 30% boleh dikeluarkan setahun sekali, dengan penalti cukai.",
		),
		check: {
			label: l("PRS providers, PPA's list", "Penyedia PRS, senarai PPA"),
			href: "https://www.ppa.my/prs-providers/",
		},
		shape: "amount",
		group: "locked",
		record: null,
		projects: true,
	},
	sspn: {
		name: l("SSPN", "SSPN"),
		short: l("Education savings with PTPTN", "Simpanan pendidikan dengan PTPTN"),
		about: l(
			"Savings for a child's higher education, with PTPTN. It pays a yearly dividend.",
			"Simpanan untuk pengajian tinggi anak, dengan PTPTN. Ia membayar dividen tahunan.",
		),
		shape: "amount",
		group: "set",
		record: { low: 300, mid: 350, high: 400 },
		projects: true,
	},
	shares: {
		name: l("Shares, ETFs or REITs", "Saham, ETF atau REIT"),
		short: l("Listed on Bursa or abroad", "Disenaraikan di Bursa atau luar negara"),
		about: l(
			"Part-ownership of companies, funds or property trusts traded on a stock exchange. The price changes every day.",
			"Pemilikan sebahagian syarikat, dana atau amanah hartanah yang didagangkan di bursa. Harganya berubah setiap hari.",
		),
		check: {
			label: l("Check a firm on the SC's lists", "Semak syarikat dalam senarai SC"),
			href: "https://www.sc.com.my/investment-checker",
		},
		shape: "units",
		group: "now",
		record: null,
		projects: true,
	},
	gold: {
		name: l("Gold", "Emas"),
		short: l("Bars, coins or a gold account", "Jongkong, syiling atau akaun emas"),
		about: l(
			"Physical gold or gold held for you in an account. Enter grams and today's price per gram as you see it.",
			"Emas fizikal atau emas yang disimpan untuk anda dalam akaun. Masukkan gram dan harga segram hari ini.",
		),
		shape: "units",
		group: "now",
		record: null,
		projects: true,
	},
	property: {
		name: l("Property", "Hartanah"),
		short: l("House, flat or land", "Rumah, pangsapuri atau tanah"),
		about: l(
			"A home or land you own, at your own estimate of what it would sell for today. If it has a loan, link it.",
			"Rumah atau tanah milik anda, pada anggaran anda sendiri harga jualannya hari ini. Jika ada pinjaman, pautkannya.",
		),
		shape: "amount",
		group: "things",
		record: null,
		projects: false,
	},
	vehicle: {
		name: l("Vehicle", "Kenderaan"),
		short: l("Car or motorbike", "Kereta atau motosikal"),
		about: l(
			"A car or motorbike you own, at your own estimate of what it would sell for today.",
			"Kereta atau motosikal milik anda, pada anggaran anda sendiri harga jualannya hari ini.",
		),
		shape: "amount",
		group: "things",
		record: null,
		projects: false,
	},
	otherinvest: {
		name: l("Other investment", "Pelaburan lain"),
		short: l("Anything else you invest in", "Pelaburan lain yang anda ada"),
		about: l(
			"An investment that isn't in the list, for example crypto or a private business share.",
			"Pelaburan yang tiada dalam senarai, contohnya kripto atau saham syarikat persendirian.",
		),
		check: {
			label: l("SC's Investor Alert List", "Senarai Amaran Pelabur SC"),
			href: "https://www.sc.com.my/investor-alert-list",
		},
		shape: "amount",
		group: "now",
		record: null,
		projects: true,
	},
	other: {
		name: l("Other thing you own", "Barang lain milik anda"),
		short: l("Jewellery, money lent and more", "Barang kemas, wang dipinjamkan dan lain-lain"),
		about: l(
			"Something else with a value you could sell it for, or money someone owes you.",
			"Barang lain yang boleh dijual, atau wang yang orang lain berhutang kepada anda.",
		),
		shape: "amount",
		group: "things",
		record: null,
		projects: false,
	},
};
export const KINDS = Object.keys(KIND) as Kind[];

// ————— the person —————

export type Item = {
	id: number;
	kind: Kind;
	name: string;
	/** Month the value was true, YYYY-MM. */
	asAt: string;
	value?: Sen;
	units?: string;
	price?: string;
	epf?: { p: Sen; s: Sen; f: Sen };
	monthly?: Sen;
	paidThisYear?: Sen;
	/** Own rate in basis points. */
	rate?: number;
	maturity?: string;
	loanId?: number;
	share?: number;
};

export type Loan = {
	id: number;
	kind: L;
	name: string;
	monthly: Sen;
	owed: Sen | null;
};

export type Person = {
	age: number;
	salary: Sen | null;
	takeHome: Sen | null;
	items: Item[];
	loans: Loan[];
	otherMonthly: Sen;
};

const LOANS: Loan[] = [
	{ id: 1, kind: l("House loan", "Pinjaman rumah"), name: "Rumah Kajang", monthly: rm(1850), owed: rm(382000) },
	{ id: 2, kind: l("Car or motorbike loan", "Pinjaman kereta atau motosikal"), name: "Myvi", monthly: rm(650), owed: rm(27400) },
	{ id: 3, kind: l("PTPTN", "PTPTN"), name: "", monthly: rm(200), owed: rm(11800) },
	{ id: 4, kind: l("Personal loan", "Pinjaman peribadi"), name: "", monthly: rm(420), owed: null },
];

const ITEMS: Item[] = [
	{ id: 1, kind: "epf", name: "", asAt: "2026-12", epf: { p: rm(98000), s: rm(19600), f: rm(4200) }, monthly: rm(200) },
	{ id: 2, kind: "bank", name: "Gaji account", asAt: "2026-11", value: rm(6400) },
	{ id: 3, kind: "fd", name: "", asAt: "2026-02", value: rm(20000), rate: 270, maturity: "2026-08" },
	{ id: 4, kind: "asnb", name: "ASB", asAt: "2026-12", value: rm(31500), monthly: rm(300) },
	{ id: 5, kind: "prs", name: "", asAt: "2026-12", value: rm(8200), monthly: rm(100), paidThisYear: rm(1200) },
	{ id: 6, kind: "gold", name: "", asAt: "2026-05", units: "20", price: "512.40" },
	{ id: 7, kind: "property", name: "Rumah Kajang", asAt: "2026-12", value: rm(460000), loanId: 1, share: 100 },
	{ id: 8, kind: "vehicle", name: "Myvi", asAt: "2026-12", value: rm(32000) },
];

export const CASES = [
	{ key: "example", name: "Example" },
	{ key: "negative", name: "Owes more" },
	{ key: "nosalary", name: "No salary" },
	{ key: "empty", name: "Nothing yet" },
];

export function person(kase: string): Person {
	const base: Person = {
		age: 34,
		salary: rm(6000),
		takeHome: rm(4887.25),
		items: ITEMS,
		loans: LOANS,
		otherMonthly: rm(700),
	};
	if (kase === "nosalary") return { ...base, salary: null, takeHome: null };
	if (kase === "empty")
		return { ...base, items: [{ id: 1, kind: "epf", name: "", asAt: "2026-12", epf: { p: 0, s: 0, f: 0 } }] };
	if (kase === "negative")
		return {
			...base,
			age: 27,
			items: [
				{ id: 1, kind: "epf", name: "", asAt: "2026-12", epf: { p: rm(21000), s: rm(4200), f: rm(900) } },
				{ id: 2, kind: "bank", name: "", asAt: "2026-12", value: rm(1800) },
				{ id: 8, kind: "vehicle", name: "Myvi", asAt: "2026-12", value: rm(32000) },
			],
			loans: [LOANS[1], { ...LOANS[2], owed: rm(29000) }, { id: 5, kind: l("Credit card", "Kad kredit"), name: "", monthly: rm(300), owed: rm(6200) }],
		};
	return base;
}

// ————— the working —————

export const valueOf = (item: Item): Sen => {
	if (item.epf) return item.epf.p + item.epf.s + item.epf.f;
	if (item.units !== undefined) return Math.round(Number(item.units || 0) * Number(item.price || 0) * 100);
	return item.value ?? 0;
};

/** Each item's value split by access group (EPF per account, PRS 70/30). */
export function byGroup(item: Item): [Group, Sen][] {
	if (item.epf)
		return [
			["locked", item.epf.p],
			["set", item.epf.s],
			["now", item.epf.f],
		];
	const v = valueOf(item);
	if (item.kind === "prs")
		return [
			["locked", Math.round(v * 0.7)],
			["set", v - Math.round(v * 0.7)],
		];
	return [[KIND[item.kind].group, v]];
}

export function totals(p: Person) {
	const groups: Record<Group, Sen> = { now: 0, set: 0, locked: 0, things: 0 };
	for (const item of p.items) for (const [g, v] of byGroup(item)) groups[g] += v;
	const own = GROUPS.reduce((s, g) => s + groups[g], 0);
	const epf = p.items.filter((i) => i.kind === "epf").reduce((s, i) => s + valueOf(i), 0);
	const counted = p.loans.filter((x) => x.owed !== null);
	const owe = counted.reduce((s, x) => s + (x.owed ?? 0), 0);
	const uncounted = p.loans.length - counted.length;
	const commitments = p.loans.reduce((s, x) => s + x.monthly, 0) + p.otherMonthly;
	const saving = p.items.reduce((s, i) => s + (i.monthly ?? 0), 0);
	const financial = p.items
		.filter((i) => !["property", "vehicle", "other"].includes(i.kind))
		.reduce((s, i) => s + valueOf(i), 0);
	const liquid = p.items
		.filter((i) => ["bank", "fd", "unittrust", "shares", "asnb"].includes(i.kind))
		.reduce((s, i) => s + valueOf(i), 0);
	return {
		groups,
		own,
		epf,
		owe,
		uncounted,
		net: own - owe,
		withoutEpf: own - epf - owe,
		commitments,
		saving,
		financial,
		liquid,
		months: commitments ? groups.now / commitments : null,
	};
}
export type Totals = ReturnType<typeof totals>;

/** "Last updated" note: as at more than 6 months before Dec 2026 (#282). */
export const stale = (asAt: string) => {
	const [y, m] = asAt.split("-").map(Number);
	return (2026 - y) * 12 + (12 - m) > 6;
};
export const monthName = (asAt: string, lang: "en" | "ms") => {
	const [y, m] = asAt.split("-").map(Number);
	return new Date(y, m - 1, 1).toLocaleDateString(lang === "ms" ? "ms-MY" : "en-MY", {
		month: "short",
		year: "numeric",
	});
};

// ————— projection (illustrative) —————

/** Inflation used to show today's money (the build uses DOSM's average; this is a stand-in). */
export const INFLATION = 0.02;

export type Settings = {
	retire: number;
	raise: number;
	line: Sen | null;
	off: number[];
	/** What-if extra a month per item id (Simulator only, never saved back). */
	extra?: Record<number, Sen>;
	/** What-if rate per item id, basis points (Simulator only). */
	rates?: Record<number, number>;
	/** Inflation, basis points; default 200. */
	inflation?: number;
};

/** One item's yearly path in today's money, ages age..until, low/mid/high; null when it can't project. */
export function itemPath(
	item: Item,
	age: number,
	until: number,
	s: Settings,
	salary: Sen | null,
): { age: number; low: Sen; mid: Sen; high: Sen }[] | null {
	const k = KIND[item.kind];
	if (!k.projects) return null;
	const what = s.rates?.[item.id];
	const own = what ?? item.rate;
	const rates = own !== undefined ? { low: own, mid: own, high: own } : k.record;
	const inflation = (s.inflation ?? 200) / 10000;
	if (!rates) return null;
	const real = (bp: number) => (1 + bp / 10000) / (1 + inflation) - 1;
	const raise = (1 + s.raise / 10000) / (1 + inflation);
	const out: { age: number; low: Sen; mid: Sen; high: Sen }[] = [];
	let v = { low: valueOf(item), mid: valueOf(item), high: valueOf(item) };
	let pay = salary ?? 0;
	for (let a = age; a <= until; a++) {
		out.push({ age: a, low: Math.round(v.low), mid: Math.round(v.mid), high: Math.round(v.high) });
		let add = ((item.monthly ?? 0) + (s.extra?.[item.id] ?? 0)) * 12;
		if (item.kind === "epf" && a < s.retire && a < 75) {
			const share = pay > rm(5000) ? 0.23 : 0.24;
			add += a < 60 ? pay * 12 * share : pay * 12 * 0.04;
			pay = pay * raise;
		}
		if (a >= s.retire) add = 0;
		v = {
			low: v.low * (1 + real(rates.low)) + add,
			mid: v.mid * (1 + real(rates.mid)) + add,
			high: v.high * (1 + real(rates.high)) + add,
		};
	}
	return out;
}

export const BENCHMARK = [
	{ key: "basic", name: l("Basic Savings", "Simpanan Asas"), amount: rm(270000) },
	{ key: "adequate", name: l("Adequate Savings", "Simpanan Mencukupi"), amount: rm(650000) },
	{ key: "enhanced", name: l("Enhanced Savings", "Simpanan Dipertingkat"), amount: rm(1300000) },
];

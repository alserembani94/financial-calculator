// PROTOTYPE (tax relief page), throwaway: not for main, no tests. Copy, English and Malay, is draft.
// Question: what should the Tax relief page look like, and how does it take in what Salary and
// Commitments already know? Proposal: docs/research/tax-relief-page-proposal.md (PR 273).
// Three variants on /tax-relief (and /ms/tax-relief), switched with ?variant=A|B|C:
//   A "Long page": sections one after another; laptop: inputs left, result right (like Commitments).
//   B "Ledger": every relief as one row, in LHDN's order, with where its figure comes from.
//   C "Steps": four steps, one at a time, the result last.
// ?case= picks the person: example, tp1 (already told the employer), nosalary, nocommitments.
// The tax is real: Salary's own epf(), socso(), eis() and annualTax() for 2026. State is in memory.
import { useState } from "react";
import {
	Button,
	Card,
	Dialog,
	Disclosure,
	Link,
	MoneyField,
	Radio,
	RadioGroup,
	ResultFigure,
	type Sen,
	Wordmark,
} from "#/design-system";
import { formatRinggit } from "#/design-system/lib/money";
import {
	annualTax,
	eis,
	epf,
	type MaritalStatus,
	socso,
} from "#/breakdown/rules";
import { useLang, usePageHref } from "#/site/page-language";
import { SiteFooter } from "#/site/SiteFooter";
import { SiteHeader } from "#/site/SiteHeader";
import { Switcher } from "./Switcher";

type L = { en: string; ms: string };
const l = (en: string, ms: string): L => ({ en, ms });
function useT() {
	const lang = useLang();
	return (x: L) => x[lang];
}
const rm = (n: number): Sen => n * 100;
const money = (s: Sen) => formatRinggit(s);

// ————— the person —————

const SALARY = {
	salary: rm(6000),
	age: 32,
	status: "married-spouse-working" as MaritalStatus,
	children: 1,
};

// ————— reliefs —————

type ReliefId =
	| "life"
	| "medIns"
	| "medical"
	| "parents"
	| "education"
	| "lifestyle"
	| "sports"
	| "childcare"
	| "sspn"
	| "prs"
	| "volEpf"
	| "firstHome"
	| "gifts"
	| "equipment"
	| "breastfeeding"
	| "ev";

const RELIEFS: {
	id: ReliefId;
	name: L;
	hint: L;
	cap: Sen | null;
	rare?: true;
}[] = [
	{
		id: "life",
		name: l("Life insurance or family takaful", "Insurans hayat atau takaful keluarga"),
		hint: l("You, your spouse and children", "Anda, pasangan dan anak"),
		cap: rm(3000),
	},
	{
		id: "medIns",
		name: l("Medical or education insurance", "Insurans perubatan atau pendidikan"),
		hint: l("You, your spouse and children", "Anda, pasangan dan anak"),
		cap: rm(4000),
	},
	{
		id: "medical",
		name: l("Medical bills", "Kos rawatan perubatan"),
		hint: l(
			"Serious illness, fertility, dental, check-ups, vaccines: you, your spouse or children",
			"Penyakit serius, kesuburan, pergigian, pemeriksaan, vaksin: anda, pasangan atau anak",
		),
		cap: rm(10000),
	},
	{
		id: "parents",
		name: l("Parents' and grandparents' care", "Penjagaan ibu bapa dan datuk nenek"),
		hint: l(
			"Medical treatment, special needs and carers. Money sent for living costs doesn't count.",
			"Rawatan perubatan, keperluan khas dan penjaga. Wang belanja yang dikirim tidak dikira.",
		),
		cap: rm(8000),
	},
	{
		id: "education",
		name: l("Course fees for yourself", "Yuran pengajian anda sendiri"),
		hint: l("At a recognised institution", "Di institusi yang diiktiraf"),
		cap: rm(7000),
	},
	{
		id: "lifestyle",
		name: l("Books, gadgets and internet", "Buku, gajet dan internet"),
		hint: l(
			"Books, a phone, computer or tablet, internet in your name",
			"Buku, telefon, komputer atau tablet, internet atas nama anda",
		),
		cap: rm(2500),
	},
	{
		id: "sports",
		name: l("Sports", "Sukan"),
		hint: l("Equipment, gym and facility fees", "Peralatan, yuran gim dan kemudahan"),
		cap: rm(1000),
	},
	{
		id: "childcare",
		name: l("Childcare and kindergarten", "Taska dan tadika"),
		hint: l("At a registered centre", "Di pusat yang berdaftar"),
		cap: rm(3000),
	},
	{
		id: "sspn",
		name: l("SSPN savings", "Simpanan SSPN"),
		hint: l("What you put in this year, less what you took out", "Simpanan tahun ini, tolak pengeluaran"),
		cap: rm(8000),
	},
	{
		id: "prs",
		name: l("Private Retirement Scheme (PRS)", "Skim Persaraan Swasta (PRS)"),
		hint: l("What you put in this year", "Caruman tahun ini"),
		cap: rm(3000),
	},
	{
		id: "volEpf",
		name: l("Voluntary EPF", "Caruman KWSP sukarela"),
		hint: l(
			"Shares limits with your salary's EPF and with life insurance",
			"Berkongsi had dengan KWSP daripada gaji dan insurans hayat",
		),
		cap: null,
	},
	{
		id: "firstHome",
		name: l("First-home loan interest", "Faedah pinjaman rumah pertama"),
		hint: l(
			"Sale agreement signed 2025 to 2027, interest only",
			"Perjanjian jual beli ditandatangani 2025 hingga 2027, faedah sahaja",
		),
		cap: rm(7000),
	},
	{
		id: "gifts",
		name: l("Donations to approved bodies", "Derma kepada badan yang diluluskan"),
		hint: l(
			"Up to 10% of your income. Only counts when you file.",
			"Sehingga 10% daripada pendapatan. Hanya dikira semasa memfailkan.",
		),
		cap: null,
	},
	{
		id: "equipment",
		name: l("Equipment for a disabled family member", "Peralatan untuk ahli keluarga OKU"),
		hint: l("You, your spouse, child or parent", "Anda, pasangan, anak atau ibu bapa"),
		cap: rm(6000),
		rare: true,
	},
	{
		id: "breastfeeding",
		name: l("Breastfeeding equipment", "Peralatan penyusuan susu ibu"),
		hint: l("Child aged 2 or under", "Anak berumur 2 tahun ke bawah"),
		cap: rm(1000),
		rare: true,
	},
	{
		id: "ev",
		name: l("EV charger or food-waste composter", "Pengecas EV atau mesin kompos sisa makanan"),
		hint: l("For your home", "Untuk rumah anda"),
		cap: rm(2500),
		rare: true,
	},
];
const relief = (id: ReliefId) => RELIEFS.find((r) => r.id === id)!;

// ————— commitments, as Commitments has them —————

type Answer = ReliefId | "none" | null;
type CLine = {
	id: number;
	kind: "house" | "car" | "insurance" | "childcare" | "subscriptions" | "ptptn";
	name: string;
	monthly: Sen;
	yearly?: true;
};
const KIND_NAME: Record<CLine["kind"], L> = {
	house: l("House loan", "Pinjaman rumah"),
	car: l("Car or motorbike loan", "Pinjaman kereta atau motosikal"),
	insurance: l("Insurance or takaful", "Insurans atau takaful"),
	childcare: l("Other payment: childcare", "Bayaran lain: penjagaan anak"),
	subscriptions: l("Other payment: subscriptions", "Bayaran lain: langganan"),
	ptptn: l("PTPTN", "PTPTN"),
};
const LINES: CLine[] = [
	{ id: 1, kind: "house", name: "Rumah Kajang", monthly: rm(1850) },
	{ id: 2, kind: "car", name: "Myvi", monthly: rm(650) },
	{ id: 3, kind: "insurance", name: "Life policy", monthly: rm(250) },
	{ id: 4, kind: "insurance", name: "Car insurance", monthly: rm(1200), yearly: true },
	{ id: 5, kind: "childcare", name: "Taska", monthly: rm(450) },
	{ id: 6, kind: "subscriptions", name: "Gym", monthly: rm(150) },
	{ id: 7, kind: "ptptn", name: "", monthly: rm(200) },
];
const yearOf = (line: CLine) => (line.yearly ? line.monthly : line.monthly * 12);

/** What each kind may count toward, as choices; empty means it never counts. */
const CHOICES: Record<CLine["kind"], { value: Answer & string; label: L }[]> = {
	house: [
		{
			value: "firstHome",
			label: l(
				"Yes: my first home, agreement signed 2025 to 2027",
				"Ya: rumah pertama saya, perjanjian ditandatangani 2025 hingga 2027",
			),
		},
		{ value: "none", label: l("No, or not sure", "Tidak, atau tidak pasti") },
	],
	insurance: [
		{ value: "life", label: l("Life insurance or family takaful", "Insurans hayat atau takaful keluarga") },
		{ value: "medIns", label: l("Medical or education insurance", "Insurans perubatan atau pendidikan") },
		{
			value: "none",
			label: l("Neither, for example car insurance", "Bukan kedua-duanya, contohnya insurans kereta"),
		},
	],
	childcare: [
		{ value: "childcare", label: l("Yes, a registered TASKA, TADIKA or care centre", "Ya, TASKA, TADIKA atau pusat jagaan berdaftar") },
		{ value: "none", label: l("No, or not sure", "Tidak, atau tidak pasti") },
	],
	subscriptions: [
		{ value: "sports", label: l("Gym or sports", "Gim atau sukan") },
		{ value: "lifestyle", label: l("Internet in my name", "Internet atas nama saya") },
		{ value: "none", label: l("Neither", "Bukan kedua-duanya") },
	],
	car: [],
	ptptn: [],
};
const QUESTION: Record<CLine["kind"], L> = {
	house: l("Does it count as first-home loan interest?", "Adakah ia faedah pinjaman rumah pertama?"),
	insurance: l("Which kind is it?", "Jenis yang mana?"),
	childcare: l("Where is it paid?", "Dibayar kepada siapa?"),
	subscriptions: l("Is any of it…", "Adakah sebahagiannya…"),
	car: l("", ""),
	ptptn: l("", ""),
};

// ————— the state —————

type Entry = { id: number; relief: ReliefId; amount: Sen; name: string };
type State = {
	year: 2025 | 2026;
	hasSalary: boolean;
	lines: CLine[];
	answers: Record<number, Answer>;
	houseInterest: Sen | null;
	entries: Entry[];
	tp1: "yes" | "no" | "notSure";
};

function start(kase: string): State {
	return {
		year: 2026,
		hasSalary: kase !== "nosalary",
		lines: kase === "nocommitments" ? [] : LINES,
		answers: { 1: null, 3: "life", 4: "none", 5: "childcare", 6: "sports" },
		houseInterest: null,
		entries:
			kase === "nocommitments"
				? []
				: [
						{ id: 1, relief: "medical", amount: rm(800), name: "Dental" },
						{ id: 2, relief: "lifestyle", amount: rm(2300), name: "Laptop" },
						{ id: 3, relief: "gifts", amount: rm(500), name: "" },
					],
		tp1: kase === "tp1" ? "yes" : "no",
	};
}

// ————— the working, with Salary's own rules —————

type Row = {
	id: ReliefId;
	entered: Sen;
	counted: Sen;
	cap: Sen | null;
	from: { label: string; amount: Sen }[];
};

function work(s: State, t: (x: L) => string) {
	const { salary, age, status, children } = SALARY;
	const employeeEpf = epf(salary, age, s.year).employee;
	const so = socso(salary, age, s.year).employee;
	const ei = eis(salary, age).employee;
	const base = { salary, employeeEpf, year: s.year, status, children } as const;
	const taxPayslip = annualTax(base);
	const pcbYear = Math.floor((taxPayslip + 6) / 12) * 12;

	const sums = new Map<ReliefId, { label: string; amount: Sen }[]>();
	const add = (id: ReliefId, label: string, amount: Sen) =>
		sums.set(id, [...(sums.get(id) ?? []), { label, amount }]);
	for (const line of s.lines) {
		const a = s.answers[line.id];
		if (!a || a === "none") continue;
		const label = line.name || t(KIND_NAME[line.kind]);
		if (a === "firstHome") {
			if (s.houseInterest) add(a, label, s.houseInterest);
		} else add(a, label, yearOf(line));
	}
	for (const e of s.entries) add(e.relief, e.name || t(relief(e.relief).name), e.amount);

	const rows: Row[] = RELIEFS.map(({ id, cap }) => {
		const from = sums.get(id) ?? [];
		const entered = from.reduce((x, f) => x + f.amount, 0);
		return { id, entered, counted: cap === null ? entered : Math.min(entered, cap), cap, from };
	});
	const row = (id: ReliefId) => rows.find((r) => r.id === id)!;

	// s.49: EPF and life insurance, one RM7,000 between them.
	const mandatory = employeeEpf * 12;
	const voluntary = row("volEpf").entered;
	const epfPart = Math.min(rm(4000), mandatory + voluntary);
	const voluntaryLeft = voluntary - Math.max(0, epfPart - mandatory);
	const lifePart = Math.min(rm(3000), row("life").entered + voluntaryLeft);
	const s49Extra = epfPart + lifePart - Math.min(mandatory, rm(4000));
	row("volEpf").counted = s49Extra - row("life").counted;
	row("volEpf").cap = null;

	const giftCap = Math.floor((salary * 12) / 10);
	const gifts = Math.min(row("gifts").entered, giftCap);
	row("gifts").counted = gifts;
	row("gifts").cap = giftCap;

	const socsoEis = Math.min((so + ei) * 12, rm(350));
	const other = rows
		.filter((r) => !["life", "volEpf", "gifts"].includes(r.id))
		.reduce((x, r) => x + r.counted, 0);
	const extra = other + s49Extra + socsoEis + gifts;
	const taxAfter = annualTax({ ...base, extraRelief: extra });
	const refund = s.tp1 === "yes" ? 0 : Math.max(0, pcbYear - taxAfter);
	const automatic = [
		{ label: l("Yourself", "Diri sendiri"), amount: rm(9000), cap: rm(9000) },
		{ label: l("Child under 18 (1)", "Anak bawah 18 tahun (1)"), amount: rm(2000), cap: rm(2000) },
		{ label: l("EPF from your salary", "KWSP daripada gaji"), amount: Math.min(mandatory, rm(4000)), cap: rm(4000) },
		{ label: l("SOCSO and EIS", "PERKESO dan SIP"), amount: socsoEis, cap: rm(350) },
	];
	return {
		rows,
		automatic,
		taxPayslip,
		pcbYear,
		taxAfter,
		refund,
		extra,
		gifts,
		income: salary * 12,
		chargeable: salary * 12 - rm(9000) - rm(2000) - Math.min(mandatory, rm(4000)) - extra,
	};
}
type Work = ReturnType<typeof work>;

// ————— shared pieces —————

function Meter({ counted, cap }: { counted: Sen; cap: Sen | null }) {
	if (cap === null || cap === 0) return null;
	const pct = Math.min(100, Math.round((counted / cap) * 100));
	return (
		<div className="h-1.5 w-full rounded-full bg-surface-sunken" aria-hidden>
			<div className="h-1.5 rounded-full bg-chart-takehome" style={{ width: `${pct}%` }} />
		</div>
	);
}

function OfCap({ counted, entered, cap }: { counted: Sen; entered: Sen; cap: Sen | null }) {
	const t = useT();
	return (
		<span className="tabular-nums">
			{cap === null
				? money(counted)
				: t(l(`${money(counted)} of ${money(cap)}`, `${money(counted)} daripada ${money(cap)}`))}
			{entered > counted ? (
				<span className="text-content-secondary">
					{" "}
					{t(l(`(you entered ${money(entered)})`, `(anda masukkan ${money(entered)})`))}
				</span>
			) : null}
		</span>
	);
}

function Hero({ w, s }: { w: Work; s: State }) {
	const t = useT();
	if (!s.hasSalary)
		return (
			<Card>
				<h2 className="text-title-sm">{t(l("Add your salary to see the tax", "Masukkan gaji untuk melihat cukai"))}</h2>
				<p className="text-body text-content-secondary">
					{t(
						l(
							"Without it, Petawang can't work out your tax. The limits below still show what you've used.",
							"Tanpanya, Petawang tidak dapat mengira cukai anda. Had di bawah masih menunjukkan apa yang telah digunakan.",
						),
					)}
				</p>
				<Link href="/salary">{t(l("Add your details on Salary", "Masukkan butiran di Gaji"))}</Link>
			</Card>
		);
	return (
		<ResultFigure
			label={t(l("Possible refund when you file", "Anggaran bayaran balik semasa memfailkan"))}
			amount={w.refund}
			headingLevel={2}
			context={
				<div className="flex flex-col gap-1.5">
					{s.tp1 === "yes" ? (
						<p className="text-content-primary">
							{t(
								l(
									"You've told your employer, so these reliefs are already in your monthly PCB. Nothing extra comes back for them.",
									"Anda telah memaklumkan majikan, jadi pelepasan ini sudah diambil kira dalam PCB bulanan. Tiada bayaran balik tambahan untuknya.",
								),
							)}
						</p>
					) : null}
					<p className="flex justify-between gap-2">
						<span>{t(l("PCB for the year, from Salary", "PCB setahun, daripada Gaji"))}</span>
						<span className="tabular-nums">{money(w.pcbYear)}</span>
					</p>
					<p className="flex justify-between gap-2">
						<span>{t(l("Tax after your reliefs", "Cukai selepas pelepasan"))}</span>
						<span className="tabular-nums">{money(w.taxAfter)}</span>
					</p>
					<p>
						{t(
							l(
								`An estimate for ${s.year} income, filed in ${s.year + 1}, with the ${s.year} rules.`,
								`Anggaran bagi pendapatan ${s.year}, difailkan pada ${s.year + 1}, mengikut peraturan ${s.year}.`,
							),
						)}
					</p>
				</div>
			}
		/>
	);
}

function Tp1({ s, set }: { s: State; set: (s: State) => void }) {
	const t = useT();
	return (
		<RadioGroup
			label={t(l("Have you told your employer about these on Form TP1?", "Adakah anda telah memaklumkan majikan melalui Borang TP1?"))}
			description={t(
				l(
					"If you have, your monthly PCB is already lower, so the refund is smaller.",
					"Jika ya, PCB bulanan anda sudah lebih rendah, jadi bayaran balik lebih kecil.",
				),
			)}
			value={s.tp1}
			onChange={(v) => set({ ...s, tp1: v as State["tp1"] })}
			orientation="horizontal"
		>
			<Radio value="yes">{t(l("Yes", "Ya"))}</Radio>
			<Radio value="no">{t(l("No", "Tidak"))}</Radio>
			<Radio value="notSure">{t(l("Not sure", "Tidak pasti"))}</Radio>
		</RadioGroup>
	);
}

function Automatic({ w }: { w: Work }) {
	const t = useT();
	return (
		<ul className="flex flex-col gap-2">
			{w.automatic.map((a) => (
				<li key={a.label.en} className="flex flex-col gap-1">
					<span className="flex justify-between gap-2 text-body">
						<span>{t(a.label)}</span>
						<OfCap counted={a.amount} entered={a.amount} cap={a.cap} />
					</span>
					<Meter counted={a.amount} cap={a.cap} />
				</li>
			))}
		</ul>
	);
}

function LineQuestion({ line, s, set }: { line: CLine; s: State; set: (s: State) => void }) {
	const t = useT();
	const choices = CHOICES[line.kind];
	const answer = s.answers[line.id];
	return (
		<div className="flex flex-col gap-2">
			<p className="flex justify-between gap-2 text-body font-medium">
				<span>
					{line.name || t(KIND_NAME[line.kind])}
					<span className="block text-small font-normal text-content-secondary">{t(KIND_NAME[line.kind])}</span>
				</span>
				<span className="tabular-nums">
					{money(yearOf(line))} {t(l("a year", "setahun"))}
				</span>
			</p>
			<RadioGroup
				label={t(QUESTION[line.kind])}
				value={answer ?? ""}
				onChange={(v) => set({ ...s, answers: { ...s.answers, [line.id]: v as Answer } })}
			>
				{choices.map((c) => (
					<Radio key={c.value} value={c.value}>
						{t(c.label)}
					</Radio>
				))}
			</RadioGroup>
			{line.kind === "house" && answer === "firstHome" ? (
				<MoneyField
					label={t(l("Interest paid this year", "Faedah yang dibayar tahun ini"))}
					description={t(
						l(
							"From your bank's yearly statement. The instalment is mostly the loan itself, which doesn't count.",
							"Daripada penyata tahunan bank. Ansuran kebanyakannya bayaran pinjaman itu sendiri, yang tidak dikira.",
						),
					)}
					value={s.houseInterest}
					onChange={(v) => set({ ...s, houseInterest: v })}
				/>
			) : null}
		</div>
	);
}

function FromCommitments({ s, set }: { s: State; set: (s: State) => void }) {
	const t = useT();
	const asks = s.lines.filter((x) => CHOICES[x.kind].length > 0);
	const never = s.lines.filter((x) => CHOICES[x.kind].length === 0);
	if (s.lines.length === 0)
		return (
			<p className="text-body text-content-secondary">
				{t(
					l(
						"Nothing on Commitments yet. Insurance, childcare and a first-home loan there would show here.",
						"Belum ada apa-apa dalam Komitmen. Insurans, penjagaan anak dan pinjaman rumah pertama akan dipaparkan di sini.",
					),
				)}
			</p>
		);
	return (
		<div className="flex flex-col gap-5">
			{asks.map((line) => (
				<LineQuestion key={line.id} line={line} s={s} set={set} />
			))}
			{never.length ? (
				<p className="text-small text-content-secondary">
					{t(
						l(
							`Not listed: ${never.map((x) => x.name || t(KIND_NAME[x.kind])).join(", ")}. Car and personal loans, PTPTN, cards and rent have no tax relief.`,
							`Tidak disenaraikan: ${never.map((x) => x.name || t(KIND_NAME[x.kind])).join(", ")}. Pinjaman kereta dan peribadi, PTPTN, kad dan sewa tiada pelepasan cukai.`,
						),
					)}
				</p>
			) : null}
		</div>
	);
}

function AddSheet({
	open,
	onOpen,
	onAdd,
	only,
}: {
	open: boolean;
	onOpen: (o: boolean) => void;
	onAdd: (e: Omit<Entry, "id">) => void;
	only?: ReliefId;
}) {
	const t = useT();
	const [pick, setPick] = useState<ReliefId | null>(only ?? null);
	const [amount, setAmount] = useState<Sen | null>(null);
	const [rare, setRare] = useState(false);
	const close = (o: boolean) => {
		onOpen(o);
		if (!o) {
			setPick(only ?? null);
			setAmount(null);
			setRare(false);
		}
	};
	const choosable = RELIEFS.filter((r) => r.id !== "firstHome" && (rare || !r.rare));
	return (
		<Dialog
			isOpen={open}
			onOpenChange={close}
			title={pick ? t(relief(pick).name) : t(l("What did you pay for?", "Apa yang anda bayar?"))}
			closeLabel={t(l("Close", "Tutup"))}
		>
			{pick ? (
				<div className="flex flex-col gap-4">
					<p className="text-small text-content-secondary">{t(relief(pick).hint)}</p>
					<MoneyField
						label={t(l("Paid this year", "Dibayar tahun ini"))}
						description={
							relief(pick).cap
								? t(l(`Limit ${money(relief(pick).cap!)} a year`, `Had ${money(relief(pick).cap!)} setahun`))
								: undefined
						}
						value={amount}
						onChange={setAmount}
					/>
					<div className="flex gap-2">
						<Button
							onPress={() => {
								if (amount) onAdd({ relief: pick, amount, name: "" });
								close(false);
							}}
						>
							{t(l("Add", "Tambah"))}
						</Button>
						{only ? null : (
							<Button variant="secondary" onPress={() => setPick(null)}>
								{t(l("Back", "Kembali"))}
							</Button>
						)}
					</div>
				</div>
			) : (
				<div className="flex flex-col gap-2">
					<ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
						{choosable.map((r) => (
							<li key={r.id}>
								<button
									type="button"
									onClick={() => setPick(r.id)}
									className="flex w-full flex-col items-start rounded-card border border-line-neutral p-3 text-start hover:bg-surface-sunken"
								>
									<span className="text-body font-medium">{t(r.name)}</span>
									<span className="text-small text-content-secondary">{t(r.hint)}</span>
								</button>
							</li>
						))}
					</ul>
					{rare ? null : (
						<Button variant="tertiary" className="self-start" onPress={() => setRare(true)}>
							{t(l("Other reliefs", "Pelepasan lain"))}
						</Button>
					)}
				</div>
			)}
		</Dialog>
	);
}

function Entries({ s, set }: { s: State; set: (s: State) => void }) {
	const t = useT();
	const [open, setOpen] = useState(false);
	return (
		<div className="flex flex-col gap-3">
			{s.entries.length ? (
				<ul className="flex flex-col divide-y divide-line-neutral">
					{s.entries.map((e) => (
						<li key={e.id} className="flex items-center justify-between gap-2 py-2">
							<span>
								<span className="block text-body">{e.name || t(relief(e.relief).name)}</span>
								{e.name ? (
									<span className="block text-small text-content-secondary">{t(relief(e.relief).name)}</span>
								) : null}
							</span>
							<span className="flex items-center gap-3">
								<span className="tabular-nums">{money(e.amount)}</span>
								<Button
									variant="tertiary"
									onPress={() => set({ ...s, entries: s.entries.filter((x) => x.id !== e.id) })}
								>
									{t(l("Remove", "Buang"))}
								</Button>
							</span>
						</li>
					))}
				</ul>
			) : (
				<p className="text-body text-content-secondary">
					{t(l("Nothing added yet.", "Belum ada apa-apa ditambah."))}
				</p>
			)}
			<Button className="self-start" onPress={() => setOpen(true)}>
				{t(l("Add what you paid", "Tambah bayaran anda"))}
			</Button>
			<AddSheet
				open={open}
				onOpen={setOpen}
				onAdd={(e) => set({ ...s, entries: [...s.entries, { ...e, id: Date.now() }] })}
			/>
		</div>
	);
}

function Used({ w }: { w: Work }) {
	const t = useT();
	const used = w.rows.filter((r) => r.entered > 0);
	if (!used.length) return null;
	return (
		<ul className="flex flex-col gap-3">
			{used.map((r) => (
				<li key={r.id} className="flex flex-col gap-1">
					<span className="flex flex-wrap justify-between gap-x-2 text-body">
						<span>{t(relief(r.id).name)}</span>
						<OfCap counted={r.counted} entered={r.entered} cap={r.cap} />
					</span>
					<Meter counted={r.counted} cap={r.cap} />
				</li>
			))}
		</ul>
	);
}

function Working({ w }: { w: Work }) {
	const t = useT();
	const rows: [L, Sen][] = [
		[l("Salary for the year", "Gaji setahun"), w.income],
		[l("Donations taken off", "Derma ditolak"), -w.gifts],
		[l("Reliefs taken off", "Pelepasan ditolak"), -(w.income - w.gifts - w.chargeable)],
		[l("Chargeable income", "Pendapatan bercukai"), w.chargeable],
		[l("Tax after your reliefs", "Cukai selepas pelepasan"), w.taxAfter],
		[l("PCB for the year", "PCB setahun"), w.pcbYear],
	];
	return (
		<Disclosure title={t(l("How it adds up", "Cara ia dikira"))}>
			<dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 text-body">
				{rows.map(([k, v]) => (
					<div key={k.en} className="contents">
						<dt>{t(k)}</dt>
						<dd className="text-end tabular-nums">{money(v)}</dd>
					</div>
				))}
			</dl>
		</Disclosure>
	);
}

function Know() {
	const t = useT();
	const points = [
		l("It's an estimate. LHDN decides what can be claimed.", "Ini anggaran. LHDN yang menentukan apa yang boleh dituntut."),
		l("Keep your receipts for 7 years.", "Simpan resit selama 7 tahun."),
		l("Reliefs not told to your employer, and donations, only count when you file.", "Pelepasan yang tidak dimaklumkan kepada majikan, dan derma, hanya dikira semasa memfailkan."),
		l("You may owe more instead if you had a bonus or other income, which Petawang doesn't count.", "Anda mungkin perlu membayar lebih jika ada bonus atau pendapatan lain, yang tidak dikira oleh Petawang."),
		l("Couples can't both claim the same child's relief in full.", "Suami isteri tidak boleh sama-sama menuntut pelepasan penuh bagi anak yang sama."),
	];
	return (
		<ul className="list-disc ps-5 text-small text-content-secondary">
			{points.map((p) => (
				<li key={p.en}>{t(p)}</li>
			))}
		</ul>
	);
}

const H2 = ({ children }: { children: string }) => <h2 className="text-title-sm">{children}</h2>;

// ————— A: long page —————

function VariantA({ s, set, w }: V) {
	const t = useT();
	return (
		<div className="flex flex-col gap-6 lg:grid lg:grid-cols-5 lg:items-start lg:gap-x-8">
			<div className="flex flex-col gap-6 lg:col-span-3">
				<Top s={s} set={set} />
				<Card>
					<Tp1 s={s} set={set} />
				</Card>
				<Card className="flex flex-col gap-3">
					<H2>{t(l("Already counted for you", "Sudah dikira untuk anda"))}</H2>
					<p className="text-small text-content-secondary">
						{t(l("From your details on Salary.", "Daripada butiran anda di Gaji."))}
					</p>
					<Automatic w={w} />
				</Card>
				<Card className="flex flex-col gap-3">
					<H2>{t(l("From Commitments", "Daripada Komitmen"))}</H2>
					<FromCommitments s={s} set={set} />
				</Card>
				<Card className="flex flex-col gap-3">
					<H2>{t(l(`Paid in ${s.year}`, `Dibayar pada ${s.year}`))}</H2>
					<p className="text-small text-content-secondary">
						{t(
							l(
								"One-off spending that isn't on Commitments: medical bills, course fees, gadgets, donations.",
								"Perbelanjaan sekali-sekala yang tiada dalam Komitmen: bil perubatan, yuran kursus, gajet, derma.",
							),
						)}
					</p>
					<Entries s={s} set={set} />
				</Card>
			</div>
			<div className="flex flex-col gap-6 lg:sticky lg:top-4 lg:col-span-2">
				<Hero w={w} s={s} />
				<Card className="flex flex-col gap-3">
					<H2>{t(l("Limits used", "Had yang digunakan"))}</H2>
					<Used w={w} />
				</Card>
				{s.hasSalary ? <Working w={w} /> : null}
				<Know />
			</div>
		</div>
	);
}

function YearChoice({ s, set }: { s: State; set: (s: State) => void }) {
	const t = useT();
	return (
		<RadioGroup
			label={t(l("Year of income", "Tahun pendapatan"))}
			description={t(
				l(
					"Income from 2025 was filed by April 2026; 2026's is filed in 2027. 2027 is added once its rules are law.",
					"Pendapatan 2025 difailkan sebelum April 2026; pendapatan 2026 difailkan pada 2027. 2027 ditambah setelah peraturannya menjadi undang-undang.",
				),
			)}
			value={String(s.year)}
			onChange={(v) => set({ ...s, year: Number(v) as State["year"] })}
			orientation="horizontal"
		>
			<Radio value="2025">2025</Radio>
			<Radio value="2026">2026</Radio>
		</RadioGroup>
	);
}

function Top({ s, set }: { s: State; set: (s: State) => void }) {
	const t = useT();
	return (
		<div className="flex flex-col gap-2">
			<h1 className="font-display text-title-lg">{t(l("Tax relief", "Pelepasan cukai"))}</h1>
			<p className="text-body text-content-secondary">
				{t(
					l(
						"What you paid this year that lowers your income tax, against each limit, and what might come back when you file.",
						"Bayaran tahun ini yang mengurangkan cukai pendapatan anda, berbanding setiap had, dan anggaran bayaran balik semasa memfailkan.",
					),
				)}
			</p>
			<YearChoice s={s} set={set} />
		</div>
	);
}

// ————— B: ledger —————

const SOURCE: Record<string, L> = {
	salary: l("Salary", "Gaji"),
	commitments: l("Commitments", "Komitmen"),
	here: l("Added here", "Ditambah di sini"),
};

function VariantB({ s, set, w }: V) {
	const t = useT();
	const [adding, setAdding] = useState<ReliefId | null>(null);
	const [showAll, setShowAll] = useState(false);
	const commitmentFor = (id: ReliefId) =>
		s.lines.filter((x) => s.answers[x.id] === id);
	const rows = w.rows.filter((r) => showAll || r.entered > 0 || commitmentFor(r.id).length);
	const asks = s.lines.filter((x) => CHOICES[x.kind].length > 0 && !s.answers[x.id]);
	return (
		<div className="flex flex-col gap-6 lg:grid lg:grid-cols-3 lg:items-start lg:gap-x-8">
			<div className="flex flex-col gap-4 lg:col-span-2">
				<Top s={s} set={set} />
				<Tp1 s={s} set={set} />
				{asks.length ? (
					<Card className="flex flex-col gap-3 border-2 border-content-primary">
						<H2>{t(l(`${asks.length} line from Commitments to check`, `${asks.length} baris daripada Komitmen untuk disemak`))}</H2>
						{asks.map((line) => (
							<LineQuestion key={line.id} line={line} s={s} set={set} />
						))}
					</Card>
				) : null}
				<table className="w-full border-collapse text-body">
					<thead>
						<tr className="border-b border-line-neutral text-start text-small text-content-secondary">
							<th className="py-2 text-start font-medium">{t(l("Relief", "Pelepasan"))}</th>
							<th className="hidden py-2 text-start font-medium sm:table-cell">{t(l("From", "Daripada"))}</th>
							<th className="py-2 text-end font-medium">{t(l("Counted", "Dikira"))}</th>
						</tr>
					</thead>
					<tbody>
						{w.automatic.map((a) => (
							<tr key={a.label.en} className="border-b border-line-neutral">
								<td className="py-2">{t(a.label)}</td>
								<td className="hidden py-2 text-small text-content-secondary sm:table-cell">{t(SOURCE.salary)}</td>
								<td className="py-2 text-end">
									<OfCap counted={a.amount} entered={a.amount} cap={a.cap} />
								</td>
							</tr>
						))}
						{rows.map((r) => {
							const lines = commitmentFor(r.id);
							const own = s.entries.filter((e) => e.relief === r.id);
							return (
								<tr key={r.id} className="border-b border-line-neutral align-top">
									<td className="py-2">
										<span className="block">{t(relief(r.id).name)}</span>
										<span className="block text-small text-content-secondary">
											{[...lines.map((x) => `${x.name} ${money(yearOf(x))}`), ...own.map((e) => `${e.name || t(SOURCE.here)} ${money(e.amount)}`)].join(" · ")}
										</span>
										<Meter counted={r.counted} cap={r.cap} />
									</td>
									<td className="hidden py-2 text-small text-content-secondary sm:table-cell">
										{[lines.length ? t(SOURCE.commitments) : "", own.length ? t(SOURCE.here) : ""].filter(Boolean).join(", ") || "—"}
									</td>
									<td className="py-2 text-end">
										<OfCap counted={r.counted} entered={r.entered} cap={r.cap} />
										<Button variant="tertiary" className="block min-h-0 px-0 ms-auto" onPress={() => setAdding(r.id)}>
											{t(l("Add", "Tambah"))}
										</Button>
									</td>
								</tr>
							);
						})}
					</tbody>
				</table>
				<Button variant="secondary" className="self-start" onPress={() => setShowAll(!showAll)}>
					{showAll
						? t(l("Show only what you use", "Papar yang digunakan sahaja"))
						: t(l(`Show all ${RELIEFS.length} reliefs`, `Papar kesemua ${RELIEFS.length} pelepasan`))}
				</Button>
				{adding ? (
					<AddSheet
						key={adding}
						open
						only={adding}
						onOpen={(o) => (o ? null : setAdding(null))}
						onAdd={(e) => set({ ...s, entries: [...s.entries, { ...e, id: Date.now() }] })}
					/>
				) : null}
			</div>
			<div className="flex flex-col gap-4 lg:sticky lg:top-4">
				<Hero w={w} s={s} />
				{s.hasSalary ? <Working w={w} /> : null}
				<Know />
			</div>
		</div>
	);
}

// ————— C: steps —————

function VariantC({ s, set, w }: V) {
	const t = useT();
	const [step, setStep] = useState(0);
	const steps: { title: L; body: React.ReactNode }[] = [
		{
			title: l("Your PCB", "PCB anda"),
			body: (
				<div className="flex flex-col gap-4">
					<Tp1 s={s} set={set} />
					<p className="text-small text-content-secondary">
						{t(l("Already counted for you, from Salary:", "Sudah dikira untuk anda, daripada Gaji:"))}
					</p>
					<Automatic w={w} />
				</div>
			),
		},
		{ title: l("Your commitments", "Komitmen anda"), body: <FromCommitments s={s} set={set} /> },
		{ title: l(`Paid in ${s.year}`, `Dibayar pada ${s.year}`), body: <Entries s={s} set={set} /> },
		{
			title: l("What might come back", "Anggaran bayaran balik"),
			body: (
				<div className="flex flex-col gap-4">
					<Hero w={w} s={s} />
					<Used w={w} />
					{s.hasSalary ? <Working w={w} /> : null}
					<Know />
				</div>
			),
		},
	];
	return (
		<div className="mx-auto flex w-full max-w-2xl flex-col gap-5">
			<Top s={s} set={set} />
			<ol className="flex gap-1" aria-label={t(l("Steps", "Langkah"))}>
				{steps.map((x, i) => (
					<li key={x.title.en} className="flex-1">
						<button
							type="button"
							onClick={() => setStep(i)}
							aria-current={i === step ? "step" : undefined}
							className={`w-full border-t-4 pt-1 text-start text-small ${i <= step ? "border-chart-takehome text-content-primary" : "border-line-neutral text-content-secondary"}`}
						>
							{i + 1}. {t(x.title)}
						</button>
					</li>
				))}
			</ol>
			<Card className="flex flex-col gap-4">
				<H2>{t(steps[step].title)}</H2>
				{steps[step].body}
			</Card>
			<div className="flex gap-2">
				{step > 0 ? (
					<Button variant="secondary" onPress={() => setStep(step - 1)}>
						{t(l("Back", "Kembali"))}
					</Button>
				) : null}
				{step < steps.length - 1 ? (
					<Button onPress={() => setStep(step + 1)}>{t(l("Next", "Seterusnya"))}</Button>
				) : null}
			</div>
			{step < steps.length - 1 && s.hasSalary ? (
				<p className="text-small text-content-secondary">
					{t(l(`So far: about ${money(w.refund)} might come back.`, `Setakat ini: kira-kira ${money(w.refund)} mungkin dikembalikan.`))}
				</p>
			) : null}
		</div>
	);
}

// ————— the page —————

type V = { s: State; set: (s: State) => void; w: Work };
const VARIANTS = [
	{ key: "A", name: "Long page" },
	{ key: "B", name: "Ledger" },
	{ key: "C", name: "Steps" },
];
const CASES = [
	{ key: "example", name: "Example" },
	{ key: "tp1", name: "Told employer (TP1)" },
	{ key: "nosalary", name: "No salary" },
	{ key: "nocommitments", name: "No commitments" },
];
const param = (k: string, d: string) =>
	new URLSearchParams(window.location.search).get(k) ?? d;

export function TaxReliefPrototype() {
	const href = usePageHref();
	const t = useT();
	const [variant, setVariant] = useState(() => param("variant", "A"));
	const [kase, setKase] = useState(() => param("case", "example"));
	const [s, set] = useState<State>(() => start(param("case", "example")));
	const go = (k: string, v: string) => {
		const u = new URL(window.location.href);
		u.searchParams.set(k, v);
		window.history.replaceState(null, "", u);
	};
	const w = work(s, t);
	const Variant = variant === "B" ? VariantB : variant === "C" ? VariantC : VariantA;
	return (
		<div className="flex min-h-full flex-col">
			<SiteHeader wordmark={<Wordmark href={href("/")} />} />
			<main className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-(--gutter-page) py-6 pb-24 lg:max-w-6xl">
				<Variant s={s} set={set} w={w} />
			</main>
			<SiteFooter />
			<Switcher
				variants={VARIANTS}
				variant={variant}
				onVariant={(k) => {
					setVariant(k);
					go("variant", k);
				}}
				cases={CASES}
				current={kase}
				onCase={(k) => {
					setKase(k);
					set(start(k));
					go("case", k);
				}}
			/>
		</div>
	);
}

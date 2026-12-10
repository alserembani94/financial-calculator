// PROTOTYPE (#197), throwaway: not for main, no tests. Copy is draft (final copy is #198).
// Question: how should the Commitments page work in the real app, and where does the add/edit form
// open? Three variants on /commitments (and /ms/commitments), switched with ?variant=A|B|C:
//   A "Sheet": the form opens in a dialog (a sheet on phones); laptop: list left, results right.
//   B "In place": the picker and form open inside the list; laptop: results across the top.
//   C "Steps": adding or editing is its own step, replacing the page; one column at every width.
// ?case= picks the person: example, nosalary, empty, ended (a finished loan + Salary's zakat),
// elsewhere (the Salary card and Your map's DSR and NDI cards). State lives in memory only.
import { useState } from "react";
import {
	BenchmarkScale,
	Button,
	Card,
	Dialog,
	Disclosure,
	Link,
	MeasureCard,
	MoneyField,
	Radio,
	RadioGroup,
	type Sen,
	Signal,
	type SignalTone,
	TextField,
	Wordmark,
} from "#/design-system";
import { formatRinggit } from "#/design-system/lib/money";
import { useLang, usePageHref } from "#/site/page-language";
import { SiteFooter } from "#/site/SiteFooter";
import { SiteHeader } from "#/site/SiteHeader";
import { Switcher } from "./Switcher";

type L = { en: string; ms: string };
const l = (en: string, ms: string): L => ({ en, ms });

type Group = "loan" | "pay";
type Kind =
	| "house"
	| "car"
	| "personal"
	| "card"
	| "bnpl"
	| "ptptn"
	| "otherloan"
	| "rent"
	| "insurance"
	| "otherpay";

const KINDS: {
	kind: Kind;
	group: Group;
	name: L;
	hint: L;
	ccris: "shows" | "may" | null;
}[] = [
	{
		kind: "house",
		group: "loan",
		name: l("House loan", "Pinjaman rumah"),
		hint: l("Monthly instalment", "Ansuran bulanan"),
		ccris: "shows",
	},
	{
		kind: "car",
		group: "loan",
		name: l("Car or motorbike loan", "Pinjaman kereta atau motosikal"),
		hint: l("Monthly instalment", "Ansuran bulanan"),
		ccris: "shows",
	},
	{
		kind: "personal",
		group: "loan",
		name: l("Personal loan", "Pinjaman peribadi"),
		hint: l("Monthly instalment", "Ansuran bulanan"),
		ccris: "shows",
	},
	{
		kind: "card",
		group: "loan",
		name: l("Credit card", "Kad kredit"),
		hint: l(
			"Amount owed on the latest statement",
			"Jumlah terhutang pada penyata terkini",
		),
		ccris: "shows",
	},
	{
		kind: "bnpl",
		group: "loan",
		name: l("Buy now, pay later", "Beli sekarang, bayar kemudian"),
		hint: l("Amount per payment", "Jumlah setiap bayaran"),
		ccris: "may",
	},
	{
		kind: "ptptn",
		group: "loan",
		name: l("PTPTN or study loan", "PTPTN atau pinjaman pendidikan"),
		hint: l("Monthly instalment", "Ansuran bulanan"),
		ccris: "shows",
	},
	{
		kind: "otherloan",
		group: "loan",
		name: l("Other loan", "Pinjaman lain"),
		hint: l("Amount each month", "Jumlah setiap bulan"),
		ccris: null,
	},
	{
		kind: "rent",
		group: "pay",
		name: l("Rent", "Sewa"),
		hint: l("Amount each month", "Jumlah setiap bulan"),
		ccris: null,
	},
	{
		kind: "insurance",
		group: "pay",
		name: l("Insurance or takaful", "Insurans atau takaful"),
		hint: l("Amount", "Jumlah"),
		ccris: null,
	},
	{
		kind: "otherpay",
		group: "pay",
		name: l("Other regular payment", "Bayaran tetap lain"),
		hint: l("Amount", "Jumlah"),
		ccris: null,
	},
];
const kindOf = (k: Kind) => KINDS.find((x) => x.kind === k) ?? KINDS[0];

interface Line {
	id: number;
	kind: Kind;
	name: string;
	/** What it counts a month, in sen. A card's is worked out from what's owed. */
	monthly: Sen;
	/** A card's amount owed. */
	owed?: Sen;
	fact?: L;
	ended?: L;
	fromSalary?: boolean;
}

const TAKE_HOME: Sen = 426_820;
const cardMonthly = (owed: Sen) => Math.max(Math.round(owed * 0.05), 5_000);

function linesFor(kase: string): Line[] {
	if (kase === "empty") return [];
	const base: Line[] = [
		{
			id: 1,
			kind: "car",
			name: "Myvi",
			monthly: 70_670,
			fact: l("Ends November 2033", "Tamat November 2033"),
		},
		{
			id: 2,
			kind: "ptptn",
			name: "",
			monthly: 17_813,
			fact: l("Taken from salary", "Dipotong daripada gaji"),
		},
		{
			id: 3,
			kind: "card",
			name: "",
			monthly: 15_000,
			owed: 300_000,
			fact: l(
				"5% of RM 3,000.00 owed, from your November 2026 statement",
				"5% daripada RM 3,000.00 terhutang, penyata November 2026",
			),
		},
		{
			id: 4,
			kind: "bnpl",
			name: "Phone",
			monthly: 12_000,
			fact: l("4 payments left", "Tinggal 4 bayaran"),
		},
		{ id: 5, kind: "rent", name: "Room in Setapak", monthly: 90_000 },
		{
			id: 6,
			kind: "insurance",
			name: "Medical card",
			monthly: 10_000,
			fact: l(
				"RM 1,200.00 a year, counted as RM 100.00 a month",
				"RM 1,200.00 setahun, dikira RM 100.00 sebulan",
			),
		},
	];
	if (kase === "ended")
		return [
			...base,
			{
				id: 7,
				kind: "personal",
				name: "Renovation",
				monthly: 43_333,
				ended: l(
					"Should have ended in November 2026. Not counted until you say.",
					"Sepatutnya tamat November 2026. Tidak dikira sehingga anda sahkan.",
				),
			},
			{ id: 8, kind: "otherpay", name: "", monthly: 12_000, fromSalary: true },
		];
	return base;
}

function useT() {
	const lang = useLang();
	return (x: L) => x[lang];
}

function lineName(line: Line, t: (x: L) => string) {
	if (line.fromSalary)
		return t(
			l(
				"Zakat, from your salary breakdown",
				"Zakat, daripada pecahan gaji anda",
			),
		);
	return line.name || t(kindOf(line.kind).name);
}

function totals(lines: Line[]) {
	const counted = lines.filter((x) => !x.ended);
	const loans = counted
		.filter((x) => kindOf(x.kind).group === "loan")
		.reduce((a, x) => a + x.monthly, 0);
	const pays = counted
		.filter((x) => kindOf(x.kind).group === "pay")
		.reduce((a, x) => a + x.monthly, 0);
	return { loans, pays };
}

const pct = (a: number, b: number) =>
	b === 0 ? 0 : Math.round((a / b) * 10_000) / 100;

// ————— results —————

function Hero({ lines, takeHome }: { lines: Line[]; takeHome: Sen | null }) {
	const t = useT();
	const { loans, pays } = totals(lines);
	if (takeHome === null)
		return (
			<div className="flex flex-col gap-2 rounded-card bg-surface-accent p-(--padding-card)">
				<p className="text-small text-content-secondary">
					{t(l("Your commitments a month", "Komitmen anda sebulan"))}
				</p>
				<p className="font-display text-title-lg">
					{formatRinggit(loans + pays)}
				</p>
				<p className="text-body text-content-secondary">
					{t(
						l(
							"Add your salary to compare these with your take-home.",
							"Masukkan gaji anda untuk membandingkannya dengan gaji bersih.",
						),
					)}{" "}
					<Link href="/salary">{t(l("Add your salary", "Masukkan gaji"))}</Link>
				</p>
			</div>
		);
	const left = takeHome - loans - pays;
	const seg = (w: number, cls: string) => (
		<span
			className={cls}
			style={{ width: `${Math.max(0, (w / takeHome) * 100)}%` }}
		/>
	);
	return (
		<div className="flex flex-col gap-2 rounded-card bg-surface-accent p-(--padding-card)">
			<p className="text-small text-content-secondary">
				{t(
					l("Left after commitments a month", "Baki selepas komitmen sebulan"),
				)}
			</p>
			<p className="font-display text-title-lg">{formatRinggit(left)}</p>
			<p className="text-small text-content-secondary">
				{t(
					l(
						`${pct(left, takeHome)}% of your take-home of ${formatRinggit(takeHome)}`,
						`${pct(left, takeHome)}% daripada gaji bersih ${formatRinggit(takeHome)}`,
					),
				)}
			</p>
			<div
				className="flex h-3.5 overflow-hidden rounded-full"
				aria-hidden="true"
			>
				{seg(loans, "bg-chart-epf")}
				{seg(pays, "bg-chart-socso")}
				{seg(left, "bg-chart-takehome")}
			</div>
			<dl className="grid grid-cols-[1fr_auto] gap-x-3 text-small">
				<dt>
					<span className="me-1.5 inline-block size-2.5 rounded-full bg-chart-epf" />
					{t(l("Loans and credit", "Pinjaman dan kredit"))}
				</dt>
				<dd className="text-end tabular-nums">{formatRinggit(loans)}</dd>
				<dt>
					<span className="me-1.5 inline-block size-2.5 rounded-full bg-chart-socso" />
					{t(l("Other monthly payments", "Bayaran bulanan lain"))}
				</dt>
				<dd className="text-end tabular-nums">{formatRinggit(pays)}</dd>
				<dt>
					<span className="me-1.5 inline-block size-2.5 rounded-full bg-chart-takehome" />
					{t(l("Left after these", "Baki selepas semua ini"))}
				</dt>
				<dd className="text-end tabular-nums font-semibold">
					{formatRinggit(left)}
				</dd>
			</dl>
		</div>
	);
}

function Dsr({
	lines,
	takeHome,
	level = 2,
}: {
	lines: Line[];
	takeHome: Sen;
	level?: 2 | 3;
}) {
	const t = useT();
	const { loans } = totals(lines);
	const dsr = pct(loans, takeHome);
	const tone: SignalTone = dsr > 60 ? "concern" : "clear";
	return (
		<MeasureCard
			headingLevel={level}
			title={t(l("Debt service ratio (DSR)", "Nisbah khidmat hutang (DSR)"))}
			value={`${dsr}%`}
			context={t(
				l(
					`${formatRinggit(loans)} of loans and credit ÷ ${formatRinggit(takeHome)} take-home`,
					`${formatRinggit(loans)} pinjaman dan kredit ÷ ${formatRinggit(takeHome)} gaji bersih`,
				),
			)}
			signal={{
				tone,
				label: t(
					tone === "concern"
						? l(
								"Above BNM's 60% high-leverage marker",
								"Melebihi penanda leveraj tinggi 60% BNM",
							)
						: l(
								"Below BNM's 60% high-leverage marker",
								"Di bawah penanda leveraj tinggi 60% BNM",
							),
				),
			}}
			scale={
				<BenchmarkScale
					min={0}
					max={100}
					value={Math.min(dsr, 100)}
					benchmark={60}
					concernSide="above"
					valueLabel={t(l("You", "Anda"))}
					benchmarkLabel="60%"
				/>
			}
			source={
				<p className="text-small text-content-secondary">
					{t(
						l(
							"Bank Negara Malaysia, Financial Stability Review, 1H 2024",
							"Bank Negara Malaysia, Kajian Kestabilan Kewangan, 1H 2024",
						),
					)}
				</p>
			}
		>
			<p className="text-small text-content-secondary">
				{t(
					l(
						"PIDM, Malaysia's deposit insurer, calls a DSR of 30% to 40% \"advisable\". It isn't a lending limit; lenders set their own.",
						'PIDM, perbadanan insurans deposit Malaysia, menyebut DSR 30% hingga 40% sebagai "advisable" (wajar). Ia bukan had pinjaman; setiap pemberi pinjaman menetapkan hadnya sendiri.',
					),
				)}
			</p>
			<p className="text-small text-content-secondary">
				{t(
					l(
						"Lenders usually work this out from the loans in your CCRIS report.",
						"Pemberi pinjaman biasanya mengiranya daripada pinjaman dalam laporan CCRIS anda.",
					),
				)}
			</p>
		</MeasureCard>
	);
}

function Ndi({
	lines,
	takeHome,
	level = 2,
}: {
	lines: Line[];
	takeHome: Sen;
	level?: 2 | 3;
}) {
	const t = useT();
	const { loans } = totals(lines);
	const ndi = takeHome - loans;
	const dsr = pct(loans, takeHome);
	const both = ndi < 100_000 && dsr > 60;
	const under = ndi < 100_000;
	return (
		<MeasureCard
			headingLevel={level}
			title={t(
				l("Net disposable income (NDI)", "Pendapatan boleh guna bersih (NDI)"),
			)}
			value={formatRinggit(ndi)}
			context={t(
				l(
					"Take-home less loans and credit",
					"Gaji bersih tolak pinjaman dan kredit",
				),
			)}
			signal={{
				tone: both ? "concern" : under ? "none" : "clear",
				label: t(
					both
						? l(
								"NDI under RM 1,000 with DSR above 60%: the pair BNM's analysis flags",
								"NDI bawah RM 1,000 dengan DSR melebihi 60%: gabungan yang ditanda dalam analisis BNM",
							)
						: under
							? l(
									"BNM's analysis looked at NDI under RM 1,000 together with a DSR above 60%",
									"Analisis BNM melihat NDI bawah RM 1,000 bersama DSR melebihi 60%",
								)
							: l(
									"Outside the group BNM's analysis flags",
									"Di luar kumpulan yang ditanda dalam analisis BNM",
								),
				),
			}}
			source={
				<p className="text-small text-content-secondary">
					{t(
						l(
							"Bank Negara Malaysia, Financial Stability Review, 1H 2024",
							"Bank Negara Malaysia, Kajian Kestabilan Kewangan, 1H 2024",
						),
					)}
				</p>
			}
		/>
	);
}

// ————— list —————

function CcrisTag({ kind }: { kind: Kind }) {
	const t = useT();
	const c = kindOf(kind).ccris;
	if (c === null) return null;
	return (
		<span
			className={`mt-1 inline-block rounded-chip border px-1.5 text-small text-content-secondary ${c === "may" ? "border-dashed border-line-neutral" : "border-line-neutral"}`}
		>
			{t(
				c === "shows"
					? l("Shows in CCRIS", "Tersenarai dalam CCRIS")
					: l("May not show in CCRIS", "Mungkin tiada dalam CCRIS"),
			)}
		</span>
	);
}

function LineRow({
	line,
	onEdit,
}: {
	line: Line;
	onEdit?: (line: Line) => void;
}) {
	const t = useT();
	return (
		<li className="flex items-start justify-between gap-3 border-t border-line-neutral py-3 first:border-t-0">
			<div className="flex min-w-0 flex-col items-start">
				{line.fromSalary ? (
					<span className="text-body">{lineName(line, t)}</span>
				) : (
					<Button
						variant="tertiary"
						className="min-h-0 px-0 text-start"
						onPress={() => onEdit?.(line)}
					>
						{lineName(line, t)}
					</Button>
				)}
				{line.fact ? (
					<span className="text-small text-content-secondary">
						{t(line.fact)}
					</span>
				) : null}
				{line.ended ? (
					<span className="mt-1 flex flex-col items-start gap-1">
						<Signal tone="none">{t(line.ended)}</Signal>
						<span className="flex gap-3 text-small">
							<Link href="#">{t(l("Still paying", "Masih membayar"))}</Link>
							<Link href="#">{t(l("Remove", "Buang"))}</Link>
						</span>
					</span>
				) : null}
				{line.fromSalary ? (
					<Link href="/salary" className="text-small">
						{t(l("Change it on Salary", "Ubah di halaman Gaji"))}
					</Link>
				) : (
					<CcrisTag kind={line.kind} />
				)}
			</div>
			<span
				className={`shrink-0 tabular-nums ${line.ended ? "text-content-secondary line-through" : ""}`}
			>
				{formatRinggit(line.monthly)}
			</span>
		</li>
	);
}

function Lists({
	lines,
	onEdit,
	slot,
	inlineEditId,
	inlineEdit,
	ccrisSummary = true,
}: {
	lines: Line[];
	onEdit: (line: Line) => void;
	slot?: React.ReactNode;
	inlineEditId?: number;
	inlineEdit?: React.ReactNode;
	ccrisSummary?: boolean;
}) {
	const t = useT();
	const { loans, pays } = totals(lines);
	const group = (g: Group) => lines.filter((x) => kindOf(x.kind).group === g);
	const loanLines = group("loan");
	const shows = loanLines.filter(
		(x) => kindOf(x.kind).ccris === "shows" && !x.ended,
	).length;
	const card = (g: Group, title: L, total: Sen) => (
		<Card>
			<h2 className="text-title-sm">{t(title)}</h2>
			{group(g).length === 0 ? (
				<p className="text-body text-content-secondary">
					{t(l("Nothing added yet.", "Belum ada lagi."))}
				</p>
			) : (
				<ul className="flex flex-col">
					{group(g).map((x) =>
						x.id === inlineEditId ? (
							<li key={x.id} className="py-2">
								{inlineEdit}
							</li>
						) : (
							<LineRow key={x.id} line={x} onEdit={onEdit} />
						),
					)}
				</ul>
			)}
			<p className="flex justify-between border-t border-line-neutral pt-2 font-semibold">
				<span>{t(l("Total a month", "Jumlah sebulan"))}</span>
				<span className="tabular-nums">{formatRinggit(total)}</span>
			</p>
			{g === "loan" && ccrisSummary && loanLines.length > 0 ? (
				<p className="text-small text-content-secondary">
					{t(
						l(
							`${shows} of your ${loanLines.length} loans and credit are the kind lenders see in your CCRIS report from Bank Negara Malaysia, with the last 12 months of repayments.`,
							`${shows} daripada ${loanLines.length} pinjaman dan kredit anda ialah jenis yang dilihat oleh pemberi pinjaman dalam laporan CCRIS anda daripada Bank Negara Malaysia, bersama rekod bayaran balik 12 bulan lepas.`,
						),
					)}{" "}
					<CcrisExplainerLink />
				</p>
			) : null}
		</Card>
	);
	return (
		<div className="flex flex-col gap-(--gap-stack)">
			{card("loan", l("Loans and credit", "Pinjaman dan kredit"), loans)}
			{card("pay", l("Other monthly payments", "Bayaran bulanan lain"), pays)}
			{slot}
		</div>
	);
}

function CcrisExplainerLink() {
	const t = useT();
	const [open, setOpen] = useState(false);
	return (
		<>
			<Button
				variant="tertiary"
				className="inline min-h-0 px-0"
				onPress={() => setOpen(true)}
			>
				{t(l("What is CCRIS?", "Apa itu CCRIS?"))}
			</Button>
			<Dialog
				isOpen={open}
				onOpenChange={setOpen}
				title={t(l("What is CCRIS?", "Apa itu CCRIS?"))}
				closeLabel={t(l("Close", "Tutup"))}
			>
				<div className="flex flex-col gap-2 text-body">
					<p>
						{t(
							l(
								"CCRIS (Central Credit Reference Information System) is Bank Negara Malaysia's record of the loans and credit people have with banks and some other lenders. For each one it keeps the amount, what's left to pay, and whether each of the last 12 monthly repayments was on time.",
								"CCRIS (Sistem Maklumat Rujukan Kredit Pusat) ialah rekod Bank Negara Malaysia tentang pinjaman dan kredit yang diambil daripada bank dan beberapa pemberi pinjaman lain. Bagi setiap satu, rekod ini menyimpan jumlah pinjaman, baki yang belum dibayar, dan sama ada setiap bayaran bulanan dalam 12 bulan lepas dibuat tepat pada masanya.",
							),
						)}
					</p>
					<ul className="list-disc ps-5">
						<li>
							{t(
								l(
									"It's a record, not a blacklist and not a score. Each lender makes its own decision.",
									"Ia hanya rekod, bukan senarai hitam dan bukan skor. Setiap pemberi pinjaman membuat keputusan sendiri.",
								),
							)}
						</li>
						<li>
							{t(
								l(
									"Anyone can see their own report for free on eCCRIS, Bank Negara Malaysia's website.",
									"Sesiapa sahaja boleh melihat laporan sendiri secara percuma di eCCRIS, laman web Bank Negara Malaysia.",
								),
							)}
						</li>
						<li>
							{t(
								l(
									"Petawang never sees your report.",
									"Petawang tidak pernah melihat laporan anda.",
								),
							)}
						</li>
					</ul>
					<Link href="/commitments">
						{t(l("Read the full guide", "Baca panduan penuh"))}
					</Link>
				</div>
			</Dialog>
		</>
	);
}

function CcrisCard({ lines }: { lines: Line[] }) {
	const t = useT();
	const loans = lines.filter(
		(x) => kindOf(x.kind).group === "loan" && !x.fromSalary,
	);
	const names = (c: "shows" | "may") =>
		loans
			.filter((x) => kindOf(x.kind).ccris === c)
			.map((x) => lineName(x, t))
			.join(" · ");
	return (
		<Card>
			<h2 className="text-title-sm">
				{t(
					l(
						"What lenders can see in CCRIS",
						"Apa yang dilihat pemberi pinjaman dalam CCRIS",
					),
				)}
			</h2>
			<p className="text-small text-content-secondary">
				{t(
					l(
						"By type of loan. Petawang doesn't see your report.",
						"Mengikut jenis pinjaman. Petawang tidak melihat laporan anda.",
					),
				)}{" "}
				<CcrisExplainerLink />
			</p>
			<p className="text-small font-semibold text-content-secondary">
				{t(
					l(
						"Shows in CCRIS, with 12 months of repayments",
						"Tersenarai dalam CCRIS, bersama 12 bulan bayaran balik",
					),
				)}
			</p>
			<p className="text-body">{names("shows") || "–"}</p>
			<p className="text-small font-semibold text-content-secondary">
				{t(l("May not show", "Mungkin tiada"))}
			</p>
			<p className="text-body">{names("may") || "–"}</p>
			<p className="text-small font-semibold text-content-secondary">
				{t(l("Not part of CCRIS", "Bukan sebahagian CCRIS"))}
			</p>
			<p className="text-body">
				{t(
					l(
						"Rent and insurance aren't loans.",
						"Sewa dan insurans bukan pinjaman.",
					),
				)}
			</p>
		</Card>
	);
}

function Guarantor() {
	const t = useT();
	return (
		<Card>
			<RadioGroup
				label={t(
					l(
						"Have you guaranteed a loan for someone else?",
						"Adakah anda penjamin pinjaman orang lain?",
					),
				)}
				defaultValue="no"
				orientation="horizontal"
				description={t(
					l(
						"A loan you guarantee shows in your CCRIS report too, though you don't pay it. It isn't counted here.",
						"Pinjaman yang anda jamin turut tersenarai dalam laporan CCRIS anda, walaupun anda tidak membayarnya. Ia tidak dikira di sini.",
					),
				)}
			>
				<Radio value="yes">{t(l("Yes", "Ya"))}</Radio>
				<Radio value="no">{t(l("No", "Tidak"))}</Radio>
			</RadioGroup>
		</Card>
	);
}

// ————— picker and form —————

function Picker({ onPick }: { onPick: (k: Kind) => void }) {
	const t = useT();
	const group = (g: Group, title: L) => (
		<div className="flex flex-col gap-1">
			<h3 className="text-small font-semibold text-content-secondary">
				{t(title)}
			</h3>
			<ul className="grid grid-cols-1 gap-1 sm:grid-cols-2">
				{KINDS.filter((k) => k.group === g).map((k) => (
					<li key={k.kind}>
						<Button
							variant="secondary"
							className="w-full justify-start"
							onPress={() => onPick(k.kind)}
						>
							{t(k.name)}
						</Button>
					</li>
				))}
			</ul>
		</div>
	);
	return (
		<div className="flex flex-col gap-4">
			{group(
				"loan",
				l(
					"Loans and credit · count in DSR",
					"Pinjaman dan kredit · dikira dalam DSR",
				),
			)}
			{group("pay", l("Other monthly payments", "Bayaran bulanan lain"))}
		</div>
	);
}

function Form({
	kind,
	line,
	onSave,
	onRemove,
	onCancel,
}: {
	kind: Kind;
	line?: Line;
	onSave: (x: { name: string; monthly: Sen; owed?: Sen }) => void;
	onRemove?: () => void;
	onCancel: () => void;
}) {
	const t = useT();
	const k = kindOf(kind);
	const [name, setName] = useState(line?.name ?? "");
	const [amount, setAmount] = useState<Sen | null>(
		line ? (line.owed ?? line.monthly) : null,
	);
	const [interest, setInterest] = useState("balance");
	const isLoan = ["house", "car", "personal", "ptptn", "otherloan"].includes(
		kind,
	);
	return (
		<div className="flex flex-col gap-4">
			<h3 className="text-title-sm">{t(k.name)}</h3>
			<TextField
				label={t(l("Name (optional)", "Nama (pilihan)"))}
				value={name}
				onChange={setName}
			/>
			<MoneyField
				label={t(k.hint)}
				value={amount}
				onChange={setAmount}
				description={
					kind === "card"
						? t(
								l(
									"Counted as the minimum payment: 5% of the amount owed or RM 50.00, whichever is higher.",
									"Dikira sebagai bayaran minimum: 5% daripada jumlah terhutang atau RM 50.00, yang mana lebih tinggi.",
								),
							)
						: t(
								l(
									"The amount on your statement or in your bank app.",
									"Jumlah pada penyata atau dalam aplikasi bank anda.",
								),
							)
				}
			/>
			{isLoan ? (
				<Disclosure
					title={t(
						l(
							"Add loan details (optional)",
							"Tambah butiran pinjaman (pilihan)",
						),
					)}
				>
					{kind === "car" || kind === "personal" ? (
						<RadioGroup
							label={t(
								l("How is interest charged?", "Bagaimana faedah dikira?"),
							)}
							value={interest}
							onChange={setInterest}
						>
							<Radio value="balance">
								{t(
									l(
										"On the balance: interest only on what you still owe. The rule for new car loans since June 2026.",
										"Atas baki: faedah hanya pada jumlah yang masih terhutang. Peraturan bagi pinjaman kereta baharu sejak Jun 2026.",
									),
								)}
							</Radio>
							<Radio value="flat">
								{t(
									l(
										"Flat rate: worked out once on the full amount. Most car loans signed before June 2026.",
										"Kadar rata: dikira sekali atas jumlah penuh. Kebanyakan pinjaman kereta sebelum Jun 2026.",
									),
								)}
							</Radio>
						</RadioGroup>
					) : null}
					<p className="text-small text-content-secondary">
						{t(
							l(
								"Amount borrowed, rate, tenure and first payment go here (as in the approved forms mockup).",
								"Jumlah dipinjam, kadar, tempoh dan bayaran pertama di sini (seperti mockup borang).",
							),
						)}
					</p>
				</Disclosure>
			) : null}
			{kind === "otherpay" ? (
				<p className="text-small text-content-secondary">
					{t(
						l(
							"Fixed payments you've agreed to keep making. Day-to-day spending such as food and petrol isn't counted here.",
							"Bayaran tetap yang anda setuju untuk terus bayar. Perbelanjaan harian seperti makanan dan minyak tidak dikira di sini.",
						),
					)}
				</p>
			) : null}
			<div className="flex flex-wrap gap-2">
				<Button
					isDisabled={amount === null}
					onPress={() =>
						amount !== null &&
						onSave({
							name,
							monthly: kind === "card" ? cardMonthly(amount) : amount,
							owed: kind === "card" ? amount : undefined,
						})
					}
				>
					{t(l("Save commitment", "Simpan komitmen"))}
				</Button>
				<Button variant="secondary" onPress={onCancel}>
					{t(l("Cancel", "Batal"))}
				</Button>
				{onRemove ? (
					<Button variant="tertiary" onPress={onRemove}>
						{t(l("Remove", "Buang"))}
					</Button>
				) : null}
			</div>
		</div>
	);
}

// ————— state shared by the variants —————

type Step =
	| { at: "page" }
	| { at: "pick" }
	| { at: "form"; kind: Kind; line?: Line };

function useCommitments(kase: string) {
	const [state, setState] = useState(() => ({ kase, lines: linesFor(kase) }));
	const lines = state.kase === kase ? state.lines : linesFor(kase);
	const set = (next: Line[]) => setState({ kase, lines: next });
	const save = (step: Step, x: { name: string; monthly: Sen; owed?: Sen }) => {
		if (step.at !== "form") return;
		if (step.line)
			set(
				lines.map((y) =>
					y.id === step.line?.id ? { ...y, ...x, fact: undefined } : y,
				),
			);
		else set([...lines, { id: Date.now(), kind: step.kind, ...x }]);
	};
	const remove = (id: number) => set(lines.filter((y) => y.id !== id));
	return { lines, save, remove };
}

interface VariantProps {
	kase: string;
	takeHome: Sen | null;
}

function Intro() {
	const t = useT();
	return (
		<div className="flex flex-col gap-2">
			<h1 className="font-display text-title-lg">
				{t(l("Your commitments", "Komitmen anda"))}
			</h1>
			<p className="text-body text-content-secondary">
				{t(
					l(
						"Your loans and other monthly payments, and what's left of your take-home after them.",
						"Pinjaman dan bayaran bulanan lain anda, dan baki gaji bersih selepas semuanya.",
					),
				)}
			</p>
		</div>
	);
}

function Results({
	lines,
	takeHome,
	ccris = false,
	row = false,
}: {
	lines: Line[];
	takeHome: Sen | null;
	ccris?: boolean;
	row?: boolean;
}) {
	return (
		<div
			className={`flex flex-col gap-(--gap-stack) ${row ? "lg:grid lg:grid-cols-3 lg:items-start" : ""}`}
		>
			<Hero lines={lines} takeHome={takeHome} />
			{takeHome !== null && lines.length > 0 ? (
				<>
					<Dsr lines={lines} takeHome={takeHome} />
					<Ndi lines={lines} takeHome={takeHome} />
				</>
			) : null}
			{ccris && lines.length > 0 ? (
				<div className="hidden lg:contents">
					<CcrisCard lines={lines} />
					<Guarantor />
				</div>
			) : null}
		</div>
	);
}

/** A: the form opens in a dialog (a sheet on phones). Laptop: list left, results right. */
function VariantA({ kase, takeHome }: VariantProps) {
	const t = useT();
	const { lines, save, remove } = useCommitments(kase);
	const [step, setStep] = useState<Step>({ at: "page" });
	const add = (
		<Button onPress={() => setStep({ at: "pick" })}>
			{t(l("Add a commitment", "Tambah komitmen"))}
		</Button>
	);
	return (
		<>
			<div className="flex flex-col gap-6 lg:grid lg:grid-cols-[3fr_2fr] lg:items-start">
				<div className="flex flex-col gap-6">
					<Intro />
					<div className="lg:hidden">
						<Hero lines={lines} takeHome={takeHome} />
					</div>
					<Lists
						lines={lines}
						onEdit={(line) => setStep({ at: "form", kind: line.kind, line })}
						slot={
							<div className="flex flex-col gap-(--gap-stack) lg:hidden">
								{lines.length > 0 ? <Guarantor /> : null}
							</div>
						}
					/>
					{add}
					<div className="flex flex-col gap-(--gap-stack) lg:hidden">
						{takeHome !== null && lines.length > 0 ? (
							<>
								<Dsr lines={lines} takeHome={takeHome} />
								<Ndi lines={lines} takeHome={takeHome} />
							</>
						) : null}
					</div>
				</div>
				<div className="hidden lg:flex lg:flex-col lg:gap-(--gap-stack) lg:pt-2">
					<Results lines={lines} takeHome={takeHome} ccris />
				</div>
			</div>
			<Dialog
				isOpen={step.at !== "page"}
				onOpenChange={(o) => !o && setStep({ at: "page" })}
				title={
					step.at === "pick"
						? t(l("Add a commitment", "Tambah komitmen"))
						: step.at === "form" && step.line
							? t(l("Edit commitment", "Ubah komitmen"))
							: t(l("Add a commitment", "Tambah komitmen"))
				}
				closeLabel={t(l("Close", "Tutup"))}
			>
				{step.at === "pick" ? (
					<Picker onPick={(kind) => setStep({ at: "form", kind })} />
				) : null}
				{step.at === "form" ? (
					<Form
						kind={step.kind}
						line={step.line}
						onCancel={() => setStep({ at: "page" })}
						onRemove={
							step.line
								? () => {
										remove(step.line?.id ?? 0);
										setStep({ at: "page" });
									}
								: undefined
						}
						onSave={(x) => {
							save(step, x);
							setStep({ at: "page" });
						}}
					/>
				) : null}
			</Dialog>
		</>
	);
}

/** B: the picker and form open inside the list. Laptop: results across the top, list below. */
function VariantB({ kase, takeHome }: VariantProps) {
	const t = useT();
	const { lines, save, remove } = useCommitments(kase);
	const [step, setStep] = useState<Step>({ at: "page" });
	const editing = step.at === "form" && step.line ? step.line.id : undefined;
	const form =
		step.at === "form" ? (
			<Card className="border-2 border-content-primary">
				<Form
					kind={step.kind}
					line={step.line}
					onCancel={() => setStep({ at: "page" })}
					onRemove={
						step.line
							? () => {
									remove(step.line?.id ?? 0);
									setStep({ at: "page" });
								}
							: undefined
					}
					onSave={(x) => {
						save(step, x);
						setStep({ at: "page" });
					}}
				/>
			</Card>
		) : null;
	return (
		<div className="flex flex-col gap-6">
			<Intro />
			<Results lines={lines} takeHome={takeHome} row />
			<div className="flex flex-col gap-6 lg:grid lg:grid-cols-[3fr_2fr] lg:items-start">
				<Lists
					lines={lines}
					onEdit={(line) => setStep({ at: "form", kind: line.kind, line })}
					inlineEditId={editing}
					inlineEdit={form}
					slot={
						step.at === "pick" ? (
							<Card className="border-2 border-content-primary">
								<h3 className="text-title-sm">
									{t(l("What kind of commitment?", "Jenis komitmen?"))}
								</h3>
								<Picker onPick={(kind) => setStep({ at: "form", kind })} />
								<Button
									variant="secondary"
									onPress={() => setStep({ at: "page" })}
								>
									{t(l("Cancel", "Batal"))}
								</Button>
							</Card>
						) : step.at === "form" && !step.line ? (
							form
						) : (
							<Button onPress={() => setStep({ at: "pick" })}>
								{t(l("Add a commitment", "Tambah komitmen"))}
							</Button>
						)
					}
				/>
				{lines.length > 0 ? (
					<div className="flex flex-col gap-(--gap-stack)">
						<CcrisCard lines={lines} />
						<Guarantor />
					</div>
				) : null}
			</div>
		</div>
	);
}

/** C: adding or editing is its own step that replaces the page. One column at every width. */
function VariantC({ kase, takeHome }: VariantProps) {
	const t = useT();
	const { lines, save, remove } = useCommitments(kase);
	const [step, setStep] = useState<Step>({ at: "page" });
	const back = (
		<Button
			variant="tertiary"
			className="self-start px-0"
			onPress={() =>
				setStep(
					step.at === "form" && !step.line ? { at: "pick" } : { at: "page" },
				)
			}
		>
			←{" "}
			{t(
				step.at === "form" && !step.line
					? l("Back to the list of kinds", "Kembali ke senarai jenis")
					: l("Back to your commitments", "Kembali ke komitmen anda"),
			)}
		</Button>
	);
	if (step.at === "pick")
		return (
			<div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
				{back}
				<h1 className="font-display text-title-lg">
					{t(l("Add a commitment", "Tambah komitmen"))}
				</h1>
				<p className="text-body text-content-secondary">
					{t(
						l(
							"Step 1 of 2: what kind is it?",
							"Langkah 1 daripada 2: apakah jenisnya?",
						),
					)}
				</p>
				<Picker onPick={(kind) => setStep({ at: "form", kind })} />
			</div>
		);
	if (step.at === "form")
		return (
			<div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
				{back}
				<h1 className="font-display text-title-lg">
					{t(
						step.line
							? l("Edit commitment", "Ubah komitmen")
							: l("Add a commitment", "Tambah komitmen"),
					)}
				</h1>
				{step.line ? null : (
					<p className="text-body text-content-secondary">
						{t(l("Step 2 of 2: the amount", "Langkah 2 daripada 2: jumlahnya"))}
					</p>
				)}
				<Card>
					<Form
						kind={step.kind}
						line={step.line}
						onCancel={() => setStep({ at: "page" })}
						onRemove={
							step.line
								? () => {
										remove(step.line?.id ?? 0);
										setStep({ at: "page" });
									}
								: undefined
						}
						onSave={(x) => {
							save(step, x);
							setStep({ at: "page" });
						}}
					/>
				</Card>
			</div>
		);
	return (
		<div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
			<Intro />
			<Results lines={lines} takeHome={takeHome} />
			<Lists
				lines={lines}
				onEdit={(line) => setStep({ at: "form", kind: line.kind, line })}
				slot={lines.length > 0 ? <Guarantor /> : null}
			/>
			<Button className="self-start" onPress={() => setStep({ at: "pick" })}>
				{t(l("Add a commitment", "Tambah komitmen"))}
			</Button>
		</div>
	);
}

/** The pieces on other pages (#191): Salary's card and Your map's two measure cards. */
function Elsewhere() {
	const t = useT();
	const lines = linesFor("example");
	const { loans, pays } = totals(lines);
	return (
		<div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
			<h1 className="font-display text-title-lg">
				{t(l("On other pages", "Di halaman lain"))}
			</h1>
			<p className="text-small text-content-secondary">
				{t(
					l(
						'Salary: one card near "What this adds up to by 60".',
						'Gaji: satu kad berhampiran "Jumlahnya menjelang umur 60".',
					),
				)}
			</p>
			<Card>
				<h2 className="text-title-sm">
					{t(
						l(
							"What's left after your commitments",
							"Baki selepas komitmen anda",
						),
					)}
				</h2>
				<p className="text-body text-content-secondary">
					{t(
						l(
							`${formatRinggit(loans)} a month goes to loans and credit, and ${formatRinggit(pays)} to other payments. ${formatRinggit(TAKE_HOME - loans - pays)} is left.`,
							`${formatRinggit(loans)} sebulan untuk pinjaman dan kredit, dan ${formatRinggit(pays)} untuk bayaran lain. Bakinya ${formatRinggit(TAKE_HOME - loans - pays)}.`,
						),
					)}
				</p>
				<Link href="/commitments">
					{t(l("See your commitments", "Lihat komitmen anda"))}
				</Link>
			</Card>
			<Card>
				<h2 className="text-title-sm">
					{t(
						l(
							"What's left after your commitments",
							"Baki selepas komitmen anda",
						),
					)}
				</h2>
				<p className="text-body text-content-secondary">
					{t(
						l(
							"Add your commitments to see what's left after them.",
							"Masukkan komitmen anda untuk melihat bakinya.",
						),
					)}
				</p>
				<Link href="/commitments">
					{t(l("Add your commitments", "Masukkan komitmen anda"))}
				</Link>
			</Card>
			<p className="text-small text-content-secondary">
				{t(
					l(
						"Your map: two more measure cards beside EPF, each linking to Commitments.",
						"Peta anda: dua lagi kad ukuran di sebelah KWSP, setiap satu dipautkan ke Komitmen.",
					),
				)}
			</p>
			<Dsr lines={lines} takeHome={TAKE_HOME} />
			<Ndi lines={lines} takeHome={TAKE_HOME} />
		</div>
	);
}

const VARIANTS = [
	{ key: "A", name: "Sheet" },
	{ key: "B", name: "In place" },
	{ key: "C", name: "Steps" },
];
const CASES = [
	{ key: "example", name: "Worked example" },
	{ key: "nosalary", name: "No salary saved" },
	{ key: "empty", name: "Nothing added" },
	{ key: "ended", name: "Loan ended + zakat" },
	{ key: "elsewhere", name: "Salary + Your map cards" },
];

const param = (k: string, d: string) =>
	new URLSearchParams(window.location.search).get(k) ?? d;

export function CommitmentsPrototype() {
	const href = usePageHref();
	const [variant, setVariant] = useState(() => param("variant", "A"));
	const [kase, setKase] = useState(() => param("case", "example"));
	const go = (k: string, v: string) => {
		const u = new URL(window.location.href);
		u.searchParams.set(k, v);
		window.history.replaceState(null, "", u);
	};
	const takeHome = kase === "nosalary" ? null : TAKE_HOME;
	const Variant =
		variant === "B" ? VariantB : variant === "C" ? VariantC : VariantA;
	return (
		<div className="flex min-h-full flex-col">
			<SiteHeader
				current="commitments"
				wordmark={<Wordmark href={href("/")} />}
			/>
			<main className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-(--gutter-page) py-6 pb-24 lg:max-w-6xl">
				{kase === "elsewhere" ? (
					<Elsewhere />
				) : (
					<Variant key={`${variant}-${kase}`} kase={kase} takeHome={takeHome} />
				)}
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
					go("case", k);
				}}
			/>
		</div>
	);
}

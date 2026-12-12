// PROTOTYPE (What you own, #284), throwaway: not for main, no tests. Copy, English and Malay, is draft.
// Question: what should the What you own page look like? Decisions it follows: map #275 (#276, #278,
// #279, #281, #282). Three variants on /what-you-own (and /ms/what-you-own), ?variant=A|B|C:
//   A "Summary and list": like Commitments; laptop: list left, results right.
//   B "Balance sheet": what you own and what you owe side by side, net worth as the bottom line.
//   C "Access buckets": a visual split first, then one card per access group.
// ?case=example|negative|nosalary|empty. Add or edit opens the picker and one of three form shapes
// (amount, units × price, EPF per account). State is in memory only.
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
	TextField,
	Wordmark,
} from "#/design-system";
import { useLang, usePageHref } from "#/site/page-language";
import { SiteFooter } from "#/site/SiteFooter";
import { SiteHeader } from "#/site/SiteHeader";
import {
	CASES,
	GROUP_COLOUR,
	GROUP_NAME,
	GROUPS,
	type Group,
	type Item,
	itemPath,
	KIND,
	KINDS,
	type Kind,
	type L,
	l,
	monthName,
	money,
	type Person,
	person,
	rm,
	stale,
	type Totals,
	totals,
	useT,
	valueOf,
} from "./shared";
import { Switcher } from "./Switcher";

type V = {
	p: Person;
	w: Totals;
	edit: (item: Item | "new") => void;
};

// ————— shared pieces —————

const H2 = ({ children }: { children: React.ReactNode }) => (
	<h2 className="font-display text-title-sm">{children}</h2>
);

function Top() {
	const t = useT();
	return (
		<div className="flex flex-col gap-2">
			<h1 className="font-display text-title-lg">{t(l("What you own", "Harta anda"))}</h1>
			<p className="text-body text-content-secondary">
				{t(
					l(
						"Add what you have in accounts, schemes, investments and things you own. What you owe comes from Commitments. Everything stays on this device.",
						"Tambah apa yang anda ada dalam akaun, skim, pelaburan dan barang milik anda. Jumlah yang anda berhutang diambil daripada Komitmen. Semuanya kekal pada peranti ini.",
					),
				)}
			</p>
		</div>
	);
}

function Hero({ w, p }: { w: Totals; p?: Person }) {
	const t = useT();
	return (
		<ResultFigure
			label={t(l("Net worth", "Nilai bersih"))}
			amount={w.net}
			headingLevel={2}
			context={
				<div className="flex flex-col gap-1">
					<p>
						{t(
							l(
								`What you own ${money(w.own)}, minus what you owe ${money(w.owe)}`,
								`Harta anda ${money(w.own)}, tolak jumlah yang anda berhutang ${money(w.owe)}`,
							),
						)}
					</p>
					<p className="flex justify-between gap-2">
						<span>{t(l("Without EPF", "Tanpa KWSP"))}</span>
						<span className="tabular-nums">{money(w.withoutEpf)}</span>
					</p>
					{p?.takeHome ? (
						<p className="flex justify-between gap-2 border-t border-line-neutral pt-1">
							<span>{t(l("Left this month after commitments and saving", "Baki bulan ini selepas komitmen dan simpanan"))}</span>
							<span className="tabular-nums">{money(p.takeHome - w.commitments - w.saving)}</span>
						</p>
					) : null}
					{w.net < 0 ? (
						<p>
							{t(
								l(
									"You owe more than you've listed as owned.",
									"Jumlah yang anda berhutang lebih daripada harta yang disenaraikan.",
								),
							)}
						</p>
					) : null}
				</div>
			}
		/>
	);
}

function SplitBar({ w, tall }: { w: Totals; tall?: boolean }) {
	const t = useT();
	if (!w.own) return null;
	return (
		<div className="flex flex-col gap-2">
			<div className={`flex w-full overflow-hidden rounded-md ${tall ? "h-10" : "h-3"}`} aria-hidden>
				{GROUPS.map((g) =>
					w.groups[g] ? (
						<div key={g} style={{ width: `${(w.groups[g] / w.own) * 100}%`, background: GROUP_COLOUR[g] }} />
					) : null,
				)}
			</div>
			<ul className="grid grid-cols-1 gap-1 text-small">
				{GROUPS.map((g) => (
					<li key={g} className="flex items-center justify-between gap-2">
						<span className="flex items-center gap-2">
							<span className="inline-block size-3 rounded-sm" style={{ background: GROUP_COLOUR[g] }} aria-hidden />
							{t(GROUP_NAME[g])}
						</span>
						<span className="tabular-nums">{money(w.groups[g])}</span>
					</li>
				))}
			</ul>
		</div>
	);
}

function ItemRow({ item, p, edit, compact }: { item: Item; p: Person; edit: V["edit"]; compact?: boolean }) {
	const t = useT();
	const lang = useLang();
	const k = KIND[item.kind];
	const loan = item.loanId ? p.loans.find((x) => x.id === item.loanId) : undefined;
	const path = itemPath(item, p.age, 60, { retire: 60, raise: 0, line: null, off: [] }, p.salary);
	const at60 = path?.at(-1);
	const matured = item.maturity && item.maturity < "2026-12";
	return (
		<li className="flex flex-col gap-1 border-b border-line-neutral py-3 last:border-b-0">
			<div className="flex items-start justify-between gap-3">
				<button type="button" onClick={() => edit(item)} className="text-start underline-offset-2 hover:underline">
					<span className="text-body font-medium">{item.name || t(k.name)}</span>
					{item.name ? <span className="block text-small text-content-secondary">{t(k.name)}</span> : null}
				</button>
				<span className="flex items-baseline gap-3">
					<span className="text-body tabular-nums">
						{item.kind === "epf" && valueOf(item) === 0 ? t(l("Not entered yet", "Belum dimasukkan")) : money(valueOf(item))}
					</span>
					<button type="button" onClick={() => edit(item)} className="text-small underline">
						{t(l("Edit", "Ubah"))}
					</button>
				</span>
			</div>
			{compact ? null : (
				<div className="flex flex-col gap-0.5 text-small text-content-secondary">
					{item.epf ? (
						<span>
							Persaraan {money(item.epf.p)} · Sejahtera {money(item.epf.s)} · Fleksibel {money(item.epf.f)}
						</span>
					) : null}
					{item.units ? (
						<span>
							{t(l(item.kind === "gold" ? `${item.units} g at ${money(rm(Number(item.price)))} a gram` : `${item.units} units at ${money(rm(Number(item.price)))}`, item.kind === "gold" ? `${item.units} g pada ${money(rm(Number(item.price)))} segram` : `${item.units} unit pada ${money(rm(Number(item.price)))}`))}
						</span>
					) : null}
					{loan ? (
						<span>
							{t(
								l(
									`Yours after the loan: ${money(valueOf(item) - (loan.owed ?? 0))} (owed ${money(loan.owed ?? 0)})`,
									`Milik anda selepas pinjaman: ${money(valueOf(item) - (loan.owed ?? 0))} (berhutang ${money(loan.owed ?? 0)})`,
								),
							)}
						</span>
					) : null}
					{matured ? (
						<span>
							{t(
								l(
									`Matured on ${monthName(item.maturity!, lang)}; assumed renewed at the same rate`,
									`Matang pada ${monthName(item.maturity!, lang)}; dianggap diperbaharui pada kadar yang sama`,
								),
							)}
						</span>
					) : null}
					{item.monthly ? (
						<span>{t(l(`Adding ${money(item.monthly)} a month`, `Menambah ${money(item.monthly)} sebulan`))}</span>
					) : null}
					{at60 ? (
						<span>
							{t(
								l(
									`At 60: about ${money(at60.mid)} in today's money`,
									`Pada umur 60: kira-kira ${money(at60.mid)} dalam nilai wang hari ini`,
								),
							)}
							{item.rate !== undefined && item.kind !== "fd"
								? t(l(` (at your rate of ${(item.rate / 100).toFixed(2)}%)`, ` (pada kadar anda ${(item.rate / 100).toFixed(2)}%)`))
								: ""}
						</span>
					) : k.projects ? (
						<span>{t(l("Add your own rate to see it at 60", "Masukkan kadar anda untuk melihatnya pada umur 60"))}</span>
					) : null}
					<span className={stale(item.asAt) ? "text-content-primary" : undefined}>
						{stale(item.asAt)
							? t(l(`Last updated ${monthName(item.asAt, lang)}. Worth checking.`, `Kali terakhir dikemas ${monthName(item.asAt, lang)}. Elok disemak.`))
							: t(l(`As at ${monthName(item.asAt, lang)}`, `Pada ${monthName(item.asAt, lang)}`))}
					</span>
				</div>
			)}
		</li>
	);
}

function OwnList({ p, edit, compact }: { p: Person; edit: V["edit"]; compact?: boolean }) {
	const t = useT();
	if (!p.items.length)
		return (
			<p className="text-body text-content-secondary">
				{t(l("Nothing added yet. Start with EPF or a bank account.", "Belum ada apa-apa. Mulakan dengan KWSP atau akaun bank."))}
			</p>
		);
	return (
		<ul className="flex flex-col">
			{p.items.map((item) => (
				<ItemRow key={item.id} item={item} p={p} edit={edit} compact={compact} />
			))}
		</ul>
	);
}

function OweList({ p, w }: { p: Person; w: Totals }) {
	const t = useT();
	return (
		<div className="flex flex-col gap-2">
			<ul className="flex flex-col">
				{p.loans.map((x) => (
					<li key={x.id} className="flex justify-between gap-3 border-b border-line-neutral py-2 last:border-b-0">
						<span className="text-body">
							{x.name || t(x.kind)}
							{x.name ? <span className="block text-small text-content-secondary">{t(x.kind)}</span> : null}
						</span>
						<span className="text-body tabular-nums">
							{x.owed === null ? (
								<span className="text-small text-content-secondary">{t(l("Amount owed not given", "Baki hutang tidak diberi"))}</span>
							) : (
								money(x.owed)
							)}
						</span>
					</li>
				))}
			</ul>
			{w.uncounted ? (
				<p className="text-small text-content-secondary">
					{t(
						l(
							`${w.uncounted} loan without an amount owed isn't counted.`,
							`${w.uncounted} pinjaman tanpa baki hutang tidak dikira.`,
						),
					)}{" "}
					<Link href="/commitments">{t(l("Add it on Commitments", "Tambahnya di Komitmen"))}</Link>
				</p>
			) : (
				<Link href="/commitments">{t(l("Change these on Commitments", "Ubahnya di Komitmen"))}</Link>
			)}
		</div>
	);
}

function Measures({ p, w }: { p: Person; w: Totals }) {
	const t = useT();
	const ratio = (n: number) => n.toFixed(1);
	return (
		<div className="flex flex-col gap-4">
			{w.months !== null ? (
				<div className="flex flex-col gap-1">
					<p className="flex justify-between gap-2 text-body">
						<span>{t(l("Months of commitments covered", "Bulan komitmen yang boleh ditampung"))}</span>
						<span className="tabular-nums">{t(l(`${ratio(w.months)} months`, `${ratio(w.months)} bulan`))}</span>
					</p>
					<p className="text-small text-content-secondary">
						{t(
							l(
								`Available now ${money(w.groups.now)} ÷ commitments ${money(w.commitments)} a month.`,
								`Boleh guna sekarang ${money(w.groups.now)} ÷ komitmen ${money(w.commitments)} sebulan.`,
							),
						)}
					</p>
				</div>
			) : null}
			{w.owe > 0 ? (
				<div className="flex flex-col gap-1">
					<p className="text-small font-medium">{t(l("Beside Malaysian households overall", "Berbanding isi rumah Malaysia keseluruhan"))}</p>
					<dl className="grid grid-cols-[1fr_auto_auto] gap-x-3 gap-y-1 text-body">
						<dt />
						<dd className="text-small text-content-secondary">{t(l("Yours", "Anda"))}</dd>
						<dd className="text-small text-content-secondary">{t(l("Households", "Isi rumah"))}</dd>
						<dt>{t(l("Financial assets to debt", "Aset kewangan berbanding hutang"))}</dt>
						<dd className="tabular-nums">{ratio(w.financial / w.owe)}×</dd>
						<dd className="tabular-nums">2.1×</dd>
						<dt>{t(l("Liquid financial assets to debt", "Aset kewangan cair berbanding hutang"))}</dt>
						<dd className="tabular-nums">{ratio((w.liquid / w.owe) * 100)}%</dd>
						<dd className="tabular-nums">131.3%</dd>
					</dl>
					<p className="text-small text-content-secondary">
						{t(
							l(
								"Households: BNM, Financial Stability Review 2H 2025 (end-2025, preliminary). A reference, not a target.",
								"Isi rumah: BNM, Tinjauan Kestabilan Kewangan 2H 2025 (akhir 2025, awalan). Rujukan, bukan sasaran.",
							),
						)}
					</p>
				</div>
			) : null}
			{p.takeHome ? (
				<dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 text-body">
					<dt>{t(l("Take-home pay", "Gaji bersih"))}</dt>
					<dd className="text-end tabular-nums">{money(p.takeHome)}</dd>
					<dt>{t(l("Commitments", "Komitmen"))}</dt>
					<dd className="text-end tabular-nums">−{money(w.commitments)}</dd>
					<dt>
						{t(l("Saving and investing", "Simpanan dan pelaburan"))}{" "}
						<span className="text-small text-content-secondary">
							({((w.saving / p.takeHome) * 100).toFixed(1)}%)
						</span>
					</dt>
					<dd className="text-end tabular-nums">−{money(w.saving)}</dd>
					<dt className="font-medium">{t(l("Left after saving and investing", "Baki selepas simpanan dan pelaburan"))}</dt>
					<dd className="text-end font-medium tabular-nums">{money(p.takeHome - w.commitments - w.saving)}</dd>
				</dl>
			) : (
				<p className="text-small text-content-secondary">
					{t(l("Add your salary to see this against your take-home.", "Masukkan gaji untuk melihatnya berbanding gaji bersih."))}{" "}
					<Link href="/salary">{t(l("Salary", "Gaji"))}</Link>
				</p>
			)}
		</div>
	);
}

function HowWorked() {
	const t = useT();
	return (
		<Disclosure title={t(l("How it's worked out", "Cara ia dikira"))}>
			<ul className="flex list-disc flex-col gap-1 ps-5 text-body">
				<li>{t(l("Each value is the one you typed, at its own date. Nothing is grown to today.", "Setiap nilai ialah yang anda taip, pada tarikhnya sendiri. Tiada yang dinaikkan ke hari ini."))}</li>
				<li>{t(l("EPF is split by account: Fleksibel is available now, Sejahtera is for set purposes, Persaraan is locked.", "KWSP dibahagi mengikut akaun: Fleksibel boleh guna sekarang, Sejahtera untuk tujuan tertentu, Persaraan terkunci."))}</li>
				<li>{t(l("Liquid, as BNM counts it: deposits, unit trusts and shares. Not EPF.", "Cair, seperti dikira BNM: deposit, unit amanah dan saham. Bukan KWSP."))}</li>
			</ul>
		</Disclosure>
	);
}

function AddButton({ edit }: { edit: V["edit"] }) {
	const t = useT();
	return <Button onPress={() => edit("new")}>{t(l("Add what you own", "Tambah harta"))}</Button>;
}

function SimLink() {
	const t = useT();
	return (
		<p className="text-small text-content-secondary">
			{t(l("Projections use retirement age 60.", "Unjuran menggunakan umur persaraan 60."))}{" "}
			<Link href="/simulator">{t(l("Try your own figures in the Simulator", "Cuba angka anda sendiri dalam Simulator"))}</Link>
		</p>
	);
}

// ————— A: summary and list —————

function VariantA({ p, w, edit }: V) {
	const t = useT();
	return (
		<div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
			<div className="lg:col-span-5">
				<Top />
			</div>
			<div className="flex flex-col gap-4 lg:order-2 lg:col-span-2">
				<div className="lg:sticky lg:top-4 lg:z-10">
					<Hero w={w} p={p} />
				</div>
				<Card className="flex flex-col gap-3">
					<H2>{t(l("By when you can use it", "Mengikut bila boleh digunakan"))}</H2>
					<SplitBar w={w} />
				</Card>
				<Card className="flex flex-col gap-3">
					<H2>{t(l("Against your commitments", "Berbanding komitmen anda"))}</H2>
					<Measures p={p} w={w} />
				</Card>
				<HowWorked />
			</div>
			<div className="flex flex-col gap-4 lg:order-1 lg:col-span-3">
				<Card className="flex flex-col gap-2">
					<div className="flex items-center justify-between gap-2">
						<H2>{t(l("What you own", "Harta anda"))}</H2>
						<span className="tabular-nums">{money(w.own)}</span>
					</div>
					<OwnList p={p} edit={edit} />
					<AddButton edit={edit} />
					<SimLink />
				</Card>
				<Card className="flex flex-col gap-2">
					<div className="flex items-center justify-between gap-2">
						<H2>{t(l("What you owe", "Jumlah yang anda berhutang"))}</H2>
						<span className="tabular-nums">{money(w.owe)}</span>
					</div>
					<OweList p={p} w={w} />
				</Card>
			</div>
		</div>
	);
}

// ————— B: balance sheet —————

function VariantB({ p, w, edit }: V) {
	const t = useT();
	return (
		<div className="flex flex-col gap-6">
			<Top />
			<div className="grid grid-cols-1 gap-4 md:grid-cols-2">
				<Card className="flex flex-col gap-2">
					<H2>{t(l("Own", "Milik"))}</H2>
					{GROUPS.map((g) => {
						const items = p.items.filter((i) => (i.kind === "epf" ? g === "locked" : i.kind === "prs" ? g === "locked" : KIND[i.kind].group === g));
						if (!items.length) return null;
						return (
							<section key={g} className="flex flex-col">
								<h3 className="flex items-center gap-2 pt-2 text-small font-medium text-content-secondary">
									<span className="inline-block size-2.5 rounded-sm" style={{ background: GROUP_COLOUR[g] }} aria-hidden />
									{t(GROUP_NAME[g])}
								</h3>
								<ul>
									{items.map((item) => (
										<ItemRow key={item.id} item={item} p={p} edit={edit} compact />
									))}
								</ul>
							</section>
						);
					})}
					{p.items.length ? null : <OwnList p={p} edit={edit} />}
					<p className="flex justify-between border-t-2 border-content-primary pt-2 text-body font-medium">
						<span>{t(l("Total owned", "Jumlah harta"))}</span>
						<span className="tabular-nums">{money(w.own)}</span>
					</p>
					<AddButton edit={edit} />
				</Card>
				<Card className="flex flex-col gap-2">
					<H2>{t(l("Owe", "Hutang"))}</H2>
					<OweList p={p} w={w} />
					<p className="mt-auto flex justify-between border-t-2 border-content-primary pt-2 text-body font-medium">
						<span>{t(l("Total owed", "Jumlah hutang"))}</span>
						<span className="tabular-nums">{money(w.owe)}</span>
					</p>
				</Card>
			</div>
			<Card className="flex flex-col gap-1">
				<p className="flex items-baseline justify-between gap-3">
					<span className="font-display text-title-sm">{t(l("Net worth", "Nilai bersih"))}</span>
					<span className="font-display text-title-lg tabular-nums">{money(w.net)}</span>
				</p>
				<p className="flex justify-between text-body text-content-secondary">
					<span>{t(l("Without EPF", "Tanpa KWSP"))}</span>
					<span className="tabular-nums">{money(w.withoutEpf)}</span>
				</p>
				{w.net < 0 ? (
					<p className="text-body">{t(l("You owe more than you've listed as owned.", "Jumlah yang anda berhutang lebih daripada harta yang disenaraikan."))}</p>
				) : null}
			</Card>
			<div className="grid grid-cols-1 gap-4 md:grid-cols-2">
				<Card className="flex flex-col gap-3">
					<H2>{t(l("By when you can use it", "Mengikut bila boleh digunakan"))}</H2>
					<SplitBar w={w} />
				</Card>
				<Card className="flex flex-col gap-3">
					<H2>{t(l("Against your commitments", "Berbanding komitmen anda"))}</H2>
					<Measures p={p} w={w} />
				</Card>
			</div>
			<SimLink />
			<HowWorked />
		</div>
	);
}

// ————— C: access buckets —————

function VariantC({ p, w, edit }: V) {
	const t = useT();
	const [open, setOpen] = useState<Group | null>(null);
	return (
		<div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
			<Top />
			<Hero w={w} p={p} />
			<Card className="flex flex-col gap-3">
				<H2>{t(l("By when you can use it", "Mengikut bila boleh digunakan"))}</H2>
				<SplitBar w={w} tall />
			</Card>
			<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
				{GROUPS.map((g) => {
					const items = p.items.filter((i) => {
						if (i.kind === "epf") return g !== "things";
						if (i.kind === "prs") return g === "locked" || g === "set";
						return KIND[i.kind].group === g;
					});
					return (
						<Card key={g} className="flex flex-col gap-2" style={{ borderTop: `6px solid ${GROUP_COLOUR[g]}` }}>
							<button
								type="button"
								className="flex items-baseline justify-between gap-2 text-start"
								onClick={() => setOpen(open === g ? null : g)}
								aria-expanded={open === g}
							>
								<span className="font-display text-title-sm">{t(GROUP_NAME[g])}</span>
								<span className="tabular-nums">{money(w.groups[g])}</span>
							</button>
							<p className="text-small text-content-secondary">
								{items.length
									? items.map((i) => i.name || t(KIND[i.kind].name)).join(", ")
									: t(l("Nothing here yet", "Belum ada"))}
							</p>
							{open === g ? (
								<ul>
									{items.map((item) => (
										<ItemRow key={item.id} item={item} p={p} edit={edit} />
									))}
								</ul>
							) : null}
						</Card>
					);
				})}
				<Card className="flex flex-col gap-2 sm:col-span-2" style={{ borderTop: "6px solid var(--color-content-secondary, #888)" }}>
					<p className="flex items-baseline justify-between gap-2">
						<span className="font-display text-title-sm">{t(l("What you owe", "Jumlah yang anda berhutang"))}</span>
						<span className="tabular-nums">−{money(w.owe)}</span>
					</p>
					<OweList p={p} w={w} />
				</Card>
			</div>
			<AddButton edit={edit} />
			<SimLink />
			<Card className="flex flex-col gap-3">
				<H2>{t(l("Against your commitments", "Berbanding komitmen anda"))}</H2>
				<Measures p={p} w={w} />
			</Card>
			<HowWorked />
		</div>
	);
}

// ————— add and edit —————

const PICK_ORDER: { title: L; kinds: Kind[] }[] = [
	{ title: l("Money and schemes", "Wang dan skim"), kinds: ["bank", "fd", "epf", "asnb", "th", "sspn", "prs"] },
	{ title: l("Investments", "Pelaburan"), kinds: ["unittrust", "shares", "gold", "otherinvest"] },
	{ title: l("Things", "Barang"), kinds: ["property", "vehicle", "other"] },
];

function Picker({ onPick, hasEpf }: { onPick: (k: Kind) => void; hasEpf: boolean }) {
	const t = useT();
	const [about, setAbout] = useState<Kind | null>(null);
	return (
		<div className="flex flex-col gap-4">
			{PICK_ORDER.map((sec) => (
				<section key={sec.title.en} className="flex flex-col gap-1">
					<h3 className="text-small font-medium text-content-secondary">{t(sec.title)}</h3>
					<ul className="flex flex-col">
						{sec.kinds.filter((k) => !(k === "epf" && hasEpf)).map((k) => (
							<li key={k} className="flex flex-col border-b border-line-neutral py-2 last:border-b-0">
								<div className="flex items-start justify-between gap-2">
									<button type="button" className="text-start" onClick={() => onPick(k)}>
										<span className="text-body font-medium">{t(KIND[k].name)}</span>
										<span className="block text-small text-content-secondary">{t(KIND[k].short)}</span>
									</button>
									<button
										type="button"
										className="shrink-0 text-small underline"
										aria-expanded={about === k}
										onClick={() => setAbout(about === k ? null : k)}
									>
										{t(l("What is this?", "Apakah ini?"))}
									</button>
								</div>
								{about === k ? (
									<div className="mt-2 flex flex-col gap-1 rounded-md bg-surface-sunken p-3 text-small">
										<p>{t(KIND[k].about)}</p>
										{KIND[k].check ? (
											<Link href={KIND[k].check!.href}>{t(KIND[k].check!.label)}</Link>
										) : null}
										<Link href="#">{t(l("More in the Savings and investments guides", "Lagi dalam panduan Simpanan dan pelaburan"))}</Link>
									</div>
								) : null}
							</li>
						))}
					</ul>
				</section>
			))}
		</div>
	);
}

function Form({ item, p, onSave, onRemove }: { item: Item; p: Person; onSave: (i: Item) => void; onRemove?: () => void }) {
	const t = useT();
	const [d, set] = useState<Item>(item);
	const k = KIND[d.kind];
	const total = valueOf(d);
	const loan = d.loanId ? p.loans.find((x) => x.id === d.loanId) : undefined;
	return (
		<div className="flex flex-col gap-4">
			{k.shape !== "epf" ? (
				<TextField
					label={t(l("Name (optional)", "Nama (pilihan)"))}
					description={t(l("Never the name of a platform or firm needed: just what helps you find it.", "Tidak perlu nama platform atau syarikat: cukup yang membantu anda mengenalinya."))}
					value={d.name}
					onChange={(v) => set({ ...d, name: v })}
				/>
			) : null}
			{k.shape === "amount" ? (
				<MoneyField
					label={
						d.kind === "property" || d.kind === "vehicle" || d.kind === "other"
							? t(l("What it would sell for today", "Harga jualan hari ini"))
							: t(l("Value", "Nilai"))
					}
					value={d.value ?? null}
					onChange={(v) => set({ ...d, value: v ?? undefined })}
				/>
			) : null}
			{k.shape === "units" ? (
				<div className="grid grid-cols-2 gap-3">
					<TextField
						label={d.kind === "gold" ? t(l("Grams", "Gram")) : t(l("Units", "Unit"))}
						inputMode="decimal"
						value={d.units ?? ""}
						onChange={(v) => set({ ...d, units: v })}
					/>
					<TextField
						label={d.kind === "gold" ? t(l("Price a gram (RM)", "Harga segram (RM)")) : t(l("Price a unit (RM)", "Harga seunit (RM)"))}
						inputMode="decimal"
						value={d.price ?? ""}
						onChange={(v) => set({ ...d, price: v })}
					/>
					<p className="col-span-2 flex justify-between text-body">
						<span>{t(l("Value", "Nilai"))}</span>
						<span className="tabular-nums">{money(total)}</span>
					</p>
					<p className="col-span-2 text-small text-content-secondary">
						{t(l("Up to 4 decimal places. Type the price you see today: Petawang doesn't look prices up.", "Sehingga 4 tempat perpuluhan. Taip harga yang anda lihat hari ini: Petawang tidak mencari harga."))}
					</p>
				</div>
			) : null}
			{k.shape === "epf" ? (
				<div className="flex flex-col gap-3">
					<p className="text-small text-content-secondary">
						{t(l("As your KWSP app shows them. Persaraan is shared with Your map.", "Seperti dalam aplikasi KWSP anda. Persaraan dikongsi dengan Peta anda."))}
					</p>
					{(["p", "s", "f"] as const).map((acc) => (
						<MoneyField
							key={acc}
							label={{ p: "Akaun Persaraan", s: "Akaun Sejahtera", f: "Akaun Fleksibel" }[acc]}
							value={d.epf?.[acc] ?? null}
							onChange={(v) => set({ ...d, epf: { p: 0, s: 0, f: 0, ...d.epf, [acc]: v ?? 0 } })}
						/>
					))}
					<p className="text-small text-content-secondary">
						{t(l("EPF always stays on the list. If an account is empty, leave it at 0.00.", "KWSP sentiasa kekal dalam senarai. Jika akaun kosong, biarkan pada 0.00."))}
					</p>
					<p className="flex justify-between text-body">
						<span>{t(l("Total", "Jumlah"))}</span>
						<span className="tabular-nums">{money(total)}</span>
					</p>
				</div>
			) : null}
			{d.kind === "property" ? (
				<RadioGroup
					label={t(l("Is there a loan on it?", "Adakah ia mempunyai pinjaman?"))}
					value={String(d.loanId ?? 0)}
					onChange={(v) => set({ ...d, loanId: Number(v) || undefined })}
				>
					{p.loans
						.filter((x) => x.kind.en === "House loan")
						.map((x) => (
							<Radio key={x.id} value={String(x.id)}>
								{x.name || t(x.kind)} {x.owed !== null ? `(${t(l("owed", "berhutang"))} ${money(x.owed)})` : ""}
							</Radio>
						))}
					<Radio value="0">{t(l("No loan", "Tiada pinjaman"))}</Radio>
				</RadioGroup>
			) : null}
			{loan ? (
				<p className="text-body">
					{t(l("Yours after the loan", "Milik anda selepas pinjaman"))}:{" "}
					<span className="tabular-nums">{money(total - (loan.owed ?? 0))}</span>
				</p>
			) : null}
			{d.kind === "fd" ? (
				<div className="grid grid-cols-2 gap-3">
					<TextField label={t(l("Rate a year (%)", "Kadar setahun (%)"))} inputMode="decimal" value={d.rate !== undefined ? (d.rate / 100).toFixed(2) : ""} onChange={(v) => set({ ...d, rate: Math.round(Number(v) * 100) })} />
					<TextField label={t(l("Matures (YYYY-MM)", "Matang (YYYY-MM)"))} value={d.maturity ?? ""} onChange={(v) => set({ ...d, maturity: v })} />
				</div>
			) : null}
			{k.projects && !k.record && d.kind !== "fd" ? (
				<TextField
					label={t(l("Your rate a year, % (optional)", "Kadar anda setahun, % (pilihan)"))}
					description={t(l("Petawang never suggests one. Without it, this item isn't projected.", "Petawang tidak mencadangkan kadar. Tanpanya, item ini tidak diunjurkan."))}
					inputMode="decimal"
					value={d.rate !== undefined ? (d.rate / 100).toFixed(2) : ""}
					onChange={(v) => set({ ...d, rate: v === "" ? undefined : Math.round(Number(v) * 100) })}
				/>
			) : null}
			{d.kind === "asnb" ? (
				<p className="rounded-md bg-surface-sunken p-3 text-small">
					{t(l("ASB paid 5.75 sen a unit for 2025 (PNB, 19 Dec 2025). Projection uses ASNB's own last 10 years.", "ASB membayar 5.75 sen seunit bagi 2025 (PNB, 19 Dis 2025). Unjuran menggunakan rekod 10 tahun ASNB sendiri."))}
				</p>
			) : null}
			{k.projects && d.kind !== "gold" ? (
				<MoneyField
					label={t(l("Adding a month (optional)", "Ditambah sebulan (pilihan)"))}
					description={d.kind === "epf" ? t(l("Voluntary contributions only (i-Topup or i-Simpan). Your salary's EPF is worked out from Salary.", "Caruman sukarela sahaja (i-Topup atau i-Simpan). KWSP daripada gaji dikira daripada Gaji."))
						: undefined}
					value={d.monthly ?? null}
					onChange={(v) => set({ ...d, monthly: v ?? undefined })}
				/>
			) : null}
			{d.kind === "prs" || d.kind === "sspn" || d.kind === "epf" ? (
				<MoneyField
					label={t(l("Paid in so far in 2026 (optional)", "Dibayar setakat ini pada 2026 (pilihan)"))}
					description={t(l("Used by the Tax relief page.", "Digunakan oleh halaman Pelepasan cukai."))}
					value={d.paidThisYear ?? null}
					onChange={(v) => set({ ...d, paidThisYear: v ?? undefined })}
				/>
			) : null}
			<TextField
				label={t(l("As at (YYYY-MM)", "Pada (YYYY-MM)"))}
				description={t(l("When the value was true. Today unless you change it.", "Bila nilai ini betul. Hari ini kecuali anda mengubahnya."))}
				value={d.asAt}
				onChange={(v) => set({ ...d, asAt: v })}
			/>
			<div className="flex flex-wrap gap-2">
				<Button onPress={() => onSave(d)}>{t(l("Save", "Simpan"))}</Button>
				{onRemove && d.kind !== "epf" ? (
					<Button variant="secondary" onPress={onRemove}>
						{t(l("Remove", "Buang"))}
					</Button>
				) : null}
			</div>
		</div>
	);
}

// ————— the page —————

const VARIANTS = [
	{ key: "A", name: "Summary and list" },
	{ key: "B", name: "Balance sheet" },
	{ key: "C", name: "Access buckets" },
];
const param = (k: string, d: string) => new URLSearchParams(window.location.search).get(k) ?? d;
const go = (k: string, v: string) => {
	const u = new URL(window.location.href);
	u.searchParams.set(k, v);
	window.history.replaceState(null, "", u);
};

export function WhatYouOwnPrototype({ embed }: { embed?: { variant: string; kase: string } } = {}) {
	const href = usePageHref();
	const t = useT();
	const [variant, setVariant] = useState(() => embed?.variant ?? param("variant", "A"));
	const [kase, setKase] = useState(() => embed?.kase ?? param("case", "example"));
	const [p, setP] = useState<Person>(() => person(embed?.kase ?? param("case", "example")));
	const [editing, setEditing] = useState<Item | "new" | null>(() => (param("open", "") === "picker" ? "new" : null));
	const [picked, setPicked] = useState<Kind | null>(() => (KINDS.includes(param("open", "") as Kind) ? (param("open", "") as Kind) : null));
	const w = totals(p);
	const Variant = variant === "B" ? VariantB : variant === "C" ? VariantC : VariantA;
	const open = editing !== null || picked !== null;
	const close = () => {
		setEditing(null);
		setPicked(null);
	};
	const current: Item | null =
		editing && editing !== "new"
			? editing
			: picked
				? { id: Date.now(), kind: picked, name: "", asAt: "2026-12" }
				: null;
	const save = (item: Item) => {
		const exists = p.items.some((i) => i.id === item.id);
		setP({ ...p, items: exists ? p.items.map((i) => (i.id === item.id ? item : i)) : [...p.items, item] });
		close();
	};
	return (
		<div className="flex min-h-full flex-col">
			{embed ? null : <SiteHeader wordmark={<Wordmark href={href("/")} />} />}
			<main className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-(--gutter-page) py-6 pb-24 lg:max-w-6xl">
				<Variant p={p} w={w} edit={(i) => (i === "new" ? setEditing("new") : setEditing(i))} />
			</main>
			{embed ? null : <SiteFooter />}
			<Dialog
				isOpen={open}
				onOpenChange={(o) => (o ? null : close())}
				title={current ? t(KIND[current.kind].name) : t(l("What do you want to add?", "Apa yang anda mahu tambah?"))}
				closeLabel={t(l("Close", "Tutup"))}
			>
				{current ? (
					<Form
						key={current.id}
						item={current}
						p={p}
						onSave={save}
						onRemove={
							editing && editing !== "new"
								? () => {
										setP({ ...p, items: p.items.filter((i) => i.id !== current.id) });
										close();
									}
								: undefined
						}
					/>
				) : (
					<Picker hasEpf={p.items.some((i) => i.kind === "epf")} onPick={(k) => { setEditing(null); setPicked(k); }} />
				)}
			</Dialog>
			{embed ? null : <Switcher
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
					setP(person(k));
					go("case", k);
				}}
			/>}
		</div>
	);
}

export type { Sen };

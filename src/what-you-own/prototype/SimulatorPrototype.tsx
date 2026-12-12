// PROTOTYPE (Simulator, #284), throwaway: not for main, no tests. Copy, English and Malay, is draft.
// Question: what should the Simulator look like? Decisions: #280 and ADR-0011 (PR 267). Two variants on
// /simulator (and /ms/simulator), ?variant=A|B:
//   A "Chart first": the chart leads, settings under it, then each item at the retirement age.
//   B "Settings beside": laptop: settings left, chart and a table of ages right.
// ?case=example (retire at 60, EPF benchmark shows) | early (retire at 50: no benchmark, EPF also at
// 55 and 60) | line (own line RM1.5m) | nosalary. Rates are illustrative (shared.tsx).
import { useState } from "react";
import {
	Button,
	Card,
	Checkbox,
	Disclosure,
	Link,
	MoneyField,
	NumberField,
	type Sen,
	TextField,
	Wordmark,
} from "#/design-system";
import { usePageHref } from "#/site/page-language";
import { SiteFooter } from "#/site/SiteFooter";
import { SiteHeader } from "#/site/SiteHeader";
import {
	BENCHMARK,
	type Item,
	itemPath,
	KIND,
	l,
	money,
	type Person,
	person,
	rm,
	type Settings,
	useT,
	valueOf,
} from "./shared";
import { Switcher } from "./Switcher";

type Path = { age: number; low: Sen; mid: Sen; high: Sen }[];
type Part = { item: Item; path: Path | null; own: boolean };

function work(p: Person, s: Settings) {
	const until = Math.max(s.retire, p.items.some((i) => i.kind === "epf") && s.retire < 60 ? 60 : s.retire);
	const parts: Part[] = p.items.map((item) => ({
		item,
		path: s.retire > p.age ? itemPath(item, p.age, until, s, p.salary) : null,
		own: item.rate !== undefined || s.rates?.[item.id] !== undefined,
	}));
	const on = parts.filter((x) => x.path && !s.off.includes(x.item.id));
	const total: Path = [];
	for (let a = p.age; a <= s.retire; a++) {
		const at = on.map((x) => x.path!.find((q) => q.age === a)!);
		total.push({
			age: a,
			low: at.reduce((n, q) => n + q.low, 0),
			mid: at.reduce((n, q) => n + q.mid, 0),
			high: at.reduce((n, q) => n + q.high, 0),
		});
	}
	const epf = parts.find((x) => x.item.kind === "epf")?.path ?? null;
	const reached = s.line ? total.find((q) => q.mid >= s.line!)?.age ?? null : null;
	return { parts, total, epf, until, reached };
}
type Work = ReturnType<typeof work>;

function Chart({ w, s, p }: { w: Work; s: Settings; p: Person }) {
	const t = useT();
	const H = 220;
	const W = 600;
	if (!w.total.length) return null;
	const showBench = s.retire === 60 && w.epf;
	const top =
		Math.max(
			...w.total.map((q) => q.high),
			s.line ?? 0,
			...(showBench ? BENCHMARK.map((b) => b.amount) : [0]),
		) * 1.1;
	const x = (age: number) => ((age - p.age) / Math.max(1, w.until - p.age)) * W;
	const y = (v: number) => H - (v / top) * H;
	const line = (path: Path, k: "low" | "mid" | "high") =>
		path.map((q, i) => `${i ? "L" : "M"}${x(q.age).toFixed(1)},${y(q[k]).toFixed(1)}`).join(" ");
	const band = (path: Path) =>
		`${line(path, "high")} ${[...path].reverse().map((q) => `L${x(q.age).toFixed(1)},${y(q.low).toFixed(1)}`).join(" ")} Z`;
	return (
		<figure className="flex flex-col gap-2">
			<svg viewBox={`-4 -8 ${W + 140} ${H + 28}`} className="w-full" role="img" aria-label={t(l("Projection chart", "Carta unjuran"))}>
				<path d={band(w.total)} fill="var(--app-chart-projection-band)" />
				<path d={line(w.total, "mid")} fill="none" stroke="var(--app-chart-projection)" strokeWidth={3} />
				{w.epf ? <path d={line(w.epf.filter((q) => q.age <= w.until), "mid")} fill="none" stroke="var(--app-chart-takehome)" strokeWidth={2} strokeDasharray="2 3" /> : null}
				<line x1={x(s.retire)} x2={x(s.retire)} y1={0} y2={H} stroke="currentColor" strokeOpacity={0.4} />
				<text x={x(s.retire) + 4} y={10} fontSize={12} fill="currentColor">
					{t(l(`Retire at ${s.retire}`, `Bersara pada ${s.retire}`))}
				</text>
				{s.line ? (
					<g>
						<line x1={0} x2={W} y1={y(s.line)} y2={y(s.line)} stroke="currentColor" strokeDasharray="6 4" />
						<text x={W + 6} y={y(s.line) + 4} fontSize={12} fill="currentColor">
							{t(l("Your amount", "Jumlah anda"))}
						</text>
					</g>
				) : null}
				{showBench
					? BENCHMARK.map((b) => (
							<g key={b.key}>
								<line x1={x(60) - 14} x2={x(60)} y1={y(b.amount)} y2={y(b.amount)} stroke="var(--app-chart-epf)" strokeWidth={2} />
								<text x={W + 6} y={y(b.amount) + 4} fontSize={11} fill="currentColor">
									{t(b.name)}
								</text>
							</g>
						))
					: null}
				<text x={0} y={H + 18} fontSize={12} fill="currentColor">{p.age}</text>
				<text x={W} y={H + 18} fontSize={12} fill="currentColor" textAnchor="end">{w.until}</text>
			</svg>
			<figcaption className="flex flex-wrap gap-x-4 gap-y-1 text-small text-content-secondary">
				<span>━ {t(l("Everything switched on, middle", "Semua yang dihidupkan, pertengahan"))}</span>
				<span>░ {t(l("Low to high", "Rendah hingga tinggi"))}</span>
				{w.epf ? <span>┅ {t(l("EPF on its own", "KWSP sahaja"))}</span> : null}
				{showBench ? (
					<span>
						{t(l("EPF's benchmark at 60 (KWSP, 2026 figure)", "Penanda aras KWSP pada umur 60 (KWSP, angka 2026)"))}
					</span>
				) : null}
			</figcaption>
		</figure>
	);
}

function Headline({ w, s, p }: { w: Work; s: Settings; p: Person }) {
	const t = useT();
	if (s.retire <= p.age)
		return (
			<p className="text-body">
				{t(l("Your retirement age has to be above your age. Change it to see a projection.", "Umur persaraan anda mesti melebihi umur anda. Ubahnya untuk melihat unjuran."))}
			</p>
		);
	const at = w.total.find((q) => q.age === s.retire)!;
	const epf = (age: number) => w.epf?.find((q) => q.age === age)?.mid;
	return (
		<div className="flex flex-col gap-1">
			<p className="text-small text-content-secondary">{t(l(`At ${s.retire}, in today's money`, `Pada umur ${s.retire}, dalam nilai wang hari ini`))}</p>
			<p className="font-display text-title-lg tabular-nums">{money(at.mid)}</p>
			<p className="text-small text-content-secondary">
				{t(l(`Between ${money(at.low)} and ${money(at.high)}`, `Antara ${money(at.low)} dan ${money(at.high)}`))}
			</p>
			{s.line ? (
				<p className="text-body">
					{t(l(`Amount to compare: ${money(s.line)}`, `Jumlah untuk dibandingkan: ${money(s.line)}`))}
					{w.reached && w.reached < s.retire
						? t(l(`; reached at ${w.reached} in the middle scenario`, `; dicapai pada umur ${w.reached} dalam senario pertengahan`))
						: ""}
				</p>
			) : null}
			{s.retire < 60 && w.epf ? (
				<p className="text-body">
					{t(
						l(
							`EPF keeps growing by dividends only: about ${money(epf(55) ?? 0)} at 55 and ${money(epf(60) ?? 0)} at 60.`,
							`KWSP terus bertambah dengan dividen sahaja: kira-kira ${money(epf(55) ?? 0)} pada umur 55 dan ${money(epf(60) ?? 0)} pada umur 60.`,
						),
					)}
				</p>
			) : null}
			{s.retire !== 60 && w.epf ? (
				<p className="text-small text-content-secondary">
					{t(l("EPF's benchmark is for age 60, so it shows only when the retirement age is 60.", "Penanda aras KWSP adalah untuk umur 60, jadi ia hanya ditunjukkan apabila umur persaraan ialah 60."))}
				</p>
			) : null}
		</div>
	);
}

function Controls({ s, set, p }: { s: Settings; set: (s: Settings) => void; p: Person }) {
	const t = useT();
	return (
		<div className="flex flex-col gap-4">
			<NumberField
				label={t(l("Retirement age", "Umur persaraan"))}
				description={t(l(`Above your age (${p.age}), up to 100.`, `Melebihi umur anda (${p.age}), sehingga 100.`))}
				value={s.retire}
				minValue={1}
				maxValue={100}
				onChange={(v) => set({ ...s, retire: Number.isNaN(v) ? s.retire : v })}
			/>
			{p.salary ? (
				<NumberField
					label={t(l("Salary increase a year (%)", "Kenaikan gaji setahun (%)"))}
					description={t(
						l(
							"For reference: Malaysia's median wage rose about 4.4% a year from 2016 to 2025 (DOSM). Not a forecast.",
							"Sebagai rujukan: gaji median Malaysia naik kira-kira 4.4% setahun dari 2016 hingga 2025 (DOSM). Bukan ramalan.",
						),
					)}
					value={s.raise / 100}
					minValue={0}
					maxValue={20}
					step={0.01}
					onChange={(v) => set({ ...s, raise: Number.isNaN(v) ? 0 : Math.round(v * 100) })}
				/>
			) : (
				<p className="text-body">
					{t(l("Add your salary to include EPF contributions.", "Masukkan gaji untuk memasukkan caruman KWSP."))}{" "}
					<Link href="/salary">{t(l("Salary", "Gaji"))}</Link>
				</p>
			)}
			<MoneyField
				label={t(l("Amount to compare with (optional)", "Jumlah untuk dibandingkan (pilihan)"))}
				description={t(
					l(
						"Any amount you have in mind, such as what you'd like to have by then, in today's money. The chart marks it and shows the age it's reached. Petawang doesn't say whether it's enough.",
						"Apa-apa jumlah yang anda fikirkan, contohnya jumlah yang anda harap ada pada masa itu, dalam nilai wang hari ini. Carta menandakannya dan menunjukkan umur ia dicapai. Petawang tidak menilai sama ada ia mencukupi.",
					),
				)}
				value={s.line}
				onChange={(v) => set({ ...s, line: v })}
			/>
			{s.line ? (
				<Button variant="secondary" onPress={() => set({ ...s, line: null })}>
					{t(l("Remove the amount", "Buang jumlah"))}
				</Button>
			) : null}
			<NumberField
				label={t(l("Inflation a year (%)", "Inflasi setahun (%)"))}
				description={t(l("Used to show everything in today's money. Starts at Malaysia's average (DOSM; placeholder figure here).", "Digunakan untuk menunjukkan semuanya dalam nilai wang hari ini. Bermula dengan purata Malaysia (DOSM; angka sementara di sini)."))}
				value={(s.inflation ?? 200) / 100}
				minValue={0}
				maxValue={20}
				step={0.01}
				onChange={(v) => set({ ...s, inflation: Number.isNaN(v) ? 200 : Math.round(v * 100) })}
			/>
			{s.extra && Object.keys(s.extra).length + Object.keys(s.rates ?? {}).length ? (
				<Button variant="secondary" onPress={() => set({ ...s, extra: {}, rates: {} })}>
					{t(l("Go back to What you own's figures", "Kembali kepada angka Harta anda"))}
				</Button>
			) : null}
			<p className="text-small text-content-secondary">
				{t(l("Assumes today's EPF rules for every year. Nothing is taken out before the retirement age.", "Menganggap peraturan KWSP hari ini untuk setiap tahun. Tiada pengeluaran sebelum umur persaraan."))}
			</p>
		</div>
	);
}

function Parts({ w, s, set }: { w: Work; s: Settings; set: (s: Settings) => void }) {
	const t = useT();
	return (
		<ul className="flex flex-col">
			{w.parts.map(({ item, path, own }) => {
				const k = KIND[item.kind];
				const at = path?.find((q) => q.age === s.retire);
				const included = path !== null && !s.off.includes(item.id);
				const extra = s.extra?.[item.id];
				const rate = s.rates?.[item.id];
				return (
					<li key={item.id} className="flex flex-col gap-2 border-b border-line-neutral py-3 last:border-b-0">
						<div className="flex items-start justify-between gap-3">
							{path ? (
								<Checkbox
									isSelected={included}
									onChange={(on) => set({ ...s, off: on ? s.off.filter((x) => x !== item.id) : [...s.off, item.id] })}
								>
									{item.name || t(k.name)}
								</Checkbox>
							) : (
								<span className="text-body">{item.name || t(k.name)}</span>
							)}
							<span className={`text-body tabular-nums ${included ? "" : "text-content-secondary"}`}>{at ? money(at.mid) : "—"}</span>
						</div>
						<p className="text-small text-content-secondary">
							{t(l(`Now ${money(valueOf(item))}`, `Kini ${money(valueOf(item))}`))}
							{item.monthly ? t(l(`, adding ${money(item.monthly)} a month`, `, menambah ${money(item.monthly)} sebulan`)) : ""}
							{" · "}
							{!k.projects
								? t(l("Not projected: a thing you own", "Tidak diunjurkan: barang milik anda"))
								: !path
									? t(l("No public record: add a rate below or on What you own", "Tiada rekod awam: masukkan kadar di bawah atau di Harta anda"))
									: own
										? t(l(`At ${rate !== undefined ? "a what-if" : "your"} rate of ${(((rate ?? item.rate) ?? 0) / 100).toFixed(2)}% a year`, `Pada kadar ${rate !== undefined ? "andaian" : "anda"} ${(((rate ?? item.rate) ?? 0) / 100).toFixed(2)}% setahun`))
										: item.kind === "epf"
											? t(l("EPF's last 10 years of dividends", "Dividen KWSP 10 tahun lepas"))
											: t(l("This scheme's own last 10 years", "Rekod 10 tahun skim ini sendiri"))}
							{" · "}
							<Link href="#">{t(l("Edit on What you own", "Ubah di Harta anda"))}</Link>
						</p>
						{k.projects ? (
							<Disclosure title={t(l("Try other numbers here", "Cuba angka lain di sini"))}>
								<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
									<MoneyField
										label={t(l("Extra a month", "Tambahan sebulan"))}
										value={extra ?? null}
										onChange={(v) => set({ ...s, extra: { ...s.extra, [item.id]: v ?? 0 } })}
									/>
									<TextField
										label={t(l("Rate a year (%)", "Kadar setahun (%)"))}
										inputMode="decimal"
										value={rate !== undefined ? String(rate / 100) : ""}
										onChange={(v) => {
											const next = { ...s.rates };
											if (v === "" || Number.isNaN(Number(v))) delete next[item.id];
											else next[item.id] = Math.round(Number(v) * 100);
											set({ ...s, rates: next });
										}}
									/>
								</div>
								<p className="pt-2 text-small text-content-secondary">
									{t(l("Only for trying out here: What you own keeps its own figures.", "Hanya untuk dicuba di sini: Harta anda kekal dengan angkanya sendiri."))}
								</p>
							</Disclosure>
						) : null}
					</li>
				);
			})}
		</ul>
	);
}

function Ages({ w, p, s }: { w: Work; p: Person; s: Settings }) {
	const t = useT();
	const ages = [...new Set([p.age + 5, p.age + 10, 55, s.retire, 60].filter((a) => a > p.age && a <= s.retire))].sort((a, b) => a - b);
	return (
		<table className="w-full text-body">
			<thead>
				<tr className="text-small text-content-secondary">
					<th className="text-start font-normal">{t(l("Age", "Umur"))}</th>
					<th className="text-end font-normal">{t(l("Low", "Rendah"))}</th>
					<th className="text-end font-normal">{t(l("Middle", "Pertengahan"))}</th>
					<th className="text-end font-normal">{t(l("High", "Tinggi"))}</th>
				</tr>
			</thead>
			<tbody>
				{ages.map((a) => {
					const q = w.total.find((x) => x.age === a)!;
					return (
						<tr key={a} className={a === s.retire ? "font-medium" : undefined}>
							<td>{a}</td>
							<td className="text-end tabular-nums">{money(q.low)}</td>
							<td className="text-end tabular-nums">{money(q.mid)}</td>
							<td className="text-end tabular-nums">{money(q.high)}</td>
						</tr>
					);
				})}
			</tbody>
		</table>
	);
}

function Top() {
	const t = useT();
	return (
		<div className="flex flex-col gap-2">
			<h1 className="font-display text-title-lg">{t(l("Simulator", "Simulator"))}</h1>
			<p className="text-body text-content-secondary">
				{t(
					l(
						"Try your own figures: a retirement age, a salary increase and an amount to compare with. It uses what you've added on What you own, in today's money. Your map keeps EPF's own assumptions.",
						"Cuba angka anda sendiri: umur persaraan, kenaikan gaji dan jumlah untuk dibandingkan. Ia menggunakan apa yang anda tambah di Harta anda, dalam nilai wang hari ini. Peta anda kekal dengan andaian KWSP sendiri.",
					),
				)}
			</p>
		</div>
	);
}

type V = { p: Person; s: Settings; set: (s: Settings) => void; w: Work };

function VariantA({ p, s, set, w }: V) {
	const t = useT();
	return (
		<div className="mx-auto flex w-full max-w-3xl flex-col gap-5">
			<Top />
			<Card className="flex flex-col gap-4">
				<Headline w={w} s={s} p={p} />
				{s.retire > p.age ? <Chart w={w} s={s} p={p} /> : null}
			</Card>
			<Card className="flex flex-col gap-3">
				<h2 className="font-display text-title-sm">{t(l("Your settings", "Tetapan anda"))}</h2>
				<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
					<Controls s={s} set={set} p={p} />
				</div>
			</Card>
			<Card className="flex flex-col gap-2">
				<h2 className="font-display text-title-sm">{t(l(`Each item at ${s.retire}`, `Setiap item pada umur ${s.retire}`))}</h2>
				<Parts w={w} s={s} set={set} />
			</Card>
		</div>
	);
}

function VariantB({ p, s, set, w }: V) {
	const t = useT();
	return (
		<div className="flex flex-col gap-5">
			<Top />
			<div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
				<Card className="flex flex-col gap-3 self-start lg:sticky lg:top-4">
					<h2 className="font-display text-title-sm">{t(l("Your settings", "Tetapan anda"))}</h2>
					<Controls s={s} set={set} p={p} />
				</Card>
				<div className="flex flex-col gap-5 lg:col-span-2">
					<Card className="flex flex-col gap-4">
						<Headline w={w} s={s} p={p} />
						{s.retire > p.age ? <Chart w={w} s={s} p={p} /> : null}
						{s.retire > p.age ? <Ages w={w} p={p} s={s} /> : null}
					</Card>
					<Card className="flex flex-col gap-2">
						<h2 className="font-display text-title-sm">{t(l("What's in it", "Kandungannya"))}</h2>
						<Parts w={w} s={s} set={set} />
					</Card>
				</div>
			</div>
		</div>
	);
}

const VARIANTS = [
	{ key: "A", name: "Chart first" },
	{ key: "B", name: "Settings beside" },
];
const SIM_CASES = [
	{ key: "example", name: "Retire at 60" },
	{ key: "early", name: "Retire at 50" },
	{ key: "line", name: "Amount to compare" },
	{ key: "nosalary", name: "No salary" },
];
const settingsFor = (k: string): Settings => ({
	extra: {},
	rates: {},
	retire: k === "early" ? 50 : 60,
	raise: k === "line" ? 300 : 0,
	line: k === "line" ? rm(1500000) : null,
	off: [],
});
const param = (k: string, d: string) => new URLSearchParams(window.location.search).get(k) ?? d;
const go = (k: string, v: string) => {
	const u = new URL(window.location.href);
	u.searchParams.set(k, v);
	window.history.replaceState(null, "", u);
};

export function SimulatorPrototype({ embed }: { embed?: { variant: string; kase: string } } = {}) {
	const href = usePageHref();
	const [variant, setVariant] = useState(() => embed?.variant ?? param("variant", "A"));
	const [kase, setKase] = useState(() => embed?.kase ?? param("case", "example"));
	const [s, set] = useState<Settings>(() => settingsFor(embed?.kase ?? param("case", "example")));
	const p = person(kase === "nosalary" ? "nosalary" : "example");
	const w = work(p, s);
	const Variant = variant === "B" ? VariantB : VariantA;
	return (
		<div className="flex min-h-full flex-col">
			{embed ? null : <SiteHeader wordmark={<Wordmark href={href("/")} />} />}
			<main className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-(--gutter-page) py-6 pb-24 lg:max-w-6xl">
				<Variant p={p} s={s} set={set} w={w} />
			</main>
			{embed ? null : <SiteFooter />}
			{embed ? null : <Switcher
				variants={VARIANTS}
				variant={variant}
				onVariant={(k) => {
					setVariant(k);
					go("variant", k);
				}}
				cases={SIM_CASES}
				current={kase}
				onCase={(k) => {
					setKase(k);
					set(settingsFor(k));
					go("case", k);
				}}
			/>}
		</div>
	);
}

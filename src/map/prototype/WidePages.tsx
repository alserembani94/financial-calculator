// PROTOTYPE (#408), throwaway. How the other pages could use the 80rem width: three layouts
// over grey blocks with real section names. Reading text is held to about 68 characters.
import type { Lang } from "./words";

export type PageId = "salary" | "commitments" | "tax" | "own" | "sim";
export type WideVariant = "A" | "B" | "C";

const PAGES: Record<
	PageId,
	{
		title: Record<Lang, string>;
		inputs: Record<Lang, string>;
		fields: number;
		result: Record<Lang, string>;
		amount: string;
		side: Record<Lang, string>;
	}
> = {
	salary: {
		title: { en: "Salary", ms: "Gaji" },
		inputs: { en: "Your details", ms: "Butiran anda" },
		fields: 4,
		result: { en: "Take-home", ms: "Gaji bersih" },
		amount: "RM 4,612.30",
		side: { en: "How PCB is worked out", ms: "Cara PCB dikira" },
	},
	commitments: {
		title: { en: "Commitments", ms: "Komitmen" },
		inputs: { en: "Your commitments", ms: "Komitmen anda" },
		fields: 5,
		result: { en: "Left after commitments", ms: "Baki selepas komitmen" },
		amount: "RM 2,762.30",
		side: { en: "What DSR and NDI mean", ms: "Maksud DSR dan NDI" },
	},
	tax: {
		title: { en: "Tax relief", ms: "Pelepasan cukai" },
		inputs: {
			en: "Reliefs you can claim",
			ms: "Pelepasan yang boleh dituntut",
		},
		fields: 8,
		result: { en: "Possible refund", ms: "Anggaran bayaran balik" },
		amount: "RM 620",
		side: { en: "Limits used", ms: "Had yang digunakan" },
	},
	own: {
		title: { en: "What you own", ms: "Apa yang anda miliki" },
		inputs: { en: "Your items", ms: "Item anda" },
		fields: 6,
		result: { en: "Net worth", ms: "Nilai bersih" },
		amount: "RM 74,900",
		side: { en: "By when you can use it", ms: "Bila boleh digunakan" },
	},
	sim: {
		title: { en: "Simulator", ms: "Simulator" },
		inputs: { en: "Settings", ms: "Tetapan" },
		fields: 4,
		result: { en: "At 60", ms: "Pada umur 60" },
		amount: "RM 612,400",
		side: { en: "Items included", ms: "Item yang dikira" },
	},
};

const PROSE = {
	en: "This paragraph stands in for the page's explanation. However wide the window gets, a line of reading text stays at about 65 to 70 characters, so the eye can find the start of the next line.",
	ms: "Perenggan ini mewakili penerangan halaman. Walau selebar mana tetingkap, satu baris teks bacaan kekal sekitar 65 hingga 70 aksara, supaya mata mudah mencari permulaan baris seterusnya.",
};

function Card({
	title,
	children,
	accent,
}: {
	title: string;
	children?: React.ReactNode;
	accent?: boolean;
}) {
	return (
		<section
			className={`rounded-card border border-line-neutral p-(--padding-card) ${accent ? "bg-surface-accent" : "bg-surface-elevated"}`}
		>
			<h2 className="text-title-sm">{title}</h2>
			{children}
		</section>
	);
}
function Fields({ n }: { n: number }) {
	return (
		<div className="mt-3 grid gap-3">
			{Array.from({ length: n }, (_, i) => (
				// biome-ignore lint/suspicious/noArrayIndexKey: placeholder blocks
				<div key={i} className="h-11 rounded-control bg-surface-neutral" />
			))}
		</div>
	);
}
function Result({ page, lang }: { page: PageId; lang: Lang }) {
	const p = PAGES[page];
	return (
		<Card title={p.result[lang]} accent>
			<p className="mt-2 font-numeric text-amount-hero tabular-nums">
				{p.amount}
			</p>
			<div className="mt-3 h-3 rounded-full bg-surface-neutral" />
			{page === "sim" && (
				<div className="mt-4 h-48 rounded-control bg-surface-neutral" />
			)}
		</Card>
	);
}

export function WidePage({
	page,
	variant,
	lang,
	wide,
}: {
	page: PageId;
	variant: WideVariant;
	lang: Lang;
	wide: boolean;
}) {
	const p = PAGES[page];
	const head = (
		<div className="max-w-[68ch]">
			<h1 className="font-display text-title-lg">{p.title[lang]}</h1>
			<p className="mt-2 text-content-secondary">{PROSE[lang]}</p>
		</div>
	);
	if (variant === "A")
		return (
			<div className="mx-auto max-w-2xl">
				{head}
				<div className="mt-6 grid gap-4">
					<Result page={page} lang={lang} />
					<Card title={p.inputs[lang]}>
						<Fields n={p.fields} />
					</Card>
					<Card title={p.side[lang]}>
						<p className="mt-2 max-w-[68ch] text-content-secondary">
							{PROSE[lang]}
						</p>
					</Card>
				</div>
			</div>
		);
	if (variant === "B")
		return (
			<div>
				{head}
				<div
					className={`mt-6 grid gap-4 ${wide ? "grid-cols-2 items-start" : ""}`}
				>
					<Card title={p.inputs[lang]}>
						<Fields n={p.fields} />
					</Card>
					<div className={`grid gap-4 ${wide ? "sticky top-4" : ""}`}>
						<Result page={page} lang={lang} />
						<Card title={p.side[lang]}>
							<p className="mt-2 max-w-[68ch] text-content-secondary">
								{PROSE[lang]}
							</p>
						</Card>
					</div>
				</div>
			</div>
		);
	return (
		<div>
			{head}
			<div
				className={`mt-6 grid gap-4 ${wide ? "grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)_minmax(0,1fr)] items-start" : ""}`}
			>
				<div className={wide ? "sticky top-4" : ""}>
					<Card title={p.inputs[lang]}>
						<Fields n={p.fields} />
					</Card>
				</div>
				<Result page={page} lang={lang} />
				<Card title={p.side[lang]}>
					<p className="mt-2 text-content-secondary">{PROSE[lang]}</p>
				</Card>
			</div>
		</div>
	);
}

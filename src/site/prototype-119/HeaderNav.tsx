// PROTOTYPE (#119), throwaway: variants E and F, from the owner's feedback on A–D.
// Phones and tablets (below lg, where the header is still a narrow column): wordmark, Edit details,
// an icon-only Menu button. E opens a drawer from the right; F the design system's bottom sheet.
// Laptop and wider (lg, 72.5rem): the main pages in the header (`SiteNav`), "How deductions work"
// a dropdown of its subpages, then Edit details, the language link and a display button.
// Words are placeholders in both languages; the Malay is not reviewed.
import { useRouterState } from "@tanstack/react-router";
import {
	Briefcase,
	Calculator,
	HeartPulse,
	Info,
	Languages,
	type LucideIcon,
	Map as MapIcon,
	Menu,
	Monitor,
	Moon,
	Receipt,
	ShieldCheck,
	Snail,
	Sparkles,
	Sun,
	SunMoon,
	X,
} from "lucide-react";
import type { ReactNode } from "react";
import {
	DialogTrigger,
	Heading,
	Label,
	Modal,
	ModalOverlay,
	Button as RACButton,
	Dialog as RACDialog,
	Link as RACLink,
	Radio,
	RadioGroup,
} from "react-aria-components";
import { Button, Dialog, Icon, Popover } from "#/design-system";
import { NavItem, NavMenu, SiteNav } from "#/design-system/components/SiteNav";
import type { MotionPreference } from "#/design-system/lib/motion";
import { motionStorageKey } from "#/design-system/lib/motion";
import { usePersistedPreference } from "#/design-system/lib/preference";
import { LanguageSwitch } from "../LanguageSwitch";
import { useLang, usePageHref, useWords } from "../page-language";
import { saveLanguage } from "../saved-language";
import { OTHER, twinHref } from "../twin-href";
import { SITE_WORDS } from "../words";

const W = {
	en: {
		menu: "Menu",
		close: "Close",
		pages: "Pages",
		settings: "Settings",
		language: "Language",
		appearance: "Appearance",
		motion: "Motion",
		display: "Change display",
		thisPage: "(this page)",
		themes: { device: "Device", light: "Light", dark: "Dark" },
		motions: { device: "Device", reduced: "Less", full: "Full" },
		deductions: "How deductions work",
		main: {
			salary: ["Salary", "Your take-home pay, line by line"],
			map: ["Your map", "Your EPF savings by 60"],
			about: ["About", "How Petawang works things out"],
		},
		schemes: {
			epf: ["EPF", "Retirement savings: your share and your employer's"],
			socso: ["SOCSO", "Cover for injury at work and disability"],
			eis: ["EIS", "Cover if you lose your job"],
			pcb: ["PCB", "Income tax taken from each month's pay"],
		},
	},
	ms: {
		menu: "Menu",
		close: "Tutup",
		pages: "Halaman",
		settings: "Tetapan",
		language: "Bahasa",
		appearance: "Rupa",
		motion: "Gerakan",
		display: "Tukar paparan",
		thisPage: "(halaman ini)",
		themes: { device: "Peranti", light: "Cerah", dark: "Gelap" },
		motions: { device: "Peranti", reduced: "Kurang", full: "Penuh" },
		deductions: "Cara potongan dikira",
		main: {
			salary: ["Gaji", "Gaji bersih anda, satu demi satu"],
			map: ["Peta anda", "Simpanan KWSP anda pada umur 60"],
			about: ["Tentang", "Cara Petawang mengira"],
		},
		schemes: {
			epf: ["KWSP", "Simpanan persaraan: bahagian anda dan majikan"],
			socso: ["PERKESO", "Perlindungan kecederaan kerja dan hilang upaya"],
			eis: ["SIP", "Perlindungan jika anda hilang kerja"],
			pcb: ["PCB", "Cukai pendapatan yang dipotong setiap bulan"],
		},
	},
} as const;

type MainKey = keyof typeof W.en.main;
type SchemeKey = keyof typeof W.en.schemes;
const MAIN: { key: MainKey; path: string; icon: LucideIcon }[] = [
	{ key: "salary", path: "/salary", icon: Calculator },
	{ key: "map", path: "/map", icon: MapIcon },
	{ key: "about", path: "/about", icon: Info },
];
const SCHEMES: { key: SchemeKey; path: string; icon: LucideIcon }[] = [
	{ key: "epf", path: "/epf", icon: ShieldCheck },
	{ key: "socso", path: "/socso", icon: HeartPulse },
	{ key: "eis", path: "/eis", icon: Briefcase },
	{ key: "pcb", path: "/pcb", icon: Receipt },
];

function useW() {
	return W[useLang()];
}

function usePath() {
	return useRouterState({ select: (s) => s.location.pathname });
}

const sectionHeading =
	"text-small font-semibold uppercase tracking-wide text-content-secondary";

/* ---------------------------------------------------------------- desktop */

/** Laptop and wider: the main pages, with the explainers as a dropdown between Your map and About. */
function DesktopNav() {
	const w = useW();
	const href = usePageHref();
	const path = usePath();
	const main = (k: MainKey) => {
		const p = MAIN.find((m) => m.key === k);
		const to = href(p?.path ?? "/");
		return (
			<NavItem href={to} isCurrent={path === to}>
				{w.main[k][0]}
			</NavItem>
		);
	};
	const current = SCHEMES.find((s) => href(s.path) === path)?.key;
	return (
		<SiteNav aria-label={w.pages} className="me-auto ms-4 max-lg:hidden">
			{main("salary")}
			{main("map")}
			<NavMenu
				label={w.deductions}
				currentLabel={w.thisPage}
				currentId={current}
				items={SCHEMES.map((s) => ({
					id: s.key,
					href: href(s.path),
					label: w.schemes[s.key][0],
					description: w.schemes[s.key][1],
					icon: s.icon,
				}))}
			/>
			{main("about")}
		</SiteNav>
	);
}

/** Laptop and wider: appearance and motion behind their own button, in a small popover. */
function DisplayButton() {
	const w = useW();
	return (
		<DialogTrigger>
			<Button
				variant="tertiary"
				className="text-small no-underline"
				data-proto-display
			>
				<Icon icon={SunMoon} />
				{w.display}
			</Button>
			<Popover placement="bottom end" className="w-76">
				<RACDialog
					aria-label={w.display}
					className="flex flex-col gap-4 p-4 outline-none"
				>
					<AppearanceChoice />
					<MotionChoice />
				</RACDialog>
			</Popover>
		</DialogTrigger>
	);
}

/* ------------------------------------------------------- compact choices */

function CompactChoice<T extends string>({
	label,
	value,
	onChange,
	options,
}: {
	label: string;
	value: T;
	onChange: (v: T) => void;
	options: { value: T; label: string; icon: LucideIcon }[];
}) {
	return (
		<RadioGroup
			value={value}
			onChange={(v) => onChange(v as T)}
			orientation="horizontal"
			className="flex flex-col gap-1.5"
		>
			<Label className="text-small font-semibold text-content-primary">
				{label}
			</Label>
			<div className="inline-flex w-fit gap-0.5 rounded-control border border-line-neutral p-0.5">
				{options.map((o) => (
					<Radio
						key={o.value}
						value={o.value}
						className="inline-flex h-9 cursor-default items-center gap-1.5 rounded-[calc(var(--radius-control)-2px)] px-2.5 text-small text-content-secondary outline-none transition-colors data-focus-visible:outline-2 data-focus-visible:outline-focus-ring data-hovered:bg-surface-neutral data-selected:bg-interactive-subtle data-selected:font-semibold data-selected:text-interactive-primary [&_svg]:size-4"
					>
						<o.icon aria-hidden="true" />
						{o.label}
					</Radio>
				))}
			</div>
		</RadioGroup>
	);
}

type Theme = "device" | "light" | "dark";

function AppearanceChoice() {
	const w = useW();
	const [theme, setTheme] = usePersistedPreference<Theme>({
		storageKey: "petawang-theme",
		attribute: "data-theme",
		allowed: ["device", "light", "dark"],
		fallback: "device",
	});
	return (
		<CompactChoice
			label={w.appearance}
			value={theme}
			onChange={setTheme}
			options={[
				{ value: "device", label: w.themes.device, icon: Monitor },
				{ value: "light", label: w.themes.light, icon: Sun },
				{ value: "dark", label: w.themes.dark, icon: Moon },
			]}
		/>
	);
}

function MotionChoice() {
	const w = useW();
	const [motion, setMotion] = usePersistedPreference<MotionPreference>({
		storageKey: motionStorageKey,
		attribute: "data-motion",
		allowed: ["device", "reduced", "full"],
		fallback: "device",
	});
	return (
		<CompactChoice
			label={w.motion}
			value={motion}
			onChange={setMotion}
			options={[
				{ value: "device", label: w.motions.device, icon: Monitor },
				{ value: "reduced", label: w.motions.reduced, icon: Snail },
				{ value: "full", label: w.motions.full, icon: Sparkles },
			]}
		/>
	);
}

/* ---------------------------------------------------------- drawer content */

/** The drawer's contents (E and F): main pages as tiles, the explainers as a compact list, settings. */
function DrawerContents() {
	const w = useW();
	const lang = useLang();
	const href = usePageHref();
	const path = usePath();
	const { LANGUAGE_NAMES } = useWords(SITE_WORDS);
	const other = OTHER[lang];
	return (
		<div className="flex flex-col gap-6 text-content-primary">
			<nav aria-label={w.pages}>
				<ul className="flex flex-col gap-2">
					{MAIN.map((p) => {
						const to = href(p.path);
						const current = path === to;
						return (
							<li key={p.key}>
								<RACLink
									href={to}
									aria-current={current ? "page" : undefined}
									className={`flex items-start gap-3 rounded-card border p-3 outline-none data-focus-visible:ring-2 data-hovered:bg-surface-neutral ${current ? "border-interactive-primary bg-interactive-subtle" : "border-line-neutral"}`}
								>
									<Icon icon={p.icon} className="mt-0.5" />
									<span className="flex flex-col">
										<span className="text-body font-semibold">
											{w.main[p.key][0]}
										</span>
										<span className="text-small text-content-secondary">
											{w.main[p.key][1]}
										</span>
									</span>
								</RACLink>
							</li>
						);
					})}
				</ul>
			</nav>
			<nav aria-label={w.deductions} className="flex flex-col gap-1">
				<h2 className={sectionHeading}>{w.deductions}</h2>
				<ul className="grid grid-cols-2 gap-x-2">
					{SCHEMES.map((s) => {
						const to = href(s.path);
						const current = path === to;
						return (
							<li key={s.key}>
								<RACLink
									href={to}
									aria-current={current ? "page" : undefined}
									className={`flex min-h-11 items-center gap-2 rounded-control px-2 text-small outline-none data-focus-visible:ring-2 data-hovered:bg-surface-neutral ${current ? "bg-interactive-subtle font-semibold text-interactive-primary" : "text-content-primary"}`}
								>
									<Icon
										icon={s.icon}
										size="small"
										className="text-content-secondary"
									/>
									{w.schemes[s.key][0]}
								</RACLink>
							</li>
						);
					})}
				</ul>
			</nav>
			<section className="flex flex-col gap-4 border-t border-line-neutral pt-4">
				<h2 className="sr-only">{w.settings}</h2>
				<div className="flex flex-col gap-1.5">
					<span className="text-small font-semibold">{w.language}</span>
					<a
						href={twinHref(lang, path)}
						lang={other}
						hrefLang={other}
						onClick={() => saveLanguage(other)}
						className="inline-flex min-h-11 w-fit items-center gap-1.5 text-small font-semibold text-interactive-primary underline underline-offset-4"
					>
						<Icon icon={Languages} />
						{LANGUAGE_NAMES[other].name}
					</a>
				</div>
				<AppearanceChoice />
				<MotionChoice />
			</section>
		</div>
	);
}

/* ----------------------------------------------------------------- phones */

function MenuButton() {
	const w = useW();
	return (
		<RACButton
			aria-label={w.menu}
			data-proto-trigger
			className="-me-2 grid size-11 place-items-center rounded-control text-content-primary outline-none data-focus-visible:ring-2 data-hovered:bg-surface-neutral [&_svg]:size-6"
		>
			<Menu aria-hidden="true" />
		</RACButton>
	);
}

/** E: a drawer from the right. */
function SideDrawer() {
	const w = useW();
	return (
		<DialogTrigger>
			<MenuButton />
			<ModalOverlay
				isDismissable
				className="fixed inset-0 z-50 bg-scrim transition-opacity data-entering:opacity-0"
			>
				<Modal className="fixed inset-y-0 right-0 flex w-[min(22rem,88vw)] flex-col border-s border-line-neutral bg-surface-elevated shadow-overlay outline-none transition-transform data-entering:translate-x-8">
					<RACDialog
						aria-label={w.menu}
						className="flex min-h-0 flex-1 flex-col outline-none"
					>
						<div className="flex items-center justify-between px-4 pt-3">
							<Heading slot="title" className="text-title-sm">
								{w.menu}
							</Heading>
							<RACButton
								slot="close"
								aria-label={w.close}
								className="-me-2 grid size-11 place-items-center rounded-control [&_svg]:size-5"
							>
								<X aria-hidden="true" />
							</RACButton>
						</div>
						<div className="min-h-0 flex-1 overflow-y-auto px-4 pt-3 pb-8">
							<DrawerContents />
						</div>
					</RACDialog>
				</Modal>
			</ModalOverlay>
		</DialogTrigger>
	);
}

/** F: the design system's sheet (a bottom sheet on phones, centred from 600px). */
function BottomDrawer() {
	const w = useW();
	return (
		<DialogTrigger>
			<MenuButton />
			<Dialog title={w.menu} closeLabel={w.close}>
				<DrawerContents />
			</Dialog>
		</DialogTrigger>
	);
}

/** E and F's end of the header. */
export function VariantEF({
	edit,
	drawer,
}: {
	edit: ReactNode;
	drawer: "side" | "bottom";
}) {
	return (
		<div className="flex items-center gap-2 lg:flex-1">
			<DesktopNav />
			{edit}
			<div className="flex items-center gap-1 max-lg:hidden">
				<LanguageSwitch />
				<DisplayButton />
			</div>
			<div className="lg:hidden">
				{drawer === "side" ? <SideDrawer /> : <BottomDrawer />}
			</div>
		</div>
	);
}

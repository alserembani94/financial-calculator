// PROTOTYPE (#119), throwaway: six ways (E and F in HeaderNav.tsx) to hold the header's controls, switched by `?variant=`
// (see variant.ts and PrototypeSwitcher.tsx). Every page's header renders `PrototypeHeaderEnd`.
// Edit details is in every header: on Salary it opens the form in place (as before); elsewhere it's
// a link to /salary#edit, which opens Salary's details form and moves to it. Words are hard-coded
// here in both languages; the Malay is a placeholder, not reviewed.
import { useRouterState } from "@tanstack/react-router";
import {
	Briefcase,
	Calculator,
	Check,
	HeartPulse,
	Info,
	Languages,
	LayoutGrid,
	type LucideIcon,
	Map as MapIcon,
	Menu,
	Receipt,
	Settings2,
	ShieldCheck,
	X,
} from "lucide-react";
import type { ReactNode } from "react";
import {
	DialogTrigger,
	Heading,
	Modal,
	ModalOverlay,
	Button as RACButton,
	Dialog as RACDialog,
	Link as RACLink,
} from "react-aria-components";
import {
	Button,
	Dialog,
	Icon,
	MotionSwitcher,
	Popover,
	ThemeSwitcher,
} from "#/design-system";
import { LanguageSwitch } from "../LanguageSwitch";
import { useLang, usePageHref, useWords } from "../page-language";
import { saveLanguage } from "../saved-language";
import { OTHER, twinHref } from "../twin-href";
import { SITE_WORDS } from "../words";
import { VariantEF } from "./HeaderNav";
import { useVariant } from "./variant";

const W = {
	en: {
		menu: "Menu",
		more: "More",
		close: "Close",
		settings: "Settings",
		pages: "Pages",
		language: "Language",
		edit: "Edit details",
		pagesList: {
			salary: ["Salary", "Your take-home pay, line by line"],
			map: ["Your map", "Your EPF savings by 60"],
			epf: ["EPF", "How EPF works"],
			socso: ["SOCSO", "How SOCSO works"],
			eis: ["EIS", "How EIS works"],
			pcb: ["PCB", "How PCB works"],
			about: ["About", "About Petawang"],
		},
	},
	ms: {
		menu: "Menu",
		more: "Lagi",
		close: "Tutup",
		settings: "Tetapan",
		pages: "Halaman",
		language: "Bahasa",
		edit: "Ubah butiran",
		pagesList: {
			salary: ["Gaji", "Gaji bersih anda, satu demi satu"],
			map: ["Peta anda", "Simpanan KWSP anda pada umur 60"],
			epf: ["KWSP", "Cara KWSP berfungsi"],
			socso: ["PERKESO", "Cara PERKESO berfungsi"],
			eis: ["SIP", "Cara SIP berfungsi"],
			pcb: ["PCB", "Cara PCB berfungsi"],
			about: ["Tentang", "Tentang Petawang"],
		},
	},
} as const;

type PageKey = keyof typeof W.en.pagesList;
const PAGES: { key: PageKey; path: string; icon: LucideIcon }[] = [
	{ key: "salary", path: "/salary", icon: Calculator },
	{ key: "map", path: "/map", icon: MapIcon },
	{ key: "epf", path: "/epf", icon: ShieldCheck },
	{ key: "socso", path: "/socso", icon: HeartPulse },
	{ key: "eis", path: "/eis", icon: Briefcase },
	{ key: "pcb", path: "/pcb", icon: Receipt },
	{ key: "about", path: "/about", icon: Info },
];

function useW() {
	return W[useLang()];
}

function usePath() {
	return useRouterState({ select: (s) => s.location.pathname });
}

const sectionHeading =
	"text-small font-semibold uppercase tracking-wide text-content-secondary";

/** The site's pages as a list (A, B, C's phone sheet). */
function PageList() {
	const w = useW();
	const href = usePageHref();
	const path = usePath();
	return (
		<nav aria-label={w.pages} className="flex flex-col gap-1">
			<h2 className={sectionHeading}>{w.pages}</h2>
			<ul className="flex flex-col">
				{PAGES.map((p) => {
					const to = href(p.path);
					const current = path === to;
					return (
						<li key={p.key}>
							<RACLink
								href={to}
								aria-current={current ? "page" : undefined}
								className={`flex min-h-11 items-center gap-3 rounded-control px-2 text-body outline-none data-focus-visible:ring-2 data-hovered:bg-surface-neutral ${current ? "bg-interactive-subtle font-semibold text-interactive-primary" : "text-content-primary"}`}
							>
								<Icon icon={p.icon} />
								{w.pagesList[p.key][0]}
							</RACLink>
						</li>
					);
				})}
			</ul>
		</nav>
	);
}

/** The pages inline in the header (C on desktop). */
function InlinePages() {
	const w = useW();
	const href = usePageHref();
	const path = usePath();
	return (
		<nav aria-label={w.pages} className="max-lg:hidden">
			<ul className="flex items-center gap-1">
				{PAGES.map((p) => {
					const to = href(p.path);
					const current = path === to;
					return (
						<li key={p.key}>
							<RACLink
								href={to}
								aria-current={current ? "page" : undefined}
								className={`flex min-h-11 items-center px-2 text-small font-semibold outline-none data-focus-visible:ring-2 data-hovered:underline ${current ? "text-interactive-primary underline decoration-2 underline-offset-8" : "text-content-secondary"}`}
							>
								{w.pagesList[p.key][0]}
							</RACLink>
						</li>
					);
				})}
			</ul>
		</nav>
	);
}

/** The pages as tiles with a line each (D). */
function PageTiles() {
	const w = useW();
	const href = usePageHref();
	const path = usePath();
	return (
		<nav aria-label={w.pages}>
			<ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
				{PAGES.map((p) => {
					const to = href(p.path);
					const current = path === to;
					return (
						<li key={p.key}>
							<RACLink
								href={to}
								aria-current={current ? "page" : undefined}
								className={`flex h-full flex-col gap-1 rounded-card border p-3 outline-none data-focus-visible:ring-2 data-hovered:bg-surface-neutral ${current ? "border-interactive-primary bg-interactive-subtle" : "border-line-neutral"}`}
							>
								<Icon icon={p.icon} />
								<span className="text-body font-semibold">
									{w.pagesList[p.key][0]}
								</span>
								<span className="text-small text-content-secondary">
									{w.pagesList[p.key][1]}
								</span>
							</RACLink>
						</li>
					);
				})}
			</ul>
		</nav>
	);
}

/** Both languages, each in its own name; the current one ticked, the other a link to the twin page. */
function LanguageChoice() {
	const lang = useLang();
	const w = useW();
	const { LANGUAGE_NAMES } = useWords(SITE_WORDS);
	const path = usePath();
	const other = OTHER[lang];
	const rows = (["en", "ms"] as const).map((l) => ({
		l,
		name: LANGUAGE_NAMES[l].name,
	}));
	return (
		<section className="flex flex-col gap-1">
			<h2 className={`${sectionHeading} flex items-center gap-1.5`}>
				<Icon icon={Languages} />
				{w.language} · Language
			</h2>
			<ul className="flex flex-col">
				{rows.map(({ l, name }) =>
					l === lang ? (
						<li
							key={l}
							lang={l}
							className="flex min-h-11 items-center gap-3 px-2 text-body font-semibold"
						>
							<Icon icon={Check} />
							{name}
						</li>
					) : (
						<li key={l}>
							<a
								href={twinHref(lang, path)}
								lang={other}
								hrefLang={other}
								onClick={() => saveLanguage(other)}
								className="flex min-h-11 items-center gap-3 rounded-control px-2 ps-10 text-body text-interactive-primary underline underline-offset-4 hover:bg-surface-neutral"
							>
								{name}
							</a>
						</li>
					),
				)}
			</ul>
		</section>
	);
}

function DisplayChoices() {
	const { DISPLAY } = useWords(SITE_WORDS);
	return (
		<>
			<ThemeSwitcher
				label={DISPLAY.appearance}
				deviceLabel={DISPLAY.themes.device}
				lightLabel={DISPLAY.themes.light}
				darkLabel={DISPLAY.themes.dark}
			/>
			<MotionSwitcher
				label={DISPLAY.motion}
				deviceLabel={DISPLAY.motions.device}
				reducedLabel={DISPLAY.motions.reduced}
				fullLabel={DISPLAY.motions.full}
			/>
		</>
	);
}

/** Everything in one column, pages first (A, B, C's phone sheet). */
function MenuContents({ pages = true }: { pages?: boolean }) {
	return (
		<div className="flex flex-col gap-6">
			{pages ? <PageList /> : null}
			<LanguageChoice />
			<DisplayChoices />
		</div>
	);
}

/** Edit details: opens the form in place on Salary, links to Salary's form elsewhere. */
function EditDetails({
	onEdit,
	tight = false,
}: {
	onEdit?: () => void;
	tight?: boolean;
}) {
	const w = useW();
	const href = usePageHref();
	if (onEdit)
		return (
			<Button
				variant="secondary"
				className={tight ? "px-3 max-sm:px-2" : "px-3"}
				onPress={onEdit}
			>
				{w.edit}
			</Button>
		);
	return (
		<RACLink
			href={`${href("/salary")}#edit`}
			className={`inline-flex h-12 min-h-11 items-center rounded-control border border-interactive-secondary ${tight ? "px-3 max-sm:px-2" : "px-3"} text-body font-semibold text-interactive-primary outline-none data-focus-visible:ring-2 data-hovered:bg-interactive-subtle`}
		>
			{w.edit}
		</RACLink>
	);
}

function VariantA({ edit }: { edit: ReactNode }) {
	const w = useW();
	return (
		<div className="flex items-center gap-1">
			{edit}
			<DialogTrigger>
				<Button
					variant="tertiary"
					className="gap-1 no-underline max-sm:-me-1"
					data-proto-trigger
				>
					<Icon icon={Menu} />
					{w.menu}
				</Button>
				<Popover
					placement="bottom end"
					className="w-80 max-w-[calc(100vw-2*var(--gutter-page))] overflow-y-auto"
				>
					<RACDialog aria-label={w.menu} className="p-4 outline-none">
						<MenuContents />
					</RACDialog>
				</Popover>
			</DialogTrigger>
		</div>
	);
}

function VariantB({ edit }: { edit: ReactNode }) {
	const w = useW();
	return (
		<div className="flex items-center gap-2">
			{edit}
			<DialogTrigger>
				<RACButton
					aria-label={w.menu}
					data-proto-trigger
					className="grid size-11 place-items-center rounded-control text-content-primary outline-none data-focus-visible:ring-2 data-hovered:bg-surface-neutral [&_svg]:size-6"
				>
					<Menu aria-hidden="true" />
				</RACButton>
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
									className="grid size-11 place-items-center rounded-control [&_svg]:size-5"
								>
									<X aria-hidden="true" />
								</RACButton>
							</div>
							<div className="min-h-0 flex-1 overflow-y-auto px-4 pt-2 pb-8">
								<MenuContents />
							</div>
						</RACDialog>
					</Modal>
				</ModalOverlay>
			</DialogTrigger>
		</div>
	);
}

function VariantC({ edit }: { edit: ReactNode }) {
	const w = useW();
	const { CONTROLS } = useWords(SITE_WORDS);
	return (
		<div className="flex items-center gap-1">
			<InlinePages />
			{edit}
			{/* Desktop: a small settings dropdown (language, appearance, motion). */}
			<DialogTrigger>
				<RACButton
					aria-label={w.settings}
					data-proto-trigger-desktop
					className="grid size-11 place-items-center rounded-control text-content-primary outline-none data-focus-visible:ring-2 data-hovered:bg-surface-neutral max-lg:hidden [&_svg]:size-5"
				>
					<Settings2 aria-hidden="true" />
				</RACButton>
				<Popover placement="bottom end" className="w-108 overflow-y-auto">
					<RACDialog aria-label={w.settings} className="p-4 outline-none">
						<MenuContents pages={false} />
					</RACDialog>
				</Popover>
			</DialogTrigger>
			{/* Phone: a bottom sheet with everything. */}
			<DialogTrigger>
				<Button
					variant="tertiary"
					className="gap-1 no-underline max-sm:-me-1 lg:hidden"
					data-proto-trigger
				>
					<Icon icon={Menu} />
					{w.menu}
				</Button>
				<Dialog title={w.menu} closeLabel={CONTROLS.close}>
					<MenuContents />
				</Dialog>
			</DialogTrigger>
		</div>
	);
}

/** D on phones: the other language's short name only, as a link (room for Edit details). */
function PhoneLanguage() {
	const lang = useLang();
	const { LANGUAGE_NAMES } = useWords(SITE_WORDS);
	const path = usePath();
	const other = OTHER[lang];
	return (
		<a
			href={twinHref(lang, path)}
			lang={other}
			hrefLang={other}
			aria-label={LANGUAGE_NAMES[other].name}
			onClick={() => saveLanguage(other)}
			className="grid min-h-11 min-w-11 place-items-center text-small font-semibold text-interactive-primary underline underline-offset-4 sm:hidden"
		>
			{LANGUAGE_NAMES[other].short}
		</a>
	);
}

function VariantD({ edit }: { edit: ReactNode }) {
	const w = useW();
	return (
		<div className="flex items-center gap-1">
			{edit}
			<span className="max-sm:hidden">
				<LanguageSwitch />
			</span>
			<PhoneLanguage />
			<DialogTrigger>
				<Button
					variant="tertiary"
					className="no-underline max-sm:-me-2 max-sm:min-w-11"
					data-proto-trigger
				>
					<Icon icon={LayoutGrid} />
					<span className="max-sm:sr-only">{w.more}</span>
				</Button>
				<ModalOverlay
					isDismissable
					className="fixed inset-0 z-50 bg-scrim transition-opacity data-entering:opacity-0"
				>
					<Modal className="fixed inset-x-0 top-0 max-h-[90dvh] overflow-y-auto rounded-b-card border-b border-line-neutral bg-surface-elevated shadow-overlay outline-none transition-transform data-entering:-translate-y-4">
						<RACDialog
							aria-label={w.more}
							className="mx-auto flex max-w-6xl flex-col gap-6 px-(--gutter-page) py-4 outline-none"
						>
							<div className="flex items-center justify-between">
								<Heading slot="title" className="text-title-sm">
									{w.more}
								</Heading>
								<RACButton
									slot="close"
									aria-label={w.close}
									className="grid size-11 place-items-center rounded-control [&_svg]:size-5"
								>
									<X aria-hidden="true" />
								</RACButton>
							</div>
							<PageTiles />
							<div className="grid gap-6 sm:grid-cols-2">
								<DisplayChoices />
							</div>
						</RACDialog>
					</Modal>
				</ModalOverlay>
			</DialogTrigger>
		</div>
	);
}

/**
 * The end of every page's header. `onEdit` is Salary's own Edit details (opens the form in place);
 * `showEdit` lets Salary hide it where the form is already on screen.
 */
export function PrototypeHeaderEnd({
	onEdit,
	showEdit = true,
}: {
	onEdit?: () => void;
	showEdit?: boolean;
}) {
	const variant = useVariant();
	const edit = showEdit ? (
		<EditDetails
			onEdit={onEdit}
			tight={variant === "D" || variant === "E" || variant === "F"}
		/>
	) : null;
	if (variant === "E") return <VariantEF edit={edit} drawer="side" />;
	if (variant === "F") return <VariantEF edit={edit} drawer="bottom" />;
	if (variant === "B") return <VariantB edit={edit} />;
	if (variant === "C") return <VariantC edit={edit} />;
	if (variant === "D") return <VariantD edit={edit} />;
	return <VariantA edit={edit} />;
}

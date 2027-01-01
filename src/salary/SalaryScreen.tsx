import { useRouter } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { LATEST_YEAR } from "#/breakdown";
import { CommitmentsOnSalary } from "#/commitments/Elsewhere";
import {
	Button,
	Card,
	isMotionReduced,
	MapSketch,
	PageRows,
	PageSide,
	VisuallyHidden,
	Wordmark,
} from "#/design-system";
import { LG_QUERY, useMediaQuery } from "#/design-system/lib/useMediaQuery";
import { UnsavedBand } from "#/prefill/UnsavedBand";
import type { Arrival } from "#/prefill/unsaved";
import { useLinkArrival } from "#/prefill/useLinkArrival";
import { usePageHref, useWords } from "#/site/page-language";
import { SiteFooter } from "#/site/SiteFooter";
import { EDIT_HASH, SiteHeader } from "#/site/SiteHeader";
import { ToolLinkLine } from "#/site/ToolLinkLine";
import { BREAKDOWN_ID, BreakdownView } from "./BreakdownView";
import { DetailsCard, FIELD_ID } from "./DetailsCard";
import { hasOtherPay } from "./facts";
import { SourcesSection } from "./SourcesSection";
import { useErrorTiming } from "./timing";
import { useSalary } from "./useSalary";
import { SALARY_WORDS } from "./words";

type FocusTarget = {
	id: string;
	/** For a move that scrolls first: the header's Edit details (§3). */
	preventScroll?: boolean;
};

/** Moves focus to an element by id once it's on the page. */
function focusById(id: string, preventScroll = false) {
	document.getElementById(id)?.focus({ preventScroll });
}

/**
 * Keeps the room above a scrolled-to target equal to the header's height while it sticks (§3).
 * Whether it sticks is the CSS's call (`tall:max-lg:sticky`), read back here, not repeated.
 */
function followHeaderHeight(header: HTMLElement) {
	const root = document.documentElement;
	const update = () => {
		root.style.scrollPaddingTop =
			getComputedStyle(header).position === "sticky"
				? `${header.offsetHeight}px`
				: "";
	};
	const observer = new ResizeObserver(update);
	observer.observe(header);
	window.addEventListener("resize", update);
	return () => {
		observer.disconnect();
		window.removeEventListener("resize", update);
		root.style.scrollPaddingTop = "";
	};
}

/**
 * The Salary section (spec #13): the Details, then the breakdown worked out from them, saved on
 * this device. No Calculate button: it follows the fields. Opened from a prefilled link, it shows
 * the link's details as unsaved details, with the band (#185).
 */
export function SalaryScreen() {
	// A prefilled link read in this tab starts the page over, with what it brought.
	const { arrival, count } = useLinkArrival();
	return <SalaryPage key={count} arrival={arrival} />;
}

function SalaryPage({ arrival }: { arrival: Arrival }) {
	const { DETAILS, EMPTY, outOfDate, SCREEN, summary, TO_TAX_RELIEF } =
		useWords(SALARY_WORDS);
	const href = usePageHref();
	const s = useSalary();
	// Wide screens (`lg`): the card sits on the left, always open, with no summary or button (§3).
	// The layout itself is CSS: the page's rows (#522), with the breakdown beside the card.
	const wide = useMediaQuery(LG_QUERY);
	const salaryTiming = useErrorTiming();
	const ageTiming = useErrorTiming();
	// From another page's Edit details (`/salary#edit`, #121): the form open, with focus in its
	// first field. Read once, as the page arrives, from the router's address. `warn: false` and
	// the window's address are only for unit tests that render this screen with no router
	// (`renderInApp`); the app always has one.
	const router = useRouter({ warn: false });
	const [asked] = useState(
		() =>
			(router ? router.history.location : window.location).hash === EDIT_HASH,
	);
	const [open, setOpen] = useState(!s.returnVisit || asked);
	const [cleared, setCleared] = useState(false);
	const [formKey, setFormKey] = useState(0);
	const [focusTarget, setFocusTarget] = useState<FocusTarget | null>(
		asked ? { id: FIELD_ID.salary } : null,
	);
	const [ageNoteOpen, setAgeNoteOpen] = useState(s.staleSince !== null);
	const [confirmingAge, setConfirmingAge] = useState(false);
	// Whether the breakdown will appear from the empty state during this visit, rather than be
	// there on load: only then is it announced and are the contour lines drawn in (§8). The
	// breakdown stays mounted until it's cleared, so each plays once.
	const [firstAppearance, setFirstAppearance] = useState(!s.returnVisit);
	// Cleared in another tab (#504): the form open, as on a first visit.
	const [emptied, setEmptied] = useState(s.emptied);
	if (s.emptied !== emptied) {
		setEmptied(s.emptied);
		setOpen(true);
		setAgeNoteOpen(false);
		setFirstAppearance(true);
	}
	const headerRef = useRef<HTMLElement>(null);
	const cardRef = useRef<HTMLDivElement>(null);

	// Then the hash goes, replacing this history entry (CR121-2): Back from here, and Forward or a
	// reload after that, show Salary as it is, not the form asked for once. Back then lands on the
	// page before with its scroll and heading focus (#44), as after any page.
	useEffect(() => {
		if (!asked) return;
		if (router) {
			const { pathname, search } = router.history.location;
			void router.navigate({
				href: `${pathname}${search}`,
				replace: true,
				resetScroll: false,
			});
		} else
			window.history.replaceState(
				window.history.state,
				"",
				`${window.location.pathname}${window.location.search}`,
			);
	}, [asked, router]);

	useEffect(() => {
		if (!focusTarget) return;
		focusById(focusTarget.id, focusTarget.preventScroll);
		setFocusTarget(null);
	}, [focusTarget]);

	useEffect(() => {
		const header = headerRef.current;
		if (!header) return;
		return followHeaderHeight(header);
	}, []);

	/**
	 * Done: closes the form, unless salary or age needs fixing (§3). "Cleared from this device" goes
	 * with it: it stays through the edits after a clear, so the form doesn't move up under the
	 * cursor at the first one (#454). Wide screens have no Done: there it goes once focus leaves the
	 * card (`onLeave`), where nothing under the cursor moves (CR454-1).
	 */
	const done = (): boolean => {
		if (s.salaryBad || s.ageBad) {
			salaryTiming.reveal();
			ageTiming.reveal();
			setFocusTarget({ id: s.salaryBad ? FIELD_ID.salary : FIELD_ID.age });
			return false;
		}
		setOpen(false);
		setCleared(false);
		return true;
	};

	const editFromHeader = () => {
		setOpen(true);
		cardRef.current?.scrollIntoView({
			block: "start",
			behavior: isMotionReduced() ? "auto" : "smooth",
		});
		// Once the form is on the page; without scrolling, so the smooth scroll isn't cut short.
		setFocusTarget({ id: FIELD_ID.salary, preventScroll: true });
	};

	const hasBreakdown = s.result !== null;
	const showHeaderButton = hasBreakdown && !wide;

	return (
		<div className="flex min-h-full flex-col">
			<SiteHeader
				current="salary"
				// Replace, not push: from this page, the logo is a link to the page itself (/ redirects
				// here), so it mustn't leave an entry that Back returns to the same page from.
				wordmark={
					<Wordmark href={href("/")} routerOptions={{ replace: true }} ping />
				}
				salary={{
					ref: headerRef,
					edit: showHeaderButton ? (
						// px-3, as other pages' Edit details link, keeps the phone header one row from
						// 360px (SiteHeader, #122); 44px tall, as that link and Menu are, so the header is
						// as tall on every page (PM122-3).
						<Button
							variant="secondary"
							className="h-11 px-3"
							onPress={editFromHeader}
						>
							{DETAILS.edit}
						</Button>
					) : null,
				}}
			/>
			<UnsavedBand
				unsaved={s.link}
				arrival={arrival}
				replacing={s.hasSaved}
				replacingCommitments={s.savedCommitments}
				linesElsewhere={!(s.result && s.shown && s.takeHome)}
				blocked={s.blocked}
				showingSaved={s.result !== null}
				cleared={cleared}
				onSalary
				// The card as on a return visit when the Details now shown are whole, open otherwise
				// (PM185-1).
				onSave={() => setOpen(!s.saveLinkDetails())}
				onDiscard={() => setOpen(!s.discardLinkDetails())}
			/>

			<PageRows
				as="main"
				className="mx-auto w-full page-width px-(--gutter-page) py-6"
			>
				<VisuallyHidden>
					<h1>{SCREEN.heading}</h1>
				</VisuallyHidden>
				{/* In view while the breakdown beside it scrolls, so a change shows its effect (#433). */}
				<PageSide span={5} sticky>
					<DetailsCard
						wide={wide}
						open={open}
						onToggle={() => (open ? done() : setOpen(true))}
						// On a return visit the form shows only while the window is wide. Once a field is in
						// use it stays open, so zooming in while typing doesn't take it away (#522).
						onUse={() => setOpen(true)}
						summary={
							hasBreakdown && s.shown
								? summary(
										s.shown.salary,
										s.shown.age,
										s.shown.status,
										s.shown.children,
										s.result ? s.result.pay.total - s.result.grossSalary : 0,
									)
								: null
						}
						errors={s.errors}
						salary={{
							value: s.live.salary,
							onChange: (v) => {
								s.setSalary(v);
								salaryTiming.onEdit();
							},
							timing: salaryTiming.timing,
							onLeave: () => {
								salaryTiming.onLeave();
								s.settleNow();
							},
						}}
						otherPay={{
							value: s.live.otherPay,
							onChange: s.setOtherPay,
							year: s.options.year,
						}}
						age={{
							value: s.live.age,
							onChange: (v) => {
								s.setAge(v);
								ageTiming.onEdit();
								if (ageNoteOpen && v !== s.live.age) setAgeNoteOpen(false);
							},
							timing: ageTiming.timing,
							onLeave: () => {
								ageTiming.onLeave();
								s.settleNow();
								// Leaving the age opened through "Edit your age" confirms it (§10.4).
								if (confirmingAge) {
									s.confirmAge();
									setAgeNoteOpen(false);
									setConfirmingAge(false);
								}
							},
						}}
						status={{ value: s.status, onChange: s.setStatus }}
						childrenCount={{ value: s.children, onChange: s.setChildren }}
						takeHome={
							s.result && open && !wide
								? {
										amount: s.result.takeHome,
										usual: hasOtherPay(s.result),
										onSee: () => {
											if (done()) setFocusTarget({ id: BREAKDOWN_ID });
										},
									}
								: null
						}
						// With storage blocked or full, a return visit is this tab's copy: it isn't what's kept.
						returnVisit={s.returnVisit && !s.touched && !s.notKept}
						fromLink={s.unsaved !== null}
						ageNote={
							ageNoteOpen && s.staleSince
								? {
										savedOn: s.staleSince,
										onEditAge: () => {
											setOpen(true);
											setConfirmingAge(true);
											setFocusTarget({ id: FIELD_ID.age });
										},
									}
								: null
						}
						privacy={{
							// This tab's copy is in use, blocked or full (CR218-2).
							blocked: s.notKept,
							// Not while unsaved details show: they'd stay after "Cleared from this device".
							canClear: s.hasSaved && !s.blocked && s.link === null,
							onClear: () => {
								s.clearAll();
								salaryTiming.reset();
								ageTiming.reset();
								setAgeNoteOpen(false);
								setOpen(true);
								setFormKey((k) => k + 1);
								setCleared(true);
								setFirstAppearance(true);
								setFocusTarget({ id: FIELD_ID.cleared });
							},
						}}
						cleared={cleared}
						onLeave={() => {
							if (wide) setCleared(false);
						}}
						cardRef={cardRef}
						formKey={formKey}
					/>
				</PageSide>

				{/* From xl the column is wider than the reading measure: its paragraphs keep to it (#416).
				    From lg it's no box of its own: what it holds are the page's rows (#522). */}
				<div className="flex min-w-0 flex-1 flex-col gap-6 lg:contents xl:reading-paragraphs">
					{s.result && s.shown ? (
						<BreakdownView
							result={s.result}
							otherPay={s.shown.otherPay}
							varying={s.varying}
							status={s.shown.status}
							childrenCount={s.shown.children}
							options={s.options}
							onOption={s.setOption}
							outOfDate={s.stale ? outOfDate(s.salaryBad, s.ageBad) : null}
							announceFirst={firstAppearance}
							drawIn={firstAppearance}
							calendarYear={new Date().getFullYear()}
							age={s.shown.age}
							// As Commitments works it out (#228): the lines shown, a link's while they show,
							// against the take-home of the Details shown, a link's unsaved ones too (#229).
							commitments={
								s.takeHome ? (
									<CommitmentsOnSalary
										takeHome={s.takeHome}
										lines={s.lines}
										salaryPaid={s.salaryPaid}
									/>
								) : null
							}
						/>
					) : (
						<PageSide span={7}>
							<Card>
								<MapSketch drawIn={false} className="w-40 max-w-full" />
								<h2 className="text-title-sm">{EMPTY.title}</h2>
								<p className="text-body text-content-secondary">{EMPTY.line}</p>
								<p className="text-body text-content-secondary">
									{EMPTY.explanation(LATEST_YEAR).join(" ")}
								</p>
								{/* With no salary too (#333): the year the card's rules are. */}
								<ToolLinkLine
									page="tax-relief"
									sentence={TO_TAX_RELIEF(LATEST_YEAR)}
								/>
							</Card>
							<SourcesSection year={LATEST_YEAR} zakat={false} />
						</PageSide>
					)}
				</div>
			</PageRows>

			<SiteFooter />
		</div>
	);
}

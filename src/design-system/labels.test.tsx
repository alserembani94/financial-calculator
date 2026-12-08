// No design-system component has words of its own (#107): every visible or accessible label is a
// prop the caller must pass, from the site's wording. The checks are the type checker's: each
// element below leaves one label out, and `@ts-expect-error` fails `tsc -b` if that ever
// compiles again (a default came back, or the prop became optional). The elements never render.

import { describe, expect, it } from "vitest";
import { Button } from "./components/Button";
import { Dialog } from "./components/Dialog";
import { Drawer } from "./components/Drawer";
import { Link } from "./components/Link";
import { MotionSwitcher } from "./components/MotionSwitcher";
import { NumberField } from "./components/NumberField";
import { Select } from "./components/Select";
import {
	NavItem,
	NavMenu,
	type NavMenuEntry,
	SiteNav,
} from "./components/SiteNav";
import { ThemeSwitcher } from "./components/ThemeSwitcher";
import { BreakdownBar } from "./patterns/BreakdownBar";
import {
	ProjectionChart,
	type ProjectionChartProps,
} from "./patterns/ProjectionChart";
import { SourceNote } from "./patterns/SourceNote";
import { TermHint } from "./patterns/TermHint";

const theme = { deviceLabel: "a", lightLabel: "b", darkLabel: "c" };
const motion = { deviceLabel: "a", reducedLabel: "b", fullLabel: "c" };
const source = { sourceLabel: "a", checkedLabel: "b", newTabLabel: "c" };
const chart: ProjectionChartProps = {
	points: [],
	tiers: [],
	markAge: 55,
	label: "a",
	startLabel: "b",
	lineLabels: { low: "c", median: "d", high: "e" },
	tableCaption: "f",
	tableColumns: { age: "g", low: "h", median: "i", high: "j" },
	readerLabel: "k",
	ageLabel: () => "l",
	reading: () => "m",
};
const subpages: NavMenuEntry[] = [{ id: "epf", href: "/epf", label: "EPF" }];
/** A size held in a variable of the prop's own union type, as a caller choosing by width would. */
const size = (Math.random() > 0.5 ? "compact" : "default") as
	| "default"
	| "compact";
/** A size typed only as a string: no longer one of the two names. */
const anySize: string = "compact";
const { tableColumns: _c, ...chartWithoutColumns } = chart;
const { readerLabel: _r, ...chartWithoutReader } = chart;
const { ageLabel: _a, ...chartWithoutAge } = chart;
const { reading: _g, ...chartWithoutReading } = chart;

/** Each element leaves out one label its component used to supply in English. */
const missing = [
	// @ts-expect-error: a pending button names its spinner ("Working on it")
	<Button key="pending" isPending>
		x
	</Button>,
	// @ts-expect-error: a dialog's close button has a name ("Close")
	<Dialog key="dialog" title="t">
		x
	</Dialog>,
	// @ts-expect-error: a term's sheet has a close button with a name ("Close")
	<TermHint key="term" label="l" title="t">
		x
	</TermHint>,
	// @ts-expect-error: a choice list says what to do before a choice ("Choose one")
	<Select key="select" label="l">
		x
	</Select>,
	// @ts-expect-error: a link to a new tab says so ("(opens in a new tab)")
	<Link key="link" href="/" target="_blank">
		x
	</Link>,
	// @ts-expect-error: a stepper's + button has a name ("Increase …")
	<NumberField key="inc" label="l" showStepper decrementAriaLabel="d" />,
	// @ts-expect-error: a stepper's − button has a name ("Decrease …")
	<NumberField key="dec" label="l" showStepper incrementAriaLabel="i" />,
	// @ts-expect-error: the source line's first word ("Source")
	<SourceNote key="s1" publisher="p" checkedLabel="c" newTabLabel="n" />,
	// @ts-expect-error: the source line's date's word ("Checked")
	<SourceNote key="s2" publisher="p" sourceLabel="s" newTabLabel="n" />,
	// @ts-expect-error: the source's link opens a new tab and says so
	<SourceNote key="s3" publisher="p" sourceLabel="s" checkedLabel="c" />,
	// @ts-expect-error: the appearance group has a name ("Appearance")
	<ThemeSwitcher key="t0" {...theme} />,
	// @ts-expect-error: the option that follows the device ("Same as device")
	<ThemeSwitcher key="t1" label="l" lightLabel="b" darkLabel="c" />,
	// @ts-expect-error: "Light"
	<ThemeSwitcher key="t2" label="l" deviceLabel="a" darkLabel="c" />,
	// @ts-expect-error: "Dark"
	<ThemeSwitcher key="t3" label="l" deviceLabel="a" lightLabel="b" />,
	// @ts-expect-error: the motion group has a name ("Motion")
	<MotionSwitcher key="m0" {...motion} />,
	// @ts-expect-error: the option that follows the device ("Same as device")
	<MotionSwitcher key="m1" label="l" reducedLabel="b" fullLabel="c" />,
	// @ts-expect-error: "Less motion"
	<MotionSwitcher key="m2" label="l" deviceLabel="a" fullLabel="c" />,
	// @ts-expect-error: "Full motion"
	<MotionSwitcher key="m3" label="l" deviceLabel="a" reducedLabel="b" />,
	// @ts-expect-error: a drawer's close button has a name ("Close")
	<Drawer key="drawer-close" title="t">
		x
	</Drawer>,
	// @ts-expect-error: a drawer has a title, its accessible name ("Menu")
	<Drawer key="drawer-title" closeLabel="c">
		x
	</Drawer>,
	// @ts-expect-error: the navigation landmark has a name ("Pages")
	<SiteNav key="nav">x</SiteNav>,
	// @ts-expect-error: the current subpage is announced in words ("(this page)")
	<NavMenu key="menu-current" label="l" hasCurrentLabel="h" items={subpages} />,
	// @ts-expect-error: the closed trigger says the current page is in its list ("This page is in this list")
	<NavMenu key="menu-has" label="l" currentLabel="c" items={subpages} />,
	// @ts-expect-error: the group's trigger and menu have a name ("How deductions work")
	<NavMenu
		key="menu-label"
		currentLabel="c"
		hasCurrentLabel="h"
		items={subpages}
	/>,
	// @ts-expect-error: a size typed as any string isn't one of the two sizes
	<ThemeSwitcher key="t-size" label="l" {...theme} size={anySize} />,
	// @ts-expect-error: nor for the motion choice
	<MotionSwitcher key="m-size" label="l" {...motion} size={anySize} />,
	// @ts-expect-error: a compact choice still needs its group's name
	<ThemeSwitcher key="t-compact" size="compact" {...theme} />,
	// @ts-expect-error: a share under 0.1% ("under 0.1%")
	<BreakdownBar key="bar" segments={[]} />,
	// @ts-expect-error: the hidden table's column headers ("Age", "Low", "Median", "High")
	<ProjectionChart key="c1" {...chartWithoutColumns} />,
	// @ts-expect-error: the age reader's name ("Age")
	<ProjectionChart key="c2" {...chartWithoutReader} />,
	// @ts-expect-error: the heading over the figures ("Age 45")
	<ProjectionChart key="c3" {...chartWithoutAge} />,
	// @ts-expect-error: what the age reader announces ("Age 45: low …")
	<ProjectionChart key="c4" {...chartWithoutReading} />,
];

/** And each with its labels compiles, so the errors above are the missing label and nothing else. */
const complete = [
	<Button key="pending" isPending pendingLabel="p">
		x
	</Button>,
	<Button key="plain">x</Button>,
	<Dialog key="dialog" title="t" closeLabel="c">
		x
	</Dialog>,
	<TermHint key="term" label="l" title="t" closeLabel="c">
		x
	</TermHint>,
	<Select key="select" label="l" placeholder="p">
		x
	</Select>,
	<Link key="link" href="/" target="_blank" newTabLabel="n">
		x
	</Link>,
	<Link key="same" href="/">
		x
	</Link>,
	<NumberField
		key="stepper"
		label="l"
		showStepper
		incrementAriaLabel="i"
		decrementAriaLabel="d"
	/>,
	<NumberField key="typed" label="l" />,
	<SourceNote key="source" publisher="p" {...source} />,
	<ThemeSwitcher key="theme" label="l" {...theme} />,
	<ThemeSwitcher key="theme-named" aria-label="l" {...theme} />,
	<MotionSwitcher key="motion" label="l" {...motion} />,
	<Drawer key="drawer" title="t" closeLabel="c">
		x
	</Drawer>,
	<SiteNav key="nav" aria-label="n">
		<NavItem href="/">x</NavItem>
		<NavMenu label="l" currentLabel="c" hasCurrentLabel="h" items={subpages} />
	</SiteNav>,
	<ThemeSwitcher key="t-size" aria-label="l" {...theme} size={size} />,
	<MotionSwitcher key="m-size" label="l" {...motion} size={size} />,
	<BreakdownBar key="bar" segments={[]} underShare={(s) => s} />,
	<ProjectionChart key="chart" {...chart} />,
];

describe("design-system labels", () => {
	it("are all required (checked by tsc -b on this file)", () => {
		expect(missing).toHaveLength(32);
		expect(complete).toHaveLength(19);
	});
});

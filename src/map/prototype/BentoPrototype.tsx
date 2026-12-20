// PROTOTYPE (#408), throwaway. Your map as a bento: read-only tiles that link to their pages,
// plus arrange mode (drag, corner resize, long press on phone, size button, hide/add back,
// arrow keys, live region). Plain pointer events stand in for React Aria useMove/useLongPress.
import {
	Check,
	ChevronLeft,
	ChevronRight,
	EyeOff,
	GripVertical,
	LayoutGrid,
	MoreHorizontal,
	MoveDiagonal2,
	Plus,
	RotateCcw,
} from "lucide-react";
import {
	type KeyboardEvent,
	type PointerEvent,
	useLayoutEffect,
	useRef,
	useState,
} from "react";
import {
	Header,
	Menu,
	MenuItem,
	MenuSection,
	MenuTrigger,
	Popover,
	Button as RacButton,
	Separator,
} from "react-aria-components";
import {
	DESKTOP_SIZES,
	type Item,
	moveTo,
	neighbour,
	PHONE_SIZES,
	type Placed,
	place,
	resize,
	snap,
	type TileId,
} from "./engine";
import { type Lang, TILE_PAGE, TILE_TITLE, W } from "./words";

export type Layout = { items: Item[]; hidden: TileId[] };
export type DataCase = "full" | "partial" | "empty" | "prefill";

type Props = {
	lang: Lang;
	cols: number;
	dataCase: DataCase;
	layout: Layout;
	onLayout: (l: Layout) => void;
	onReset: () => void;
	reducedMotion: boolean;
};

export function BentoPrototype({
	lang,
	cols,
	dataCase,
	layout,
	onLayout,
	onReset,
	reducedMotion,
}: Props) {
	const w = W[lang];
	const phone = cols === 2;
	const sizes = phone ? PHONE_SIZES : DESKTOP_SIZES;
	const [arranging, setArranging] = useState(false);
	const [selected, setSelected] = useState<TileId | null>(null);
	const [grabbed, setGrabbed] = useState<{ id: TileId; before: Item[] } | null>(
		null,
	);
	const [dragging, setDragging] = useState<TileId | null>(null);
	const [said, setSaid] = useState("");
	const gridRef = useRef<HTMLDivElement>(null);
	const press = useRef<{
		id: TileId;
		x: number;
		y: number;
		timer: number;
		live: boolean;
		last: TileId | null;
		offX: number;
		offY: number;
		px: number;
		py: number;
		at: number;
		fromHidden: Layout | null;
	} | null>(null);
	const [overTray, setOverTray] = useState(false);
	const [fromTray, setFromTray] = useState(false);
	// Latest handlers, for the window listeners a drag out of Hidden tiles uses.
	const latest = useRef<{
		move: (e: { clientX: number; clientY: number }) => void;
		up: () => void;
	} | null>(null);
	// Where each tile was on screen just before the last change, for the slide (FLIP).
	const before = useRef<Map<string, { x: number; y: number }>>(new Map());
	const sizer = useRef<{
		id: TileId;
		x: number;
		y: number;
		w: number;
		h: number;
	} | null>(null);

	const placed = place(layout.items, cols);
	const sizeKey = (p: { w: number; h: number }) => `${p.w}x${p.h}`;
	const sizeName = (p: { w: number; h: number }) =>
		(phone ? w.phoneSize[sizeKey(p)] : w.sizes[sizeKey(p)]) ?? sizeKey(p);
	const describe = (id: TileId, items: Item[]) => {
		const p = place(items, cols).find((t) => t.id === id);
		return p
			? w.where(
					TILE_TITLE[id][lang],
					p.row + 1,
					p.col + 1,
					phone ? sizeLong(p) : sizeName(p),
				)
			: "";
	};
	const sizeLong = (p: { w: number; h: number }) =>
		w.sizes[sizeKey(p)] ?? sizeKey(p);
	const commit = (l: Layout) => {
		before.current = snapshot(gridRef.current);
		onLayout(l);
	};
	const set = (items: Item[], announce?: TileId) => {
		commit({ ...layout, items });
		if (announce) setSaid(describe(announce, items));
	};

	// ---------- pointer: desktop drag, phone press-and-hold ----------
	const onPointerDown = (e: PointerEvent, id: TileId) => {
		if (!arranging || (e.target as HTMLElement).closest("button[data-control]"))
			return;
		setSelected(id);
		const holdFirst = phone;
		const p = {
			id,
			x: e.clientX,
			y: e.clientY,
			timer: 0,
			live: !holdFirst,
			last: null,
			offX: 0,
			offY: 0,
			px: e.clientX,
			py: e.clientY,
			at: 0,
			fromHidden: null,
		};
		const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
		p.offX = e.clientX - r.left;
		p.offY = e.clientY - r.top;
		if (holdFirst) {
			p.timer = window.setTimeout(() => {
				if (press.current) {
					press.current.live = true;
					setDragging(id);
					setSaid(w.picked(TILE_TITLE[id][lang]));
					navigator.vibrate?.(10);
				}
			}, 450);
		}
		press.current = p;
		(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
	};
	const onPointerMove = (e: { clientX: number; clientY: number }) => {
		const p = press.current;
		if (!p) return;
		if (!p.live) {
			if (Math.hypot(e.clientX - p.x, e.clientY - p.y) > 8) {
				window.clearTimeout(p.timer);
				press.current = null;
			}
			return;
		}
		p.px = e.clientX;
		p.py = e.clientY;
		if (dragging !== p.id && Math.hypot(e.clientX - p.x, e.clientY - p.y) > 4)
			setDragging(p.id);
		follow(gridRef.current, p.id, p);
		const inTray = overZone(e.clientX, e.clientY);
		if (inTray !== overTray) setOverTray(inTray);
		if (inTray) return;
		// Land the tile where it is being held: try every place in the order and keep the one
		// that puts the tile's top-left corner nearest the cell under it.
		const cell = cellUnder(
			gridRef.current,
			cols,
			e.clientX - p.offX,
			e.clientY - p.offY,
		);
		if (!cell || performance.now() - p.at < 120) return;
		const cur = layout.items.findIndex((t) => t.id === p.id);
		let best = cur;
		let bestD = Number.POSITIVE_INFINITY;
		for (let i = 0; i < layout.items.length; i++) {
			const at = place(moveTo(layout.items, p.id, i), cols).find(
				(t) => t.id === p.id,
			);
			if (!at) continue;
			const d =
				Math.abs(at.col - cell.col) +
				Math.abs(at.row - cell.row) * 1.01 +
				(i === cur ? -0.05 : 0);
			if (d < bestD) {
				bestD = d;
				best = i;
			}
		}
		if (best !== cur) {
			p.at = performance.now();
			set(moveTo(layout.items, p.id, best));
		}
	};
	const onPointerUp = () => {
		const p = press.current;
		press.current = null;
		setDragging(null);
		setOverTray(false);
		setFromTray(false);
		if (p) {
			window.clearTimeout(p.timer);
			const inTray = p.live && overZone(p.px, p.py);
			if (inTray && p.fromHidden) {
				commit(p.fromHidden);
				setSaid(w.stillHidden(TILE_TITLE[p.id][lang]));
				return;
			}
			if (inTray) {
				hide(p.id);
				return;
			}
			if (p.live) settle(gridRef.current, p.id, reducedMotion);
			if (p.fromHidden)
				setSaid(
					`${w.addedSaid(TILE_TITLE[p.id][lang])} ${describe(p.id, layout.items)}`,
				);
			else if (p.live && dragging)
				setSaid(
					`${w.dropped(TILE_TITLE[p.id][lang])} ${describe(p.id, layout.items)}`,
				);
		}
	};

	// ---------- drag a hidden tile back onto the grid ----------
	const onChipDown = (e: PointerEvent, id: TileId) => {
		e.preventDefault();
		const first = sizes[id][0];
		press.current = {
			id,
			x: e.clientX,
			y: e.clientY,
			timer: 0,
			live: true,
			last: null,
			offX: 24,
			offY: 24,
			px: e.clientX,
			py: e.clientY,
			at: 0,
			fromHidden: layout,
		};
		setDragging(id);
		setOverTray(true);
		setFromTray(true);
		commit({
			items: [...layout.items, { id, w: first.w, h: first.h }],
			hidden: layout.hidden.filter((h) => h !== id),
		});
		listenUntilUp(latest);
	};

	// ---------- corner resize (desktop) ----------
	const onSizerDown = (e: PointerEvent, it: Placed) => {
		e.stopPropagation();
		sizer.current = { id: it.id, x: e.clientX, y: e.clientY, w: it.w, h: it.h };
		(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
	};
	const onSizerMove = (e: PointerEvent) => {
		const s = sizer.current;
		const grid = gridRef.current;
		if (!s || !grid) return;
		const cellW = grid.clientWidth / cols;
		const cellH = 160;
		const want = snap(
			sizes[s.id].filter((z) => z.w <= cols),
			s.w + (e.clientX - s.x) / cellW,
			s.h + (e.clientY - s.y) / cellH,
		);
		const cur = layout.items.find((t) => t.id === s.id);
		if (cur && (cur.w !== want.w || cur.h !== want.h))
			set(resize(layout.items, s.id, want));
	};
	const onSizerUp = () => {
		if (sizer.current) setSaid(describe(sizer.current.id, layout.items));
		sizer.current = null;
	};

	// ---------- keyboard and buttons ----------
	const step = (id: TileId, by: number) => {
		const i = layout.items.findIndex((t) => t.id === id);
		set(moveTo(layout.items, id, i + by), id);
	};
	const setSize = (id: TileId, z: { w: number; h: number }) =>
		set(resize(layout.items, id, z), id);
	const hide = (id: TileId) => {
		commit({
			items: layout.items.filter((t) => t.id !== id),
			hidden: [...layout.hidden, id],
		});
		setSelected(null);
		setSaid(w.hiddenSaid(TILE_TITLE[id][lang]));
	};
	const addBack = (id: TileId) => {
		const first = sizes[id][0];
		commit({
			items: [...layout.items, { id, w: first.w, h: first.h }],
			hidden: layout.hidden.filter((h) => h !== id),
		});
		setSaid(w.addedSaid(TILE_TITLE[id][lang]));
	};
	const onKey = (e: KeyboardEvent, id: TileId) => {
		if (!arranging) return;
		if (e.key === " " || e.key === "Enter") {
			e.preventDefault();
			if (grabbed?.id === id) {
				setGrabbed(null);
				setSaid(
					`${w.dropped(TILE_TITLE[id][lang])} ${describe(id, layout.items)}`,
				);
			} else {
				setGrabbed({ id, before: layout.items });
				setSelected(id);
				setSaid(w.picked(TILE_TITLE[id][lang]));
			}
			return;
		}
		if (e.key === "Escape" && grabbed?.id === id) {
			e.preventDefault();
			commit({ ...layout, items: grabbed.before });
			setGrabbed(null);
			setSaid(w.cancelled(TILE_TITLE[id][lang]));
			return;
		}
		const dir = {
			ArrowUp: "up",
			ArrowDown: "down",
			ArrowLeft: "left",
			ArrowRight: "right",
		}[e.key] as "up" | "down" | "left" | "right" | undefined;
		if (dir && grabbed?.id === id) {
			e.preventDefault();
			const j = neighbour(placed, id, dir);
			if (j !== null) {
				const idx = layout.items.findIndex((t) => t.id === placed[j].id);
				set(moveTo(layout.items, id, idx), id);
			}
		}
	};

	// After every render: slide moved tiles from where they were, and keep the dragged tile under the pointer.
	useLayoutEffect(() => {
		latest.current = { move: onPointerMove, up: onPointerUp };
		const p = press.current;
		slide(
			gridRef.current,
			before.current,
			dragging,
			p && dragging ? p : null,
			reducedMotion,
		);
		before.current = new Map();
	});

	if (dataCase === "empty") return <Welcome lang={lang} />;

	const anim = reducedMotion
		? ""
		: "transition-[box-shadow,outline-color,opacity] duration-200";

	return (
		<div>
			<div className="flex flex-wrap items-end justify-between gap-3">
				<div className="max-w-[68ch]">
					<h1 className="font-display text-title-lg">{w.title}</h1>
					<p className="mt-2 text-content-secondary">{w.intro}</p>
				</div>
				{arranging ? (
					<div className="flex flex-wrap gap-2">
						<button
							type="button"
							onClick={() => {
								before.current = snapshot(gridRef.current);
								onReset();
								setSaid(w.resetSaid);
							}}
							className="inline-flex min-h-11 items-center gap-2 rounded-control border border-line-neutral px-4"
						>
							<RotateCcw aria-hidden size={18} />
							{w.reset}
						</button>
						<button
							type="button"
							onClick={() => {
								setArranging(false);
								setSelected(null);
								setGrabbed(null);
							}}
							className="inline-flex min-h-11 items-center gap-2 rounded-control bg-interactive-primary px-5 font-semibold text-on-interactive"
						>
							{w.done}
						</button>
					</div>
				) : (
					<button
						type="button"
						onClick={() => setArranging(true)}
						className="inline-flex min-h-11 items-center gap-2 rounded-control border border-line-neutral px-4 text-interactive-primary"
					>
						<LayoutGrid aria-hidden size={18} />
						{w.arrange}
					</button>
				)}
			</div>

			{dataCase === "prefill" && (
				<div className="mt-4 flex flex-wrap items-center gap-3 rounded-card bg-warning-surface p-4 text-warning-content">
					<p className="flex-1">{w.unsaved}</p>
					<button
						type="button"
						className="min-h-11 rounded-control bg-interactive-primary px-4 font-semibold text-on-interactive"
					>
						{w.save}
					</button>
					<button
						type="button"
						className="min-h-11 rounded-control px-3 underline"
					>
						{w.discard}
					</button>
				</div>
			)}

			<p className="mt-4 text-small text-content-secondary">
				{w.about}{" "}
				<a href="#salary" className="text-interactive-primary underline">
					{w.edit}
				</a>
			</p>

			{arranging && (
				<p className="mt-3 max-w-[68ch] rounded-control bg-surface-accent p-3 text-small">
					{phone ? w.arrangeHelpPhone : w.arrangeHelpDesk}
				</p>
			)}

			{arranging && (
				<section
					data-hidden-zone
					className={`mt-4 rounded-card border-2 p-4 ${
						overTray
							? "border-interactive-primary border-dashed bg-interactive-subtle"
							: dragging
								? "border-interactive-primary border-dashed bg-surface-elevated"
								: "border-line-neutral border-solid"
					} ${dragging ? "sticky top-2 z-20 shadow-overlay" : ""}`}
					aria-labelledby="hidden-h"
				>
					<div className="flex flex-wrap items-baseline justify-between gap-2">
						<h2 id="hidden-h" className="text-title-sm">
							{w.hidden}
						</h2>
						<p className="text-small text-content-secondary">
							{dragging && !fromTray
								? w.dropToHide
								: w.trayHint}
						</p>
					</div>
					{layout.hidden.length === 0 ? (
						<p className="mt-2 text-small text-content-secondary">
							{w.noneHidden}
						</p>
					) : (
						<ul className="mt-2 flex flex-col gap-2">
							{layout.hidden.map((id) => (
								<li
									key={id}
									className="flex items-center justify-between gap-3"
								>
									<span
										onPointerDown={(e) => onChipDown(e, id)}
										className="inline-flex min-h-11 flex-1 cursor-grab items-center gap-2 rounded-control border border-line-neutral bg-surface-elevated px-3 select-none"
										style={{ touchAction: "none" }}
									>
										<GripVertical
											aria-hidden
											size={18}
											className="text-content-tertiary"
										/>
										{TILE_TITLE[id][lang]}
									</span>
									<button
										type="button"
										onClick={() => addBack(id)}
										className="inline-flex min-h-11 items-center gap-1 rounded-control border border-line-neutral px-3 text-interactive-primary"
									>
										<Plus aria-hidden size={16} />
										{w.addBack}
									</button>
								</li>
							))}
						</ul>
					)}
				</section>
			)}
			<div
				ref={gridRef}
				className="relative mt-4 grid gap-3"
				style={{
					gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
					gridAutoRows: "minmax(9.5rem, auto)",
				}}
			>
				{dragging &&
					!overTray &&
					placed
						.filter((it) => it.id === dragging)
						.map((it) => (
							<div
								key="drop-spot"
								aria-hidden
								className="grid place-items-center rounded-card border-2 border-dashed border-interactive-primary bg-interactive-subtle text-small text-interactive-primary"
								style={{
									gridColumn: `${it.col + 1} / span ${it.w}`,
									gridRow: `${it.row + 1} / span ${it.h}`,
								}}
							>
								{w.dropsHere}
							</div>
						))}
				{placed.map((it) => {
					const isSel = arranging && selected === it.id;
					const isGrab = grabbed?.id === it.id || dragging === it.id;
					const title = TILE_TITLE[it.id][lang];
					return (
						<div
							key={it.id}
							data-tile={it.id}
							style={{
								gridColumn: `${it.col + 1} / span ${it.w}`,
								gridRow: `${it.row + 1} / span ${it.h}`,
								touchAction: arranging && phone ? "none" : undefined,
							}}
							className={`@container relative flex flex-col rounded-card border bg-surface-elevated p-4 ${anim} ${
								isGrab
									? "border-interactive-primary shadow-overlay outline-2 outline-interactive-primary outline-dashed"
									: isSel
										? "border-interactive-primary"
										: "border-line-neutral"
							} ${arranging ? "cursor-grab select-none" : ""}`}
							onPointerDown={(e) => onPointerDown(e, it.id)}
							onPointerMove={onPointerMove}
							onPointerUp={onPointerUp}
							onPointerCancel={onPointerUp}
						>
							{arranging ? (
								<button
									type="button"
									aria-describedby="arrange-help"
									aria-pressed={grabbed?.id === it.id}
									aria-label={describe(it.id, layout.items)}
									onKeyDown={(e) => onKey(e, it.id)}
									onClick={() => setSelected(it.id)}
									className={`flex min-h-11 items-center gap-2 rounded-control text-start ${phone ? "" : "pe-12"}`}
								>
									<GripVertical
										aria-hidden
										size={18}
										className="shrink-0 text-content-tertiary"
									/>
									<span className="font-semibold">{title}</span>
								</button>
							) : null}
							{arranging ? (
								<TileMenu
									label={`${w.options}: ${title}`}
									bottom={phone}
									w={w}
									sizes={sizes[it.id].filter((z) => z.w <= cols)}
									current={it}
									sizeLabel={(z) =>
										phone
											? `${w.phoneSize[sizeKey(z)]} · ${sizeLong(z)}`
											: `${sizeKey(z).replace("x", "×")} · ${sizeName(z)}`
									}
									onEarlier={() => step(it.id, -1)}
									onLater={() => step(it.id, 1)}
									onSize={(z) => setSize(it.id, z)}
									onHide={() => hide(it.id)}
								/>
							) : (
								<a
									href={`#${TILE_PAGE[it.id].en.toLowerCase().replaceAll(" ", "-")}`}
									className="rounded-control after:absolute after:inset-0 after:content-['']"
								>
									<span className="text-small text-content-secondary">
										{title}
									</span>
								</a>
							)}
							<div
								className={
									arranging
										? `pointer-events-none mt-1 opacity-60 ${phone ? "pb-12" : ""}`
										: "mt-1"
								}
								aria-hidden={arranging}
							>
								<TileBody
									id={it.id}
									size={it}
									lang={lang}
									dataCase={dataCase}
								/>
							</div>
							{!arranging && (
								<span
									className="mt-auto pt-2 text-small text-interactive-primary"
									aria-hidden
								>
									{w.seePage(TILE_PAGE[it.id][lang])} →
								</span>
							)}
							{arranging && !phone && (
								<span
									role="presentation"
									title={w.resize}
									onPointerDown={(e) => onSizerDown(e, it)}
									onPointerMove={onSizerMove}
									onPointerUp={onSizerUp}
									className="absolute right-1 bottom-1 grid size-8 cursor-nwse-resize place-items-center rounded-control text-content-tertiary"
									style={{ touchAction: "none" }}
								>
									<MoveDiagonal2 aria-hidden size={16} />
								</span>
							)}
						</div>
					);
				})}
			</div>

			<p id="arrange-help" className="sr-only">
				{w.arrangeHelpDesk}
			</p>
			<div aria-live="polite" className="sr-only">
				{said}
			</div>

			<p className="mt-4 text-small text-content-tertiary" aria-hidden>
				{lang === "en" ? "Last announced: " : "Pengumuman terakhir: "}
				<span className="text-content-secondary">{said || "—"}</span>
			</p>
		</div>
	);
}

// ---------- tile bodies: more detail as the tile grows ----------
function Amount({ children }: { children: React.ReactNode }) {
	return (
		<p className="font-numeric text-title-sm tabular-nums @[13rem]:text-title-md">
			{children}
		</p>
	);
}
function Line({ children }: { children: React.ReactNode }) {
	return <p className="mt-1 text-small text-content-secondary">{children}</p>;
}
function Prompt({ children }: { children: React.ReactNode }) {
	return <p className="mt-1 text-content-secondary">{children}</p>;
}

function TileBody({
	id,
	size,
	lang,
	dataCase,
}: {
	id: TileId;
	size: { w: number; h: number };
	lang: Lang;
	dataCase: DataCase;
}) {
	const w = W[lang];
	const big = size.h > 1;
	const wide = size.w > 1;
	const partial = dataCase === "partial";
	switch (id) {
		case "left":
			if (partial)
				return (
					<>
						<Amount>RM 4,612.30</Amount>
						<Line>
							{lang === "en"
								? "Take-home, before commitments"
								: "Gaji bersih, sebelum komitmen"}
						</Line>
						<Prompt>{w.addCommit}</Prompt>
					</>
				);
			return (
				<>
					<Amount>
						RM 2,762.30{" "}
						<span className="text-small font-normal text-content-secondary">
							{w.perMonth}
						</span>
					</Amount>
					<DsrBar lang={lang} />
					{(big || size.w >= 3) && <Line>{w.ndi}</Line>}
					{big && (
						<Line>
							{lang === "en"
								? "Take-home RM 4,612.30 minus commitments RM 1,850.00"
								: "Gaji bersih RM 4,612.30 tolak komitmen RM 1,850.00"}
						</Line>
					)}
				</>
			);
		case "takehome":
			return (
				<>
					<Amount>RM 4,612.30</Amount>
					{wide && <Line>{w.takeLine}</Line>}
					{big && <TakeBar />}
				</>
			);
		case "buffer":
			if (partial) return <Prompt>{w.addOwn}</Prompt>;
			return (
				<>
					<Amount>RM 12,400</Amount>
					<Line>{w.bufferMonths}</Line>
					{wide && <Line>{w.bufferFrom}</Line>}
				</>
			);
		case "retire":
			return (
				<>
					<Amount>RM 58,300</Amount>
					<Line>{w.retireNow}</Line>
					{wide && <Line>{w.retireAt60}</Line>}
					{big && <Spark lang={lang} />}
					{big && <Line>{w.retireBasic}</Line>}
				</>
			);
		case "owe":
			if (partial) return <Prompt>{w.addCommit}</Prompt>;
			return (
				<>
					<Amount>RM 186,500</Amount>
					<Line>{w.oweLine}</Line>
				</>
			);
		case "networth":
			if (partial) return <Prompt>{w.addOwn}</Prompt>;
			return (
				<>
					<Amount>RM 74,900</Amount>
					<Line>{wide ? w.nwLine : w.nwNoEpf}</Line>
					{wide && <Line>{w.nwNoEpf}</Line>}
				</>
			);
		case "tax":
			if (partial) return <Prompt>{w.taxEmpty}</Prompt>;
			return (
				<>
					<Amount>RM 14,250</Amount>
					<Line>{w.taxUsed}</Line>
					<Line>{w.taxRoom}</Line>
					{wide && <Line>{w.taxRefund}</Line>}
				</>
			);
	}
}

/** BNM 60% line, PIDM 30–40% unlabelled band, the person's DSR as a filled bar. Words carry it, not colour. */
function DsrBar({ lang }: { lang: Lang }) {
	const w = W[lang];
	return (
		<div className="mt-2">
			<p className="text-small">
				{w.dsr}: <span className="font-numeric font-semibold">34%</span>{" "}
				<span className="text-content-secondary">{w.dsrOf}</span>
			</p>
			<div
				className="relative mt-2 h-3 rounded-full bg-surface-neutral"
				aria-hidden
			>
				<div
					className="absolute inset-y-0 rounded-full bg-chart-takehome"
					style={{ width: "34%" }}
				/>
				<div
					className="absolute inset-y-0 bg-signal-clear-surface opacity-60"
					style={{ left: "30%", width: "10%" }}
				/>
				<div
					className="absolute -inset-y-1 w-0.5 bg-content-primary"
					style={{ left: "60%" }}
				/>
			</div>
			<p
				className="mt-1 text-small text-content-tertiary"
				aria-hidden
				style={{ paddingLeft: "calc(60% - 1.5rem)" }}
			>
				{w.bnmLine}
			</p>
		</div>
	);
}

function TakeBar() {
	const parts: [string, number][] = [
		["bg-chart-takehome", 76.9],
		["bg-chart-epf", 11],
		["bg-chart-socso", 0.5],
		["bg-chart-eis", 0.2],
		["bg-chart-pcb", 11.4],
	];
	return (
		<div className="mt-3 flex h-3 overflow-hidden rounded-full" aria-hidden>
			{parts.map(([c, v]) => (
				<div key={c} className={c} style={{ width: `${v}%` }} />
			))}
		</div>
	);
}

function Spark({ lang }: { lang: Lang }) {
	return (
		<svg
			viewBox="0 0 200 70"
			className="mt-3 h-24 w-full"
			preserveAspectRatio="none"
			role="img"
			aria-label={
				lang === "en"
					? "Projected EPF balance from now to 60"
					: "Unjuran baki KWSP dari sekarang hingga umur 60"
			}
		>
			<line
				x1="0"
				y1="34"
				x2="200"
				y2="34"
				className="stroke-content-tertiary"
				strokeDasharray="4 4"
			/>
			<path
				d="M0 66 C 60 62, 120 48, 200 6"
				fill="none"
				className="stroke-chart-projection"
				strokeWidth="2.5"
			/>
		</svg>
	);
}

function Welcome({ lang }: { lang: Lang }) {
	const w = W[lang];
	const list = [
		"takehome",
		"left",
		"buffer",
		"retire",
		"owe",
		"networth",
		"tax",
	] as TileId[];
	return (
		<div>
			<h1 className="font-display text-title-lg">{w.title}</h1>
			<section className="mt-4 max-w-[68ch] rounded-card border border-line-neutral bg-surface-elevated p-6">
				<h2 className="text-title-sm">{w.welcomeTitle}</h2>
				<p className="mt-2 text-content-secondary">{w.welcomeBody}</p>
				<ul className="mt-3 grid gap-1 sm:grid-cols-2">
					{list.map((id) => (
						<li key={id} className="flex gap-2">
							<span aria-hidden className="text-content-tertiary">
								•
							</span>
							{TILE_TITLE[id][lang]}
						</li>
					))}
				</ul>
				<a
					href="#salary"
					className="mt-5 inline-flex min-h-11 items-center rounded-control bg-interactive-primary px-5 font-semibold text-on-interactive"
				>
					{w.startSalary}
				</a>
			</section>
		</div>
	);
}

// ---------- motion helpers (plain functions, outside components, for the React Compiler) ----------
const EASE = "cubic-bezier(0.2, 0.8, 0.2, 1)";
function tiles(grid: HTMLElement | null): HTMLElement[] {
	return grid
		? Array.from(grid.querySelectorAll<HTMLElement>(":scope > [data-tile]"))
		: [];
}
/** Where every tile is on screen right now, mid-slide included. */
function snapshot(grid: HTMLElement | null) {
	const m = new Map<string, { x: number; y: number }>();
	for (const el of tiles(grid)) {
		const r = el.getBoundingClientRect();
		m.set(el.dataset.tile ?? "", { x: r.left, y: r.top });
	}
	return m;
}
/** FLIP: each tile that moved starts where it was and slides to its new slot. */
function slide(
	grid: HTMLElement | null,
	was: Map<string, { x: number; y: number }>,
	dragId: string | null,
	ptr: {
		id: string;
		px: number;
		py: number;
		offX: number;
		offY: number;
	} | null,
	reduce: boolean,
) {
	for (const el of tiles(grid)) {
		const id = el.dataset.tile ?? "";
		if (ptr && id === dragId) {
			follow(grid, id, ptr);
			continue;
		}
		const old = was.get(id);
		if (!old) continue;
		for (const a of el.getAnimations()) a.cancel();
		const r = el.getBoundingClientRect();
		const dx = old.x - r.left;
		const dy = old.y - r.top;
		if (reduce || (Math.abs(dx) < 1 && Math.abs(dy) < 1)) continue;
		el.animate(
			[{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }],
			{ duration: 240, easing: EASE },
		);
	}
}
/** Keep the dragged tile under the pointer, wherever its slot is now. */
function follow(
	grid: HTMLElement | null,
	id: string,
	ptr: { px: number; py: number; offX: number; offY: number },
) {
	const el = tiles(grid).find((t) => t.dataset.tile === id);
	if (!grid || !el) return;
	const g = grid.getBoundingClientRect();
	const x = ptr.px - g.left - ptr.offX - el.offsetLeft;
	const y = ptr.py - g.top - ptr.offY - el.offsetTop;
	el.style.transform = `translate(${x}px, ${y}px)`;
	el.style.zIndex = "10";
}
/** On drop, the dragged tile glides into its slot. */
function settle(grid: HTMLElement | null, id: string, reduce: boolean) {
	const el = tiles(grid).find((t) => t.dataset.tile === id);
	if (!el) return;
	const from = el.style.transform;
	el.style.transform = "";
	el.style.zIndex = "";
	if (!reduce && from)
		el.animate([{ transform: from }, { transform: "none" }], {
			duration: 200,
			easing: EASE,
		});
}

/** The grid cell under a point, from the grid's real column and row tracks. */
function cellUnder(
	grid: HTMLElement | null,
	cols: number,
	x: number,
	y: number,
) {
	if (!grid) return null;
	const g = grid.getBoundingClientRect();
	const cs = getComputedStyle(grid);
	const gap = Number.parseFloat(cs.rowGap) || 0;
	const cellW = (g.width + gap) / cols;
	const rows = cs.gridTemplateRows
		.split(" ")
		.map(Number.parseFloat)
		.filter((n) => !Number.isNaN(n));
	// Round to the nearest cell corner, so a tile half over a cell counts as there.
	const col = Math.max(0, Math.min(cols - 1, Math.round((x - g.left) / cellW)));
	let top = g.top;
	let row = rows.length;
	for (let r = 0; r < rows.length; r++) {
		if (y < top + (rows[r] + gap) / 2) {
			row = r;
			break;
		}
		top += rows[r] + gap;
	}
	return { col, row: Math.max(0, row) };
}

/** One menu per tile in arrange mode: move, every allowed size with its shape, hide. */
function TileMenu({
	label,
	bottom,
	w,
	sizes,
	current,
	sizeLabel,
	onEarlier,
	onLater,
	onSize,
	onHide,
}: {
	label: string;
	bottom: boolean;
	w: (typeof W)[Lang];
	sizes: { w: number; h: number }[];
	current: { w: number; h: number };
	sizeLabel: (z: { w: number; h: number }) => string;
	onEarlier: () => void;
	onLater: () => void;
	onSize: (z: { w: number; h: number }) => void;
	onHide: () => void;
}) {
	const key = (z: { w: number; h: number }) => `${z.w}x${z.h}`;
	const item =
		"flex min-h-11 cursor-default items-center gap-3 rounded-control px-3 outline-none data-focused:bg-interactive-subtle data-selected:text-interactive-primary";
	return (
		<MenuTrigger>
			<RacButton
				aria-label={label}
				data-control
				className={`absolute right-3 ${bottom ? "bottom-3" : "top-3"} grid size-11 place-items-center rounded-control border border-line-neutral bg-surface-elevated data-focus-visible:outline-2 data-focus-visible:outline-interactive-primary data-pressed:bg-interactive-subtle`}
			>
				<MoreHorizontal aria-hidden size={20} />
			</RacButton>
			<Popover
				placement="bottom end"
				className="min-w-56 rounded-card border border-line-neutral bg-surface-elevated p-1 shadow-overlay"
			>
				<Menu className="outline-none">
					<MenuSection>
						<MenuItem className={item} onAction={onEarlier}>
							<ChevronLeft aria-hidden size={18} />
							{w.earlier}
						</MenuItem>
						<MenuItem className={item} onAction={onLater}>
							<ChevronRight aria-hidden size={18} />
							{w.later}
						</MenuItem>
					</MenuSection>
					<Separator className="my-1 border-t border-line-neutral" />
					<MenuSection
						selectionMode="single"
						disallowEmptySelection
						selectedKeys={[key(current)]}
						onSelectionChange={(keys) => {
							const k = [...keys][0];
							const z = sizes.find((s) => key(s) === k);
							if (z) onSize(z);
						}}
					>
						<Header className="px-3 pt-1 pb-1 text-small text-content-secondary">
							{w.size}
						</Header>
						{sizes.map((z) => (
							<MenuItem
								key={key(z)}
								id={key(z)}
								className={item}
								textValue={sizeLabel(z)}
							>
								{({ isSelected }) => (
									<>
										<span className="grid w-7 place-items-center" aria-hidden>
											<span
												className={`block rounded-sm border-2 ${isSelected ? "border-interactive-primary bg-interactive-primary" : "border-content-tertiary"}`}
												style={{
													width: `${z.w * 0.4}rem`,
													height: `${z.h * 0.4}rem`,
												}}
											/>
										</span>
										<span className="flex-1">{sizeLabel(z)}</span>
										{isSelected && <Check aria-hidden size={18} />}
									</>
								)}
							</MenuItem>
						))}
					</MenuSection>
					<Separator className="my-1 border-t border-line-neutral" />
					<MenuItem className={item} onAction={onHide}>
						<EyeOff aria-hidden size={18} />
						{w.hide}
					</MenuItem>
				</Menu>
			</Popover>
		</MenuTrigger>
	);
}

/** Is the point over the Hidden tiles area? */
function overZone(x: number, y: number) {
	return document
		.elementsFromPoint(x, y)
		.some((el) => (el as HTMLElement).closest("[data-hidden-zone]"));
}
/** Window listeners for a drag that starts on a chip that then leaves the page. */
function listenUntilUp(latest: {
	current: {
		move: (e: { clientX: number; clientY: number }) => void;
		up: () => void;
	} | null;
}) {
	const move = (e: globalThis.PointerEvent) => latest.current?.move(e);
	const up = () => {
		window.removeEventListener("pointermove", move);
		window.removeEventListener("pointerup", up);
		latest.current?.up();
	};
	window.addEventListener("pointermove", move);
	window.addEventListener("pointerup", up);
}

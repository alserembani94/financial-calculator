// Reference only. Do not import outside the showcase.
// Mock code from the first visual-direction study, kept to compare against while the
// real design system is built. Each piece is deleted once its real version exists.

// Brand marks and icons for the showcase. Drawn here, not taken from any icon set.

import type { ReactNode } from "react";

/** The mark: contour rings around a "you are here" dot. */
export function Mark({ size = 32 }: { size?: number }) {
	return (
		<svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
			<rect
				width="32"
				height="32"
				rx="9"
				className="fill-interactive-primary"
			/>
			<path
				d="M5.5 17.2c0-6.4 4.8-11 11-11 5.7 0 10 3.9 10 9.4 0 6.3-4.7 10.9-10.8 10.9-5.9 0-10.2-3.5-10.2-9.3z"
				fill="none"
				strokeWidth="1.6"
				className="stroke-on-interactive"
				opacity="0.55"
			/>
			<path
				d="M10.2 16.8c0-3.7 2.8-6.3 6.3-6.3 3.2 0 5.6 2.2 5.6 5.3 0 3.6-2.7 6.2-6.1 6.2-3.4 0-5.8-1.9-5.8-5.2z"
				fill="none"
				strokeWidth="1.6"
				className="stroke-on-interactive"
				opacity="0.8"
			/>
			<circle cx="16.3" cy="16.2" r="2.4" className="fill-on-interactive" />
		</svg>
	);
}

export function Wordmark({ size = 32 }: { size?: number }) {
	return (
		<span className="inline-flex items-center gap-2">
			<Mark size={size} />
			<span
				className="font-display font-semibold tracking-[-0.01em] text-content-primary"
				style={{ fontSize: size * 0.72, lineHeight: 1 }}
			>
				petawang
			</span>
		</span>
	);
}

/** Generated contour lines: the brand's one graphic. Decorative only. */
export function ContourLines({
	className = "",
	rings = 7,
	cx = 330,
	cy = 70,
}: {
	className?: string;
	rings?: number;
	cx?: number;
	cy?: number;
}) {
	// Fade towards the start edge, where text sits, so the lines never cross copy at full strength.
	const fade = "linear-gradient(to right, transparent 25%, black 75%)";
	const paths: string[] = [];
	for (let k = 1; k <= rings; k++) {
		const r = 16 + k * 22;
		const pts: string[] = [];
		for (let i = 0; i <= 72; i++) {
			const t = (i / 72) * Math.PI * 2;
			const wobble =
				1 + 0.11 * Math.sin(3 * t + k * 0.5) + 0.05 * Math.sin(5 * t - k * 0.3);
			const x = cx + r * wobble * Math.cos(t) * 1.25;
			const y = cy + r * wobble * Math.sin(t);
			pts.push(`${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`);
		}
		paths.push(`${pts.join(" ")}Z`);
	}
	return (
		<svg
			viewBox="0 0 400 200"
			preserveAspectRatio="xMaxYMin slice"
			aria-hidden="true"
			className={`pointer-events-none ${className}`}
			style={{ maskImage: fade, WebkitMaskImage: fade }}
		>
			{paths.map((d) => (
				<path
					key={d}
					d={d}
					fill="none"
					strokeWidth="1.25"
					className="stroke-brand-contour"
				/>
			))}
		</svg>
	);
}

function Icon({ children, size = 24 }: { children: ReactNode; size?: number }) {
	return (
		<svg
			width={size}
			height={size}
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			strokeWidth="1.5"
			strokeLinecap="round"
			strokeLinejoin="round"
			aria-hidden="true"
			className="shrink-0"
		>
			{children}
		</svg>
	);
}

export const icons = {
	salary: (
		<Icon>
			<rect x="3" y="6" width="18" height="12" rx="2" />
			<circle cx="12" cy="12" r="2.5" />
			<path d="M6.5 9.5v.01M17.5 14.5v.01" />
		</Icon>
	),
	commitments: (
		<Icon>
			<rect x="4" y="5" width="16" height="15" rx="2" />
			<path d="M4 10h16M9 3v4M15 3v4" />
		</Icon>
	),
	savings: (
		<Icon>
			<path d="M12 20v-8" />
			<path d="M12 12c0-3.5 2.5-6 6-6 0 3.5-2.5 6-6 6z" />
			<path d="M12 14.5c0-2.8-2-5-5-5 0 2.8 2 5 5 5z" />
		</Icon>
	),
	map: (
		<Icon>
			<path d="M3 6.5 9 4l6 2.5L21 4v13.5L15 20l-6-2.5L3 20z" />
			<path d="M9 4v13.5M15 6.5V20" />
		</Icon>
	),
	info: (
		<Icon size={20}>
			<circle cx="12" cy="12" r="9" />
			<path d="M12 11v5M12 8v.01" />
		</Icon>
	),
	warning: (
		<Icon size={20}>
			<path d="M12 4 21 19.5H3z" />
			<path d="M12 10v4M12 17v.01" />
		</Icon>
	),
	error: (
		<Icon size={20}>
			<circle cx="12" cy="12" r="9" />
			<path d="m9 9 6 6M15 9l-6 6" />
		</Icon>
	),
	success: (
		<Icon size={20}>
			<circle cx="12" cy="12" r="9" />
			<path d="m8.5 12.5 2.5 2.5 4.5-5" />
		</Icon>
	),
	close: (
		<Icon size={20}>
			<path d="M6 6l12 12M18 6 6 18" />
		</Icon>
	),
	chevron: (
		<Icon size={20}>
			<path d="m6 9 6 6 6-6" />
		</Icon>
	),
	plus: (
		<Icon size={20}>
			<path d="M12 5v14M5 12h14" />
		</Icon>
	),
	minus: (
		<Icon size={20}>
			<path d="M5 12h14" />
		</Icon>
	),
	source: (
		<Icon size={16}>
			<path d="M6 3h9l4 4v14H6z" />
			<path d="M14 3v5h5M9 13h7M9 17h5" />
		</Icon>
	),
	lock: (
		<Icon size={16}>
			<rect x="5" y="10" width="14" height="10" rx="2" />
			<path d="M8 10V7a4 4 0 0 1 8 0v3" />
		</Icon>
	),
};

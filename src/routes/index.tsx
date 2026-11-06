import { createFileRoute, Link } from "@tanstack/react-router";
import { ContourLines, Wordmark } from "#/design-system";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
	return (
		<main className="relative isolate mx-auto flex max-w-2xl flex-col gap-6 overflow-hidden px-(--gutter-page) py-16">
			<ContourLines
				drawIn
				className="absolute inset-0 -z-10 size-full opacity-50"
			/>
			<Wordmark size="large" ping />
			<h1 className="font-display text-display">Your money, mapped.</h1>
			<p className="text-body text-content-secondary">
				The app isn't built yet.
			</p>
			{import.meta.env.DEV ? (
				<Link
					to="/showcase"
					className="text-body font-semibold text-interactive-primary underline underline-offset-4"
				>
					Open the design system showcase
				</Link>
			) : null}
		</main>
	);
}

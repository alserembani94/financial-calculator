import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
	return (
		<main className="mx-auto flex max-w-2xl flex-col gap-6 px-(--gutter-page) py-16">
			<h1 className="font-display text-title-lg">Petawang</h1>
			<p className="text-body text-content-secondary">
				Your money, mapped. The app isn't built yet.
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

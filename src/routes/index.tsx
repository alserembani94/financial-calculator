import { createFileRoute, Link } from "@tanstack/react-router";
import { Wordmark } from "#/showcase/brand";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
	return (
		<main className="mx-auto flex max-w-[40rem] flex-col gap-6 px-4 py-16">
			<Wordmark size={36} />
			<h1 className="font-display text-title-lg">Your money, mapped.</h1>
			<p className="text-body text-content-secondary">
				The app isn't built yet. The design system showcase is ready to look at.
			</p>
			<Link
				to="/showcase"
				className="inline-flex h-12 w-fit items-center rounded-md bg-interactive-primary px-5 font-semibold text-on-interactive hover:bg-interactive-primary-hover"
			>
				Open the showcase
			</Link>
		</main>
	);
}

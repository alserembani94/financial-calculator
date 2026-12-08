import { createFileRoute, redirect } from "@tanstack/react-router";

// The Salary screen has its own address (#29). Inside the app, / goes there before anything
// renders: the English pages' home, as /ms is the Malay ones'. A visit to / never reaches the app:
// the host answers it with the page at / (seo-shells.ts, #109), which follows the saved language,
// or, in a build without the Malay pages, with a 302 to /salary (public/_redirects).
export const Route = createFileRoute("/")({
	beforeLoad: () => {
		throw redirect({ to: "/salary" });
	},
});

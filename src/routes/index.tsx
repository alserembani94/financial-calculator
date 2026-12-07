import { createFileRoute, redirect } from "@tanstack/react-router";

// The Salary screen has its own address (#29). Until an overview takes /, the app sends / there
// before anything renders; in production Cloudflare answers / with a 302 first (public/_redirects).
export const Route = createFileRoute("/")({
	beforeLoad: () => {
		throw redirect({ to: "/salary" });
	},
});

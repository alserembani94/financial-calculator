import { createFileRoute, redirect } from "@tanstack/react-router";

// The Malay Salary page has its own address, as the English one does: /ms goes there in the app,
// as / goes to /salary. At the host, /ms and /ms/ redirect first (public/_redirects).
export const Route = createFileRoute("/ms/")({
	beforeLoad: () => {
		throw redirect({ to: "/ms/salary" });
	},
});

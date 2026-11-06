import { createFileRoute, notFound, Outlet } from "@tanstack/react-router";

/** The showcase is a development tool: production builds answer "not found". */
export const Route = createFileRoute("/showcase")({
	beforeLoad: () => {
		if (!import.meta.env.DEV) throw notFound();
	},
	component: Outlet,
});

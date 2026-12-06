import { TanStackDevtools } from "@tanstack/react-devtools";
import { TanStackRouterDevtoolsPanel } from "@tanstack/react-router-devtools";

/**
 * TanStack's devtools, for development only. The root route loads this file
 * lazily under `import.meta.env.DEV`, so a production build never includes it
 * (#18), whatever the devtools Vite plugin does.
 */
export default function Devtools() {
	return (
		<TanStackDevtools
			config={{ position: "bottom-right" }}
			plugins={[
				{ name: "TanStack Router", render: <TanStackRouterDevtoolsPanel /> },
			]}
		/>
	);
}

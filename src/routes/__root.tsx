import { TanStackDevtools } from "@tanstack/react-devtools";
import { createRootRoute, Outlet, useRouter } from "@tanstack/react-router";
import { TanStackRouterDevtoolsPanel } from "@tanstack/react-router-devtools";

import { I18nProvider, RouterProvider } from "react-aria-components";

import "../fonts";
import "../styles.css";

export const Route = createRootRoute({
	component: RootComponent,
});

function RootComponent() {
	const router = useRouter();
	return (
		<>
			{/* React Aria links navigate through TanStack Router, without a page reload. */}
			<RouterProvider navigate={(href) => router.navigate({ href })}>
				<I18nProvider locale="en-MY">
					<Outlet />
				</I18nProvider>
			</RouterProvider>
			<TanStackDevtools
				config={{
					position: "bottom-right",
				}}
				plugins={[
					{
						name: "TanStack Router",
						render: <TanStackRouterDevtoolsPanel />,
					},
				]}
			/>
		</>
	);
}

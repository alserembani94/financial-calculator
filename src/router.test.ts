import { createMemoryHistory } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";
import { getRouter } from "./router";

const routeId = (router: ReturnType<typeof getRouter>) =>
	router.state.matches.at(-1)?.routeId;

describe("the router", () => {
	it("sends / to the Salary screen's own address (#29)", async () => {
		const router = getRouter(createMemoryHistory({ initialEntries: ["/"] }));
		await router.load();
		expect(router.state.location.pathname).toBe("/salary");
		// The Salary route, not only the address: an address no route matches still reads /salary.
		expect(routeId(router)).toBe("/salary");
	});

	it("sends an in-app navigation to / there too, leaving no / to go back to", async () => {
		const history = createMemoryHistory({
			initialEntries: ["/no-such-page"],
		});
		const router = getRouter(history);
		await router.load();
		await router.navigate({ to: "/" });
		expect(router.state.location.pathname).toBe("/salary");
		expect(routeId(router)).toBe("/salary");
		// Going back skips /, so it never bounces forward again.
		history.back();
		expect(history.location.pathname).toBe("/no-such-page");
	});
});

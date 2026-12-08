import { RouterProvider } from "@tanstack/react-router";
import ReactDOM from "react-dom/client";
import { getRouter } from "./router";
import { supplyReactAriaStrings } from "./site/react-aria-strings";

// React Aria's own words ("Dismiss", "Empty"), from the site's wording, before anything renders.
// English only for now: the Malay pages will pick by the shell's language (#105).
supplyReactAriaStrings("en");

const router = getRouter();

const rootElement = document.getElementById("app");
if (!rootElement) throw new Error('index.html has no element with id "app"');

if (!rootElement.innerHTML) {
	const root = ReactDOM.createRoot(rootElement);
	root.render(<RouterProvider router={router} />);
}

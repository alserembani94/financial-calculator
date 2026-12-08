import { RouterProvider } from "@tanstack/react-router";
import ReactDOM from "react-dom/client";
import { getRouter } from "./router";
import { langOfCode } from "./site/language";
import { supplyReactAriaStrings } from "./site/react-aria-strings";
import { SITE_WORDS } from "./site/words";

// React Aria's own words ("Dismiss", "Empty"), from the site's wording, before anything renders,
// in the page's language: the one its shell wrote in <html lang> (ms-MY on a Malay page, #108).
// A page never changes language without a page load (the switch reloads, #78), so this holds.
const lang = langOfCode(document.documentElement.lang);
supplyReactAriaStrings(lang, SITE_WORDS[lang].REACT_ARIA);

const router = getRouter();

const rootElement = document.getElementById("app");
if (!rootElement) throw new Error('index.html has no element with id "app"');

if (!rootElement.innerHTML) {
	const root = ReactDOM.createRoot(rootElement);
	root.render(<RouterProvider router={router} />);
}

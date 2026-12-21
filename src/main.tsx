import { RouterProvider } from "@tanstack/react-router";
import { StrictMode } from "react";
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

// The app mounts on every page (ADR-0009). An article's shell already holds its text, which
// React replaces on its first commit; waiting for the router to load the page's route first
// makes that one commit, with no empty frame between the text and the app (#139).
const root = ReactDOM.createRoot(rootElement);
// Strict Mode: in development only, React renders and runs effects a second time, so one that isn't
// safe to repeat shows itself. `useLinkArrival` writes while rendering and relies on being so.
const mount = () =>
	root.render(
		<StrictMode>
			<RouterProvider router={router} />
		</StrictMode>,
	);
router.load().then(mount, mount);

// The site's origin, in a module of its own (#239), as titles.ts is (CR11-5): the Worker's
// calculator tool writes its links with it, without the page registry and everything it imports.
// It imports nothing, so the build config can read it through pages.ts.

/** The site's origin, the only place it is written. */
export const ORIGIN = "https://finance.alserembani.com";

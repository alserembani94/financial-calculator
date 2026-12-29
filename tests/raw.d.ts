// Types for Vite's `?raw` import of a Markdown file, for the tests' TypeScript project, which doesn't
// have `vite/client`.
declare module "*.md?raw" {
	const text: string;
	export default text;
}

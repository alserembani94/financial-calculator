// One mutation in a scratch copy: a plain string replace that must match exactly once. Backs the
// file up first (once), so restore.sh can put every mutated file back.
// usage: node mut.mjs <copy> <file relative to copy> <old> <new>
//        node mut.mjs <copy> --rename <from> <to>     (then: bun run generate-routes in the copy)
import { copyFileSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

const [copy, file, a, b] = process.argv.slice(2);
if (!copy || !file || a === undefined || b === undefined) {
	console.error("usage: node mut.mjs <copy> <file> <old> <new> | <copy> --rename <from> <to>");
	process.exit(2);
}
const backups = `${copy}.backups`;
mkdirSync(backups, { recursive: true });
// One backup file per path, named so any path round-trips (QA's earlier helper lost "__").
const backup = (path) => join(backups, encodeURIComponent(path));
const log = join(backups, "renames.json");

if (file === "--rename") {
	const renames = existsSync(log) ? JSON.parse(readFileSync(log, "utf8")) : [];
	mkdirSync(dirname(join(copy, b)), { recursive: true });
	renameSync(join(copy, a), join(copy, b));
	writeFileSync(log, JSON.stringify([...renames, [a, b]]));
	console.log(`renamed ${a} -> ${b}`);
} else {
	const path = join(copy, file);
	const text = readFileSync(path, "utf8");
	const n = text.split(a).length - 1;
	if (n !== 1) {
		console.error(`mut: ${n} matches in ${file}, expected exactly 1; nothing changed`);
		process.exit(1);
	}
	if (!existsSync(backup(file))) copyFileSync(path, backup(file));
	writeFileSync(path, text.replace(a, b));
	console.log(`mutated ${file}`);
}

// Apply the saved appearance and motion choice before the first paint, so the
// page never flashes the wrong theme or moves when it shouldn't. A same-origin
// file, not inline, so the Content Security Policy's `script-src 'self'` covers
// it with no hash (public/_headers). Kept in sync with ThemeSwitcher and
// MotionSwitcher.
// A classic script: everything stays inside the block, so nothing becomes a global.
try {
	const root = document.documentElement;
	const theme = localStorage.getItem("petawang-theme");
	if (theme === "light" || theme === "dark")
		root.setAttribute("data-theme", theme);
	const motion = localStorage.getItem("petawang-motion");
	if (motion === "reduced" || motion === "full")
		root.setAttribute("data-motion", motion);
} catch {
	// Storage can be blocked; the page then follows the device.
}

# Disclosure

A section the person can show or hide, such as "Zakat, for information". Used for information that some people want and most don't, so it's closed by default.

## Provide
- A heading that names the content, written as it would be if the content were always shown.
- The content, and whether it starts open (default: closed).

## Rules
- The heading contains the toggle: a `<button>` that fills the heading row, with `aria-expanded` and `aria-controls` pointing at the content. The button's name is the heading text; its state is announced by `aria-expanded`, not by changing the words.
- A chevron (24px, `interactive-primary`) on the right of the heading points down when closed and up when open. It's decorative and hidden from screen readers.
- The row is at least `target-min` (44px) tall. The heading text uses the section-heading type style; a short one-line summary under it in `content-secondary` says who it's for or what's inside ("For Muslims working in KL, Putrajaya or Labuan").
- Open content is a normal part of the page: not a popover, not a sheet, and it isn't removed from the page's reading order once shown.
- Opening it doesn't move focus; focus stays on the button.
- It expands over `duration-overlay`; nothing animates when `prefers-reduced-motion` is set.
- Not for anything someone needs to trust the result: that is always shown.

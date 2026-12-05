# InfoPrompt

A short message about part of the screen: a rule that changes the result, a warning, an error or a success. It never holds the result itself.

## Provide
- `sentiment`: `neutral`, `warning`, `negative` or `positive`.
- A bold first sentence with the key fact, then at most one sentence and one link.

## Rules
- Neutral on `surface-neutral`; warning on `warning-surface` with `warning-content`; error on `negative-surface` with a `negative` icon; success on `positive-surface` with a `positive` icon. Text is `content-primary` except on warning.
- Every prompt has an icon and words, so meaning never rests on colour.
- Include the key detail: the amount, the year or the threshold. "SOCSO and EIS stop rising at RM 6,000", not "Some contributions are capped".
- Errors and warnings can't be dismissed. Errors use `role="alert"`; others `role="note"` or `role="status"`.
- Radius `radius-lg`, padding `space-3` by `space-4`, `small` text.

/**
 * Accessible name given to a form component through `aria-label` on its host.
 *
 * The host is not what a screen reader lands on: the focusable control is
 * inside the shadow root, so a label on the host alone names nothing. Each
 * component lists `aria-label` in its `attributes` (which re-renders it when
 * the attribute changes) and forwards this value to the inner control.
 *
 * It is read from the host rather than declared as a field because
 * `ariaLabel` is a native `HTMLElement` property.
 *
 * INTERNAL: not exported from the package root.
 */
export function getHostLabel(host: HTMLElement | undefined): string | undefined {
	return host?.getAttribute('aria-label') || undefined;
}

/**
 * Whether a popover element is showing right now.
 *
 * The `toggle` event arrives on a later task, so a component's own `isOpen`
 * still holds the old state right after `showPopover()` / `hidePopover()`, and
 * a popover hidden by leaving the DOM fires no event at all. `fallback` is
 * returned where the Popover API is not implemented.
 */
export function isPopoverOpen(popoverEl: HTMLElement, fallback: boolean): boolean {
	if (typeof ToggleEvent === 'undefined') {
		return fallback;
	}
	return popoverEl.matches(':popover-open');
}

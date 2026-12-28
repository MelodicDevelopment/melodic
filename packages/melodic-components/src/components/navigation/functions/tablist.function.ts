/** The parts of a tab or step config the tablist keyboard logic needs. */
export interface TablistEntry {
	value: string;
	disabled?: boolean;
}

/**
 * Value of the entry that takes the tablist's one place in the tab order: the
 * active one, or the first enabled one when no enabled entry is active (no
 * value yet, or the active tab was removed or disabled). Without the fallback
 * every tab had `tabindex="-1"` and the keyboard could not reach any of them.
 */
export function resolveTabStop(entries: TablistEntry[], active: string): string | null {
	const enabled = entries.filter((entry) => !entry.disabled);
	return (enabled.find((entry) => entry.value === active) ?? enabled[0])?.value ?? null;
}

/**
 * Value of the entry a tablist key event came from: a config-mode element
 * carries `data-value`, a slotted one is the event target itself.
 */
export function focusedEntryValue(event: Event): string | null {
	const target = event.target;
	if (!(target instanceof Element)) return null;
	return target.closest('[data-value]')?.getAttribute('data-value') ?? target.closest('ml-tab, ml-step')?.getAttribute('value') ?? null;
}

/** Alt+Left, Ctrl+Home and the like belong to the browser, not to arrow navigation. */
export function hasModifier(event: KeyboardEvent): boolean {
	return event.altKey || event.ctrlKey || event.metaKey || event.shiftKey;
}

/** Whether a slotted element is disabled; `disabled="false"` is not, as in the element itself. */
export function isDisabledElement(element: Element): boolean {
	const value = element.getAttribute('disabled');
	return value !== null && value !== 'false';
}

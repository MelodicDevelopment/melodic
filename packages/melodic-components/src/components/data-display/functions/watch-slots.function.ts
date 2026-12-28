import { watchSlotPresence } from '../../../functions/index.js';

/** One slot per shadow tree already being watched (see below). */
const watched = new WeakSet<Element>();

/**
 * `watchSlotPresence` for use in `onConnect`.
 *
 * A component attached again after it was destroyed renders a new shadow tree,
 * so watching from `onCreate` left it listening to slots that no longer exist.
 * A plain DOM move keeps the tree, and must not add a second set of listeners.
 */
export function watchSlots(shadow: ShadowRoot | null, onChange: (slotName: string, hasContent: boolean) => void): void {
	const marker = shadow?.querySelector('slot');
	if (!shadow || !marker || watched.has(marker)) return;
	watched.add(marker);
	watchSlotPresence(shadow, onChange);
}

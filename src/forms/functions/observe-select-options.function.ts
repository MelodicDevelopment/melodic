/**
 * Call `resync` whenever the options of a native single `<select>` change.
 *
 * A `<select>` can only hold a value it has an option for. Interpolated options
 * are rendered after the select's own bindings (and fetched ones much later),
 * and the browser then picks the first option by itself, so the control shows
 * one value while the model holds another. The callback runs before paint.
 *
 * Returns a cleanup function; does nothing for any other element.
 */
export function observeSelectOptions(element: Element, resync: () => void): () => void {
	if (element.tagName !== 'SELECT' || (element as HTMLSelectElement).multiple) {
		return () => undefined;
	}

	const observer = new MutationObserver(resync);
	observer.observe(element, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['value'] });

	return () => observer.disconnect();
}

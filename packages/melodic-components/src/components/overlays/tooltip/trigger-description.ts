import { clearCrossRootDescription, getFocusableControl, setCrossRootDescription } from '../../../utils/accessibility/cross-root-aria.js';

/**
 * Keeps a tooltip's text on its trigger as a description.
 *
 * The description goes on the element that takes focus (for `<ml-button>`, the
 * `<button>` inside it): on the host it is not announced. A description that
 * something else put there (a consumer's `aria-describedby`, the error text of
 * an `ml-form-field`) is left alone.
 */
export class TriggerDescription {
	private _target: HTMLElement | null = null;
	private _text: string | null = null;

	/** Describe `trigger` with the text of `content`. Safe to call repeatedly. */
	public apply(trigger: Element, content: Element | null): void {
		const target = getFocusableControl(trigger);
		if (this._target !== target) {
			// The control inside the trigger was not rendered yet, or was replaced.
			this.clear();
		}

		const current = target.getAttribute('aria-description');
		const describedElsewhere = trigger.hasAttribute('aria-describedby') || target.hasAttribute('aria-describedby') || (current !== null && current !== this._text);
		if (describedElsewhere) {
			this.clear();
			return;
		}

		setCrossRootDescription(target, content ? [content] : []);
		this._target = target;
		this._text = target.getAttribute('aria-description');
	}

	/** Remove the description, if it is still the one put there. */
	public clear(): void {
		if (this._target && this._text !== null && this._target.getAttribute('aria-description') === this._text) {
			clearCrossRootDescription(this._target);
		}
		this._target = null;
		this._text = null;
	}
}

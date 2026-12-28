import { MelodicComponent } from '@melodicdev/core';
import type { IElementRef } from '@melodicdev/core';
import { registerAdapter } from '@melodicdev/core/forms';
import type { ControlSize } from '../../../types/index.js';
import { textareaTemplate } from './textarea.template.js';
import { textareaStyles } from './textarea.styles.js';

registerAdapter<string>((el) => el.tagName === 'ML-TEXTAREA', {
	inputEvent: 'ml:input',
	blurEvent: 'focusout',
	getValue: (el) => (el as unknown as { value: string }).value ?? '',
	setValue: (el, value) => { (el as unknown as { value: string }).value = value !== null && value !== undefined ? String(value) : ''; },
	setDisabled: (el, disabled) => { (el as unknown as { disabled: boolean }).disabled = disabled; }
});

/**
 * ml-textarea - Multi-line text input component
 *
 * @example
 * ```html
 * <ml-textarea label="Description" placeholder="Enter description"></ml-textarea>
 * <ml-textarea label="Bio" rows="5" max-length="500"></ml-textarea>
 * <ml-textarea label="Notes" auto-resize></ml-textarea>
 * ```
 *
 * @fires ml:input - Emitted on input
 * @fires ml:change - Emitted on change (blur)
 * @fires ml:focus - Emitted on focus
 * @fires ml:blur - Emitted on blur
 */
@MelodicComponent({
	selector: 'ml-textarea',
	template: textareaTemplate,
	styles: textareaStyles,
	attributes: ['value', 'placeholder', 'label', 'hint', 'error', 'size', 'rows', 'max-length', 'disabled', 'readonly', 'required', 'resize', 'name', 'aria-label']
})
export class TextareaComponent implements IElementRef {
	public elementRef!: HTMLElement;

	/** Current value */
	public value = '';

	/** Placeholder text */
	public placeholder = '';

	/** Label text */
	public label = '';

	/** Hint text shown below textarea */
	public hint = '';

	/** Error message (shows error state when set) */
	public error = '';

	/** Input size */
	public size: ControlSize = 'md';

	/** Number of visible text lines */
	public rows = 3;

	/** Maximum character length */
	public maxLength = 0;

	/** Disable the textarea */
	public disabled = false;

	/** Make textarea readonly */
	public readonly = false;

	/** Mark as required */
	public required = false;

	/** Allow vertical resize */
	public resize = false;

	/** Internal focus state */
	public focused = false;

	/** Form field name, forwarded to the inner textarea. */
	public name = '';

	/**
	 * Accessible name for the inner control when there is no visible label.
	 * An `aria-label` on the HOST names the custom element, not the
	 * `<textarea>` inside its shadow root.
	 */
	public get fieldLabel(): string {
		return this.label || this.elementRef?.getAttribute('aria-label') || this.placeholder || '';
	}

	public handleInput = (event: Event): void => {
		const target = event.target as HTMLTextAreaElement;
		this.value = target.value;

		this.elementRef.dispatchEvent(
			new CustomEvent('ml:input', {
				bubbles: true,
				composed: true,
				detail: { value: this.value }
			})
		);
		this.syncWriteBack(target);
	};

	public handleChange = (event: Event): void => {
		const target = event.target as HTMLTextAreaElement;
		this.value = target.value;

		this.elementRef.dispatchEvent(
			new CustomEvent('ml:change', {
				bubbles: true,
				composed: true,
				detail: { value: this.value }
			})
		);
		this.syncWriteBack(target);
	};

	/**
	 * A listener may have rewritten `value` (a digit filter, a length cap). When
	 * the result equals the value last rendered, the template sees no change and
	 * the rejected text would stay in the field.
	 */
	private syncWriteBack(target: HTMLTextAreaElement): void {
		const value = String(this.value ?? '');
		if (target.value !== value) {
			target.value = value;
		}
	}

	public handleFocus = (): void => {
		this.focused = true;
		this.elementRef.dispatchEvent(
			new CustomEvent('ml:focus', {
				bubbles: true,
				composed: true
			})
		);
	};

	public handleBlur = (): void => {
		this.focused = false;
		this.elementRef.dispatchEvent(
			new CustomEvent('ml:blur', {
				bubbles: true,
				composed: true
			})
		);
	};
}

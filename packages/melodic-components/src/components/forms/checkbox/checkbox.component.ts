import { MelodicComponent } from '@melodicdev/core';
import type { IElementRef } from '@melodicdev/core';
import { registerAdapter } from '@melodicdev/core/forms';
import type { ControlSize } from '../../../types/index.js';
import { getHostLabel } from '../host-label.js';
import { checkboxTemplate } from './checkbox.template.js';
import { checkboxStyles } from './checkbox.styles.js';

registerAdapter<boolean>((el) => el.tagName === 'ML-CHECKBOX', {
	inputEvent: 'ml:change',
	blurEvent: 'focusout',
	getValue: (el) => Boolean((el as unknown as { checked: boolean }).checked),
	setValue: (el, value) => { (el as unknown as { checked: boolean }).checked = Boolean(value); },
	setDisabled: (el, disabled) => { (el as unknown as { disabled: boolean }).disabled = disabled; }
});

/**
 * ml-checkbox - Checkbox input component
 *
 * @example
 * ```html
 * <ml-checkbox label="Accept terms"></ml-checkbox>
 * <ml-checkbox label="Subscribe" checked></ml-checkbox>
 * <ml-checkbox label="Indeterminate" indeterminate></ml-checkbox>
 * ```
 *
 * @fires ml:change - Emitted when checked state changes
 */
@MelodicComponent({
	selector: 'ml-checkbox',
	template: checkboxTemplate,
	styles: checkboxStyles,
	attributes: ['label', 'hint', 'error', 'size', 'checked', 'indeterminate', 'disabled', 'name', 'value', 'aria-label']
})
export class CheckboxComponent implements IElementRef {
	public elementRef!: HTMLElement;

	/** Checkbox label */
	public label = '';

	/** Hint text below the checkbox */
	public hint = '';

	/** Error message (shows error state when set; auto-populated by the forms system) */
	public error = '';

	/** Checkbox size */
	public size: ControlSize = 'md';

	/** Checked state */
	public checked = false;

	/** Form field name, forwarded to the inner input. */
	public name = '';

	/** Value submitted when checked (mirrors the native checkbox `value`). */
	public value = 'on';

	/** Indeterminate state */
	public indeterminate = false;

	/** Disabled state */
	public disabled = false;

	/** Accessible name set through `aria-label` on the host. */
	public get hostLabel(): string | undefined {
		return getHostLabel(this.elementRef);
	}

	public handleChange = (event: Event): void => {
		if (this.disabled) {
			event.preventDefault();
			return;
		}

		const target = event.target as HTMLInputElement;
		this.checked = target.checked;
		this.indeterminate = false;

		this.elementRef.dispatchEvent(
			new CustomEvent('ml:change', {
				bubbles: true,
				composed: true,
				detail: { checked: this.checked }
			})
		);
	};
}

import { MelodicComponent } from '@melodicdev/core';
import type { IElementRef } from '@melodicdev/core';
import { registerAdapter } from '@melodicdev/core/forms';
import type { ControlSize } from '../../../types/index.js';
import { getHostLabel } from '../host-label.js';
import { sliderTemplate } from './slider.template.js';
import { sliderStyles } from './slider.styles.js';

registerAdapter<number>((el) => el.tagName === 'ML-SLIDER', {
	inputEvent: 'ml:input',
	blurEvent: 'focusout',
	getValue: (el) => Number((el as unknown as { value: number | string }).value) || 0,
	setValue: (el, value) => { (el as unknown as { value: number }).value = Number(value) || 0; },
	setDisabled: (el, disabled) => { (el as unknown as { disabled: boolean }).disabled = disabled; }
});

/**
 * ml-slider - Range slider input
 *
 * @example
 * ```html
 * <ml-slider label="Volume" value="50"></ml-slider>
 * <ml-slider label="Price" min="0" max="1000" step="10" show-value></ml-slider>
 * ```
 *
 * @fires ml:input - Emitted on each input change
 * @fires ml:change - Emitted on final change (mouseup/touchend)
 */
@MelodicComponent({
	selector: 'ml-slider',
	template: sliderTemplate,
	styles: sliderStyles,
	attributes: ['label', 'value', 'min', 'max', 'step', 'size', 'disabled', 'show-value', 'hint', 'error', 'aria-label']
})
export class SliderComponent implements IElementRef {
	public elementRef!: HTMLElement;

	/** Label text */
	public label = '';

	/** Current value */
	public value = 50;

	/** Minimum value */
	public min = 0;

	/** Maximum value */
	public max = 100;

	/** Step increment */
	public step = 1;

	/** Slider size */
	public size: ControlSize = 'md';

	/** Disable the slider */
	public disabled = false;

	/** Show current value */
	public showValue = false;

	/** Hint text */
	public hint = '';

	/** Error message */
	public error = '';

	/** Accessible name set through `aria-label` on the host. */
	public get hostLabel(): string | undefined {
		return getHostLabel(this.elementRef);
	}

	/** Ratio 0–1 for fill track */
	public get ratio(): number {
		const range = this.max - this.min;
		if (range <= 0) return 0;
		return Math.min(Math.max((this.value - this.min) / range, 0), 1);
	}

	/** CSS width for fill that matches native thumb position */
	public get fillWidth(): string {
		// The native thumb center travels from (thumb/2) to (100% - thumb/2), so
		// the fill must extend by (0.5 - ratio) * thumb-size beyond ratio*100%.
		// Derive it from the same token that sizes the thumb so themed thumb
		// sizes keep the fill aligned.
		const p = this.ratio;
		return `calc(${p * 100}% + ${0.5 - p} * var(--ml-slider-thumb-size, 20px))`;
	}

	public handleInput = (event: Event): void => {
		const target = event.target as HTMLInputElement;
		this.value = Number(target.value);

		this.elementRef.dispatchEvent(
			new CustomEvent('ml:input', {
				bubbles: true,
				composed: true,
				detail: { value: this.value }
			})
		);
	};

	public handleChange = (event: Event): void => {
		const target = event.target as HTMLInputElement;
		this.value = Number(target.value);

		this.elementRef.dispatchEvent(
			new CustomEvent('ml:change', {
				bubbles: true,
				composed: true,
				detail: { value: this.value }
			})
		);
	};
}

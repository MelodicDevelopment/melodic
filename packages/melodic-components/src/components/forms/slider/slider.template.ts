import { html, classMap, live, styleMap, when } from '@melodicdev/core';
import type { SliderComponent } from './slider.component.js';

// Binding order matters: `min` / `max` / `step` come BEFORE `.value`. A range
// input clamps a value to the range in force when it is assigned, so writing
// the value first clamped it to the default 0–100 and `max="1000" value="500"`
// rendered its thumb at 100. `live()` writes it again when the range changes
// later: the browser's clamped value stays behind otherwise.
export function sliderTemplate(c: SliderComponent) {
	return html`
		<div
			part="base"
			class=${classMap({
				'ml-slider': true,
				[`ml-slider--${c.size}`]: true,
				'ml-slider--disabled': c.disabled,
				'ml-slider--error': !!c.error
			})}
		>
			${when(
				!!c.label || c.showValue,
				() => html`
					<div part="header" class="ml-slider__header">
						${when(!!c.label, () => html`<label part="label" class="ml-slider__label">${c.label}</label>`)}
						${when(c.showValue, () => html`<span part="value" class="ml-slider__value">${c.value}</span>`)}
					</div>
				`
			)}

			<div part="track-wrapper" class="ml-slider__track-wrapper">
				<div part="track" class="ml-slider__track">
					<div part="fill" class="ml-slider__fill" style=${styleMap({ width: c.fillWidth })}></div>
				</div>
				<input
					part="input"
					class="ml-slider__input"
					type="range"
					min=${c.min}
					max=${c.max}
					step=${c.step}
					.value=${live(String(c.value))}
					disabled=${c.disabled}
					aria-label=${c.label || c.hostLabel || 'Slider'}
					aria-describedby=${c.error ? 'error' : c.hint ? 'hint' : undefined}
					aria-invalid=${c.error ? 'true' : undefined}
					@input=${c.handleInput}
					@change=${c.handleChange}
				/>
			</div>

			${when(
				!!c.error,
				() => html`<span id="error" part="error" class="ml-slider__error">${c.error}</span>`,
				() => html`${when(!!c.hint, () => html`<span id="hint" part="hint" class="ml-slider__hint">${c.hint}</span>`)}`
			)}
		</div>
	`;
}

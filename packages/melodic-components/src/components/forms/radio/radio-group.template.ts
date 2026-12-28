import { html, classMap, when } from '@melodicdev/core';
import type { RadioGroupComponent } from './radio-group.component.js';

export function radioGroupTemplate(c: RadioGroupComponent) {
	return html`
		<fieldset
			part="base"
			class=${classMap({
				'ml-radio-group': true,
				[`ml-radio-group--${c.orientation}`]: true,
				'ml-radio-group--disabled': c.disabled,
				'ml-radio-group--error': !!c.error
			})}
			role="radiogroup"
			aria-labelledby=${c.label ? 'legend' : undefined}
			aria-label=${c.label ? undefined : c.hostLabel}
			aria-describedby=${c.error ? 'error' : c.hint ? 'hint' : undefined}
			aria-invalid=${c.error ? 'true' : undefined}
			aria-required=${c.required ? 'true' : undefined}
		>
			${when(
				!!c.label,
				() => html`
					<legend id="legend" part="legend" class="ml-radio-group__legend">
						${c.label}
						${when(c.required, () => html`<span part="required" class="ml-radio-group__required">*</span>`)}
					</legend>
				`
			)}

			<div part="options" class="ml-radio-group__options">
				<slot @slotchange=${c.handleSlotChange}></slot>
			</div>

			${when(
				!!c.error,
				() => html`<span id="error" part="error" class="ml-radio-group__error">${c.error}</span>`,
				() => html`${when(!!c.hint, () => html`<span id="hint" part="hint" class="ml-radio-group__hint">${c.hint}</span>`)}`
			)}
		</fieldset>
	`;
}

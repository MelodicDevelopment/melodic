import { html, classMap, when } from '@melodicdev/core';
import type { RadioCardGroupComponent } from './radio-card-group.component.js';

export function radioCardGroupTemplate(c: RadioCardGroupComponent) {
	return html`
		<fieldset
			part="base"
			class=${classMap({
				'ml-radio-card-group': true,
				'ml-radio-card-group--disabled': c.disabled,
				'ml-radio-card-group--error': !!c.error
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
					<legend id="legend" part="legend" class="ml-radio-card-group__legend">
						${c.label}
						${when(c.required, () => html`<span part="required" class="ml-radio-card-group__required">*</span>`)}
					</legend>
				`
			)}

			<div part="options" class=${classMap({
				'ml-radio-card-group__options': true,
				[`ml-radio-card-group__options--${c.orientation}`]: true
			})}>
				<slot @slotchange=${c.handleSlotChange}></slot>
			</div>

			${when(
				!!c.error,
				() => html`<span id="error" part="error" class="ml-radio-card-group__error">${c.error}</span>`,
				() => html`${when(!!c.hint, () => html`<span id="hint" part="hint" class="ml-radio-card-group__hint">${c.hint}</span>`)}`
			)}
		</fieldset>
	`;
}

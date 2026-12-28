import { html, classMap, when } from '@melodicdev/core';
import type { ButtonGroupComponent } from './button-group.component.js';

export function buttonGroupTemplate(c: ButtonGroupComponent) {
	return html`
		<div
			part="base"
			class=${classMap({
				'ml-button-group': true,
				'ml-button-group--disabled': c.disabled,
				'ml-button-group--error': !!c.error
			})}
			role="group"
			aria-label=${c.hostLabel}
			aria-describedby=${c.error ? 'error' : undefined}
		>
			<slot @slotchange=${c.handleSlotChange}></slot>
		</div>
		${when(!!c.error, () => html`<span id="error" part="error" class="ml-button-group__error">${c.error}</span>`)}
	`;
}

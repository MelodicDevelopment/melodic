import { html, classMap, when } from '@melodicdev/core';
import type { RadioComponent } from './radio.component.js';

export function radioTemplate(c: RadioComponent) {
	return html`
		<label
			class=${classMap({
				'ml-radio': true,
				[`ml-radio--${c.size}`]: true,
				'ml-radio--checked': c.checked,
				'ml-radio--disabled': c.isDisabled
			})}
		>
			<input
				type="radio"
				class="ml-radio__input"
				name="${c.name}"
				value="${c.value}"
				tabindex=${c.tabbable ? '0' : '-1'}
				.checked=${c.checked}
				?disabled=${c.isDisabled}
				aria-label=${c.label ? undefined : c.hostLabel}
				aria-describedby=${c.hint ? 'hint' : undefined}
				@change=${c.handleChange}
			/>
			<span class="ml-radio__circle">
				<span class="ml-radio__dot"></span>
			</span>
			${when(!!c.label, () => html`<span class="ml-radio__label">${c.label}</span>`)}
		</label>
		${when(!!c.hint, () => html`<span id="hint" class="ml-radio__hint">${c.hint}</span>`)}
	`;
}

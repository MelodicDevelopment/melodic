import { html, classMap, when } from '@melodicdev/core';
import type { CheckboxComponent } from './checkbox.component.js';

export function checkboxTemplate(c: CheckboxComponent) {
	return html`
		<label
			part="base"
			class=${classMap({
				'ml-checkbox': true,
				[`ml-checkbox--${c.size}`]: true,
				'ml-checkbox--checked': c.checked,
				'ml-checkbox--indeterminate': c.indeterminate,
				'ml-checkbox--disabled': c.disabled,
				'ml-checkbox--error': !!c.error
			})}
		>
			<input
				type="checkbox"
				part="input"
				class="ml-checkbox__input"
				name="${c.name}"
				value="${c.value}"
				.checked=${c.checked}
				.indeterminate=${c.indeterminate}
				?disabled=${c.disabled}
				aria-label=${c.label ? undefined : c.hostLabel}
				aria-describedby=${c.error ? 'error' : c.hint ? 'hint' : undefined}
				aria-invalid=${c.error ? 'true' : undefined}
				@change=${c.handleChange}
			/>
			<span part="box" class="ml-checkbox__box">
				${when(
					c.checked && !c.indeterminate,
					() => html`
						<svg part="check" class="ml-checkbox__check" viewBox="0 0 12 12" fill="none">
							<path d="M2.5 6L5 8.5L9.5 3.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
						</svg>
					`
				)}
				${when(
					c.indeterminate,
					() => html`
						<svg part="minus" class="ml-checkbox__minus" viewBox="0 0 12 12" fill="none">
							<path d="M2.5 6H9.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
						</svg>
					`
				)}
			</span>
			${when(!!c.label, () => html`<span part="label" class="ml-checkbox__label">${c.label}</span>`)}
		</label>
		${when(
			!!c.error,
			() => html`<span id="error" part="error" class="ml-checkbox__error">${c.error}</span>`,
			() => html`${when(!!c.hint, () => html`<span id="hint" part="hint" class="ml-checkbox__hint">${c.hint}</span>`)}`
		)}
	`;
}

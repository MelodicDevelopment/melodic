import { html, classMap, when } from '@melodicdev/core';
import type { ToggleComponent } from './toggle.component.js';

export function toggleTemplate(c: ToggleComponent) {
	return html`
		<label
			class=${classMap({
				'ml-toggle': true,
				[`ml-toggle--${c.size}`]: true,
				'ml-toggle--checked': c.checked,
				'ml-toggle--disabled': c.disabled,
				'ml-toggle--error': !!c.error
			})}
		>
			<input
				type="checkbox"
				class="ml-toggle__input"
				.checked=${c.checked}
				?disabled=${c.disabled}
				aria-label=${c.label ? undefined : c.hostLabel}
				aria-describedby=${c.error ? 'error' : c.hint ? 'hint' : undefined}
				aria-invalid=${c.error ? 'true' : undefined}
				@change=${c.handleChange}
			/>
			<span class="ml-toggle__track">
				<span class="ml-toggle__thumb"></span>
			</span>
			${when(!!c.label, () => html`<span class="ml-toggle__label">${c.label}</span>`)}
		</label>
		${when(
			!!c.error,
			() => html`<span id="error" class="ml-toggle__error">${c.error}</span>`,
			() => html`${when(!!c.hint, () => html`<span id="hint" class="ml-toggle__hint">${c.hint}</span>`)}`
		)}
	`;
}

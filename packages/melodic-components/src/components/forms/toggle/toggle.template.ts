import { html, classMap, when } from '@melodicdev/core';
import type { ToggleComponent } from './toggle.component.js';

export function toggleTemplate(c: ToggleComponent) {
	return html`
		<label
			part="base"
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
				part="input"
				class="ml-toggle__input"
				.checked=${c.checked}
				?disabled=${c.disabled}
				aria-label=${c.label ? undefined : c.hostLabel}
				aria-describedby=${c.error ? 'error' : c.hint ? 'hint' : undefined}
				aria-invalid=${c.error ? 'true' : undefined}
				@change=${c.handleChange}
			/>
			<span part="track" class="ml-toggle__track">
				<span part="thumb" class="ml-toggle__thumb"></span>
			</span>
			${when(!!c.label, () => html`<span part="label" class="ml-toggle__label">${c.label}</span>`)}
		</label>
		${when(
			!!c.error,
			() => html`<span id="error" part="error" class="ml-toggle__error">${c.error}</span>`,
			() => html`${when(!!c.hint, () => html`<span id="hint" part="hint" class="ml-toggle__hint">${c.hint}</span>`)}`
		)}
	`;
}

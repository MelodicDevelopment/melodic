import { html, classMap, when } from '@melodicdev/core';
import type { DatePickerComponent } from './date-picker.component.js';

export function datePickerTemplate(c: DatePickerComponent) {
	return html`
		<div part="base" class=${classMap({
			'ml-date-picker': true,
			[`ml-date-picker--${c.size}`]: true,
			'ml-date-picker--error': !!c.error,
			'ml-date-picker--disabled': c.disabled,
			'ml-date-picker--open': c.isOpen
		})}>
			${when(!!c.label, () => html`
				<label id="label" part="label" class="ml-date-picker__label">
					${c.label}
					${when(c.required, () => html`<span part="required" class="ml-date-picker__required">*</span>`)}
				</label>
			`)}

			<div part="trigger" class="ml-date-picker__trigger">
				<input
					type="text"
					part="input"
					class="ml-date-picker__input"
					.value=${c.displayValue}
					placeholder=${c.placeholder}
					?disabled=${c.disabled}
					?required=${c.required}
					autocomplete="off"
					aria-labelledby=${c.label ? 'label' : undefined}
					aria-label=${c.label ? undefined : c.hostLabel}
					aria-describedby=${c.error ? 'error' : c.hint ? 'hint' : undefined}
					aria-invalid=${c.error ? 'true' : undefined}
					aria-haspopup="dialog"
					aria-expanded=${c.isOpen ? 'true' : 'false'}
					@change=${c.handleInput}
					@click=${c.handleInputClick}
					@keydown=${c.handleKeyDown}
				/>
				<button
					type="button"
					part="calendar-btn"
					class="ml-date-picker__calendar-btn"
					?disabled=${c.disabled}
					aria-label="Open calendar"
					tabindex="-1"
					@click=${c.toggleCalendar}
				>
					<ml-icon icon="calendar-blank" size="sm" part="icon" class="ml-date-picker__icon"></ml-icon>
				</button>
			</div>

			<div part="popover" class="ml-date-picker__popover" popover="auto">
				<ml-calendar
					value=${c.value}
					min=${c.min}
					max=${c.max}
					min-year=${c.minYear}
					max-year=${c.maxYear}
					locale=${c.locale}
					week-starts-on=${c.weekStartsOn}
					@ml:select=${c.handleDateSelect}
				></ml-calendar>
			</div>

			${when(
				!!c.error,
				() => html`<span id="error" part="error" class="ml-date-picker__error">${c.error}</span>`,
				() => html`${when(!!c.hint, () => html`<span id="hint" part="hint" class="ml-date-picker__hint">${c.hint}</span>`)}`
			)}
		</div>
	`;
}

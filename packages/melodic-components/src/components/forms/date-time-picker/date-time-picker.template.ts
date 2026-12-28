import { html, classMap, when } from '@melodicdev/core';
import type { DateTimePickerComponent } from './date-time-picker.component.js';

export function dateTimePickerTemplate(c: DateTimePickerComponent) {
	return html`
		<div part="base" class=${classMap({
			'ml-date-time-picker': true,
			[`ml-date-time-picker--${c.size}`]: true,
			'ml-date-time-picker--error': !!c.error,
			'ml-date-time-picker--disabled': c.disabled
		})}>
			${when(!!c.label, () => html`
				<label id="label" part="label" class="ml-date-time-picker__label">
					${c.label}
					${when(c.required, () => html`<span part="required" class="ml-date-time-picker__required">*</span>`)}
				</label>
			`)}

			<div
				part="row"
				class="ml-date-time-picker__row"
				role="group"
				aria-labelledby=${c.label ? 'label' : undefined}
				aria-label=${c.label ? undefined : c.hostLabel}
				aria-describedby=${c.error ? 'error' : c.hint ? 'hint' : undefined}
			>
				<ml-date-picker
					.value=${c.dateValue}
					size=${c.size}
					?disabled=${c.disabled}
					?required=${c.required}
					min=${c.minDate}
					max=${c.maxDate}
					locale=${c.locale}
					week-starts-on=${c.weekStartsOn}
					aria-label="Date"
					placeholder="Select date"
				></ml-date-picker>

				<span part="divider" class="ml-date-time-picker__divider"></span>

				<ml-time-picker
					.value=${c.timeValue}
					size=${c.size}
					?disabled=${c.disabled}
					min=${c.minTime}
					max=${c.maxTime}
					step=${c.step}
					aria-label="Time"
					.twelveHour=${c.use12Hour}
					placeholder="Select time"
				></ml-time-picker>

				${when(!!c.tzLabelText, () => html`
					<span part="tz-label" class="ml-date-time-picker__tz-label" aria-label="Timezone">${c.tzLabelText}</span>
				`)}
			</div>

			${when(c.showViewerHint, () => html`
				<span part="viewer-hint" class="ml-date-time-picker__viewer-hint">${c.viewerHintText}</span>
			`)}

			${when(
				!!c.error,
				() => html`<span id="error" part="error" class="ml-date-time-picker__error">${c.error}</span>`,
				() => html`${when(!!c.hint, () => html`<span id="hint" part="hint" class="ml-date-time-picker__hint">${c.hint}</span>`)}`
			)}
		</div>
	`;
}

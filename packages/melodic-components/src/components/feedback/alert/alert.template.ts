import { html, classMap, when } from '@melodicdev/core';
import type { AlertComponent } from './alert.component.js';

export function alertTemplate(c: AlertComponent) {
	return html`
		<div
			part="base"
			class=${classMap({
				'ml-alert': true,
				[`ml-alert--${c.variant}`]: true
			})}
			role="alert"
		>
			<div part="icon" class="ml-alert__icon">
				<slot name="icon">${c.renderDefaultIcon()}</slot>
			</div>

			<div part="content" class="ml-alert__content">
				${when(!!c.alertTitle, () => html`<div part="title" class="ml-alert__title">${c.alertTitle}</div>`)}
				<div part="message" class="ml-alert__message">
					<slot></slot>
				</div>
			</div>

			${when(
				c.dismissible,
				() => html`
					<button part="dismiss" class="ml-alert__dismiss" @click=${c.handleDismiss} aria-label="Dismiss">
						<ml-icon icon="x" size="sm"></ml-icon>
					</button>
				`
			)}
		</div>
	`;
}

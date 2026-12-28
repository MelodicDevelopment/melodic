import { html, classMap } from '@melodicdev/core';
import type { ToastContainerComponent } from './toast-container.component.js';

export function toastContainerTemplate(c: ToastContainerComponent) {
	return html`
		<div
			part="base"
			class=${classMap({
				'ml-toast-container': true,
				[`ml-toast-container--${c.position}`]: true
			})}
			role="region"
			aria-label="Notifications"
			aria-live="polite"
			aria-relevant="additions"
		>
			<slot></slot>
		</div>
	`;
}

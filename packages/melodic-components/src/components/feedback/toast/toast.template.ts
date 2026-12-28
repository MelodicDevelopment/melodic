import { html, classMap, when } from '@melodicdev/core';
import type { ToastComponent } from './toast.component.js';

export function toastTemplate(c: ToastComponent) {
	return html`
		<div
			part="base"
			class=${classMap({
				'ml-toast': true,
				[`ml-toast--${c.variant}`]: true
			})}
			role=${c.innerRole}
		>
			<div part="icon" class="ml-toast__icon">
				${c.renderIcon()}
			</div>
			<div part="content" class="ml-toast__content">
				${when(!!c.toastTitle, () => html`<div part="title" class="ml-toast__title">${c.toastTitle}</div>`)}
				${when(!!c.message, () => html`<div part="message" class="ml-toast__message">${c.message}</div>`)}
			</div>
			${when(
				c.dismissible,
				() => html`
					<button part="dismiss" class="ml-toast__dismiss" @click=${c.dismiss} aria-label="Dismiss">
						<ml-icon icon="x" size="sm"></ml-icon>
					</button>
				`
			)}
		</div>
	`;
}

import { html, when } from '@melodicdev/core';
import type { PopoverComponent } from './popover.component.js';

export function popoverTemplate(c: PopoverComponent) {
	return html`
		<div part="base" class="ml-popover">
			<div part="trigger" class="ml-popover__trigger" @pointerdown=${c.handleTriggerPress} @click=${c.handleTriggerClick}>
				<slot name="trigger"></slot>
			</div>
			<div
				part="content"
				class="ml-popover__content"
				popover=${c.manual ? 'manual' : 'auto'}
				role="dialog"
				aria-label=${c.label || undefined}
			>
				<slot></slot>
				${when(
					c.arrow,
					() => html`<div part="arrow" class="ml-popover__arrow"></div>`
				)}
			</div>
		</div>
	`;
}

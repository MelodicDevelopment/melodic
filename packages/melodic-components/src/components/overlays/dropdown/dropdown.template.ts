import { html, when } from '@melodicdev/core';
import type { DropdownComponent } from './dropdown.component.js';

export function dropdownTemplate(c: DropdownComponent) {
	return html`
		<div part="base" class="ml-dropdown">
			<div part="trigger" class="ml-dropdown__trigger" @pointerdown=${c.handleTriggerPress} @click=${c.handleTriggerClick}>
				<slot name="trigger"></slot>
			</div>
			<div
				part="menu"
				class="ml-dropdown__menu"
				role="menu"
				popover="auto"
			>
				<slot></slot>
				${when(
					c.arrow,
					() => html`<div part="arrow" class="ml-dropdown__arrow"></div>`
				)}
			</div>
		</div>
	`;
}

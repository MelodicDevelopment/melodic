import { html, classMap, when } from '@melodicdev/core';
import type { DropdownItemComponent } from './dropdown-item.component.js';

export function dropdownItemTemplate(c: DropdownItemComponent) {
	return html`
		<div
			part="base"
			class=${classMap({
				'ml-dropdown-item': true,
				'ml-dropdown-item--focused': c.focused,
				'ml-dropdown-item--disabled': c.disabled,
				'ml-dropdown-item--destructive': c.destructive
			})}
			@click=${c.handleClick}
		>
			${when(
				!!c.icon,
				() => html`<ml-icon part="icon" class="ml-dropdown-item__icon" icon=${c.icon} size="sm"></ml-icon>`
			)}
			<span part="label" class="ml-dropdown-item__label"><slot></slot></span>
			${when(
				!!c.addon,
				() => html`<span part="addon" class="ml-dropdown-item__addon">${c.addon}</span>`
			)}
		</div>
	`;
}

import { html, classMap, repeat, when } from '@melodicdev/core';
import type { TabsComponent } from './tabs.component.js';
import type { TabConfig } from './tabs.types.js';

export function tabsTemplate(c: TabsComponent) {
	const hasTabs = c.tabs.length > 0;
	const tabStop = c.tabStop;

	return html`
		<div
			part="base"
			class=${classMap({
				'ml-tabs': true,
				[`ml-tabs--${c.variant}`]: true,
				[`ml-tabs--${c.size}`]: true,
				[`ml-tabs--${c.orientation}`]: true
			})}
		>
			<div
				part="list"
				class="ml-tabs__list"
				role="tablist"
				aria-orientation=${c.orientation}
				@keydown=${c.handleKeyDown}
			>
				${hasTabs
					? repeat(
							c.tabs,
							// Key by value ALONE — encoding the active state in the key
							// forces repeat to destroy/recreate both the old and new
							// active tab on every selection change, dropping keyboard
							// focus to <body> mid arrow-navigation.
							(tab) => tab.value,
							(tab) => renderTabButton(c, tab, tab.value === tabStop)
						)
					: html`<slot name="tab" @slotchange=${c.handleTabSlotChange}></slot>`}
			</div>

			<div part="panels" class="ml-tabs__panels">
				<slot></slot>
			</div>
		</div>
	`;
}

function renderTabButton(c: TabsComponent, tab: TabConfig, isTabStop: boolean) {
	const isActive = c.value === tab.value;

	return html`
		<button
			type="button"
			role="tab"
			part="tab"
			class=${classMap({
				'ml-tabs__tab': true,
				'ml-tabs__tab--active': isActive,
				'ml-tabs__tab--disabled': !!tab.disabled
			})}
			data-value=${tab.value}
			aria-selected=${isActive}
			aria-disabled=${tab.disabled || false}
			tabindex=${isTabStop ? '0' : '-1'}
			?disabled=${tab.disabled}
			@click=${() => c.handleTabClick(tab.value, tab.href)}
		>
			${when(!!tab.icon, () => html`<ml-icon icon=${tab.icon} size="sm"></ml-icon>`)}
			<span part="tab-label" class="ml-tabs__tab-label">${tab.label}</span>
		</button>
	`;
}

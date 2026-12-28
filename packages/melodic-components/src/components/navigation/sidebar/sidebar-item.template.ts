import { html, classMap, when } from '@melodicdev/core';
import type { SidebarItemComponent } from './sidebar-item.component.js';
import { routeAnchorClick } from '../functions/route-link.function.js';

export function sidebarItemTemplate(c: SidebarItemComponent) {
	const level = parseInt(c.level, 10) || 0;
	const isCollapsed = c.collapsed;

	const content = html`
		<div part="leading" class="ml-sidebar-item__leading">
			<slot name="leading">
				${when(!!c.icon, () => html`<ml-icon icon=${c.icon} size="sm" format=${c.iconFormat || 'regular'}></ml-icon>`)}
			</slot>
		</div>
		${when(!isCollapsed, () => html`
			<span part="label" class="ml-sidebar-item__label">${c.label}</span>
			<div part="trailing" class="ml-sidebar-item__trailing">
				<slot name="trailing">
					${when(!!c.badge, () => html`
						<span part="badge" class=${classMap({
							'ml-sidebar-item__badge': true,
							[`ml-sidebar-item__badge--${c.badgeColor}`]: true
						})}>${c.badge}</span>
					`)}
					${when(c.external, () => html`<ml-icon icon="arrow-square-out" size="xs"></ml-icon>`)}
				</slot>
				${when(c.hasChildren, () => html`
					<ml-icon
						part="chevron"
						class="ml-sidebar-item__chevron"
						icon="caret-right"
						size="xs"
					></ml-icon>
				`)}
			</div>
		`)}
	`;

	// Collapsed links show only an icon, which has no text.
	const collapsedLabel = isCollapsed && c.label ? c.label : undefined;

	const linkClasses = classMap({
		'ml-sidebar-item__link': true,
		'ml-sidebar-item__link--active': c.active,
		'ml-sidebar-item__link--disabled': c.disabled,
		'ml-sidebar-item__link--expanded': c.expanded,
		'ml-sidebar-item__link--collapsed': isCollapsed,
		'ml-sidebar-item__link--has-children': c.hasChildren
	});

	return html`
		<div part="base" class="ml-sidebar-item" style="--level: ${level}">
			${when(
				!!c.href && !c.hasChildren,
				() => html`
					<a
						part="link"
						class=${linkClasses}
						href=${c.disabled ? undefined : c.href}
						aria-label=${collapsedLabel}
						aria-current=${c.active ? 'page' : undefined}
						aria-disabled=${c.disabled ? 'true' : undefined}
						target=${c.external ? '_blank' : null}
						rel=${c.external ? 'noopener noreferrer' : null}
						@click=${(event: MouseEvent) => {
							if (!c.disabled) routeAnchorClick(event, c.href, { external: c.external });
							c.handleClick(event);
						}}
					>
						${content}
					</a>
				`,
				() => html`
					<button
						type="button"
						part="link"
						class=${linkClasses}
						aria-label=${collapsedLabel}
						aria-current=${c.active ? 'page' : undefined}
						aria-expanded=${c.hasChildren ? String(c.expanded && !isCollapsed) : undefined}
						?disabled=${c.disabled}
						@click=${c.handleClick}
					>
						${content}
					</button>
				`
			)}
			${when(c.hasChildren && c.expanded && !isCollapsed, () => html`
				<div part="submenu" class="ml-sidebar-item__submenu">
					<slot @slotchange=${c.handleSlotChange}></slot>
				</div>
			`)}
			${when(!c.hasChildren || !c.expanded || isCollapsed, () => html`
				<div style="display: none">
					<slot @slotchange=${c.handleSlotChange}></slot>
				</div>
			`)}
		</div>
	`;
}

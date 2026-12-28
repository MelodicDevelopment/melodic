import { MelodicComponent } from '@melodicdev/core';
import type { IElementRef, OnConnect } from '@melodicdev/core';
import type { BadgeColor } from './sidebar.types.js';
import { sidebarItemTemplate } from './sidebar-item.template.js';
import { sidebarItemStyles } from './sidebar-item.styles.js';
import { defineLegacyAliases } from '../../../functions/index.js';

/**
 * ml-sidebar-item - Navigation link for use within ml-sidebar
 *
 * @example
 * ```html
 * <ml-sidebar-item icon="house" label="Home" value="home" active></ml-sidebar-item>
 * <ml-sidebar-item icon="folder" label="Projects" value="projects" badge="5">
 *   <ml-sidebar-item label="Active" value="active" level="1"></ml-sidebar-item>
 *   <ml-sidebar-item label="Archived" value="archived" level="1"></ml-sidebar-item>
 * </ml-sidebar-item>
 * ```
 *
 * @slot leading - Custom icon/avatar override
 * @slot trailing - Custom trailing content
 * @slot default - Sub-items for expandable menu
 *
 * @fires ml:sidebar-item-click - Emitted when item is clicked (bubbles to parent sidebar)
 */
@MelodicComponent({
	selector: 'ml-sidebar-item',
	template: sidebarItemTemplate,
	styles: sidebarItemStyles,
	attributes: ['icon', 'icon-format', 'label', 'value', 'href', 'active', 'disabled', 'badge', 'badge-color', 'external', 'expanded', 'collapsed', 'level']
})
export class SidebarItemComponent implements IElementRef, OnConnect {
	public elementRef!: HTMLElement;

	/** Icon name */
	public icon = '';

	/** Icon format (passed through to ml-icon; attribute: icon-format) */
	public iconFormat: 'fill' | 'thin' | 'light' | 'regular' | 'bold' | '' = '';

	/** Display label */
	public label = '';

	/** Unique value identifier */
	public value = '';

	/** Navigation URL */
	public href = '';

	/** Active state (managed by parent sidebar) */
	public active = false;

	/** Disabled state */
	public disabled = false;

	/** Badge text */
	public badge = '';

	/** Badge color variant (attribute: badge-color) */
	public badgeColor: BadgeColor = 'default';

	/** External link */
	public external = false;

	/** Submenu expanded state */
	public expanded = false;

	/** Collapsed state (set by parent sidebar in slim mode) */
	public collapsed = false;

	/** Indentation level for nested items */
	public level = '0';

	/** Whether sub-items are slotted. Reactive: it decides link or toggle button, and the chevron. */
	public hasSubItems = false;

	/** Check if default slot has children */
	public get hasChildren(): boolean {
		return this.hasSubItems;
	}

	public onConnect(): void {
		this.hasSubItems = this.elementRef.querySelector('ml-sidebar-item') !== null;
	}

	/** Handle default slot change to detect children */
	public handleSlotChange = (event: Event): void => {
		const slot = event.target as HTMLSlotElement;
		const assigned = slot.assignedElements({ flatten: true });
		this.hasSubItems = assigned.some((el) => el.tagName === 'ML-SIDEBAR-ITEM' || el.querySelector('ml-sidebar-item') !== null);
	};

	/** Handle click on item */
	public handleClick = (event: Event): void => {
		if (this.disabled) {
			event.preventDefault();
			return;
		}

		if (this.hasChildren) {
			event.preventDefault();
			this.expanded = !this.expanded;
			this.elementRef.toggleAttribute('expanded', this.expanded);
			return;
		}

		this.elementRef.dispatchEvent(
			new CustomEvent('ml:sidebar-item-click', {
				bubbles: true,
				composed: true,
				detail: { value: this.value, href: this.href }
			})
		);
	};
}

// Deprecated quoted kebab-case property aliases (warn once on first write;
// removed in the next major release).
defineLegacyAliases(SidebarItemComponent.prototype, 'ml-sidebar-item', {
	'icon-format': 'iconFormat',
	'badge-color': 'badgeColor'
});

import { MelodicComponent } from '@melodicdev/core';
import type { IElementRef, OnConnect, OnCreate, OnDisconnect, OnPropertyChange, OnRender } from '@melodicdev/core';
import type { SidebarVariant, SidebarNavGroup, SidebarNavItem } from './sidebar.types.js';
import { sidebarTemplate } from './sidebar.template.js';
import { sidebarStyles } from './sidebar.styles.js';
import { hasModifier } from '../functions/tablist.function.js';
import { watchLightSlots, hasLightSlot } from '../../../utils/directives/watch-light-slots.js';

/**
 * ml-sidebar - App-level sidebar navigation component
 *
 * @example Slotted mode:
 * ```html
 * <ml-sidebar active="home">
 *   <div slot="header">Logo</div>
 *   <ml-sidebar-group label="GENERAL">
 *     <ml-sidebar-item icon="house" label="Home" value="home"></ml-sidebar-item>
 *   </ml-sidebar-group>
 * </ml-sidebar>
 * ```
 *
 * @example Config mode:
 * ```html
 * <ml-sidebar active="home" .navigation=${navGroups}></ml-sidebar>
 * ```
 *
 * @slot header - Logo/branding area
 * @slot search - Search input area
 * @slot default - Navigation content (groups and items)
 * @slot footer-nav - Footer navigation items
 * @slot feature - Feature promotion card
 * @slot user - User profile area
 *
 * @fires ml:change - Emitted when active item changes
 * @fires ml:item-click - Emitted when any item is clicked
 */
@MelodicComponent({
	selector: 'ml-sidebar',
	template: sidebarTemplate,
	styles: sidebarStyles,
	attributes: ['variant', 'active']
})
export class SidebarComponent implements IElementRef, OnCreate, OnConnect, OnDisconnect, OnPropertyChange, OnRender {
	public elementRef!: HTMLElement;

	/** Visual variant */
	public variant: SidebarVariant = 'default';

	/** Currently active item value */
	public active = '';

	/** Collapsed state (controlled by slim variant hover) */
	public collapsed = false;

	/** Navigation config (alternative to slotted content) */
	public navigation: SidebarNavGroup[] = [];

	/** Footer navigation config */
	public footerNavigation: SidebarNavItem[] = [];

	/** Debounce timer for hover */
	private _hoverTimer: ReturnType<typeof setTimeout> | null = null;

	/** Bound event handlers */
	private readonly _handleItemClick = this.onItemClick.bind(this);
	private readonly _handleMouseEnter = this.onMouseEnter.bind(this);
	private readonly _handleMouseLeave = this.onMouseLeave.bind(this);

	/**
	 * Slot presence, kept in sync from the light DOM.
	 *
	 * These were live getters read inside `when()`, so nothing re-rendered when
	 * content was slotted after mount — an async-rendered user card or search
	 * box simply never appeared. `watchSlotPresence` cannot help here because
	 * the slots themselves are conditional.
	 */
	public hasSearch = false;
	public hasFeature = false;
	public hasUser = false;

	private _slotWatcherCleanup: (() => void) | null = null;

	/** Items added later inside a group do not fire our own slotchange. */
	private _itemObserver: MutationObserver | null = null;

	public onCreate(): void {
		// Set initial collapsed state based on variant
		if (this.variant === 'slim') {
			this.collapsed = true;
		}
	}

	public onPropertyChange(name: string, oldVal: unknown, newVal: unknown): void {
		if (name !== 'variant') return;
		if (newVal === 'slim') {
			this.collapsed = true;
		} else if (oldVal === 'slim') {
			// Nothing else can expand it: only the slim variant reacts to hover.
			this.clearHoverTimer();
			this.collapsed = false;
		}
	}

	public onConnect(): void {
		this._slotWatcherCleanup?.();
		this._slotWatcherCleanup = watchLightSlots(this.elementRef, () => {
			this.hasSearch = hasLightSlot(this.elementRef, 'search');
			this.hasFeature = hasLightSlot(this.elementRef, 'feature');
			this.hasUser = hasLightSlot(this.elementRef, 'user');
		});

		// Listen for item click events from children
		this.elementRef.addEventListener('ml:sidebar-item-click', this._handleItemClick as EventListener);

		// Hover for the slim variant; the handlers check the variant, which can change.
		this.elementRef.addEventListener('mouseenter', this._handleMouseEnter);
		this.elementRef.addEventListener('mouseleave', this._handleMouseLeave);

		this._itemObserver ??= new MutationObserver(() => this.updateItemStates());
		this._itemObserver.observe(this.elementRef, { childList: true, subtree: true, attributes: true, attributeFilter: ['value'] });
		this.updateItemStates();
	}

	public onRender(): void {
		this.updateItemStates();
	}

	public onDisconnect(): void {
		this._itemObserver?.disconnect();
		this._slotWatcherCleanup?.();
		this._slotWatcherCleanup = null;
		this.elementRef.removeEventListener('ml:sidebar-item-click', this._handleItemClick as EventListener);
		this.elementRef.removeEventListener('mouseenter', this._handleMouseEnter);
		this.elementRef.removeEventListener('mouseleave', this._handleMouseLeave);

		this.clearHoverTimer();
	}

	private clearHoverTimer(): void {
		if (this._hoverTimer) {
			clearTimeout(this._hoverTimer);
			this._hoverTimer = null;
		}
	}

	/** Handle slotted items change */
	public handleDefaultSlotChange = (): void => {
		this.updateItemStates();
	};

	/** Handle config item click */
	public handleConfigItemClick = (value: string, href?: string): void => {
		this.activateItem(value, href);
	};

	/** Handle config submenu toggle */
	public handleConfigToggle = (item: SidebarNavItem): void => {
		const next = new Set(this.expandedItems);
		if (next.has(item.value)) {
			next.delete(item.value);
		} else {
			next.add(item.value);
		}
		this.expandedItems = next;
	};

	/** Keyboard navigation */
	public handleKeyDown = (event: KeyboardEvent): void => {
		if (hasModifier(event)) return;
		const focusable = this.getFocusableItems();
		if (focusable.length === 0) return;

		// Keydown events from inside a slotted ml-sidebar-item's shadow root are
		// retargeted to the item HOST by the time they reach our listener, so
		// match against either the focusable element or its host.
		const target = event.target as HTMLElement;
		const currentIndex = focusable.findIndex((entry) => entry.el === target || entry.host === target);

		// Keys typed elsewhere in the sidebar (a search box, a user menu) belong
		// to that control: Home in the search field moved focus to the first item.
		if (currentIndex === -1 && !target.matches('ml-sidebar-item, .ml-sidebar__item-link')) return;

		let newIndex = currentIndex;

		switch (event.key) {
			case 'ArrowUp':
				event.preventDefault();
				newIndex = currentIndex > 0 ? currentIndex - 1 : focusable.length - 1;
				break;
			case 'ArrowDown':
				event.preventDefault();
				newIndex = currentIndex < focusable.length - 1 ? currentIndex + 1 : 0;
				break;
			case 'Home':
				event.preventDefault();
				newIndex = 0;
				break;
			case 'End':
				event.preventDefault();
				newIndex = focusable.length - 1;
				break;
			default:
				return;
		}

		if (newIndex !== currentIndex && focusable[newIndex]) {
			focusable[newIndex].el.focus();
		}
	};

	/**
	 * Focusable navigation targets in visual order: config-mode links rendered
	 * in our shadow root AND the links inside slotted ml-sidebar-item shadow
	 * roots (slotted items previously never received keyboard focus — arrows
	 * changed nothing because the shadow query couldn't see them).
	 */
	private getFocusableItems(): Array<{ el: HTMLElement; host: HTMLElement | null }> {
		const main = this.elementRef.shadowRoot?.querySelector('.ml-sidebar__main');
		if (!main) return [];

		const result: Array<{ el: HTMLElement; host: HTMLElement | null }> = [];

		const visit = (node: Element): void => {
			if (node instanceof HTMLSlotElement) {
				node.assignedElements({ flatten: true }).forEach(visit);
				return;
			}

			if (node.tagName === 'ML-SIDEBAR-ITEM') {
				const link = node.shadowRoot?.querySelector<HTMLElement>('.ml-sidebar-item__link');
				if (link && !link.hasAttribute('disabled') && !link.classList.contains('ml-sidebar-item__link--disabled')) {
					result.push({ el: link, host: node as HTMLElement });
				}
				// Submenu items are light-DOM children; only reachable when expanded.
				if (node.hasAttribute('expanded') && !this.collapsed) {
					Array.from(node.children).forEach(visit);
				}
				return;
			}

			if (
				node.matches(
					'.ml-sidebar__item-link:not([disabled]):not(.ml-sidebar__item-link--disabled), button:not([disabled]), a'
				)
			) {
				result.push({ el: node as HTMLElement, host: null });
				return;
			}

			Array.from(node.children).forEach(visit);
		};

		Array.from(main.children).forEach(visit);

		return result;
	}

	/** Track expanded config items */
	public expandedItems = new Set<string>();

	/** Activate an item */
	private activateItem(value: string, href?: string): void {
		this.active = value;
		this.updateItemStates();

		this.elementRef.dispatchEvent(
			new CustomEvent('ml:change', {
				bubbles: true,
				composed: true,
				detail: { value }
			})
		);

		this.elementRef.dispatchEvent(
			new CustomEvent('ml:item-click', {
				bubbles: true,
				composed: true,
				detail: { value, href }
			})
		);
	}

	/** Handle item click from slotted children */
	private onItemClick(event: CustomEvent): void {
		// ml:sidebar-item-click is internal item→sidebar coordination; consumers
		// get ml:change + ml:item-click (re-emitted by activateItem). Stop the
		// original so it never escapes the ml-sidebar host.
		event.stopPropagation();
		const { value, href } = event.detail;
		this.activateItem(value, href);
	}

	/** Handle mouse enter for slim variant */
	private onMouseEnter(): void {
		if (this.variant !== 'slim') return;
		if (this._hoverTimer) clearTimeout(this._hoverTimer);
		this._hoverTimer = setTimeout(() => {
			this.collapsed = false;
			this.updateItemStates();
		}, 150);
	}

	/** Handle mouse leave for slim variant */
	private onMouseLeave(): void {
		if (this.variant !== 'slim') return;
		if (this._hoverTimer) clearTimeout(this._hoverTimer);
		this._hoverTimer = setTimeout(() => {
			this.collapsed = true;
			this.updateItemStates();
		}, 150);
	}

	/** Propagate active/collapsed state to slotted children */
	private updateItemStates(): void {
		// Update slotted sidebar items
		const items = this.elementRef.querySelectorAll('ml-sidebar-item');
		items.forEach((item) => {
			const value = item.getAttribute('value') || '';
			item.toggleAttribute('active', value === this.active);
			item.toggleAttribute('collapsed', this.collapsed);
		});

		// Update slotted sidebar groups
		const groups = this.elementRef.querySelectorAll('ml-sidebar-group');
		groups.forEach((group) => {
			group.toggleAttribute('collapsed', this.collapsed);
		});
	}
}

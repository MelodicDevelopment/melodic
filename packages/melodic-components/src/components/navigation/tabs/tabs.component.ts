import { Injector, MelodicComponent, RouterService } from '@melodicdev/core';
import type { IElementRef, OnConnect, OnDisconnect, OnRender } from '@melodicdev/core';
import type { ControlSize } from '../../../types/index.js';
import type { TabsVariant, TabsOrientation, TabConfig } from './tabs.types.js';
import { tabsTemplate } from './tabs.template.js';
import { tabsStyles } from './tabs.styles.js';
import { matchTabByRoute } from '../functions/match-by-route.function.js';
import { focusedEntryValue, hasModifier, isDisabledElement, resolveTabStop } from '../functions/tablist.function.js';

/**
 * ml-tabs - Tabbed interface component with optional router integration
 *
 * @example Simple mode with slotted panels:
 * ```html
 * <ml-tabs value="tab1">
 *   <ml-tab slot="tab" value="tab1" label="First"></ml-tab>
 *   <ml-tab slot="tab" value="tab2" label="Second"></ml-tab>
 *   <ml-tab-panel value="tab1">Content 1</ml-tab-panel>
 *   <ml-tab-panel value="tab2">Content 2</ml-tab-panel>
 * </ml-tabs>
 * ```
 *
 * @example With tab configs:
 * ```html
 * <ml-tabs .tabs=${tabs} value="users">
 *   <ml-tab-panel value="users">Users content</ml-tab-panel>
 *   <ml-tab-panel value="settings">Settings content</ml-tab-panel>
 * </ml-tabs>
 * ```
 *
 * @example Routed mode with child routes:
 * ```html
 * <ml-tabs routed .tabs=${[
 *   { value: 'users', label: 'Users', href: '/admin/users' },
 *   { value: 'settings', label: 'Settings', href: '/admin/settings' }
 * ]}>
 *   <router-outlet></router-outlet>
 * </ml-tabs>
 * ```
 *
 * @slot tab - Tab header elements (ml-tab)
 * @slot default - Tab panel content or router-outlet
 *
 * @fires ml:change - Emitted when active tab changes
 */
@MelodicComponent({
	selector: 'ml-tabs',
	template: tabsTemplate,
	styles: tabsStyles,
	attributes: ['value', 'variant', 'size', 'orientation', 'routed']
})
export class TabsComponent implements IElementRef, OnConnect, OnDisconnect, OnRender {
	public elementRef!: HTMLElement;

	/** Currently active tab value */
	public value = '';

	/** Visual variant */
	public variant: TabsVariant = 'line';

	/** Size variant */
	public size: ControlSize = 'md';

	/** Tab orientation */
	public orientation: TabsOrientation = 'horizontal';

	/** Enable router integration */
	public routed = false;

	/** Tab configurations (alternative to slotted ml-tab elements) */
	public tabs: TabConfig[] = [];

	/** Internal tracking of slotted tabs */
	private _slottedTabs: HTMLElement[] = [];

	/** Navigation event listener for routed mode */
	private readonly _handleNavigation = this.onNavigation.bind(this);

	/**
	 * Whether the NavigationEvent listener is currently attached.
	 *
	 * `routed` used to be read once, in onCreate, to decide whether to listen.
	 * Toggling it afterwards left the listener either missing (routed turned
	 * on) or leaked (turned off).
	 */
	private _routedListenerAttached = false;

	/** Path and entries the active tab was last matched against. */
	private _routeKey: string | null = null;

	/** Attach or detach the routed-mode listener to match `routed`. */
	private syncRoutedListener(): void {
		if (this.routed === this._routedListenerAttached) {
			return;
		}

		if (this.routed) {
			window.addEventListener('NavigationEvent', this._handleNavigation);
			this._routedListenerAttached = true;
		} else {
			window.removeEventListener('NavigationEvent', this._handleNavigation);
			this._routedListenerAttached = false;
			this._routeKey = null;
		}
	}

	/** Listener for ml:tab-click from slotted ml-tab elements */
	private readonly _handleTabClick = (event: Event): void => {
		// ml:tab-click is internal tab→tabs coordination; consumers get ml:change.
		// Stop it here so it never escapes the ml-tabs host.
		event.stopPropagation();
		const { value, href } = (event as CustomEvent<{ value: string; href: string }>).detail;
		this.handleTabClick(value, href);
	};

	public onConnect(): void {
		this.elementRef.addEventListener('ml:tab-click', this._handleTabClick);

		this.syncRoutedListener();
		this.syncRouteIfChanged();
	}

	public onRender(): void {
		this.syncRoutedListener();
		this.syncRouteIfChanged();
		// Slotted <ml-tab> elements live in the LIGHT dom, so a re-render of
		// this component's own template does not touch them. Syncing only the
		// panels meant a programmatic `value` write moved the panel but left
		// the tab itself looking unselected.
		this.updateTabStates();
		this.updatePanelVisibility();
	}

	public onDisconnect(): void {
		this.elementRef.removeEventListener('ml:tab-click', this._handleTabClick);

		if (this._routedListenerAttached) {
			window.removeEventListener('NavigationEvent', this._handleNavigation);
			this._routedListenerAttached = false;
		}
	}

	/** Handle tab slot changes */
	public handleTabSlotChange = (event: Event): void => {
		const slot = event.target as HTMLSlotElement;
		this._slottedTabs = slot.assignedElements({ flatten: true }) as HTMLElement[];

		// The route decides first: tabs slotted after the listener was attached
		// used to fall through to the first-tab default below.
		this.syncRouteIfChanged();

		// Set initial value if not set
		if (!this.value && this._slottedTabs.length > 0) {
			const firstTab = this._slottedTabs.find((tab) => !isDisabledElement(tab));
			if (firstTab) {
				this.value = firstTab.getAttribute('value') || '';
			}
		}

		this.updateTabStates();
		this.updatePanelVisibility();
	};

	/** Handle tab click */
	public handleTabClick = (tabValue: string, href?: string): void => {
		const tab = this.getTabByValue(tabValue);
		if (tab?.disabled) return;

		if (this.routed && href) {
			// Route through the router pipeline (guards → resolvers → commit)
			// instead of a raw pushState + synthetic popstate, and only activate
			// the tab when the navigation actually commits — a guard-blocked
			// navigation must not flip the active tab.
			void Injector.get<RouterService>(RouterService)
				.navigate(href)
				.then((result) => {
					if (result.success) {
						this.activateTab(tabValue);
					}
				});
			return;
		}

		this.activateTab(tabValue);
	};

	/** Apply the active tab state and notify consumers. */
	private activateTab(tabValue: string): void {
		this.value = tabValue;
		this.updateTabStates();
		this.updatePanelVisibility();

		this.elementRef.dispatchEvent(
			new CustomEvent('ml:change', {
				bubbles: true,
				composed: true,
				detail: { value: tabValue }
			})
		);
	}

	/** Value of the tab in the tab order (see resolveTabStop) */
	public get tabStop(): string | null {
		return resolveTabStop(this.getAllTabs(), this.value);
	}

	/** Handle keyboard navigation */
	public handleKeyDown = (event: KeyboardEvent): void => {
		if (hasModifier(event)) return;

		const allTabs = this.getAllTabs();
		const enabledTabs = allTabs.filter((t) => !t.disabled);
		// Move from the focused tab: it is not the active one when nothing is
		// active yet, or when a guard refused the last navigation.
		const from = focusedEntryValue(event) ?? this.value;
		const currentIndex = enabledTabs.findIndex((t) => t.value === from);

		let newIndex = currentIndex;

		switch (event.key) {
			case 'ArrowLeft':
			case 'ArrowUp':
				event.preventDefault();
				newIndex = currentIndex > 0 ? currentIndex - 1 : enabledTabs.length - 1;
				break;
			case 'ArrowRight':
			case 'ArrowDown':
				event.preventDefault();
				newIndex = currentIndex < enabledTabs.length - 1 ? currentIndex + 1 : 0;
				break;
			case 'Home':
				event.preventDefault();
				newIndex = 0;
				break;
			case 'End':
				event.preventDefault();
				newIndex = enabledTabs.length - 1;
				break;
			default:
				return;
		}

		if (newIndex !== currentIndex && enabledTabs[newIndex]) {
			const tab = enabledTabs[newIndex];
			this.handleTabClick(tab.value, tab.href);
			this.focusTab(tab.value);
		}
	};

	/** Get all tabs (from config or slotted) */
	public getAllTabs(): TabConfig[] {
		if (this.tabs.length > 0) {
			return this.tabs;
		}

		return this._slottedTabs.map((el) => ({
			value: el.getAttribute('value') || '',
			label: el.getAttribute('label') || el.textContent || '',
			icon: el.getAttribute('icon') || undefined,
			disabled: isDisabledElement(el),
			href: el.getAttribute('href') || undefined
		}));
	}

	/** Get tab by value */
	private getTabByValue(value: string): TabConfig | undefined {
		return this.getAllTabs().find((t) => t.value === value);
	}

	/** Update active state on slotted tabs */
	private updateTabStates(): void {
		const tabStop = this.tabStop;
		this._slottedTabs.forEach((tab) => {
			const value = tab.getAttribute('value') || '';
			tab.toggleAttribute('active', value === this.value);
			tab.toggleAttribute('tab-stop', value === tabStop);
		});
	}

	/** Update panel visibility */
	private updatePanelVisibility(): void {
		if (this.routed) return;

		const tabs = this.getAllTabs();
		// Only this tab set's own panels: a nested <ml-tabs> inside one of our
		// panels owns its panels, and a plain descendant query used to hide or
		// show those by OUR value too.
		const panels = Array.from(this.elementRef.querySelectorAll('ml-tab-panel')).filter((panel) => panel.closest('ml-tabs') === this.elementRef);
		panels.forEach((panel) => {
			const value = panel.getAttribute('value');
			const isActive = value === this.value;
		// `hidden`, not an inline `display` — an inline style beats every
			// stylesheet rule, so a consumer could not style a panel (an entry
			// animation, a different display mode) at all.
			(panel as HTMLElement).hidden = !isActive;

			// Name the panel after its tab. ARIA id references cannot cross
			// shadow-root boundaries (the tab's role="tab" element and the
			// panel's role="tabpanel" element live in different shadow trees),
			// so the association is made by accessible name instead of
			// aria-labelledby/aria-controls.
			const label = tabs.find((t) => t.value === value)?.label;
			if (label) {
				(panel as HTMLElement & { panelLabel?: string }).panelLabel = label;
			}
		});
	}

	/** Focus a specific tab (config-mode shadow button or slotted ml-tab) */
	private focusTab(value: string): void {
		const tabList = this.elementRef.shadowRoot?.querySelector('.ml-tabs__list');
		const button = tabList?.querySelector(`[data-value="${value}"]`) as HTMLElement | null;
		if (button) {
			button.focus();
			return;
		}

		// Slotted mode: the focusable button lives inside the ml-tab's shadow root.
		const host = this._slottedTabs.find((tab) => tab.getAttribute('value') === value);
		const slottedButton = host?.shadowRoot?.querySelector('.ml-tab') as HTMLElement | null;
		slottedButton?.focus();
	}

	/**
	 * Match the route again when the path or the tabs changed: tabs assigned
	 * or slotted after connect were never matched. Compared by content, so a
	 * parent passing an equal array on each render does not undo a selection.
	 */
	private syncRouteIfChanged(): void {
		if (this.routed && this.routeKey() !== this._routeKey) {
			this.syncWithRoute();
		}
	}

	private routeKey(): string {
		return JSON.stringify([window.location.pathname, ...this.getAllTabs().map((tab) => [tab.value, tab.href])]);
	}

	/** Sync active tab with current route (for routed mode) */
	private syncWithRoute(): void {
		this._routeKey = this.routeKey();
		const matchingTab = matchTabByRoute(this.getAllTabs(), window.location.pathname);
		if (matchingTab) {
			this.value = matchingTab.value;
			this.updateTabStates();
		}
	}

	/** Handle navigation events (routed mode) */
	private onNavigation(): void {
		this.syncWithRoute();
	}
}

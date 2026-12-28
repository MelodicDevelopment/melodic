import { MelodicComponent } from '@melodicdev/core';
import type { IElementRef, OnConnect, OnDisconnect } from '@melodicdev/core';
import type { Placement } from '../../../types/index.js';
import type { DropdownItemComponent } from './dropdown-item.component.js';
import { OverlayPositioner, ToggleDismissGuard, isPopoverOpen } from '../../../utils/overlay/index.js';
import { isDeepFocusWithin } from '../../../utils/accessibility/focus-trap.js';
import { dropdownTemplate } from './dropdown.template.js';
import { dropdownStyles } from './dropdown.styles.js';
import { getFocusableControl, setCrossRootActiveDescendant } from '../../../utils/accessibility/cross-root-aria.js';

type DropdownItemElement = HTMLElement & DropdownItemComponent;

/**
 * ml-dropdown - Dropdown menu component
 *
 * @example
 * ```html
 * <ml-dropdown>
 *   <ml-button slot="trigger">Options</ml-button>
 *   <ml-dropdown-item value="edit" icon="pencil">Edit</ml-dropdown-item>
 *   <ml-dropdown-item value="delete" icon="trash" destructive>Delete</ml-dropdown-item>
 * </ml-dropdown>
 * ```
 *
 * @slot trigger - The element that toggles the dropdown
 * @slot default - Menu items, groups, and separators
 * @fires ml:select - Emitted when an item is selected, detail: { value }
 * @fires ml:open - Emitted when the menu opens
 * @fires ml:close - Emitted when the menu closes
 */
@MelodicComponent({
	selector: 'ml-dropdown',
	template: dropdownTemplate,
	styles: dropdownStyles,
	attributes: ['placement', 'offset', 'arrow']
})
export class DropdownComponent implements IElementRef, OnConnect, OnDisconnect {
	public elementRef!: HTMLElement;

	/** Menu placement relative to trigger */
	public placement: Placement = 'bottom-start';

	/** Gap between trigger and menu in px */
	public offset = 4;

	/** Show arrow pointing to trigger */
	public arrow = false;

	/** Current open state */
	public isOpen = false;

	private _focusedIndex = -1;
	private readonly _positioner = new OverlayPositioner(() => ({
		placement: this.placement,
		offset: this.offset,
		arrowElement: this.arrow ? (this.elementRef.shadowRoot?.querySelector('.ml-dropdown__arrow') as HTMLElement | null) : null,
		placementAttribute: true
	}));
	// Swallows the trigger click that just light-dismissed the open menu so it
	// doesn't immediately reopen it.
	private readonly _dismissGuard = new ToggleDismissGuard();
	// Set by keyboard-initiated closes (Escape/Tab/Enter selection) so focus is
	// returned to the trigger only for keyboard or inside-overlay dismissals —
	// never yanked away from an element the user just clicked outside the menu.
	private _restoreFocusOnClose = false;

	// Listeners follow every connect: the menu element is rendered anew when the
	// component is attached again after a teardown.
	public onConnect(): void {
		const menuEl = this.getMenuEl();
		if (menuEl) {
			menuEl.addEventListener('toggle', this.handleToggle);
		}

		this.elementRef.addEventListener('ml:item-select', this.handleItemSelect as EventListener);
		this.elementRef.addEventListener('keydown', this.handleKeyDown);
		this.elementRef.shadowRoot?.addEventListener('slotchange', this.syncTriggerAria);
		this.syncTriggerAria();
	}

	public onDisconnect(): void {
		const menuEl = this.getMenuEl();
		if (menuEl) {
			menuEl.removeEventListener('toggle', this.handleToggle);
		}
		this.elementRef.removeEventListener('ml:item-select', this.handleItemSelect as EventListener);
		this.elementRef.removeEventListener('keydown', this.handleKeyDown);
		this.elementRef.shadowRoot?.removeEventListener('slotchange', this.syncTriggerAria);

		// Leaving the DOM hides an open popover without a `toggle` event.
		if (this.isOpen) {
			this.markClosed();
		}
		this._positioner.stop();
	}

	private isMenuOpen(menuEl: HTMLElement): boolean {
		return isPopoverOpen(menuEl, this.isOpen);
	}

	/** Open the menu */
	public open(): void {
		const menuEl = this.getMenuEl();
		if (menuEl && !this.isMenuOpen(menuEl)) {
			menuEl.showPopover();
		}
	}

	/** Close the menu */
	public close(): void {
		const menuEl = this.getMenuEl();
		if (menuEl && this.isMenuOpen(menuEl)) {
			menuEl.hidePopover();
		}
	}

	/** Toggle the menu */
	public toggle = (): void => {
		this.getMenuEl()?.togglePopover();
	};

	public handleTriggerPress = (): void => {
		const menuEl = this.getMenuEl();
		this._dismissGuard.pressed(menuEl !== null && this.isMenuOpen(menuEl));
	};

	public handleTriggerClick = (event: MouseEvent): void => {
		const menuEl = this.getMenuEl();
		// The click that just light-dismissed the open menu must not reopen it.
		if (menuEl && !this._dismissGuard.shouldSkipClick(event, this.isMenuOpen(menuEl))) {
			this.toggle();
		}
	};

	private readonly handleToggle = (event: Event): void => {
		const toggleEvent = event as ToggleEvent;
		if (toggleEvent.newState === 'open') {
			const menuEl = this.getMenuEl();
			// The event is queued: the menu may have left the DOM since.
			if (!menuEl || !isPopoverOpen(menuEl, true)) return;

			// close() then open() in one task arrives as a single "open" event:
			// restore position and focus, but nothing was closed to report.
			const wasOpen = this.isOpen;
			this.isOpen = true;
			this.startPositioning();
			this.focusFirstItem();
			if (!wasOpen) {
				this.elementRef.dispatchEvent(
					new CustomEvent('ml:open', { bubbles: true, composed: true })
				);
			}
		} else if (this.isOpen) {
			// Restore trigger focus only for keyboard dismissals or when focus is
			// still inside the dropdown (e.g. an item was clicked). A pointer
			// light-dismiss that moved focus elsewhere must not steal it back.
			this.markClosed(this._restoreFocusOnClose || isDeepFocusWithin(this.elementRef));
		}
		this._restoreFocusOnClose = false;
		this.syncTriggerAria();
	};

	/** Reset the open state and report the close. */
	private markClosed(restoreFocus = false): void {
		this.isOpen = false;
		this.clearFocus();
		this._positioner.stop();
		if (restoreFocus) {
			this.returnFocusToTrigger();
		}
		this.syncTriggerAria();
		this.elementRef.dispatchEvent(
			new CustomEvent('ml:close', { bubbles: true, composed: true })
		);
	}

	private readonly handleItemSelect = (event: CustomEvent): void => {
		event.stopPropagation();
		const { value } = event.detail;
		this.elementRef.dispatchEvent(
			new CustomEvent('ml:select', {
				bubbles: true,
				composed: true,
				detail: { value }
			})
		);
		this.close();
	};

	private readonly handleKeyDown = (event: KeyboardEvent): void => {
		if (!this.isOpen) {
			if (event.key === 'ArrowDown' || event.key === 'Enter' || event.key === ' ') {
				event.preventDefault();
				this.open();
			}
			return;
		}

		const items = this.getNavigableItems();
		if (!items.length) return;

		switch (event.key) {
			case 'ArrowDown':
				event.preventDefault();
				this.focusNextItem(items);
				break;

			case 'ArrowUp':
				event.preventDefault();
				this.focusPreviousItem(items);
				break;

			case 'Enter':
			case ' ':
				event.preventDefault();
				if (this._focusedIndex >= 0 && this._focusedIndex < items.length) {
					const item = items[this._focusedIndex];
					if (!item.disabled) {
						this._restoreFocusOnClose = true;
						// Methods aren't reflected on the host element; fall back to
						// the component instance when needed.
						const instance = (item as unknown as { component?: DropdownItemComponent }).component ?? item;
						instance.handleClick();
					}
				}
				break;

			case 'Escape':
				event.preventDefault();
				this._restoreFocusOnClose = true;
				this.close();
				break;

			case 'Tab':
				this.close();
				break;

			case 'Home':
				event.preventDefault();
				this.focusItemAtIndex(items, this.findFirstEnabled(items));
				break;

			case 'End':
				event.preventDefault();
				this.focusItemAtIndex(items, this.findLastEnabled(items));
				break;

			default:
				break;
		}
	};

	private getNavigableItems(): DropdownItemElement[] {
		const slot = this.elementRef.shadowRoot?.querySelector('.ml-dropdown__menu slot:not([name])') as HTMLSlotElement | null;
		if (!slot) return [];

		const items: DropdownItemElement[] = [];
		const assigned = slot.assignedElements();

		for (const el of assigned) {
			if (el.tagName === 'ML-DROPDOWN-ITEM') {
				items.push(el as unknown as DropdownItemElement);
			} else if (el.tagName === 'ML-DROPDOWN-GROUP') {
				const groupSlot = el.shadowRoot?.querySelector('slot:not([name])') as HTMLSlotElement | null;
				if (groupSlot) {
					for (const child of groupSlot.assignedElements()) {
						if (child.tagName === 'ML-DROPDOWN-ITEM') {
							items.push(child as unknown as DropdownItemElement);
						}
					}
				}
			}
		}

		return items;
	}

	private focusFirstItem(): void {
		const items = this.getNavigableItems();
		const index = this.findFirstEnabled(items);
		this.focusItemAtIndex(items, index);
	}

	private focusNextItem(items: DropdownItemElement[]): void {
		let index = this._focusedIndex + 1;
		while (index < items.length) {
			if (!items[index].disabled) {
				this.focusItemAtIndex(items, index);
				return;
			}
			index++;
		}
	}

	private focusPreviousItem(items: DropdownItemElement[]): void {
		let index = this._focusedIndex - 1;
		while (index >= 0) {
			if (!items[index].disabled) {
				this.focusItemAtIndex(items, index);
				return;
			}
			index--;
		}
	}

	private focusItemAtIndex(items: DropdownItemElement[], index: number): void {
		if (index < 0) return;

		for (let i = 0; i < items.length; i++) {
			items[i].focused = i === index;
		}
		this._focusedIndex = index;

		// The focusable control may be inside the trigger's own shadow root
		// (<ml-button> wraps a <button>), in which case an id reference to a
		// light-DOM item cannot resolve — use the element reference.
		const control = this.getTriggerControl();
		if (control) {
			setCrossRootActiveDescendant(control, items[index]);
		}
	}

	private clearFocus(): void {
		const items = this.getNavigableItems();
		for (const item of items) {
			item.focused = false;
		}
		this._focusedIndex = -1;
		const control = this.getTriggerControl();
		if (control) {
			setCrossRootActiveDescendant(control, null);
		}
	}

	private findFirstEnabled(items: DropdownItemElement[]): number {
		return items.findIndex((item) => !item.disabled);
	}

	private findLastEnabled(items: DropdownItemElement[]): number {
		for (let i = items.length - 1; i >= 0; i--) {
			if (!items[i].disabled) return i;
		}
		return -1;
	}

	private returnFocusToTrigger(): void {
		(this.getTriggerControl() ?? this.getAssignedTrigger())?.focus();
	}

	/** First element assigned to the trigger slot (light DOM). */
	private getAssignedTrigger(): HTMLElement | null {
		const triggerSlot = this.elementRef.shadowRoot?.querySelector('slot[name="trigger"]') as HTMLSlotElement | null;
		const assigned = triggerSlot?.assignedElements() ?? [];
		return (assigned[0] as HTMLElement) ?? null;
	}

	/**
	 * The element that actually receives focus for the slotted trigger. For
	 * `<ml-button>` that is the `<button>` inside its shadow root; ARIA set on
	 * the host is not announced, which made the documented example
	 * inaccessible.
	 */
	private getTriggerControl(): HTMLElement | null {
		const trigger = this.getAssignedTrigger();
		return trigger ? getFocusableControl(trigger) : null;
	}

	/** Keep the slotted trigger's menu-button ARIA in sync with open state. */
	private readonly syncTriggerAria = (): void => {
		const control = this.getTriggerControl();
		if (!control) return;
		control.setAttribute('aria-haspopup', 'menu');
		control.setAttribute('aria-expanded', String(this.isOpen));
	};

	/** True when the (deep) focused element is inside this dropdown. */
	private startPositioning(): void {
		const triggerEl = this.getTriggerEl();
		const menuEl = this.getMenuEl();

		if (!triggerEl || !menuEl) return;

		this._positioner.start(triggerEl, menuEl);
	}

	private getTriggerEl(): HTMLElement | null {
		return this.elementRef.shadowRoot?.querySelector('.ml-dropdown__trigger') as HTMLElement | null;
	}

	private getMenuEl(): HTMLElement | null {
		return this.elementRef.shadowRoot?.querySelector('.ml-dropdown__menu') as HTMLElement | null;
	}
}

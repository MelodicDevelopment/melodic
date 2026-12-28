import { MelodicComponent } from '@melodicdev/core';
import type { IElementRef, OnConnect, OnDisconnect } from '@melodicdev/core';
import type { Placement } from '../../../types/index.js';
import { OverlayPositioner, ToggleDismissGuard, isPopoverOpen } from '../../../utils/overlay/index.js';
import { createFocusTrap, isDeepFocusWithin, type FocusTrap } from '../../../utils/accessibility/focus-trap.js';
import { getFocusableControl } from '../../../utils/accessibility/cross-root-aria.js';
import { popoverTemplate } from './popover.template.js';
import { popoverStyles } from './popover.styles.js';

/**
 * ml-popover - Popover component that shows on trigger click
 *
 * @example
 * ```html
 * <ml-popover placement="bottom">
 *   <button slot="trigger">Open</button>
 *   <p>Popover content here</p>
 * </ml-popover>
 *
 * <ml-popover placement="bottom-start" manual>
 *   <button slot="trigger">Open</button>
 *   <div>
 *     <p>Locked content</p>
 *     <button>Close me manually</button>
 *   </div>
 * </ml-popover>
 * ```
 *
 * @slot trigger - The element that toggles the popover
 * @slot default - The popover content
 * @fires ml:open - Emitted when the popover opens
 * @fires ml:close - Emitted when the popover closes
 */
@MelodicComponent({
	selector: 'ml-popover',
	template: popoverTemplate,
	styles: popoverStyles,
	attributes: ['placement', 'offset', 'manual', 'arrow', 'label']
})
export class PopoverComponent implements IElementRef, OnConnect, OnDisconnect {
	public elementRef!: HTMLElement;

	/** Popover placement relative to trigger */
	public placement: Placement = 'bottom';

	/** Gap between trigger and popover in px */
	public offset = 8;

	/** When true, uses popover="manual" (no light-dismiss) */
	public manual = false;

	/** When true, shows an arrow pointing to the trigger */
	public arrow = false;

	/**
	 * Accessible name for the popover panel (`aria-label`). Optional, but the
	 * panel is a focus-trapping `role="dialog"`, which should be named.
	 */
	public label = '';

	/** Current open state */
	public isOpen = false;

	private readonly _positioner = new OverlayPositioner(() => ({
		placement: this.placement,
		offset: this.offset,
		arrowElement: this.arrow ? (this.elementRef.shadowRoot?.querySelector('.ml-popover__arrow') as HTMLElement | null) : null,
		placementAttribute: true
	}));
	private _focusTrap: FocusTrap | null = null;
	// Swallows the trigger click that just light-dismissed the open popover so
	// it doesn't immediately reopen it.
	private readonly _dismissGuard = new ToggleDismissGuard();

	// Listeners follow every connect: the panel is rendered anew when the
	// component is attached again after a teardown.
	public onConnect(): void {
		const popoverEl = this.getPopoverEl();
		popoverEl?.addEventListener('toggle', this.handleToggle);
		popoverEl?.addEventListener('keydown', this.handleKeyDown);
		this.elementRef.addEventListener('keydown', this.handleKeyDown);
		this.elementRef.shadowRoot?.addEventListener('slotchange', this.syncTriggerAria);
		this.syncTriggerAria();
	}

	/**
	 * Tell assistive tech that the slotted trigger opens a dialog and whether
	 * it is open. The state goes on the element that takes focus (for an
	 * `<ml-button>` trigger, the `<button>` inside it), and a consumer's own
	 * `aria-haspopup` is left alone.
	 */
	private readonly syncTriggerAria = (): void => {
		const slot = this.elementRef.shadowRoot?.querySelector('slot[name="trigger"]') as HTMLSlotElement | null;
		const trigger = slot?.assignedElements()[0];
		if (!trigger) return;

		const control = getFocusableControl(trigger);
		if (!control.hasAttribute('aria-haspopup')) {
			control.setAttribute('aria-haspopup', 'dialog');
		}
		control.setAttribute('aria-expanded', String(this.isOpen));
	};

	/**
	 * `popover="manual"` opts out of the platform's light-dismiss AND of its
	 * close watcher, so Escape did nothing — and because the popover traps
	 * focus, a keyboard user had no way out of it at all. Close on Escape
	 * ourselves; a manual popover that must not be dismissible should not trap
	 * focus in the first place.
	 *
	 * Heard on the host as well as the panel: with text-only content there is nothing
	 * in the panel to focus, so focus is still on the trigger.
	 */
	private readonly handleKeyDown = (event: KeyboardEvent): void => {
		if (event.key !== 'Escape' || event.defaultPrevented || !this.isOpen || !this.manual) {
			return;
		}

		event.preventDefault();
		event.stopPropagation();
		this.close();
	};

	public onDisconnect(): void {
		const popoverEl = this.getPopoverEl();
		popoverEl?.removeEventListener('toggle', this.handleToggle);
		popoverEl?.removeEventListener('keydown', this.handleKeyDown);
		this.elementRef.removeEventListener('keydown', this.handleKeyDown);
		this.elementRef.shadowRoot?.removeEventListener('slotchange', this.syncTriggerAria);

		// Leaving the DOM hides an open popover without a `toggle` event.
		if (this.isOpen) {
			this.markClosed(false);
		}
		this._positioner.stop();
	}

	private isPanelOpen(popoverEl: HTMLElement): boolean {
		return isPopoverOpen(popoverEl, this.isOpen);
	}

	/** Open the popover */
	public open(): void {
		const popoverEl = this.getPopoverEl();
		if (popoverEl && !this.isPanelOpen(popoverEl)) {
			popoverEl.showPopover();
		}
	}

	/** Close the popover */
	public close(): void {
		const popoverEl = this.getPopoverEl();
		if (popoverEl && this.isPanelOpen(popoverEl)) {
			popoverEl.hidePopover();
		}
	}

	/** Toggle the popover */
	public toggle = (): void => {
		this.getPopoverEl()?.togglePopover();
	};

	public handleTriggerPress = (): void => {
		const popoverEl = this.getPopoverEl();
		this._dismissGuard.pressed(popoverEl !== null && this.isPanelOpen(popoverEl));
	};

	public handleTriggerClick = (event: MouseEvent): void => {
		const popoverEl = this.getPopoverEl();
		// The click that just light-dismissed the open popover must not reopen it.
		if (popoverEl && !this._dismissGuard.shouldSkipClick(event, this.isPanelOpen(popoverEl))) {
			this.toggle();
		}
	};

	private readonly handleToggle = (event: Event): void => {
		const toggleEvent = event as ToggleEvent;
		if (toggleEvent.newState === 'open') {
			const popoverEl = this.getPopoverEl();
			// The event is queued: the panel may have left the DOM since.
			if (!popoverEl || !isPopoverOpen(popoverEl, true)) return;

			// close() then open() in one task arrives as a single "open" event:
			// restore position and focus, but nothing was closed to report.
			const wasOpen = this.isOpen;
			this.isOpen = true;
			this.startPositioning();
			this.activateFocusTrap();
			if (!wasOpen) {
				this.elementRef.dispatchEvent(
					new CustomEvent('ml:open', { bubbles: true, composed: true })
				);
			}
		} else if (this.isOpen) {
			// Restore focus only when it is still inside the popover (keyboard
			// dismiss / focus parked in the content); a pointer light-dismiss
			// that moved focus elsewhere must not have it yanked back.
			this.markClosed(isDeepFocusWithin(this.elementRef));
		}
		this.syncTriggerAria();
	};

	/** Reset the open state and report the close. */
	private markClosed(returnFocus: boolean): void {
		this.isOpen = false;
		this._positioner.stop();
		this._focusTrap?.deactivate({ returnFocus });
		this._focusTrap = null;
		this.syncTriggerAria();
		this.elementRef.dispatchEvent(
			new CustomEvent('ml:close', { bubbles: true, composed: true })
		);
	}

	private activateFocusTrap(): void {
		const popoverEl = this.getPopoverEl();
		if (!popoverEl) return;

		this._focusTrap?.deactivate({ returnFocus: false });
		this._focusTrap = createFocusTrap(popoverEl);
		this._focusTrap.activate();
	}

	private startPositioning(): void {
		const triggerEl = this.getTriggerEl();
		const popoverEl = this.getPopoverEl();

		if (!triggerEl || !popoverEl) return;

		this._positioner.start(triggerEl, popoverEl);
	}

	private getTriggerEl(): HTMLElement | null {
		return this.elementRef.shadowRoot?.querySelector('.ml-popover__trigger') as HTMLElement | null;
	}

	private getPopoverEl(): HTMLElement | null {
		return this.elementRef.shadowRoot?.querySelector('.ml-popover__content') as HTMLElement | null;
	}
}

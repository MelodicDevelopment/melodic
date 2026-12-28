import { MelodicComponent } from '@melodicdev/core';
import type { IElementRef, OnConnect, OnDisconnect, OnRender } from '@melodicdev/core';
import type { Placement } from '../../../types/index.js';
import { OverlayPositioner } from '../../../utils/overlay/index.js';
import { newID, type UniqueID } from '../../../functions/new-id.function.js';
import { tooltipTemplate } from './tooltip.template.js';
import { tooltipStyles } from './tooltip.styles.js';
import { TriggerDescription } from './trigger-description.js';

/**
 * ml-tooltip - Tooltip component that shows on hover/focus
 *
 * @example
 * ```html
 * <ml-tooltip content="This is a tooltip">
 *   <ml-button>Hover me</ml-button>
 * </ml-tooltip>
 *
 * <ml-tooltip content="Bottom tooltip" placement="bottom">
 *   <span>Hover for info</span>
 * </ml-tooltip>
 * ```
 *
 * @slot default - The trigger element
 */
@MelodicComponent({
	selector: 'ml-tooltip',
	template: tooltipTemplate,
	styles: tooltipStyles,
	attributes: ['content', 'placement', 'delay']
})
export class TooltipComponent implements IElementRef, OnConnect, OnDisconnect, OnRender {
	public elementRef!: HTMLElement;

	/** Tooltip content text */
	public content = '';

	/** Tooltip placement */
	public placement: Placement = 'top';

	/** Delay before showing (ms) */
	public delay = 200;

	/** Internal: visibility state */
	public isVisible = false;

	/**
	 * Positioning anchor override (property only). When set — e.g. by the
	 * `:tooltip` attribute directive, which manages a slotless ml-tooltip as a
	 * sibling overlay — the popup is positioned against this element instead
	 * of the tooltip's own slotted trigger wrapper.
	 */
	public anchorEl: HTMLElement | null = null;

	/** Stable id linking the tooltip content to the trigger's aria-describedby */
	public tooltipID: UniqueID = newID();

	private _showTimeout: number | null = null;
	private _hideTimeout: number | null = null;
	private readonly _description = new TriggerDescription();
	private readonly _positioner = new OverlayPositioner(() => ({
		placement: this.placement,
		offset: 8,
		arrowElement: this.elementRef.shadowRoot?.querySelector('.ml-tooltip__arrow') as HTMLElement | null,
		placementAttribute: true
	}));

	public onConnect(): void {
		// Re-wire aria-describedby whenever the slotted trigger changes.
		this.elementRef.shadowRoot?.addEventListener('slotchange', this.syncTriggerAria);
		this.syncTriggerAria();
	}

	public onRender(): void {
		// The description is carried as text (see syncTriggerAria), so it has
		// to follow the content when that changes.
		this.syncTriggerAria();
	}

	public onDisconnect(): void {
		this.clearTimers();
		this.dismiss();
		this.elementRef.shadowRoot?.removeEventListener('slotchange', this.syncTriggerAria);
		this._description.clear();
	}

	private clearTimers(): void {
		if (this._showTimeout) {
			clearTimeout(this._showTimeout);
			this._showTimeout = null;
		}
		if (this._hideTimeout) {
			clearTimeout(this._hideTimeout);
			this._hideTimeout = null;
		}
	}

	public show = (): void => {
		// Hover and focus both call this. A timer that is overwritten instead of
		// cleared can no longer be cancelled by hide(), and shows the tooltip
		// after the pointer has left.
		this.clearTimers();
		// The control inside the trigger may have been rendered since.
		this.syncTriggerAria();
		if (this.isVisible) return;

		this._showTimeout = window.setTimeout(() => {
			this._showTimeout = null;
			this.isVisible = true;
			this.startPositioning();
			// WCAG 1.4.13: hoverable/focusable additional content must be
			// dismissible without moving the pointer or focus.
			document.addEventListener('keydown', this.handleDocumentKeydown, true);
		}, this.delay);
	};

	public hide = (): void => {
		this.clearTimers();

		this._hideTimeout = window.setTimeout(() => {
			this._hideTimeout = null;
			this.dismiss();
		}, 100);
	};

	/** Hide immediately (Escape / teardown). */
	private dismiss(): void {
		this.isVisible = false;
		this.stopPositioning();
		document.removeEventListener('keydown', this.handleDocumentKeydown, true);
	}

	private readonly handleDocumentKeydown = (event: KeyboardEvent): void => {
		if (event.key !== 'Escape') return;

		this.clearTimers();
		this.dismiss();
	};

	/**
	 * Describe the slotted trigger with the tooltip's content element.
	 *
	 * An `aria-describedby` IDREF pointing INTO this component's shadow root
	 * resolves to nothing, and so does an element reference
	 * (`ariaDescribedByElements`) in that direction — a light-DOM element may
	 * only reference its own tree or an ancestor tree. Either way the tooltip
	 * looked wired up in the DOM and was never announced, so the text is
	 * copied onto the trigger as `aria-description` instead.
	 */
	private readonly syncTriggerAria = (): void => {
		const root = this.elementRef.shadowRoot;
		const slot = root?.querySelector('.ml-tooltip__trigger slot') as HTMLSlotElement | null;
		const trigger = (slot?.assignedElements() ?? [])[0] as HTMLElement | undefined;
		const content = root?.querySelector('.ml-tooltip__content') as HTMLElement | null;

		if (trigger) {
			this._description.apply(trigger, content);
		} else {
			this._description.clear();
		}
	};

	private startPositioning(): void {
		const trigger = this.getReferenceEl();
		const tooltip = this.elementRef.shadowRoot?.querySelector('.ml-tooltip__content') as HTMLElement;

		if (!trigger || !tooltip) return;

		this._positioner.start(trigger, tooltip);
	}

	private stopPositioning(): void {
		this._positioner.stop();
	}

	/** The element the popup is positioned against. */
	private getReferenceEl(): HTMLElement | null {
		return this.anchorEl ?? (this.elementRef.shadowRoot?.querySelector('.ml-tooltip__trigger') as HTMLElement | null);
	}
}

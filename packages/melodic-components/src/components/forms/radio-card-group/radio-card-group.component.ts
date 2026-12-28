import { MelodicComponent } from '@melodicdev/core';
import type { IElementRef, OnConnect, OnDisconnect, OnRender } from '@melodicdev/core';
import { registerAdapter } from '@melodicdev/core/forms';
import { getHostLabel } from '../host-label.js';
import { radioCardGroupTemplate } from './radio-card-group.template.js';
import { radioCardGroupStyles } from './radio-card-group.styles.js';

registerAdapter<string>((el) => el.tagName === 'ML-RADIO-CARD-GROUP', {
	inputEvent: 'ml:change',
	blurEvent: 'focusout',
	getValue: (el) => (el as unknown as { value: string }).value ?? '',
	setValue: (el, value) => { (el as unknown as { value: string }).value = value !== null && value !== undefined ? String(value) : ''; },
	setDisabled: (el, disabled) => { (el as unknown as { disabled: boolean }).disabled = disabled; }
});

/**
 * ml-radio-card-group - A group of selectable card-style radio options
 *
 * @example
 * ```html
 * <ml-radio-card-group value="basic" label="Select a plan">
 *   <ml-radio-card value="basic" label="Basic" description="Up to 5 users" detail="$10/mo"></ml-radio-card>
 *   <ml-radio-card value="pro" label="Business" description="Up to 50 users" detail="$25/mo"></ml-radio-card>
 * </ml-radio-card-group>
 * ```
 *
 * @fires ml:change - Emitted when selection changes. Detail: { value: string }
 */
@MelodicComponent({
	selector: 'ml-radio-card-group',
	template: radioCardGroupTemplate,
	styles: radioCardGroupStyles,
	attributes: ['value', 'label', 'hint', 'error', 'orientation', 'disabled', 'required', 'aria-label']
})
export class RadioCardGroupComponent implements IElementRef, OnConnect, OnDisconnect, OnRender {
	public elementRef!: HTMLElement;

	/** Currently selected value */
	public value = '';

	/** Group label */
	public label = '';

	/** Hint text */
	public hint = '';

	/** Error message */
	public error = '';

	/** Layout orientation */
	public orientation: 'vertical' | 'horizontal' = 'vertical';

	/** Disabled state */
	public disabled = false;

	/** Required state */
	public required = false;

	/** Cards whose initial `selected` state has already been considered. */
	private readonly _knownCards = new WeakSet<Element>();

	/** Accessible name set through `aria-label` on the host. */
	public get hostLabel(): string | undefined {
		return getHostLabel(this.elementRef);
	}

	public onConnect(): void {
		this.elementRef.addEventListener('ml:card-select', this._handleCardSelect as EventListener);
		this.elementRef.addEventListener('keydown', this.handleGroupKeyDown);
	}

	public onRender(): void {
		// Sync cards after every render (post-commit), so programmatic value/
		// disabled changes — e.g. from a :formControl binding, setValue, or reset —
		// are reflected on the slotted cards.
		this.syncCards();
	}

	public onDisconnect(): void {
		this.elementRef.removeEventListener('ml:card-select', this._handleCardSelect as EventListener);
		this.elementRef.removeEventListener('keydown', this.handleGroupKeyDown);
	}

	/**
	 * Arrow-key navigation across the group, as the radio pattern requires.
	 * Cards live in their own shadow roots, so native radio grouping does not
	 * apply and this has to be done by hand (mirrors ml-radio-group).
	 */
	private readonly handleGroupKeyDown = (event: KeyboardEvent): void => {
		const keys = ['ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft'];
		if (!keys.includes(event.key)) {
			return;
		}

		// Arrow keys typed in content slotted into a card belong to that content.
		const origin = event.composedPath()[0];
		const isCardKey = origin === this.elementRef || (origin instanceof HTMLElement && (origin.tagName === 'ML-RADIO-CARD' || origin.classList.contains('ml-radio-card')));
		if (!isCardKey || this.disabled) {
			return;
		}

		const cards = [...this.elementRef.querySelectorAll('ml-radio-card')].filter((card) => !this.isCardDisabled(card));
		if (cards.length === 0) {
			return;
		}

		const currentIndex = Math.max(
			0,
			cards.findIndex((card) => this.getCardValue(card) === this.value)
		);
		const forward = event.key === 'ArrowDown' || event.key === 'ArrowRight';
		const next = cards[(currentIndex + (forward ? 1 : -1) + cards.length) % cards.length];

		event.preventDefault();
		this.value = this.getCardValue(next);
		this.syncCards();
		// The host is not focusable; the radio inside it is.
		next.shadowRoot?.querySelector<HTMLElement>('.ml-radio-card')?.focus();

		this.elementRef.dispatchEvent(
			new CustomEvent('ml:change', {
				bubbles: true,
				composed: true,
				detail: { value: this.value }
			})
		);
	};

	public handleSlotChange = (): void => {
		this.syncCards();
	};

	private readonly _handleCardSelect = (event: CustomEvent<{ value: string }>): void => {
		event.stopPropagation();
		this.value = event.detail.value;
		this.syncCards();

		this.elementRef.dispatchEvent(
			new CustomEvent('ml:change', {
				bubbles: true,
				composed: true,
				detail: { value: this.value }
			})
		);
	};

	/** The property first: `.value=${x}` never writes an attribute. */
	private getCardValue(card: Element): string {
		return (card as Element & { value?: string }).value ?? card.getAttribute('value') ?? '';
	}

	private isCardDisabled(card: Element, includeGroup = true): boolean {
		return (
			(card as Element & { disabled?: boolean }).disabled === true ||
			card.hasAttribute('disabled') ||
			(includeGroup && card.hasAttribute('group-disabled'))
		);
	}

	private syncCards(): void {
		const cards = this.elementRef.querySelectorAll('ml-radio-card');

		// If no value set, check for initially-selected card
		if (this.value === '') {
			// Adopt a card's own initial `selected` once. Afterwards it only mirrors
			// the group's value, and reading it back undid every reset.
			for (const card of cards) {
				if (!this._knownCards.has(card) && card.hasAttribute('selected')) {
					this.value = this.getCardValue(card);
					break;
				}
			}
		}

		// The tab stop is the selected card, or the first enabled one when
		// nothing is selected yet — one stop for the whole group.
		const enabled = [...cards].filter((card) => !this.isCardDisabled(card, false));
		const tabStopCard = enabled.find((card) => this.getCardValue(card) === this.value) ?? enabled[0];

		cards.forEach((card) => {
			this._knownCards.add(card);
			const isSelected = this.value !== '' && this.getCardValue(card) === this.value;
			card.toggleAttribute('selected', isSelected);
			card.toggleAttribute('group-disabled', this.disabled);
			card.toggleAttribute('tab-stop', card === tabStopCard);
		});
	}
}

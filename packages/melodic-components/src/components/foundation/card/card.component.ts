import { MelodicComponent } from '@melodicdev/core';
import type { IElementRef, OnCreate } from '@melodicdev/core';
import { watchSlotPresence } from '../../../functions/index.js';
import { cardTemplate } from './card.template.js';
import { cardStyles } from './card.styles.js';

type CardVariant = 'default' | 'outlined' | 'elevated' | 'filled';

/**
 * ml-card - Container component for grouping content
 *
 * @example
 * ```html
 * <ml-card>
 *   <h3 slot="header">Card Title</h3>
 *   <p>Card content goes here</p>
 *   <div slot="footer">Card footer</div>
 * </ml-card>
 * ```
 *
 * @slot header - Card header content
 * @slot default - Main card content
 * @slot footer - Card footer content
 */
@MelodicComponent({
	selector: 'ml-card',
	template: cardTemplate,
	styles: cardStyles,
	attributes: ['variant', 'hoverable', 'clickable']
})
export class CardComponent implements IElementRef, OnCreate {
	public elementRef!: HTMLElement;

	/** Card visual style */
	public variant: CardVariant = 'default';

	/** Add hover effect */
	public hoverable = false;

	/** Make card clickable */
	public clickable = false;

	/** Whether the header slot has content (kept in sync via slotchange) */
	public hasHeader = false;

	/** Whether the footer slot has content (kept in sync via slotchange) */
	public hasFooter = false;

	public onCreate(): void {
		// Slot presence is reactive (profile-card pattern): content added or
		// removed after mount projects correctly instead of being frozen at the
		// value a render-time querySelector saw.
		const shadow = this.elementRef.shadowRoot;
		if (!shadow) return;
		watchSlotPresence(shadow, (name, hasContent) => {
			if (name === 'header') this.hasHeader = hasContent;
			else if (name === 'footer') this.hasFooter = hasContent;
		});
	}

	/** Enter and Space activate a clickable card, as they do a button. */
	public handleKeyDown = (event: KeyboardEvent): void => {
		// Keys pressed in a control inside the card belong to that control.
		if (!this.clickable || event.repeat || event.target !== event.currentTarget) return;

		if (event.key === 'Enter' || event.key === ' ') {
			event.preventDefault();
			(event.currentTarget as HTMLElement).click();
		}
	};

	public handleClick = (event: MouseEvent): void => {
		if (this.clickable) {
			this.elementRef.dispatchEvent(
				new CustomEvent('ml:click', {
					bubbles: true,
					composed: true,
					detail: { originalEvent: event }
				})
			);
		}
	};
}

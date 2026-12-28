import { html, classMap } from '@melodicdev/core';
import type { CardComponent } from './card.component.js';

// The header/footer slots are ALWAYS rendered — hiding their wrappers with a
// class instead of `when` keeps slotchange firing, so content inserted after
// mount still projects.
export function cardTemplate(c: CardComponent) {
	return html`
		<div
			part="base"
			class=${classMap({
				'ml-card': true,
				[`ml-card--${c.variant}`]: true,
				'ml-card--hoverable': c.hoverable,
				'ml-card--clickable': c.clickable
			})}
			role=${c.clickable ? 'button' : undefined}
			tabindex=${c.clickable ? '0' : undefined}
			@click=${c.handleClick}
			@keydown=${c.handleKeyDown}
		>
			<div part="header" class=${classMap({
				'ml-card__header': true,
				'ml-card__header--hidden': !c.hasHeader
			})}>
				<slot name="header"></slot>
			</div>
			<div part="body" class="ml-card__body">
				<slot></slot>
			</div>
			<div part="footer" class=${classMap({
				'ml-card__footer': true,
				'ml-card__footer--hidden': !c.hasFooter
			})}>
				<slot name="footer"></slot>
			</div>
		</div>
	`;
}

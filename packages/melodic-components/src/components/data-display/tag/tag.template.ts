import { html, classMap } from '@melodicdev/core';
import type { TagComponent } from './tag.component.js';

export function tagTemplate(c: TagComponent) {
	const avatarSrc = c.avatarSrc;
	const dotColor = c.resolvedDotColor;

	return html`
		<span
			part="base"
			class=${classMap({
				'ml-tag': true,
				[`ml-tag--${c.size}`]: true,
				'ml-tag--disabled': c.disabled
			})}
		>
			${c.checkable ? html`
				<button
					part="checkbox"
					class=${classMap({
						'ml-tag__checkbox': true,
						'ml-tag__checkbox--checked': c.checked
					})}
					type="button"
					role="checkbox"
					aria-labelledby="content"
					aria-checked=${c.checked ? 'true' : 'false'}
					.disabled=${c.disabled}
					@click=${c.handleCheck}
				>
					${c.checked ? html`
						<svg viewBox="0 0 12 12" fill="none">
							<path d="M10 3L4.5 8.5L2 6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
						</svg>
					` : ''}
				</button>
			` : ''}
			${c.icon ? html`<ml-icon part="icon" class="ml-tag__icon" icon=${c.icon} size="sm"></ml-icon>` : ''}
			${avatarSrc ? html`<img part="avatar" class="ml-tag__avatar" src=${avatarSrc} alt="" />` : ''}
			${c.dot ? html`<span part="dot" class=${classMap({
				'ml-tag__dot': true,
				[`ml-tag__dot--${dotColor}`]: true
			})}></span>` : ''}
			<span part="content" class="ml-tag__content" id="content"><slot></slot></span>
			${c.count ? html`<span part="count" class="ml-tag__count">${c.count}</span>` : ''}
			${c.closable ? html`
				<button
					part="close"
					class="ml-tag__close"
					type="button"
					aria-label="Remove"
					.disabled=${c.disabled}
					@click=${c.handleClose}
				>
					<ml-icon icon="x" size="sm"></ml-icon>
				</button>
			` : ''}
		</span>
	`;
}

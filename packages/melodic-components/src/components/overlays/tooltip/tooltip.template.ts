import { html, classMap } from '@melodicdev/core';
import type { TooltipComponent } from './tooltip.component.js';

export function tooltipTemplate(c: TooltipComponent) {
	return html`
		<div part="base" class="ml-tooltip">
			<div
				part="trigger"
				class="ml-tooltip__trigger"
				@mouseenter=${c.show}
				@mouseleave=${c.hide}
				@focusin=${c.show}
				@focusout=${c.hide}
			>
				<slot></slot>
			</div>
			<div
				id=${c.tooltipID}
				part="content"
				class=${classMap({
					'ml-tooltip__content': true,
					'ml-tooltip__content--visible': c.isVisible
				})}
				role="tooltip"
				aria-hidden=${!c.isVisible}
			>
				${c.content}
				<div part="arrow" class="ml-tooltip__arrow"></div>
			</div>
		</div>
	`;
}

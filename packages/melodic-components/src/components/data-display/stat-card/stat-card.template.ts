import { html, classMap, when } from '@melodicdev/core';
import type { StatCardComponent } from './stat-card.component.js';

export function statCardTemplate(c: StatCardComponent) {
	const iconStyle = c.iconColor ? `--ml-stat-card-icon-color: ${c.iconColor}` : '';

	return html`
		<div part="base" class="ml-stat-card">
			<div part="header" class="ml-stat-card__header">
				<span part="label" class="ml-stat-card__label">${c.label}</span>
				${when(!!c.icon, () => html`
					<div part="icon" class="ml-stat-card__icon" style=${iconStyle}>
						<ml-icon icon=${c.icon} size="sm"></ml-icon>
					</div>
				`)}
			</div>
			<div part="value" class=${classMap({
				'ml-stat-card__value': true,
				'ml-stat-card__value--serif': c.valueFont === 'serif',
				'ml-stat-card__value--sans': c.valueFont === 'sans'
			})}>${c.value}</div>
			${when(!!c.trend, () => html`
				<div part="trend" class=${classMap({
					'ml-stat-card__trend': true,
					[`ml-stat-card__trend--${c.trendDirection}`]: true
				})}>${c.trend}</div>
			`)}
		</div>
	`;
}

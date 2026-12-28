import { html, classMap, when } from '@melodicdev/core';
import type { ActivityFeedItemComponent } from './activity-feed-item.component.js';

export function activityFeedItemTemplate(c: ActivityFeedItemComponent) {
	return html`
		<article part="base" class="ml-afi">
			<div part="left" class="ml-afi__left">
				<div part="avatar" class="ml-afi__avatar">
					<slot name="avatar">
						<ml-avatar
							size=${c.avatarSize}
							src=${c.avatarSrc}
							initials=${c.avatarInitials}
						></ml-avatar>
					</slot>
				</div>
				<div part="connector" class="ml-afi__connector"></div>
			</div>
			<div part="body" class="ml-afi__body">
				<div part="header" class="ml-afi__header">
					<div part="meta" class="ml-afi__meta">
						${when(!!c.name, () => html`<span part="name" class="ml-afi__name">${c.name}</span>`)}
						${when(!!c.timestamp, () => html`<span part="timestamp" class="ml-afi__timestamp">${c.timestamp}</span>`)}
					</div>
					${when(
						c.indicator,
						() => html`
							<span
								part="indicator"
								class=${classMap({
									'ml-afi__indicator': true,
									[`ml-afi__indicator--${c.indicatorColor}`]: c.isPresetColor
								})}
								style=${c.isPresetColor ? '' : `--ml-afi-indicator-bg: ${c.indicatorColor}`}
							></span>
						`
					)}
				</div>
				${when(!!c.subtitle, () => html`<div part="subtitle" class="ml-afi__subtitle">${c.subtitle}</div>`)}
				<div part="description" class="ml-afi__description">
					<slot></slot>
				</div>
				<div part="content" class=${classMap({
					'ml-afi__content': true,
					'ml-afi__content--hidden': !c.hasContentSlot
				})}>
					<slot name="content"></slot>
				</div>
			</div>
		</article>
	`;
}

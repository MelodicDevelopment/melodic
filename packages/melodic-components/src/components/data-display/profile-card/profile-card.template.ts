import { html, classMap, when } from '@melodicdev/core';
import type { ProfileCardComponent } from './profile-card.component.js';

export function profileCardTemplate(c: ProfileCardComponent) {
	return html`
		<div part="base" class="ml-profile-card">
			<div part="banner" class="ml-profile-card__banner"></div>
			<div part="identity" class="ml-profile-card__identity">
				<div part="avatar" class="ml-profile-card__avatar">
					<ml-avatar
						size=${c.avatarSize}
						src=${c.avatar}
						initials=${c.initials}
					></ml-avatar>
				</div>
				<h2 part="name" class="ml-profile-card__name">${c.name}</h2>
				${when(!!c.subtitle, () => html`
					<p part="subtitle" class="ml-profile-card__subtitle">${c.subtitle}</p>
				`)}
			</div>
			<div part="section" class=${classMap({
				'ml-profile-card__section': true,
				'ml-profile-card__actions': true,
				'ml-profile-card__section--hidden': !c.hasActions
			})}>
				<slot name="actions"></slot>
			</div>
			<div part="section" class=${classMap({
				'ml-profile-card__section': true,
				'ml-profile-card__details': true,
				'ml-profile-card__section--hidden': !c.hasDetails
			})}>
				<div part="section-label" class="ml-profile-card__section-label">Contact</div>
				<slot name="details"></slot>
			</div>
			<div part="section" class=${classMap({
				'ml-profile-card__section': true,
				'ml-profile-card__tags': true,
				'ml-profile-card__section--hidden': !c.hasTags
			})}>
				<div part="section-label" class="ml-profile-card__section-label">Involvement</div>
				<slot name="tags"></slot>
			</div>
			<div part="section" class=${classMap({
				'ml-profile-card__section': true,
				'ml-profile-card__meta': true,
				'ml-profile-card__section--hidden': !c.hasMeta
			})}>
				<div part="section-label" class="ml-profile-card__section-label">Details</div>
				<slot name="meta"></slot>
			</div>
		</div>
	`;
}

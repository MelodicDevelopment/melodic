import { html, classMap, when } from '@melodicdev/core';
import type { HeroSectionComponent } from './hero-section.component.js';

export function heroSectionTemplate(c: HeroSectionComponent) {
	const isSplit = c.variant === 'split' || c.variant === 'split-reverse';

	return html`
		<section
			part="base"
			class=${classMap({
				'ml-hero': true,
				[`ml-hero--${c.variant}`]: true,
				[`ml-hero--${c.size}`]: true,
				[`ml-hero--bg-${c.background}`]: c.background !== 'none'
			})}
		>
			<div part="container" class="ml-hero__container">
				<div part="content" class="ml-hero__content">
					<slot name="eyebrow">
						${when(false, () => html``)}
					</slot>

					<slot name="title">
						${when(!!c.heroTitle, () => html`
							<h1 part="title" class="ml-hero__title">${c.heroTitle}</h1>
						`)}
					</slot>

					<slot name="description">
						${when(!!c.description, () => html`
							<p part="description" class="ml-hero__description">${c.description}</p>
						`)}
					</slot>

					<div part="actions" class="ml-hero__actions">
						<slot name="actions"></slot>
					</div>

					${when(!isSplit, () => html`
						<div part="social-proof" class="ml-hero__social-proof">
							<slot name="social-proof"></slot>
						</div>
					`)}
				</div>

				${when(isSplit, () => html`
					<div part="media" class="ml-hero__media">
						<slot name="media"></slot>
					</div>
				`)}

				${when(!isSplit, () => html`
					<div part="media" class="ml-hero__media ml-hero__media--below">
						<slot name="media"></slot>
					</div>
				`)}
			</div>

			${when(isSplit, () => html`
				<div part="social-proof" class="ml-hero__social-proof">
					<slot name="social-proof"></slot>
				</div>
			`)}
		</section>
	`;
}

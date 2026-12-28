import { html, classMap, when } from '@melodicdev/core';
import type { SignupPageComponent } from './signup-page.component.js';

export function signupPageTemplate(c: SignupPageComponent) {
	const isSplit = c.variant === 'split';

	const cardContent = html`
		<div part="logo" class="ml-auth__logo">
			<slot name="logo"></slot>
		</div>

		<div part="header" class="ml-auth__header">
			<!-- Native slot fallback keeps header-slot presence reactive: content
			     assigned after mount projects and hides the default title, with no
			     render-time querySelector snapshot involved. -->
			<slot name="header">
				<h1 part="title" class="ml-auth__title">${c.pageTitle}</h1>
				<p part="description" class="ml-auth__description">${c.description}</p>
			</slot>
		</div>

		<div part="social" class="ml-auth__social">
			<slot name="social"></slot>
		</div>

		<div part="form" class="ml-auth__form">
			<slot name="form"></slot>
		</div>

		<div part="footer" class="ml-auth__footer">
			<slot name="footer"></slot>
		</div>
	`;

	return html`
		<div part="base" class=${classMap({
			'ml-auth': true,
			'ml-auth--centered': !isSplit,
			'ml-auth--split': isSplit
		})}>
			${when(
				isSplit,
				() => html`
					<div part="form-side" class="ml-auth__form-side">
						<div part="card" class="ml-auth__card">
							${cardContent}
						</div>
					</div>
					<div part="brand-side" class="ml-auth__brand-side">
						<div part="brand-content" class="ml-auth__brand-content">
							<slot name="brand"></slot>
						</div>
					</div>
				`,
				() => html`
					<div part="card" class="ml-auth__card">
						${cardContent}
					</div>
				`
			)}
		</div>
	`;
}

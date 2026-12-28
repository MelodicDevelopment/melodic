import { html, classMap, when } from '@melodicdev/core';
import type { DashboardPageComponent } from './dashboard-page.component.js';

export function dashboardPageTemplate(c: DashboardPageComponent) {
	const showAside = c.layout === 'default' && c.hasAside;

	return html`
		<ml-app-shell>
			<slot name="sidebar" slot="sidebar"></slot>

			<ml-page-header
				slot="header"
				header-title=${c.pageTitle}
				description=${c.description}
			>
				${when(c.hasHeaderActions, () => html`
					<slot name="header-actions" slot="actions"></slot>
				`)}
			</ml-page-header>

			<div
				part="base"
				class=${classMap({
					'ml-dashboard': true,
					[`ml-dashboard--${c.layout}`]: true,
					'ml-dashboard--with-aside': showAside
				})}
			>
				${when(c.hasMetrics, () => html`
					<div part="metrics" class="ml-dashboard__metrics">
						<slot name="metrics"></slot>
					</div>
				`)}

				<div part="body" class="ml-dashboard__body">
					<div part="main" class="ml-dashboard__main">
						<slot name="main"></slot>
					</div>

					${when(showAside, () => html`
						<div part="aside" class="ml-dashboard__aside">
							<slot name="aside"></slot>
						</div>
					`)}
				</div>
			</div>
		</ml-app-shell>
	`;
}

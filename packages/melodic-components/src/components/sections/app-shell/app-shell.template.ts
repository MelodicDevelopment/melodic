import { html, classMap, when } from '@melodicdev/core';
import type { AppShellComponent } from './app-shell.component.js';

export function appShellTemplate(c: AppShellComponent) {
	const sidebarRight = c.sidebarPosition === 'right';
	const collapsed = c.sidebarCollapsed;
	const headerFixed = c.headerFixed;
	const mobileOpen = c.mobileOpen;
	const isMobile = c.mobile;

	return html`
		<div
			part="base"
			class=${classMap({
				'ml-app-shell': true,
				'ml-app-shell--sidebar-right': sidebarRight,
				'ml-app-shell--sidebar-collapsed': collapsed,
				'ml-app-shell--header-fixed': headerFixed,
				'ml-app-shell--mobile': isMobile,
				'ml-app-shell--mobile-open': mobileOpen
			})}
			@keydown=${c.handleKeyDown}
		>
			${when(isMobile, () => html`
				<div
					part="backdrop"
					class=${classMap({
						'ml-app-shell__backdrop': true,
						'ml-app-shell__backdrop--visible': mobileOpen
					})}
					@click=${c.closeMobileSidebar}
				></div>
			`)}

			<aside
				id="app-shell-sidebar"
				part="sidebar"
				class=${classMap({
					'ml-app-shell__sidebar': true,
					'ml-app-shell__sidebar--mobile-open': mobileOpen
				})}
				aria-hidden=${isMobile && !mobileOpen ? 'true' : 'false'}
				?inert=${isMobile && !mobileOpen}
			>
				<slot name="sidebar"></slot>
			</aside>

			<div part="main" class="ml-app-shell__main">
				<header part="header" class="ml-app-shell__header">
					${when(isMobile, () => html`
						<button
							part="menu-btn"
							class="ml-app-shell__menu-btn"
							type="button"
							aria-label="Toggle navigation"
							aria-expanded=${mobileOpen ? 'true' : 'false'}
							aria-controls="app-shell-sidebar"
							@click=${c.toggleMobileSidebar}
						>
							<svg width="20" height="20" viewBox="0 0 20 20" fill="none">
								<path d="M3 5h14M3 10h14M3 15h14" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
							</svg>
						</button>
					`)}
					<slot name="header"></slot>
				</header>

				<div part="content" class="ml-app-shell__content">
					<slot></slot>
				</div>
			</div>
		</div>
	`;
}

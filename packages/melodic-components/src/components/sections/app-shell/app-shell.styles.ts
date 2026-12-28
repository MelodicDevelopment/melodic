import { css } from '@melodicdev/core';

export const appShellStyles = () => css`
	/*
	 * Tokens. Rules read each one with its default as the var() fallback,
	 * so a value set on the element or inherited from any ancestor wins.
	 *
	 * Border
	 * --ml-app-shell-border-width: var(--ml-border)
	 * --ml-app-shell-border-color: var(--ml-color-border)
	 *
	 * Header
	 * --ml-app-shell-header-bg: var(--ml-color-surface)
	 *
	 * Mobile sidebar
	 * --ml-app-shell-sidebar-width: var(--ml-sidebar-width, 280px)
	 * --ml-app-shell-sidebar-collapsed-width: var(--ml-sidebar-collapsed-width, 64px)
	 * --ml-app-shell-sidebar-bg: var(--ml-color-surface)
	 * --ml-app-shell-sidebar-transition: var(--ml-duration-200)
	 *
	 * Backdrop
	 * --ml-app-shell-backdrop-bg: rgba(0, 0, 0, 0.4)
	 * --ml-app-shell-backdrop-transition: var(--ml-duration-200)
	 *
	 * Menu button
	 * --ml-app-shell-menu-btn-size: 36px
	 * --ml-app-shell-menu-btn-margin: var(--ml-space-3)
	 * --ml-app-shell-menu-btn-radius: var(--ml-radius)
	 * --ml-app-shell-menu-btn-color: var(--ml-color-text-secondary)
	 * --ml-app-shell-menu-btn-hover-bg: var(--ml-color-surface-secondary)
	 * --ml-app-shell-menu-btn-hover-color: var(--ml-color-text)
	 * --ml-app-shell-menu-btn-focus-color: var(--ml-color-primary)
	 * --ml-app-shell-menu-btn-transition: var(--ml-duration-150)
	 *
	 * Scrollbar
	 * --ml-app-shell-scrollbar-width: 6px
	 * --ml-app-shell-scrollbar-thumb-color: var(--ml-color-border)
	 * --ml-app-shell-scrollbar-thumb-radius: var(--ml-radius-full)
	 */

	:host {
		display: block;
		height: 100%;

		/* Viewport width below which the sidebar becomes a drawer. Read by the
		   component's matchMedia, which sets the --mobile class used below. */
		--ml-app-shell-mobile-breakpoint: 768px;
	}

	/* ============================================
	   SHELL GRID LAYOUT
	   ============================================ */
	.ml-app-shell {
		display: grid;
		grid-template-columns: auto 1fr;
		grid-template-rows: 1fr;
		height: 100%;
		overflow: hidden;
	}

	/*
	 * Collapsed sidebar: narrow the sidebar column to an icon rail. This
	 * modifier class was rendered but had no rules at all, so the documented
	 * icon-only collapse did nothing.
	 */
	.ml-app-shell--sidebar-collapsed .ml-app-shell__sidebar {
		width: var(--ml-app-shell-sidebar-collapsed-width, var(--ml-sidebar-collapsed-width, 64px));
		min-width: var(--ml-app-shell-sidebar-collapsed-width, var(--ml-sidebar-collapsed-width, 64px));
		transition: width var(--ml-app-shell-sidebar-transition, var(--ml-duration-200)) var(--ml-ease-in-out);
	}

	/* Sidebar on the right */
	.ml-app-shell--sidebar-right {
		grid-template-columns: 1fr auto;
	}

	.ml-app-shell--sidebar-right .ml-app-shell__sidebar {
		order: 2;
		border-left: var(--ml-app-shell-border-width, var(--ml-border)) solid var(--ml-app-shell-border-color, var(--ml-color-border));
		border-right: none;
	}

	.ml-app-shell--sidebar-right .ml-app-shell__main {
		order: 1;
	}

	/* ============================================
	   SIDEBAR
	   ============================================ */
	.ml-app-shell__sidebar {
		grid-row: 1 / -1;
		overflow: hidden;
		border-right: var(--ml-app-shell-border-width, var(--ml-border)) solid var(--ml-app-shell-border-color, var(--ml-color-border));
	}

	::slotted([slot="sidebar"]) {
		height: 100%;
	}

	/* ============================================
	   MAIN AREA
	   ============================================ */
	.ml-app-shell__main {
		display: flex;
		flex-direction: column;
		min-width: 0;
		overflow: hidden;
	}

	/* ============================================
	   HEADER
	   ============================================ */
	.ml-app-shell__header {
		display: flex;
		align-items: center;
		flex-shrink: 0;
		border-bottom: var(--ml-app-shell-border-width, var(--ml-border)) solid var(--ml-app-shell-border-color, var(--ml-color-border));
		background-color: var(--ml-app-shell-header-bg, var(--ml-color-surface));
	}

	.ml-app-shell__header:empty {
		display: none;
	}

	/* Fixed/sticky header */
	.ml-app-shell--header-fixed .ml-app-shell__header {
		position: sticky;
		top: 0;
		z-index: 10;
	}

	/* ============================================
	   CONTENT
	   ============================================ */
	.ml-app-shell__content {
		flex: 1;
		overflow-y: auto;
		overflow-x: hidden;
	}

	/* Scrollbar styling */
	.ml-app-shell__content::-webkit-scrollbar {
		width: var(--ml-app-shell-scrollbar-width, 6px);
	}

	.ml-app-shell__content::-webkit-scrollbar-track {
		background: transparent;
	}

	.ml-app-shell__content::-webkit-scrollbar-thumb {
		background-color: var(--ml-app-shell-scrollbar-thumb-color, var(--ml-color-border));
		border-radius: var(--ml-app-shell-scrollbar-thumb-radius, var(--ml-radius-full));
	}

	/* ============================================
	   MOBILE MENU BUTTON
	   ============================================ */
	.ml-app-shell__menu-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: var(--ml-app-shell-menu-btn-size, 36px);
		height: var(--ml-app-shell-menu-btn-size, 36px);
		margin-inline-start: var(--ml-app-shell-menu-btn-margin, var(--ml-space-3));
		padding: 0;
		border: none;
		border-radius: var(--ml-app-shell-menu-btn-radius, var(--ml-radius));
		background: transparent;
		color: var(--ml-app-shell-menu-btn-color, var(--ml-color-text-secondary));
		cursor: pointer;
		transition: background-color var(--ml-app-shell-menu-btn-transition, var(--ml-duration-150)) var(--ml-ease-in-out);
	}

	.ml-app-shell__menu-btn:hover {
		background-color: var(--ml-app-shell-menu-btn-hover-bg, var(--ml-color-surface-secondary));
		color: var(--ml-app-shell-menu-btn-hover-color, var(--ml-color-text));
	}

	.ml-app-shell__menu-btn:focus-visible {
		outline: 2px solid var(--ml-app-shell-menu-btn-focus-color, var(--ml-color-primary));
		outline-offset: -2px;
	}

	/* ============================================
	   MOBILE: SIDEBAR AS A DRAWER

	   Keyed on the class the component sets from its own media query, not on
	   a second @media here: a different --ml-app-shell-mobile-breakpoint
	   would leave the two out of step, with a visible but inert sidebar.
	   ============================================ */
	.ml-app-shell--mobile {
		grid-template-columns: 1fr;
	}

	.ml-app-shell--mobile .ml-app-shell__sidebar {
		position: fixed;
		top: 0;
		left: 0;
		bottom: 0;
		z-index: 50;
		transform: translateX(-100%);
		transition: transform var(--ml-app-shell-sidebar-transition, var(--ml-duration-200)) var(--ml-ease-in-out);
		border-right: var(--ml-app-shell-border-width, var(--ml-border)) solid var(--ml-app-shell-border-color, var(--ml-color-border));
		background-color: var(--ml-app-shell-sidebar-bg, var(--ml-color-surface));
	}

	.ml-app-shell--mobile:not(.ml-app-shell--sidebar-collapsed) .ml-app-shell__sidebar {
		width: var(--ml-app-shell-sidebar-width, var(--ml-sidebar-width, 280px));
	}

	.ml-app-shell--mobile.ml-app-shell--sidebar-right .ml-app-shell__sidebar {
		left: auto;
		right: 0;
		transform: translateX(100%);
		border-left: var(--ml-app-shell-border-width, var(--ml-border)) solid var(--ml-app-shell-border-color, var(--ml-color-border));
		border-right: none;
	}

	/* Both sides: the root's modifiers keep this above the closed state. */
	.ml-app-shell--mobile.ml-app-shell--mobile-open .ml-app-shell__sidebar {
		transform: none;
	}

	/* Rendered on mobile only. */
	.ml-app-shell__backdrop {
		position: fixed;
		inset: 0;
		z-index: 40;
		background-color: var(--ml-app-shell-backdrop-bg, rgba(0, 0, 0, 0.4));
		opacity: 0;
		pointer-events: none;
		transition: opacity var(--ml-app-shell-backdrop-transition, var(--ml-duration-200)) var(--ml-ease-in-out);
	}

	.ml-app-shell__backdrop--visible {
		opacity: 1;
		pointer-events: auto;
	}
`;

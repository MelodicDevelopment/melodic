import { css } from '@melodicdev/core';

export const buttonStyles = () => css`
	/*
	 * Tokens. Rules read each one with its default as the var() fallback,
	 * so a value set on the element or inherited from any ancestor wins.
	 *
	 * Colors
	 * --ml-button-bg: var(--ml-color-primary)
	 * --ml-button-border-color: var(--ml-color-primary)
	 * --ml-button-color: var(--ml-color-text-inverse)
	 * --ml-button-hover-bg: var(--ml-color-primary-hover)
	 * --ml-button-hover-border-color: var(--ml-color-primary-hover)
	 * --ml-button-hover-color: var(--ml-color-text-inverse)
	 * --ml-button-active-bg: var(--ml-color-primary-active)
	 * --ml-button-active-border-color: var(--ml-color-primary-active)
	 * --ml-button-shadow: var(--ml-shadow-xs)
	 * --ml-button-focus-shadow: var(--ml-shadow-focus-ring)
	 *
	 * Typography
	 * --ml-button-font-family: var(--ml-font-sans)
	 * --ml-button-font-weight: var(--ml-font-semibold)
	 * --ml-button-font-size: var(--ml-text-sm)
	 * --ml-button-line-height: var(--ml-leading-tight)
	 *
	 * Spacing
	 * --ml-button-height: 2.5rem
	 * --ml-button-padding: 0 var(--ml-space-3-5)
	 * --ml-button-gap: var(--ml-space-2)
	 * --ml-button-border-width: var(--ml-border)
	 * --ml-button-border-radius: var(--ml-radius)
	 *
	 * Disabled
	 * --ml-button-disabled-opacity: 0.5
	 *
	 * Transition
	 * --ml-button-transition-duration: var(--ml-duration-150)
	 * --ml-button-transition-easing: var(--ml-ease-in-out)
	 *
	 * Per variant, size or status (used when the generic token is not set)
	 * --ml-button-xs-height: 2rem
	 * --ml-button-xs-padding: 0 var(--ml-space-3)
	 * --ml-button-xs-font-size: var(--ml-text-xs)
	 * --ml-button-xs-border-radius: var(--ml-radius-sm)
	 * --ml-button-sm-height: 2.25rem
	 * --ml-button-sm-padding: 0 var(--ml-space-3)
	 * --ml-button-sm-font-size: var(--ml-text-sm)
	 * --ml-button-sm-border-radius: var(--ml-radius)
	 * --ml-button-md-height: 2.5rem
	 * --ml-button-md-padding: 0 var(--ml-space-3-5)
	 * --ml-button-md-font-size: var(--ml-text-sm)
	 * --ml-button-lg-height: 2.75rem
	 * --ml-button-lg-padding: 0 var(--ml-space-4)
	 * --ml-button-lg-font-size: var(--ml-text-sm)
	 * --ml-button-xl-height: 3rem
	 * --ml-button-xl-padding: 0 var(--ml-space-5)
	 * --ml-button-xl-font-size: var(--ml-text-base)
	 * --ml-button-2xl-height: 3.75rem
	 * --ml-button-2xl-padding: 0 var(--ml-space-7)
	 * --ml-button-2xl-font-size: var(--ml-text-lg)
	 * --ml-button-2xl-gap: var(--ml-space-3)
	 * --ml-button-primary-bg: var(--ml-color-primary)
	 * --ml-button-primary-border-color: var(--ml-color-primary)
	 * --ml-button-primary-color: var(--ml-color-text-inverse)
	 * --ml-button-primary-hover-bg: var(--ml-color-primary-hover)
	 * --ml-button-primary-hover-border-color: var(--ml-color-primary-hover)
	 * --ml-button-primary-active-bg: var(--ml-color-primary-active)
	 * --ml-button-primary-active-border-color: var(--ml-color-primary-active)
	 * --ml-button-secondary-bg: var(--ml-color-surface)
	 * --ml-button-secondary-border-color: var(--ml-color-border-strong)
	 * --ml-button-secondary-color: var(--ml-color-text-secondary)
	 * --ml-button-secondary-hover-bg: var(--ml-color-surface-raised)
	 * --ml-button-secondary-hover-border-color: var(--ml-color-border-strong)
	 * --ml-button-secondary-hover-color: var(--ml-color-text)
	 * --ml-button-secondary-active-bg: var(--ml-color-surface-sunken)
	 * --ml-button-secondary-focus-shadow: var(--ml-shadow-ring-gray)
	 * --ml-button-outline-bg: transparent
	 * --ml-button-outline-border-color: var(--ml-color-border-strong)
	 * --ml-button-outline-color: var(--ml-color-text-secondary)
	 * --ml-button-outline-shadow: none
	 * --ml-button-outline-hover-bg: var(--ml-color-surface-raised)
	 * --ml-button-outline-hover-border-color: var(--ml-color-border-strong)
	 * --ml-button-outline-hover-color: var(--ml-color-text)
	 * --ml-button-outline-active-bg: var(--ml-color-surface-sunken)
	 * --ml-button-ghost-bg: transparent
	 * --ml-button-ghost-border-color: transparent
	 * --ml-button-ghost-color: var(--ml-color-text-muted)
	 * --ml-button-ghost-shadow: none
	 * --ml-button-ghost-hover-bg: var(--ml-color-surface-raised)
	 * --ml-button-ghost-hover-border-color: transparent
	 * --ml-button-ghost-hover-color: var(--ml-color-text-secondary)
	 * --ml-button-ghost-active-bg: var(--ml-color-surface-sunken)
	 * --ml-button-danger-bg: var(--ml-color-danger)
	 * --ml-button-danger-border-color: var(--ml-color-danger)
	 * --ml-button-danger-color: var(--ml-color-text-inverse)
	 * --ml-button-danger-hover-bg: var(--ml-color-danger-hover)
	 * --ml-button-danger-hover-border-color: var(--ml-color-danger-hover)
	 * --ml-button-danger-active-bg: var(--ml-red-800)
	 * --ml-button-danger-active-border-color: var(--ml-red-800)
	 * --ml-button-danger-focus-shadow: var(--ml-shadow-ring-error)
	 * --ml-button-link-bg: transparent
	 * --ml-button-link-border-color: transparent
	 * --ml-button-link-color: var(--ml-color-text-link)
	 * --ml-button-link-shadow: none
	 * --ml-button-link-font-weight: var(--ml-font-medium)
	 * --ml-button-link-height: auto
	 * --ml-button-link-padding: 0
	 * --ml-button-link-hover-bg: transparent
	 * --ml-button-link-hover-border-color: transparent
	 * --ml-button-link-hover-color: var(--ml-color-text-link-hover)
	 */

	:host {
		display: inline-block;
	}

	:host([full-width]) {
		display: block;
		width: 100%;
	}

	.ml-button {
		appearance: none;
		border: none;
		background: none;
		cursor: pointer;
		text-decoration: none;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: var(--ml-button-gap, var(--_ml-button-gap, var(--ml-space-2)));
		position: relative;
		font-family: var(--ml-button-font-family, var(--ml-font-sans));
		font-weight: var(--ml-button-font-weight, var(--_ml-button-font-weight, var(--ml-font-semibold)));
		font-size: var(--ml-button-font-size, var(--_ml-button-font-size, var(--ml-text-sm)));
		line-height: var(--ml-button-line-height, var(--ml-leading-tight));
		white-space: nowrap;
		text-align: center;
		height: var(--ml-button-height, var(--_ml-button-height, 2.5rem));
		padding: var(--ml-button-padding, var(--_ml-button-padding, 0 var(--ml-space-3-5)));
		border: var(--ml-button-border-width, var(--ml-border)) solid var(--ml-button-border-color, var(--_ml-button-border-color, var(--ml-color-primary)));
		border-radius: var(--ml-button-border-radius, var(--_ml-button-border-radius, var(--ml-radius)));
		background-color: var(--ml-button-bg, var(--_ml-button-bg, var(--ml-color-primary)));
		color: var(--ml-button-color, var(--_ml-button-color, var(--ml-color-text-inverse)));
		box-shadow: var(--ml-button-shadow, var(--_ml-button-shadow, var(--ml-shadow-xs)));
		transition:
			background-color var(--ml-button-transition-duration, var(--ml-duration-150)) var(--ml-button-transition-easing, var(--ml-ease-in-out)),
			border-color var(--ml-button-transition-duration, var(--ml-duration-150)) var(--ml-button-transition-easing, var(--ml-ease-in-out)),
			color var(--ml-button-transition-duration, var(--ml-duration-150)) var(--ml-button-transition-easing, var(--ml-ease-in-out)),
			box-shadow var(--ml-button-transition-duration, var(--ml-duration-150)) var(--ml-button-transition-easing, var(--ml-ease-in-out)),
			transform var(--ml-button-transition-duration, var(--ml-duration-150)) var(--ml-button-transition-easing, var(--ml-ease-in-out));
	}

	.ml-button:focus {
		outline: none;
	}

	.ml-button:focus-visible {
		box-shadow: var(--ml-button-focus-shadow, var(--_ml-button-focus-shadow, var(--ml-shadow-focus-ring)));
	}

	.ml-button:hover:not(:disabled) {
		background-color: var(--ml-button-hover-bg, var(--_ml-button-hover-bg, var(--ml-color-primary-hover)));
		border-color: var(--ml-button-hover-border-color, var(--_ml-button-hover-border-color, var(--ml-color-primary-hover)));
		color: var(--ml-button-hover-color, var(--_ml-button-hover-color, var(--ml-color-text-inverse)));
	}

	.ml-button:active:not(:disabled) {
		background-color: var(--ml-button-active-bg, var(--_ml-button-active-bg, var(--ml-color-primary-active)));
		border-color: var(--ml-button-active-border-color, var(--_ml-button-active-border-color, var(--ml-color-primary-active)));
	}

	/* --- Size variants --- */
	.ml-button--xs {
		--_ml-button-height: var(--ml-button-xs-height, 2rem);
		--_ml-button-padding: var(--ml-button-xs-padding, 0 var(--ml-space-3));
		--_ml-button-font-size: var(--ml-button-xs-font-size, var(--ml-text-xs));
		--_ml-button-border-radius: var(--ml-button-xs-border-radius, var(--ml-radius-sm));
	}

	.ml-button--sm {
		--_ml-button-height: var(--ml-button-sm-height, 2.25rem);
		--_ml-button-padding: var(--ml-button-sm-padding, 0 var(--ml-space-3));
		--_ml-button-font-size: var(--ml-button-sm-font-size, var(--ml-text-sm));
		--_ml-button-border-radius: var(--ml-button-sm-border-radius, var(--ml-radius));
	}

	.ml-button--md {
		--_ml-button-height: var(--ml-button-md-height, 2.5rem);
		--_ml-button-padding: var(--ml-button-md-padding, 0 var(--ml-space-3-5));
		--_ml-button-font-size: var(--ml-button-md-font-size, var(--ml-text-sm));
	}

	.ml-button--lg {
		--_ml-button-height: var(--ml-button-lg-height, 2.75rem);
		--_ml-button-padding: var(--ml-button-lg-padding, 0 var(--ml-space-4));
		--_ml-button-font-size: var(--ml-button-lg-font-size, var(--ml-text-sm));
	}

	.ml-button--xl {
		--_ml-button-height: var(--ml-button-xl-height, 3rem);
		--_ml-button-padding: var(--ml-button-xl-padding, 0 var(--ml-space-5));
		--_ml-button-font-size: var(--ml-button-xl-font-size, var(--ml-text-base));
	}

	.ml-button--2xl {
		--_ml-button-height: var(--ml-button-2xl-height, 3.75rem);
		--_ml-button-padding: var(--ml-button-2xl-padding, 0 var(--ml-space-7));
		--_ml-button-font-size: var(--ml-button-2xl-font-size, var(--ml-text-lg));
		--_ml-button-gap: var(--ml-button-2xl-gap, var(--ml-space-3));
	}

	/* --- Variant: primary (default — already set on :host) --- */
	.ml-button--primary {
		--_ml-button-bg: var(--ml-button-primary-bg, var(--ml-color-primary));
		--_ml-button-border-color: var(--ml-button-primary-border-color, var(--ml-color-primary));
		--_ml-button-color: var(--ml-button-primary-color, var(--ml-color-text-inverse));
		--_ml-button-hover-bg: var(--ml-button-primary-hover-bg, var(--ml-color-primary-hover));
		--_ml-button-hover-border-color: var(--ml-button-primary-hover-border-color, var(--ml-color-primary-hover));
		--_ml-button-active-bg: var(--ml-button-primary-active-bg, var(--ml-color-primary-active));
		--_ml-button-active-border-color: var(--ml-button-primary-active-border-color, var(--ml-color-primary-active));
	}

	/* --- Variant: secondary --- */
	.ml-button--secondary {
		--_ml-button-bg: var(--ml-button-secondary-bg, var(--ml-color-surface));
		--_ml-button-border-color: var(--ml-button-secondary-border-color, var(--ml-color-border-strong));
		--_ml-button-color: var(--ml-button-secondary-color, var(--ml-color-text-secondary));
		--_ml-button-hover-bg: var(--ml-button-secondary-hover-bg, var(--ml-color-surface-raised));
		--_ml-button-hover-border-color: var(--ml-button-secondary-hover-border-color, var(--ml-color-border-strong));
		--_ml-button-hover-color: var(--ml-button-secondary-hover-color, var(--ml-color-text));
		--_ml-button-active-bg: var(--ml-button-secondary-active-bg, var(--ml-color-surface-sunken));
		--_ml-button-focus-shadow: var(--ml-button-secondary-focus-shadow, var(--ml-shadow-ring-gray));
	}

	/* --- Variant: outline --- */
	.ml-button--outline {
		--_ml-button-bg: var(--ml-button-outline-bg, transparent);
		--_ml-button-border-color: var(--ml-button-outline-border-color, var(--ml-color-border-strong));
		--_ml-button-color: var(--ml-button-outline-color, var(--ml-color-text-secondary));
		--_ml-button-shadow: var(--ml-button-outline-shadow, none);
		--_ml-button-hover-bg: var(--ml-button-outline-hover-bg, var(--ml-color-surface-raised));
		--_ml-button-hover-border-color: var(--ml-button-outline-hover-border-color, var(--ml-color-border-strong));
		--_ml-button-hover-color: var(--ml-button-outline-hover-color, var(--ml-color-text));
		--_ml-button-active-bg: var(--ml-button-outline-active-bg, var(--ml-color-surface-sunken));
	}

	/* --- Variant: ghost --- */
	.ml-button--ghost {
		--_ml-button-bg: var(--ml-button-ghost-bg, transparent);
		--_ml-button-border-color: var(--ml-button-ghost-border-color, transparent);
		--_ml-button-color: var(--ml-button-ghost-color, var(--ml-color-text-muted));
		--_ml-button-shadow: var(--ml-button-ghost-shadow, none);
		--_ml-button-hover-bg: var(--ml-button-ghost-hover-bg, var(--ml-color-surface-raised));
		--_ml-button-hover-border-color: var(--ml-button-ghost-hover-border-color, transparent);
		--_ml-button-hover-color: var(--ml-button-ghost-hover-color, var(--ml-color-text-secondary));
		--_ml-button-active-bg: var(--ml-button-ghost-active-bg, var(--ml-color-surface-sunken));
	}

	/* --- Variant: danger --- */
	.ml-button--danger {
		--_ml-button-bg: var(--ml-button-danger-bg, var(--ml-color-danger));
		--_ml-button-border-color: var(--ml-button-danger-border-color, var(--ml-color-danger));
		--_ml-button-color: var(--ml-button-danger-color, var(--ml-color-text-inverse));
		--_ml-button-hover-bg: var(--ml-button-danger-hover-bg, var(--ml-color-danger-hover));
		--_ml-button-hover-border-color: var(--ml-button-danger-hover-border-color, var(--ml-color-danger-hover));
		--_ml-button-active-bg: var(--ml-button-danger-active-bg, var(--ml-red-800));
		--_ml-button-active-border-color: var(--ml-button-danger-active-border-color, var(--ml-red-800));
		--_ml-button-focus-shadow: var(--ml-button-danger-focus-shadow, var(--ml-shadow-ring-error));
	}

	/* --- Variant: link --- */
	.ml-button--link {
		--_ml-button-bg: var(--ml-button-link-bg, transparent);
		--_ml-button-border-color: var(--ml-button-link-border-color, transparent);
		--_ml-button-color: var(--ml-button-link-color, var(--ml-color-text-link));
		--_ml-button-shadow: var(--ml-button-link-shadow, none);
		--_ml-button-font-weight: var(--ml-button-link-font-weight, var(--ml-font-medium));
		--_ml-button-height: var(--ml-button-link-height, auto);
		--_ml-button-padding: var(--ml-button-link-padding, 0);
		--_ml-button-hover-bg: var(--ml-button-link-hover-bg, transparent);
		--_ml-button-hover-border-color: var(--ml-button-link-hover-border-color, transparent);
		--_ml-button-hover-color: var(--ml-button-link-hover-color, var(--ml-color-text-link-hover));
	}

	.ml-button--link:hover:not(:disabled) {
		text-decoration: underline;
	}

	/* --- Disabled --- */
	.ml-button--disabled {
		opacity: var(--ml-button-disabled-opacity, 0.5);
		cursor: not-allowed;
		pointer-events: none;
		box-shadow: none;
	}

	.ml-button--loading .ml-button__content {
		visibility: hidden;
	}

	.ml-button--full-width {
		width: 100%;
	}

	.ml-button__spinner {
		position: absolute;
		inset: 0;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.ml-button__content {
		display: inline-flex;
		align-items: center;
		gap: var(--ml-button-gap, var(--_ml-button-gap, var(--ml-space-2)));
	}

	::slotted([slot='icon-start']),
	::slotted([slot='icon-end']) {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 1.25em;
		height: 1.25em;
	}

	::slotted(ml-icon) {
		--ml-icon-size: 1.125em;
	}

	/*
	 * Forced colors (Windows High Contrast): box-shadow rings and background
	 * highlights are not painted there, so focus falls back to a real outline.
	 */
	@media (forced-colors: active) {
		.ml-button:focus-visible {
			outline: 2px solid Highlight;
			outline-offset: 2px;
		}
	}
`;

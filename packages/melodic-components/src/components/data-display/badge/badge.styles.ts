import { css } from '@melodicdev/core';

export const badgeStyles = () => css`
	/*
	 * Tokens. Rules read each one with its default as the var() fallback,
	 * so a value set on the element or inherited from any ancestor wins.
	 *
	 * --ml-badge-background: var(--ml-badge-default-bg)
	 * --ml-badge-border-color: var(--ml-badge-default-border)
	 * --ml-badge-text: var(--ml-badge-default-text)
	 *
	 * Badge: typography
	 * --ml-badge-font: var(--ml-font-sans)
	 * --ml-badge-font-weight: var(--ml-font-medium)
	 * --ml-badge-font-size: var(--ml-text-xs)
	 *
	 * Badge: spacing / shape
	 * --ml-badge-gap: var(--ml-space-1-5)
	 * --ml-badge-padding: var(--ml-space-1) var(--ml-space-3)
	 * --ml-badge-radius: var(--ml-radius-md)
	 * --ml-badge-border-width: var(--ml-border)
	 *
	 * Badge: pill shape
	 * --ml-badge-pill-radius: var(--ml-radius-full)
	 *
	 * Badge: dot
	 * --ml-badge-dot-size: 0.375rem
	 * --ml-badge-dot-size-xs: 0.3125rem
	 * --ml-badge-dot-size-lg: 0.5rem
	 * --ml-badge-dot-radius: var(--ml-radius-full)
	 *
	 * Badge: secondary variant
	 * --ml-badge-secondary-color: var(--ml-color-text-secondary)
	 *
	 * Short names, for every variant (--ml-badge-background / --ml-badge-text win over them)
	 * --ml-badge-bg: unset
	 * --ml-badge-color: unset
	 *
	 * Badge: custom variant
	 * --ml-badge-custom-color: var(--ml-badge-color, #fff)
	 *
	 * Per variant, size or status (used when the generic token is not set)
	 * --ml-badge-xs-padding: 1px var(--ml-space-1-5)
	 * --ml-badge-xs-font-size: 0.6875rem
	 * --ml-badge-sm-padding: 2px var(--ml-space-2)
	 * --ml-badge-sm-font-size: var(--ml-text-xs)
	 * --ml-badge-md-padding: var(--ml-space-1) var(--ml-space-3)
	 * --ml-badge-md-font-size: var(--ml-text-xs)
	 * --ml-badge-lg-padding: var(--ml-space-1) var(--ml-space-4)
	 * --ml-badge-lg-font-size: var(--ml-text-sm)
	 * --ml-badge-secondary-bg: var(--ml-badge-default-bg)
	 * --ml-badge-secondary-border: var(--ml-badge-default-border)
	 */

	:host {
		display: inline-block;
	}

	.ml-badge {
		display: inline-flex;
		align-items: center;
		gap: var(--ml-badge-gap, var(--ml-space-1-5));
		padding: var(--ml-badge-padding, var(--_ml-badge-padding, var(--ml-space-1) var(--ml-space-3)));
		font-family: var(--ml-badge-font, var(--ml-font-sans));
		font-size: var(--ml-badge-font-size, var(--_ml-badge-font-size, var(--ml-text-xs)));
		font-weight: var(--ml-badge-font-weight, var(--ml-font-medium));
		line-height: 1;
		white-space: nowrap;
		color: var(--ml-badge-text, var(--_ml-badge-text, var(--ml-badge-default-text)));
		background-color: var(--ml-badge-background, var(--ml-badge-bg, var(--_ml-badge-background, var(--ml-badge-default-bg))));
		border-radius: var(--ml-badge-radius, var(--ml-radius-md));
		border: var(--ml-badge-border-width, var(--ml-border)) solid var(--ml-badge-border-color, var(--_ml-badge-border-color, var(--ml-badge-default-border)));
	}

	.ml-badge--pill {
		border-radius: var(--ml-badge-pill-radius, var(--ml-radius-full));
	}

	.ml-badge__dot {
		width: var(--ml-badge-dot-size, 0.375rem);
		height: var(--ml-badge-dot-size, 0.375rem);
		border-radius: var(--ml-badge-dot-radius, var(--ml-radius-full));
		background-color: currentColor;
	}

	.ml-badge--lg .ml-badge__dot {
		width: var(--ml-badge-dot-size-lg, 0.5rem);
		height: var(--ml-badge-dot-size-lg, 0.5rem);
	}

	.ml-badge--xs .ml-badge__dot {
		width: var(--ml-badge-dot-size-xs, 0.3125rem);
		height: var(--ml-badge-dot-size-xs, 0.3125rem);
	}

	/* ── Size variants: reassign base spacing/typography properties ── */
	.ml-badge--xs {
		--_ml-badge-padding: var(--ml-badge-xs-padding, 1px var(--ml-space-1-5));
		--_ml-badge-font-size: var(--ml-badge-xs-font-size, 0.6875rem);
	}

	.ml-badge--sm {
		--_ml-badge-padding: var(--ml-badge-sm-padding, 2px var(--ml-space-2));
		--_ml-badge-font-size: var(--ml-badge-sm-font-size, var(--ml-text-xs));
	}

	.ml-badge--md {
		--_ml-badge-padding: var(--ml-badge-md-padding, var(--ml-space-1) var(--ml-space-3));
		--_ml-badge-font-size: var(--ml-badge-md-font-size, var(--ml-text-xs));
	}

	.ml-badge--lg {
		--_ml-badge-padding: var(--ml-badge-lg-padding, var(--ml-space-1) var(--ml-space-4));
		--_ml-badge-font-size: var(--ml-badge-lg-font-size, var(--ml-text-sm));
	}

	/* ── Color variants: reassign base color properties ── */
	.ml-badge--default {
		--_ml-badge-background: var(--ml-badge-default-bg);
		--_ml-badge-border-color: var(--ml-badge-default-border);
		--_ml-badge-text: var(--ml-badge-color, var(--ml-badge-default-text));
	}

	.ml-badge--primary {
		--_ml-badge-background: var(--ml-badge-primary-bg);
		--_ml-badge-border-color: var(--ml-badge-primary-border);
		--_ml-badge-text: var(--ml-badge-color, var(--ml-badge-primary-text));
	}

	.ml-badge--secondary {
		--_ml-badge-background: var(--ml-badge-secondary-bg, var(--ml-badge-default-bg));
		--_ml-badge-border-color: var(--ml-badge-secondary-border, var(--ml-badge-default-border));
		--_ml-badge-text: var(--ml-badge-color, var(--ml-badge-secondary-color, var(--ml-color-text-secondary)));
	}

	.ml-badge--success {
		--_ml-badge-background: var(--ml-badge-success-bg);
		--_ml-badge-border-color: var(--ml-badge-success-border);
		--_ml-badge-text: var(--ml-badge-color, var(--ml-badge-success-text));
	}

	.ml-badge--warning {
		--_ml-badge-background: var(--ml-badge-warning-bg);
		--_ml-badge-border-color: var(--ml-badge-warning-border);
		--_ml-badge-text: var(--ml-badge-color, var(--ml-badge-warning-text));
	}

	.ml-badge--error {
		--_ml-badge-background: var(--ml-badge-error-bg);
		--_ml-badge-border-color: var(--ml-badge-error-border);
		--_ml-badge-text: var(--ml-badge-color, var(--ml-badge-error-text));
	}

	/* Custom variant keeps its documented consumer API: set --ml-badge-bg and
	   optionally --ml-badge-color on the host. */
	.ml-badge--custom {
		--_ml-badge-background: var(--ml-badge-bg, transparent);
		--_ml-badge-border-color: transparent;
		--_ml-badge-text: var(--ml-badge-custom-color, var(--ml-badge-color, #fff));
	}
`;

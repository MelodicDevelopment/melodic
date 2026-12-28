import { css } from '@melodicdev/core';
import { visuallyHiddenStyles } from '../../../utils/styles/visually-hidden.styles.js';

export const spinnerStyles = () => css`
	/*
	 * Tokens. Rules read each one with its default as the var() fallback,
	 * so a value set on the element or inherited from any ancestor wins.
	 *
	 * Size — default md (1.5rem)
	 * --ml-spinner-size: 1.5rem
	 *
	 * Color — the SVG strokes with currentColor
	 * --ml-spinner-color: inherit
	 *
	 * Track opacity
	 * --ml-spinner-track-opacity: 0.25
	 *
	 * Animation
	 * --ml-spinner-animation-duration: 0.75s
	 *
	 * Per variant, size or status (used when the generic token is not set)
	 * --ml-spinner-xs-size: 1rem
	 * --ml-spinner-sm-size: 1.25rem
	 * --ml-spinner-md-size: 1.5rem
	 * --ml-spinner-lg-size: 2rem
	 * --ml-spinner-xl-size: 2.5rem
	 */

	:host {
		display: inline-flex;
		align-items: center;
		justify-content: center;
	}

	.spinner {
		color: var(--ml-spinner-color, inherit);
		display: inline-flex;
		align-items: center;
		justify-content: center;
	}

	.spinner__svg {
		animation: spin var(--ml-spinner-animation-duration, 0.75s) linear infinite;
	}

	.spinner__track {
		opacity: var(--ml-spinner-track-opacity, 0.25);
	}

	.spinner__indicator {
		opacity: 1;
	}

	.spinner--xs {
		--_ml-spinner-size: var(--ml-spinner-xs-size, 1rem);
	}

	.spinner--sm {
		--_ml-spinner-size: var(--ml-spinner-sm-size, 1.25rem);
	}

	.spinner--md {
		--_ml-spinner-size: var(--ml-spinner-md-size, 1.5rem);
	}

	.spinner--lg {
		--_ml-spinner-size: var(--ml-spinner-lg-size, 2rem);
	}

	.spinner--xl {
		--_ml-spinner-size: var(--ml-spinner-xl-size, 2.5rem);
	}

	.spinner--xs .spinner__svg,
	.spinner--sm .spinner__svg,
	.spinner--md .spinner__svg,
	.spinner--lg .spinner__svg,
	.spinner--xl .spinner__svg {
		width: var(--ml-spinner-size, var(--_ml-spinner-size, 1.5rem));
		height: var(--ml-spinner-size, var(--_ml-spinner-size, 1.5rem));
	}

	@keyframes spin {
		from {
			transform: rotate(0deg);
		}
		to {
			transform: rotate(360deg);
		}
	}

	${visuallyHiddenStyles}
`;

import { css } from '@melodicdev/core';

export const checkboxStyles = () => css`
	/*
	 * Tokens. Rules read each one with its default as the var() fallback,
	 * so a value set on the element or inherited from any ancestor wins.
	 *
	 * Box
	 * --ml-checkbox-box-size: 1.25rem
	 * --ml-checkbox-box-bg: var(--ml-color-input-bg)
	 * --ml-checkbox-box-border-width: var(--ml-border)
	 * --ml-checkbox-box-border-color: var(--ml-color-border-strong)
	 * --ml-checkbox-box-border-radius: var(--ml-radius-xs)
	 * --ml-checkbox-box-color: var(--ml-color-text-inverse)
	 *
	 * Checked
	 * --ml-checkbox-checked-bg: var(--ml-color-primary)
	 * --ml-checkbox-checked-border-color: var(--ml-color-primary)
	 * --ml-checkbox-checked-hover-bg: var(--ml-color-primary-hover)
	 * --ml-checkbox-checked-hover-border-color: var(--ml-color-primary-hover)
	 *
	 * Hover
	 * --ml-checkbox-hover-border-color: var(--ml-color-primary)
	 *
	 * Focus
	 * --ml-checkbox-focus-border-color: var(--ml-color-primary)
	 * --ml-checkbox-focus-shadow: var(--ml-shadow-focus-ring)
	 *
	 * Label
	 * --ml-checkbox-label-font-size: var(--ml-text-sm)
	 * --ml-checkbox-label-font-weight: var(--ml-font-medium)
	 * --ml-checkbox-label-color: var(--ml-color-text-secondary)
	 * --ml-checkbox-label-line-height: 1.25rem
	 *
	 * Hint
	 * --ml-checkbox-hint-font-size: var(--ml-text-sm)
	 * --ml-checkbox-hint-color: var(--ml-color-text-muted)
	 *
	 * Error
	 * --ml-checkbox-error-border-color: var(--ml-color-danger)
	 * --ml-checkbox-error-color: var(--ml-color-danger)
	 * --ml-checkbox-error-margin-top: var(--ml-space-0-5)
	 * --ml-checkbox-error-line-height: var(--ml-leading-tight)
	 *
	 * Gap
	 * --ml-checkbox-gap: var(--ml-space-3)
	 *
	 * Disabled
	 * --ml-checkbox-disabled-opacity: 0.5
	 *
	 * Transition
	 * --ml-checkbox-transition-duration: var(--ml-duration-150)
	 * --ml-checkbox-transition-easing: var(--ml-ease-in-out)
	 *
	 * Per variant, size or status (used when the generic token is not set)
	 * --ml-checkbox-sm-box-size: 1rem
	 * --ml-checkbox-md-box-size: 1.25rem
	 * --ml-checkbox-lg-box-size: 1.5rem
	 * --ml-checkbox-lg-label-font-size: var(--ml-text-base)
	 * --ml-checkbox-lg-label-line-height: 1.5rem
	 */

	:host {
		display: block;
	}

	.ml-checkbox {
		display: inline-flex;
		align-items: flex-start;
		gap: var(--ml-checkbox-gap, var(--ml-space-3));
		cursor: pointer;
		user-select: none;
	}

	.ml-checkbox:hover:not(.ml-checkbox--disabled) .ml-checkbox__box {
		border-color: var(--ml-checkbox-hover-border-color, var(--ml-color-primary));
	}

	.ml-checkbox__input {
		position: absolute;
		opacity: 0;
		width: 0;
		height: 0;
	}

	.ml-checkbox__input:focus-visible + .ml-checkbox__box {
		border-color: var(--ml-checkbox-focus-border-color, var(--ml-color-primary));
		box-shadow: var(--ml-checkbox-focus-shadow, var(--ml-shadow-focus-ring));
	}

	.ml-checkbox__box {
		position: relative;
		flex-shrink: 0;
		display: block;
		width: var(--ml-checkbox-box-size, var(--_ml-checkbox-box-size, 1.25rem));
		height: var(--ml-checkbox-box-size, var(--_ml-checkbox-box-size, 1.25rem));
		background-color: var(--ml-checkbox-box-bg, var(--ml-color-input-bg));
		border: var(--ml-checkbox-box-border-width, var(--ml-border)) solid var(--ml-checkbox-box-border-color, var(--ml-color-border-strong));
		border-radius: var(--ml-checkbox-box-border-radius, var(--ml-radius-xs));
		color: var(--ml-checkbox-box-color, var(--ml-color-text-inverse));
		transition:
			background-color var(--ml-checkbox-transition-duration, var(--ml-duration-150)) var(--ml-checkbox-transition-easing, var(--ml-ease-in-out)),
			border-color var(--ml-checkbox-transition-duration, var(--ml-duration-150)) var(--ml-checkbox-transition-easing, var(--ml-ease-in-out)),
			box-shadow var(--ml-checkbox-transition-duration, var(--ml-duration-150)) var(--ml-checkbox-transition-easing, var(--ml-ease-in-out));
	}

	.ml-checkbox__check,
	.ml-checkbox__minus {
		position: absolute;
		top: 50%;
		left: 50%;
		transform: translate(-50%, -50%);
		width: 75%;
		height: 75%;
	}

	.ml-checkbox__label {
		font-size: var(--ml-checkbox-label-font-size, var(--_ml-checkbox-label-font-size, var(--ml-text-sm)));
		font-weight: var(--ml-checkbox-label-font-weight, var(--ml-font-medium));
		color: var(--ml-checkbox-label-color, var(--ml-color-text-secondary));
		line-height: var(--ml-checkbox-label-line-height, var(--_ml-checkbox-label-line-height, 1.25rem));
	}

	.ml-checkbox__hint {
		display: block;
		margin-top: var(--ml-space-0-5);
		margin-inline-start: calc(var(--ml-checkbox-box-size, var(--_ml-checkbox-box-size, 1.25rem)) + var(--ml-checkbox-gap, var(--ml-space-3)));
		font-size: var(--ml-checkbox-hint-font-size, var(--ml-text-sm));
		color: var(--ml-checkbox-hint-color, var(--ml-color-text-muted));
		line-height: var(--ml-leading-tight);
	}

	.ml-checkbox__error {
		display: block;
		margin-top: var(--ml-checkbox-error-margin-top, var(--ml-space-0-5));
		margin-inline-start: calc(var(--ml-checkbox-box-size, var(--_ml-checkbox-box-size, 1.25rem)) + var(--ml-checkbox-gap, var(--ml-space-3)));
		font-size: var(--ml-checkbox-hint-font-size, var(--ml-text-sm));
		color: var(--ml-checkbox-error-color, var(--ml-color-danger));
		line-height: var(--ml-checkbox-error-line-height, var(--ml-leading-tight));
	}

	.ml-checkbox--error .ml-checkbox__box {
		border-color: var(--ml-checkbox-error-border-color, var(--ml-color-danger));
	}

	.ml-checkbox--disabled {
		cursor: not-allowed;
		pointer-events: none;
	}

	.ml-checkbox--disabled .ml-checkbox__box,
	.ml-checkbox--disabled .ml-checkbox__label {
		opacity: var(--ml-checkbox-disabled-opacity, 0.5);
	}

	.ml-checkbox--checked .ml-checkbox__box,
	.ml-checkbox--indeterminate .ml-checkbox__box {
		background-color: var(--ml-checkbox-checked-bg, var(--ml-color-primary));
		border-color: var(--ml-checkbox-checked-border-color, var(--ml-color-primary));
	}

	.ml-checkbox--checked:hover:not(.ml-checkbox--disabled) .ml-checkbox__box,
	.ml-checkbox--indeterminate:hover:not(.ml-checkbox--disabled) .ml-checkbox__box {
		background-color: var(--ml-checkbox-checked-hover-bg, var(--ml-color-primary-hover));
		border-color: var(--ml-checkbox-checked-hover-border-color, var(--ml-color-primary-hover));
	}

	/* --- Size variants --- */
	.ml-checkbox--sm {
		--_ml-checkbox-box-size: var(--ml-checkbox-sm-box-size, 1rem);
	}

	.ml-checkbox--md {
		--_ml-checkbox-box-size: var(--ml-checkbox-md-box-size, 1.25rem);
	}

	.ml-checkbox--lg {
		--_ml-checkbox-box-size: var(--ml-checkbox-lg-box-size, 1.5rem);
		--_ml-checkbox-label-font-size: var(--ml-checkbox-lg-label-font-size, var(--ml-text-base));
		--_ml-checkbox-label-line-height: var(--ml-checkbox-lg-label-line-height, 1.5rem);
	}

	/*
	 * Forced colors (Windows High Contrast): box-shadow rings and background
	 * highlights are not painted there, so focus falls back to a real outline.
	 */
	@media (forced-colors: active) {
		.ml-checkbox__input:focus-visible + .ml-checkbox__box {
			outline: 2px solid Highlight;
			outline-offset: 2px;
		}
	}
`;

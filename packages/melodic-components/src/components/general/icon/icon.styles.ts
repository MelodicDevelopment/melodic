import { css } from '@melodicdev/core';

export const iconStyles = () => css`
	/*
	 * Tokens. Rules read each one with its default as the var() fallback,
	 * so a value set on the element or inherited from any ancestor wins.
	 *
	 * Size — default 24px (md)
	 * --ml-icon-size: 24px
	 *
	 * --ml-icon-color: currentColor
	 *
	 * Per variant, size or status (used when the generic token is not set)
	 * --ml-icon-xs-size: 12px
	 * --ml-icon-sm-size: 16px
	 * --ml-icon-md-size: 24px
	 * --ml-icon-lg-size: 32px
	 * --ml-icon-xl-size: 48px
	 */

	:host {
		display: inline-flex;
		align-items: center;
		justify-content: center;

		color: var(--ml-icon-color, currentColor);
	}

	:host([size='xs']) {
		--_ml-icon-size: var(--ml-icon-xs-size, 12px);
	}
	:host([size='sm']) {
		--_ml-icon-size: var(--ml-icon-sm-size, 16px);
	}
	:host([size='md']) {
		--_ml-icon-size: var(--ml-icon-md-size, 24px);
	}
	:host([size='lg']) {
		--_ml-icon-size: var(--ml-icon-lg-size, 32px);
	}
	:host([size='xl']) {
		--_ml-icon-size: var(--ml-icon-xl-size, 48px);
	}

	i {
		font-style: normal;
		font-size: var(--ml-icon-size, var(--_ml-icon-size, 24px));
		line-height: 1;
		speak: never;
		-webkit-font-smoothing: antialiased;
		-moz-osx-font-smoothing: grayscale;
	}

	i.ph { font-family: 'Phosphor' !important; }
	i.ph-bold { font-family: 'Phosphor-Bold' !important; }
	i.ph-fill { font-family: 'Phosphor-Fill' !important; }
	i.ph-light { font-family: 'Phosphor-Light' !important; }
	i.ph-thin { font-family: 'Phosphor-Thin' !important; }
`;

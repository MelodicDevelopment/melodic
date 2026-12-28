import { afterEach, describe, it, expect } from 'vitest';
import { applyGlobalStyles, MelodicComponent, refreshGlobalStyles } from '../../src/components';
import { css, html } from '../../src/template';

const addStyle = (css: string): HTMLStyleElement => {
	const style = document.createElement('style');
	style.setAttribute('melodic-styles', '');
	style.textContent = css;
	document.head.appendChild(style);
	return style;
};

const makeRoot = (): ShadowRoot => document.createElement('div').attachShadow({ mode: 'open' });
const rules = (root: ShadowRoot): string[] => root.adoptedStyleSheets.map((sheet) => (sheet.cssRules[0] as CSSStyleRule).selectorText);
const ownSheet = (css: string): CSSStyleSheet => {
	const sheet = new CSSStyleSheet();
	sheet.replaceSync(css);
	return sheet;
};

afterEach(async () => {
	document.head.querySelectorAll('style').forEach((style) => style.remove());
	await refreshGlobalStyles();
});

describe('refreshGlobalStyles()', () => {
	it('replaces the previous global sheets instead of adding to them', async () => {
		const first = addStyle('.a { color: red }');
		await refreshGlobalStyles();
		const root = makeRoot();
		applyGlobalStyles(root);
		expect(rules(root)).toEqual(['.a']);

		await refreshGlobalStyles();
		await refreshGlobalStyles();
		expect(rules(root)).toEqual(['.a']);

		addStyle('.b { color: blue }');
		await refreshGlobalStyles();
		expect(rules(root)).toEqual(['.a', '.b']);

		first.remove();
		await refreshGlobalStyles();
		expect(rules(root)).toEqual(['.b']);
	});

	it('keeps the position of the global sheets relative to the others', async () => {
		addStyle('.global { color: red }');
		await refreshGlobalStyles();

		const globalFirst = makeRoot();
		applyGlobalStyles(globalFirst);
		globalFirst.adoptedStyleSheets = [...globalFirst.adoptedStyleSheets, ownSheet('.own { color: blue }')];

		const globalLast = makeRoot();
		globalLast.adoptedStyleSheets = [ownSheet('.own { color: blue }')];
		applyGlobalStyles(globalLast);

		await refreshGlobalStyles();
		expect(rules(globalFirst)).toEqual(['.global', '.own']);
		expect(rules(globalLast)).toEqual(['.own', '.global']);
	});

	it('serves the current sheets to a root created while a refresh is running', async () => {
		addStyle('.a { color: red }');
		await refreshGlobalStyles();

		const refreshing = refreshGlobalStyles();
		const root = makeRoot();
		applyGlobalStyles(root);
		expect(rules(root)).toEqual(['.a']);

		await refreshing;
		expect(rules(root)).toEqual(['.a']);
	});

	it('puts global sheets after the component styles, whenever the component was created', async () => {
		@MelodicComponent({ selector: 'global-order', template: () => html`<p></p>`, styles: () => css`.own { color: blue }` })
		class GlobalOrder {}
		void GlobalOrder;

		const before = document.createElement('global-order');
		addStyle('.global { color: red }');
		await refreshGlobalStyles();
		const after = document.createElement('global-order');

		expect(rules(before.shadowRoot!)).toEqual(['.own', '.global']);
		expect(rules(after.shadowRoot!)).toEqual(['.own', '.global']);
	});
});

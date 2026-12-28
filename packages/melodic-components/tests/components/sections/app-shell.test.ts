import { describe, it, expect, afterEach, beforeEach } from 'vitest';
import '../../../src/components/sections/app-shell/app-shell.component';
import {
	flush,
	createComponent,
	removeComponent,
	shadowQuery,
	shadowHasClass
} from '../../helpers/component-test-utils';

describe('ml-app-shell', () => {
	let el: any;

	afterEach(() => {
		if (el) removeComponent(el);
	});

	it('renders shell structure with sidebar, header, and content', () => {
		el = createComponent('ml-app-shell');
		expect(shadowQuery(el, '.ml-app-shell')).toBeTruthy();
		expect(shadowQuery(el, '.ml-app-shell__sidebar')).toBeTruthy();
		expect(shadowQuery(el, '.ml-app-shell__header')).toBeTruthy();
		expect(shadowQuery(el, '.ml-app-shell__content')).toBeTruthy();
	});

	it('applies sidebar-right class via property', async () => {
		el = createComponent('ml-app-shell');
		el['sidebar-position'] = 'right';
		await flush();
		expect(shadowHasClass(el, '.ml-app-shell', 'ml-app-shell--sidebar-right')).toBe(true);
	});

	it('applies sidebar-collapsed class via property', async () => {
		el = createComponent('ml-app-shell');
		el['sidebar-collapsed'] = true;
		await flush();
		expect(shadowHasClass(el, '.ml-app-shell', 'ml-app-shell--sidebar-collapsed')).toBe(true);
	});

	it('applies header-fixed class via property', async () => {
		el = createComponent('ml-app-shell');
		el['header-fixed'] = true;
		await flush();
		expect(shadowHasClass(el, '.ml-app-shell', 'ml-app-shell--header-fixed')).toBe(true);
	});

	// REGRESSION: mobileOpen property must trigger re-render and toggle class
	it('toggles ml-app-shell--mobile-open class when mobileOpen changes', async () => {
		el = createComponent('ml-app-shell');
		expect(shadowHasClass(el, '.ml-app-shell', 'ml-app-shell--mobile-open')).toBe(false);

		el.mobileOpen = true;
		await flush();
		expect(shadowHasClass(el, '.ml-app-shell', 'ml-app-shell--mobile-open')).toBe(true);

		el.mobileOpen = false;
		await flush();
		expect(shadowHasClass(el, '.ml-app-shell', 'ml-app-shell--mobile-open')).toBe(false);
	});

	// REGRESSION: mobile property controls hamburger button rendering
	it('renders hamburger button when mobile is true', async () => {
		el = createComponent('ml-app-shell');
		el.mobile = true;
		await flush();
		const menuBtn = shadowQuery(el, '.ml-app-shell__menu-btn');
		expect(menuBtn).toBeTruthy();
	});

	it('does not render hamburger button when mobile is false', async () => {
		el = createComponent('ml-app-shell');
		el.mobile = false;
		await flush();
		const menuBtn = shadowQuery(el, '.ml-app-shell__menu-btn');
		expect(menuBtn).toBeFalsy();
	});

	// REGRESSION: mobile property controls backdrop rendering
	it('renders backdrop when mobile is true', async () => {
		el = createComponent('ml-app-shell');
		el.mobile = true;
		await flush();
		const backdrop = shadowQuery(el, '.ml-app-shell__backdrop');
		expect(backdrop).toBeTruthy();
	});

	it('toggles mobileOpen via hamburger button click', async () => {
		el = createComponent('ml-app-shell');
		el.mobile = true;
		await flush();

		expect(el.mobileOpen).toBe(false);

		// Click hamburger to open
		const menuBtn = shadowQuery<HTMLButtonElement>(el, '.ml-app-shell__menu-btn')!;
		menuBtn.click();
		await flush();
		expect(el.mobileOpen).toBe(true);
		expect(shadowHasClass(el, '.ml-app-shell', 'ml-app-shell--mobile-open')).toBe(true);
	});

	it('closes mobile sidebar via backdrop click', async () => {
		el = createComponent('ml-app-shell');
		el.mobile = true;
		el.mobileOpen = true;
		await flush();

		const backdrop = shadowQuery<HTMLElement>(el, '.ml-app-shell__backdrop')!;
		backdrop.click();
		await flush();
		expect(el.mobileOpen).toBe(false);
		expect(shadowHasClass(el, '.ml-app-shell', 'ml-app-shell--mobile-open')).toBe(false);
	});
});

describe('ml-app-shell mobile drawer', () => {
	let el: any;
	const listeners = new Set<(event: any) => void>();
	const originalMatchMedia = window.matchMedia;

	beforeEach(() => {
		listeners.clear();
		(window as any).matchMedia = () => ({
			matches: false,
			addEventListener: (_type: string, listener: (event: any) => void) => listeners.add(listener),
			removeEventListener: (_type: string, listener: (event: any) => void) => listeners.delete(listener)
		});
	});

	afterEach(() => {
		removeComponent(el);
		(window as any).matchMedia = originalMatchMedia;
	});

	it('is inert while closed on mobile only', async () => {
		el = createComponent('ml-app-shell');
		await flush();
		const sidebar = shadowQuery(el, '.ml-app-shell__sidebar')!;
		expect(sidebar.hasAttribute('inert')).toBe(true);
		expect(shadowHasClass(el, '.ml-app-shell', 'ml-app-shell--mobile')).toBe(true);

		el.mobileOpen = true;
		await flush();
		expect(sidebar.hasAttribute('inert')).toBe(false);

		el.mobileOpen = false;
		el.mobile = false;
		await flush();
		expect(sidebar.hasAttribute('inert')).toBe(false);
		expect(shadowHasClass(el, '.ml-app-shell', 'ml-app-shell--mobile')).toBe(false);
	});

	it('moves focus to the first slotted control when the drawer opens', async () => {
		el = document.createElement('ml-app-shell');
		el.innerHTML = '<nav slot="sidebar"><button id="first">Home</button></nav>';
		document.body.appendChild(el);
		await flush();

		shadowQuery<HTMLButtonElement>(el, '.ml-app-shell__menu-btn')!.click();
		await flush();
		await flush();
		expect(document.activeElement?.id).toBe('first');
	});

	it('listens for the breakpoint again after each re-attachment, and stops after each removal', async () => {
		el = createComponent('ml-app-shell');
		await flush();
		for (let cycle = 0; cycle < 2; cycle++) {
			el.remove();
			await flush();
			expect(listeners.size).toBe(0);
			document.body.appendChild(el);
			await flush();
			expect(listeners.size).toBe(1);
		}
	});
});

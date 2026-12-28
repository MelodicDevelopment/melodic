import { describe, it, expect, afterEach, beforeEach } from 'vitest';
import '../../../src/components/navigation/tabs/index';
import '../../../src/components/navigation/steps/index';

const settle = (): Promise<void> => new Promise((r) => setTimeout(r, 5));
const kinds = [
	{ tag: 'ml-tabs', item: 'ml-tab', slot: 'tab', panel: 'ml-tab-panel', config: 'tabs', value: 'value', inner: '.ml-tab' },
	{ tag: 'ml-steps', item: 'ml-step', slot: 'step', panel: 'ml-step-panel', config: 'steps', value: 'active', inner: '.ml-step' }
];
const entries = (...values: string[]): any[] => values.map((value) => ({ value, label: value.toUpperCase(), href: `/admin/${value}` }));

describe.each(kinds)('$tag', (k) => {
	let el: any;
	let originalUrl: string;
	const slotted = (values: string[], attrs = ''): string =>
		`<${k.tag} ${attrs}>${values.map((v) => `<${k.item} slot="${k.slot}" value="${v}" label="${v}" href="/admin/${v}"></${k.item}>`).join('')}</${k.tag}>`;
	const mountHtml = async (markup: string): Promise<void> => {
		const holder = document.createElement('div');
		holder.innerHTML = markup;
		el = holder.firstElementChild;
		document.body.appendChild(el);
		await settle();
	};
	const configStops = (): (string | null)[] =>
		Array.from<Element>(el.shadowRoot.querySelectorAll('[role="tab"]')).filter((t) => t.getAttribute('tabindex') === '0').map((t) => t.getAttribute('data-value'));
	const slottedStops = (): (string | null)[] =>
		Array.from<Element>(el.querySelectorAll(k.item)).filter((t) => t.shadowRoot!.querySelector(k.inner)!.getAttribute('tabindex') === '0').map((t) => t.getAttribute('value'));
	const key = (target: EventTarget, name: string, init = {}): KeyboardEvent => {
		const event = new KeyboardEvent('keydown', { key: name, bubbles: true, composed: true, cancelable: true, ...init });
		target.dispatchEvent(event);
		return event;
	};

	beforeEach(() => {
		originalUrl = window.location.href;
	});
	afterEach(() => {
		el?.remove();
		window.history.replaceState(null, '', originalUrl);
	});

	it('routed: matches the route for entries that arrive after connect', async () => {
		window.history.pushState(null, '', '/admin/b');
		await mountHtml(slotted(['a', 'b'], 'routed'));
		expect(el[k.value]).toBe('b');
		el.remove();

		await mountHtml(`<${k.tag} routed></${k.tag}>`);
		el[k.config] = entries('a', 'b');
		await settle();
		expect(el[k.value]).toBe('b');
	});

	it('routed: an equal array from a parent render does not undo a selection', async () => {
		window.history.pushState(null, '', '/admin/b');
		await mountHtml(`<${k.tag} routed></${k.tag}>`);
		el[k.config] = entries('a', 'b');
		await settle();
		el[k.value] = 'a';
		el[k.config] = entries('a', 'b');
		await settle();
		expect(el[k.value]).toBe('a');
	});

	it('keeps one entry in the tab order when none is active', async () => {
		await mountHtml(`<${k.tag}></${k.tag}>`);
		el[k.config] = [{ value: 'x', label: 'X', disabled: true }, ...entries('a', 'b')];
		await settle();
		expect(configStops()).toEqual(['a']);
		expect(el[k.value]).toBe('');
		el[k.value] = 'b';
		await settle();
		expect(configStops()).toEqual(['b']);
		el[k.config] = entries('a');
		await settle();
		expect(configStops()).toEqual(['a']);
	});

	it('slotted: the tab order moves on when the active one is removed', async () => {
		await mountHtml(slotted(['a', 'b'], `${k.value}="b"`));
		expect(slottedStops()).toEqual(['b']);
		el.querySelector(`${k.item}[value="b"]`).remove();
		await settle();
		expect(slottedStops()).toEqual(['a']);
		expect(el[k.value]).toBe('b');
	});

	it('leaves browser shortcuts alone', async () => {
		await mountHtml(`<${k.tag} ${k.value}="a"></${k.tag}>`);
		el[k.config] = entries('a', 'b');
		await settle();
		const target = el.shadowRoot.querySelector('[data-value="a"]');
		expect(key(target, 'ArrowRight', { altKey: true }).defaultPrevented).toBe(false);
		expect(el[k.value]).toBe('a');
		expect(key(target, 'ArrowRight').defaultPrevented).toBe(true);
		expect(el[k.value]).toBe('b');
	});

	it('responds to clicks after being detached and attached again, and after a plain move', async () => {
		await mountHtml(slotted(['a', 'b'], `${k.value}="a"`));
		el.remove();
		await settle();
		document.body.appendChild(el);
		await settle();
		el.querySelector(`${k.item}[value="b"]`).shadowRoot.querySelector(k.inner).click();
		expect(el[k.value]).toBe('b');

		const box = document.body.appendChild(document.createElement('section'));
		box.appendChild(el);
		let changes = 0;
		el.addEventListener('ml:change', () => changes++);
		el.querySelector(`${k.item}[value="a"]`).shadowRoot.querySelector(k.inner).click();
		expect([el[k.value], changes]).toEqual(['a', 1]);
		box.remove();
	});

	it('leaves the panels of a nested set alone', async () => {
		const panel = (v: string, body = ''): string => `<${k.panel} value="${v}">${body}</${k.panel}>`;
		const inner = `<${k.tag} class="inner" ${k.value}="x">${panel('x')}${panel('y')}</${k.tag}>`;
		await mountHtml(`<${k.tag} ${k.value}="a">${panel('a', inner)}${panel('b')}</${k.tag}>`);
		el[k.value] = 'b';
		await settle();
		el[k.value] = 'a';
		await settle();
		expect(el.querySelector(`.inner > ${k.panel}[value="x"]`).hidden).toBe(false);
	});
});

describe('ml-steps compact', () => {
	it('names each dot', async () => {
		const el: any = document.createElement('ml-steps');
		el.compact = true;
		el.steps = entries('a', 'b');
		document.body.appendChild(el);
		await settle();
		expect(Array.from<Element>(el.shadowRoot.querySelectorAll('[role="tab"]')).map((t) => t.getAttribute('aria-label'))).toEqual(['A', 'B']);
		el.remove();

		const step: any = document.createElement('ml-step');
		step.label = 'One';
		step.compact = true;
		document.body.appendChild(step);
		await settle();
		expect(step.shadowRoot.querySelector('.ml-step').getAttribute('aria-label')).toBe('One');
		step.remove();
	});
});

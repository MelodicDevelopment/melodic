import { describe, it, expect } from 'vitest';
import { html, registerAttributeDirective, render, repeat, unregisterAttributeDirective, when } from '../../src/template';

const markup = (element: Element): string => element.innerHTML.replace(/<!--.*?-->/g, '');
const throwing = () => html`${when(true, () => {
	throw new Error('boom');
})}`;

describe('a binding that threw and then returns to its previous value', () => {
	const view = (value: unknown) => html`<p>${value}</p>`;

	it('renders the text again', () => {
		const host = document.createElement('div');
		render(view('A'), host);
		expect(() => render(view(throwing()), host)).toThrow('boom');
		render(view('A'), host);
		expect(markup(host)).toBe('<p>A</p>');
	});

	it('renders the same DOM node again', () => {
		const host = document.createElement('div');
		const node = document.createElement('b');
		render(view(node), host);
		expect(() => render(view(throwing()), host)).toThrow('boom');
		render(view(node), host);
		expect(host.querySelector('p')!.contains(node)).toBe(true);
	});

	it('renders the same array again', () => {
		const host = document.createElement('div');
		const items = ['a', 'b'];
		render(view(items), host);
		expect(() => render(view(throwing()), host)).toThrow('boom');
		render(view(items), host);
		expect(markup(host)).toBe('<p>ab</p>');
	});

	it('re-attaches an attribute directive', () => {
		const calls: string[] = [];
		registerAttributeDirective('recoveryTest', (_element, value) => {
			if (value === 'bad') {
				throw new Error('boom');
			}
			calls.push(`on:${String(value)}`);
			return () => calls.push(`off:${String(value)}`);
		});
		const host = document.createElement('div');
		const directive = (value: string) => html`<i :recoveryTest=${value}></i>`;

		render(directive('ok'), host);
		expect(() => render(directive('bad'), host)).toThrow('boom');
		render(directive('ok'), host);
		unregisterAttributeDirective('recoveryTest');

		expect(calls).toEqual(['on:ok', 'off:ok', 'on:ok']);
	});

	it('leaves nothing behind when an array that replaced a directive threw part-way', () => {
		const host = document.createElement('div');
		const branch = () => when(true, () => html`<i>on</i>`);
		render(view(branch()), host);
		expect(() => render(view([html`<b>partial</b>`, throwing()]), host)).toThrow('boom');
		render(view(branch()), host);
		expect(markup(host)).toBe('<p><i>on</i></p>');
	});

	it('keeps updating a when() whose branch threw during an update', () => {
		const host = document.createElement('div');
		const conditional = (fail: boolean, text: string) => html`${when(true, () => {
			if (fail) {
				throw new Error('boom');
			}
			return html`<i>${text}</i>`;
		})}`;
		render(conditional(false, 'one'), host);
		expect(() => render(conditional(true, ''), host)).toThrow('boom');
		render(conditional(false, 'two'), host);
		expect(markup(host)).toBe('<i>two</i>');
	});
});

describe('repeat() row that throws while switching template', () => {
	const setup = () => {
		const host = document.createElement('div');
		const draw = (mode: 'old' | 'new', text: string, fail = false) =>
			render(
				html`${repeat(
					[1],
					(key) => key,
					() =>
						mode === 'old'
							? html`<i>${text}</i>`
							: html`<b>${text}${when(true, () => {
									if (fail) {
										throw new Error('boom');
									}
									return html`!`;
								})}</b>`
				)}`,
				host
			);
		return { host, draw };
	};

	it('shows the new template once it renders, and keeps updating', () => {
		const { host, draw } = setup();
		draw('old', '1');
		expect(() => draw('new', '2', true)).toThrow('boom');
		draw('new', '3');
		expect(markup(host)).toBe('<b>3!</b>');
		draw('new', '4');
		expect(markup(host)).toBe('<b>4!</b>');
	});

	it('goes back to the old template', () => {
		const { host, draw } = setup();
		draw('old', '1');
		expect(() => draw('new', '2', true)).toThrow('boom');
		draw('old', '3');
		expect(markup(host)).toBe('<i>3</i>');
	});
});

describe('repeat() with duplicate keys', () => {
	it('renders entries in list order', () => {
		const host = document.createElement('div');
		const draw = (items: string[]) => render(html`${repeat(items, (item) => item[0], (item) => html`${item} `)}`, host);
		draw(['a1', 'b', 'a2']);
		draw(['a1', 'a2', 'b']);
		expect(host.textContent!.trim()).toBe('a1 a2 b');
	});
});

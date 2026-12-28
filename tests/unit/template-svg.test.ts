import { describe, it, expect } from 'vitest';
import * as root from '../../src';
import { html, render, repeat, svg, TemplateResult, when } from '../../src/template';

const SVG = 'http://www.w3.org/2000/svg';
const namespaces = (host: Element, selector: string): Array<string | null> => [...host.querySelectorAll(selector)].map((node) => node.namespaceURI);

describe('svg tag', () => {
	it('is exported and returns a TemplateResult', () => {
		expect(root.svg).toBe(svg);
		expect(svg`<circle></circle>`).toBeInstanceOf(TemplateResult);
	});

	it('creates nested fragments in the SVG namespace and updates them in place', () => {
		const host = document.createElement('div');
		const draw = (r: number, label: string) => render(html`<svg viewBox="0 0 9 9">${svg`<circle r="${r}"></circle><text>${label}</text>`}</svg>`, host);

		draw(1, 'one');
		const circle = host.querySelector('circle')!;
		expect(circle.namespaceURI).toBe(SVG);
		expect(circle.parentNode).toBe(host.querySelector('svg'));
		expect(host.querySelectorAll('svg')).toHaveLength(1);

		draw(2, 'two');
		expect(host.querySelector('circle')).toBe(circle);
		expect(circle.getAttribute('r')).toBe('2');
		expect(host.querySelector('text')!.textContent).toBe('two');
	});

	it('works in repeat(), when(), arrays and nested svg templates', () => {
		const host = document.createElement('div');
		const draw = (ids: number[], on: boolean) =>
			render(
				html`<svg>
					${repeat(ids, (id) => id, (id) => svg`<g id="g${id}">${svg`<path d="M${id} 0"></path>`}</g>`)}
					${when(on, () => svg`<rect></rect>`, () => svg`<line></line>`)}
					${ids.map((id) => svg`<use href="#g${id}"></use>`)}
				</svg>`,
				host
			);

		draw([1, 2], true);
		const second = host.querySelector('#g2');
		draw([2, 1, 3], false);
		expect(host.querySelector('#g2')).toBe(second);
		expect([...host.querySelectorAll('g')].map((node) => node.id)).toEqual(['g2', 'g1', 'g3']);
		expect(host.querySelector('rect')).toBeNull();
		expect(new Set(namespaces(host, 'g, path, line, use'))).toEqual(new Set([SVG]));
		expect(host.querySelectorAll('g, path, line, use')).toHaveLength(10);
	});

	it('supports event and property bindings', () => {
		const host = document.createElement('div');
		let clicks = 0;
		render(html`<svg>${svg`<circle @click=${() => clicks++} .marker=${7}></circle>`}</svg>`, host);
		const circle = host.querySelector('circle')!;
		circle.dispatchEvent(new Event('click'));
		expect(clicks).toBe(1);
		expect((circle as unknown as { marker: number }).marker).toBe(7);
		expect(circle.attributes).toHaveLength(0);
	});

	it('never shares a cached template with html of the same text', () => {
		const host = document.createElement('div');
		const strings = Object.assign(['<a></a>'], { raw: ['<a></a>'] }) as unknown as TemplateStringsArray;

		render(html(strings), host);
		expect(namespaces(host, 'a')).toEqual(['http://www.w3.org/1999/xhtml']);
		render(svg(strings), host);
		expect(namespaces(host, 'a')).toEqual([SVG]);
		render(html(strings), host);
		expect(namespaces(host, 'a')).toEqual(['http://www.w3.org/1999/xhtml']);
		expect(html(strings).templateKey).not.toBe(svg(strings).templateKey);
	});
});

import { describe, it, expect, afterEach, vi } from 'vitest';
import { Injector } from '@melodicdev/core';
import '../../../src/components/navigation/sidebar/index';
import '../../../src/components/navigation/pagination/index';
import '../../../src/components/data-display/tag/index';

const settle = (): Promise<void> => new Promise((r) => setTimeout(r, 5));
let el: any;
const mount = async (markup: string, properties = {}): Promise<void> => {
	const holder = document.createElement('div');
	holder.innerHTML = markup;
	el = holder.firstElementChild;
	document.body.appendChild(el);
	Object.assign(el, properties);
	await settle();
};
const link = (item: Element): HTMLElement => item.shadowRoot!.querySelector<HTMLElement>('.ml-sidebar-item__link')!;
afterEach(() => {
	el.remove();
	vi.restoreAllMocks();
});

describe('ml-sidebar links', () => {
	it('a disabled link neither navigates nor has an href', async () => {
		const navigate = vi.fn(() => Promise.resolve({ success: true }));
		vi.spyOn(Injector, 'has').mockReturnValue(true);
		vi.spyOn(Injector, 'get').mockReturnValue({ navigate } as never);

		await mount('<ml-sidebar><ml-sidebar-item value="s" label="S" href="/secret" disabled></ml-sidebar-item></ml-sidebar>');
		const slotted = link(el.firstElementChild);
		slotted.click();
		expect([slotted.hasAttribute('href'), slotted.getAttribute('aria-disabled')]).toEqual([false, 'true']);
		el.remove();

		await mount('<ml-sidebar></ml-sidebar>', { navigation: [{ items: [{ value: 's', label: 'S', href: '/secret', disabled: true }] }] });
		const config = el.shadowRoot.querySelector('.ml-sidebar__item-link');
		config.click();
		expect(config.hasAttribute('href')).toBe(false);
		expect(navigate).not.toHaveBeenCalled();
	});

	it('an item with sub-items is a toggle on first render, with chevron and state', async () => {
		await mount('<ml-sidebar><ml-sidebar-item value="p" label="P" href="/p"><ml-sidebar-item value="c" label="C"></ml-sidebar-item></ml-sidebar-item></ml-sidebar>');
		const item = el.firstElementChild;
		expect(link(item).tagName).toBe('BUTTON');
		expect(item.shadowRoot.querySelector('.ml-sidebar-item__chevron')).not.toBeNull();
		expect(link(item).getAttribute('aria-expanded')).toBe('false');
		link(item).click();
		await settle();
		expect(link(item).getAttribute('aria-expanded')).toBe('true');
	});

	it('marks the current page and names collapsed links', async () => {
		await mount('<ml-sidebar active="h" variant="slim"><ml-sidebar-item value="h" label="Home" href="/h" icon="house"></ml-sidebar-item></ml-sidebar>');
		await settle();
		const home = link(el.firstElementChild);
		expect([home.getAttribute('aria-current'), home.getAttribute('aria-label')]).toEqual(['page', 'Home']);
		el.remove();

		await mount('<ml-sidebar active="h" variant="slim"></ml-sidebar>', { navigation: [{ items: [{ value: 'h', label: 'Home', href: '/h' }] }] });
		const config = el.shadowRoot.querySelector('.ml-sidebar__item-link');
		expect([config.getAttribute('aria-current'), config.getAttribute('aria-label')]).toEqual(['page', 'Home']);
	});

	it('activates an item added later inside a group', async () => {
		await mount('<ml-sidebar active="late"><ml-sidebar-group></ml-sidebar-group></ml-sidebar>');
		const item = document.createElement('ml-sidebar-item');
		item.setAttribute('value', 'late');
		el.firstElementChild.appendChild(item);
		await settle();
		expect(item.hasAttribute('active')).toBe(true);
	});

	it('follows a variant change to and from slim', async () => {
		vi.useFakeTimers();
		try {
			await Promise.all([mount('<ml-sidebar variant="slim"></ml-sidebar>'), vi.advanceTimersByTimeAsync(20)]);
			expect(el.collapsed).toBe(true);
			el.variant = 'default';
			expect(el.collapsed).toBe(false);
			el.variant = 'slim';
			expect(el.collapsed).toBe(true);
			el.dispatchEvent(new MouseEvent('mouseenter'));
			await vi.advanceTimersByTimeAsync(200);
			expect(el.collapsed).toBe(false);
		} finally {
			vi.useRealTimers();
		}
	});

	it('still reports clicks after being detached and attached again', async () => {
		await mount('<ml-sidebar><ml-sidebar-item value="h" label="Home"></ml-sidebar-item></ml-sidebar>');
		el.remove();
		await settle();
		document.body.appendChild(el);
		await settle();
		link(el.firstElementChild).click();
		expect(el.active).toBe('h');
	});
});

describe('ml-sidebar keyboard', () => {
	it('leaves keys typed in slotted controls, and shortcuts, alone', async () => {
		await mount('<ml-sidebar><input slot="search"><ml-sidebar-item value="a" label="A"></ml-sidebar-item><ml-sidebar-item value="b" label="B"></ml-sidebar-item></ml-sidebar>');
		// happy-dom does not route slotted events through the shadow tree; the
		// handler is called with the target a browser would report.
		const call = (target: Element, init: KeyboardEventInit): boolean => {
			const event = new KeyboardEvent('keydown', { cancelable: true, ...init });
			Object.defineProperty(event, 'target', { value: target });
			el.handleKeyDown(event);
			return event.defaultPrevented;
		};
		expect(call(el.querySelector('input'), { key: 'Home' })).toBe(false);
		const first = el.querySelector('ml-sidebar-item');
		expect(call(first, { key: 'ArrowDown', altKey: true })).toBe(false);
		expect(call(first, { key: 'ArrowDown' })).toBe(true);
	});
});

describe('ml-pagination out of range', () => {
	it('steps from the page on display', async () => {
		await mount('<ml-pagination page="9" total-pages="5"></ml-pagination>');
		const pages: number[] = [];
		el.addEventListener('ml:page-change', (e: CustomEvent) => pages.push(e.detail.page));
		el.shadowRoot.querySelector('[aria-label="Previous page"]').click();
		expect(pages).toEqual([4]);
	});
});

describe('ml-tag checkbox', () => {
	it('is named by the tag content', async () => {
		await mount('<ml-tag checkable>Design</ml-tag>');
		const id = el.shadowRoot.querySelector('[role="checkbox"]').getAttribute('aria-labelledby');
		expect(id).toBeTruthy();
		expect(el.shadowRoot.getElementById(id).querySelector('slot')).not.toBeNull();
	});
});

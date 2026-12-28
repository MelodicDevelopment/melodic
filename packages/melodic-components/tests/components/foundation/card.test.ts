import { describe, it, expect, afterEach } from 'vitest';
import '../../../src/components/foundation/card/card.component';
import { flush, createComponent, removeComponent, shadowQuery } from '../../helpers/component-test-utils';

async function settle(): Promise<void> {
	await flush();
	await new Promise((r) => setTimeout(r, 0));
	await flush();
}

describe('ml-card slot reactivity', () => {
	let el: any;

	afterEach(() => {
		if (el) removeComponent(el);
	});

	it('hides header/footer wrappers when the slots are empty', async () => {
		el = createComponent('ml-card');
		await settle();

		expect(el.hasHeader).toBe(false);
		expect(el.hasFooter).toBe(false);
		expect(shadowQuery<HTMLElement>(el, '.ml-card__header')!.classList.contains('ml-card__header--hidden')).toBe(true);
		expect(shadowQuery<HTMLElement>(el, '.ml-card__footer')!.classList.contains('ml-card__footer--hidden')).toBe(true);
	});

	it('shows header content that exists at creation', async () => {
		el = document.createElement('ml-card');
		el.innerHTML = '<h3 slot="header">Title</h3><p>Body</p>';
		document.body.appendChild(el);
		await settle();

		expect(el.hasHeader).toBe(true);
		expect(shadowQuery<HTMLElement>(el, '.ml-card__header')!.classList.contains('ml-card__header--hidden')).toBe(false);
	});

	it('projects header/footer content inserted AFTER mount', async () => {
		el = createComponent('ml-card');
		await settle();
		expect(el.hasFooter).toBe(false);

		const footer = document.createElement('div');
		footer.slot = 'footer';
		footer.textContent = 'Late footer';
		el.appendChild(footer);
		await settle();

		expect(el.hasFooter).toBe(true);
		const wrapper = shadowQuery<HTMLElement>(el, '.ml-card__footer')!;
		expect(wrapper.classList.contains('ml-card__footer--hidden')).toBe(false);
		const slot = wrapper.querySelector('slot') as HTMLSlotElement;
		expect(slot.assignedNodes()).toContain(footer);
	});

	it('hides the wrapper again when slotted content is removed', async () => {
		el = document.createElement('ml-card');
		const header = document.createElement('h3');
		header.slot = 'header';
		header.textContent = 'Title';
		el.appendChild(header);
		document.body.appendChild(el);
		await settle();
		expect(el.hasHeader).toBe(true);

		header.remove();
		await settle();
		expect(el.hasHeader).toBe(false);
		expect(shadowQuery<HTMLElement>(el, '.ml-card__header')!.classList.contains('ml-card__header--hidden')).toBe(true);
	});
});

describe('ml-card clickable keyboard access', () => {
	let el: any;

	afterEach(() => removeComponent(el));

	const press = (target: Element, key: string, init: KeyboardEventInit = {}): KeyboardEvent => {
		const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
		target.dispatchEvent(event);
		return event;
	};

	it('is a button in the tab order only when clickable', async () => {
		el = createComponent('ml-card');
		await settle();
		const card = shadowQuery(el, '.ml-card')!;
		expect(card.hasAttribute('role')).toBe(false);
		expect(card.hasAttribute('tabindex')).toBe(false);

		el.clickable = true;
		await settle();
		expect(card.getAttribute('role')).toBe('button');
		expect(card.getAttribute('tabindex')).toBe('0');
	});

	it('emits ml:click for Enter and Space, but not for keys in a control inside it', async () => {
		el = createComponent('ml-card', { attributes: { clickable: '' } });
		await settle();
		const card = shadowQuery(el, '.ml-card')!;
		let clicks = 0;
		el.addEventListener('ml:click', () => clicks++);

		press(card, 'Enter');
		expect(press(card, ' ').defaultPrevented).toBe(true);
		expect(clicks).toBe(2);

		press(card, 'Enter', { repeat: true });
		press(card, 'a');
		press(shadowQuery(el, '.ml-card__body')!, 'Enter');
		expect(clicks).toBe(2);
	});
});

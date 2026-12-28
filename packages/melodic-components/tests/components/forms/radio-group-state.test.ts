import { describe, it, expect, afterEach } from 'vitest';
import { html, render } from '@melodicdev/core';
import { createFormControl } from '@melodicdev/core/forms';
import '../../../src/components/forms/radio/index';
import '../../../src/components/forms/radio-card-group/index';
import '../../../src/components/forms/input/index';

const settle = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

describe('radio group state', () => {
	let root: HTMLElement;

	afterEach(() => root.remove());

	async function mount(template: ReturnType<typeof html>): Promise<any> {
		root = document.body.appendChild(document.createElement('div'));
		render(template, root);
		await settle();
		return root.firstElementChild;
	}

	const radioInput = (radio: Element): HTMLInputElement => radio.shadowRoot!.querySelector('input')!;

	it('keeps an individually disabled radio disabled', async () => {
		const group = await mount(html`<ml-radio-group><ml-radio value="a"></ml-radio><ml-radio value="b" disabled></ml-radio></ml-radio-group>`);
		expect(radioInput(group.children[0]).disabled).toBe(false);
		expect(radioInput(group.children[1]).disabled).toBe(true);

		group.disabled = true;
		await settle();
		expect(radioInput(group.children[0]).disabled).toBe(true);

		group.disabled = false;
		await settle();
		expect(radioInput(group.children[0]).disabled).toBe(false);
		expect(radioInput(group.children[1]).disabled).toBe(true);
	});

	it('ml-radio-group clears when its control is reset', async () => {
		const control = createFormControl<string>('');
		const group = await mount(html`<ml-radio-group :formControl=${control}><ml-radio value="a"></ml-radio><ml-radio value="b"></ml-radio></ml-radio-group>`);
		control.setValue('b');
		await settle();
		expect(group.children[1].checked).toBe(true);

		control.reset();
		await settle();
		expect(group.value).toBe('');
		expect(group.children[1].checked).toBe(false);
	});

	it('ml-radio-card-group clears when its control is reset', async () => {
		const control = createFormControl<string>('');
		const group = await mount(
			html`<ml-radio-card-group :formControl=${control}><ml-radio-card value="a"></ml-radio-card><ml-radio-card value="b"></ml-radio-card></ml-radio-card-group>`
		);
		control.setValue('b');
		await settle();
		control.reset();
		await settle();
		expect(group.value).toBe('');
		expect(group.children[1].selected).toBe(false);
	});

	it('still adopts an initially checked radio, including one slotted later', async () => {
		const group = await mount(html`<ml-radio-group><ml-radio value="a" checked></ml-radio></ml-radio-group>`);
		expect(group.value).toBe('a');

		const later = await mount(html`<ml-radio-group><ml-radio value="a"></ml-radio></ml-radio-group>`);
		const radio = document.createElement('ml-radio');
		radio.setAttribute('value', 'z');
		radio.setAttribute('checked', '');
		later.appendChild(radio);
		later.component.handleSlotChange();
		expect(later.value).toBe('z');
	});

	it('leaves the events and arrow keys of other controls in the group alone', async () => {
		const group = await mount(html`<ml-radio-group value="other"><ml-radio value="a"></ml-radio><ml-radio value="other"></ml-radio><ml-input></ml-input></ml-radio-group>`);
		const input = group.querySelector('ml-input').shadowRoot.querySelector('input') as HTMLInputElement;

		input.value = 'hello';
		input.dispatchEvent(new Event('change', { bubbles: true }));
		expect(group.value).toBe('other');

		const arrow = new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true, composed: true, cancelable: true });
		input.dispatchEvent(arrow);
		expect(arrow.defaultPrevented).toBe(false);
		expect(group.value).toBe('other');
	});

	it('reads cards bound with .value and leaves none selected without a value', async () => {
		const group = await mount(html`<ml-radio-card-group><ml-radio-card .value=${'a'}></ml-radio-card><ml-radio-card .value=${'b'}></ml-radio-card></ml-radio-card-group>`);
		const selected = (): boolean[] => [...group.children].map((card: any) => card.selected);
		expect(selected()).toEqual([false, false]);

		group.value = 'b';
		await settle();
		expect(selected()).toEqual([false, true]);
	});

	it('moves focus with the arrow keys in a card group', async () => {
		const group = await mount(html`<ml-radio-card-group value="a"><ml-radio-card value="a"></ml-radio-card><ml-radio-card value="b"></ml-radio-card></ml-radio-card-group>`);
		const radio = (index: number): HTMLElement => group.children[index].shadowRoot.querySelector('[role="radio"]');
		radio(0).focus();
		radio(0).dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, composed: true, cancelable: true }));
		await settle();

		expect(group.value).toBe('b');
		expect(group.children[1].shadowRoot.activeElement).toBe(radio(1));
	});
});

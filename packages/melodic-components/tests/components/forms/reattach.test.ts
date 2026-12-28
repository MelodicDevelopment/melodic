import { describe, it, expect, afterEach, beforeAll } from 'vitest';
import '../../../src/components/forms/select/index';
import '../../../src/components/forms/autocomplete/index';
import '../../../src/components/forms/button-group/index';
import '../../../src/components/forms/radio-card-group/index';
import '../../../src/components/forms/date-time-picker/index';
import { installPopoverPolyfill } from '../../helpers/popover-polyfill';

const settle = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));
const options = [
	{ value: 'a', label: 'Alpha' },
	{ value: 'b', label: 'Beta' }
];

/** Removing for good (teardown runs) and a move within one task (it does not). */
describe.each([
	['after a teardown', true],
	['after a move', false]
])('form components re-attached %s', (_name, teardown) => {
	let root: HTMLElement;
	let el: any;

	beforeAll(() => installPopoverPolyfill());

	afterEach(() => root.remove());

	async function mount(markup: string, properties: Record<string, unknown> = {}): Promise<void> {
		root = document.body.appendChild(document.createElement('div'));
		root.innerHTML = markup;
		el = root.firstElementChild;
		Object.assign(el, properties);
		await settle();
	}

	async function reattach(): Promise<void> {
		el.remove();
		if (teardown) await settle();
		root.appendChild(el);
		await settle();
	}

	/** Browsers hide a removed popover without a `toggle` event; the polyfill does not hide it. */
	function hideSilently(selector: string): void {
		const popover = el.shadowRoot.querySelector(selector);
		const dispatch = popover.dispatchEvent;
		popover.dispatchEvent = () => true;
		popover.hidePopover();
		popover.dispatchEvent = dispatch;
	}

	it.each([
		['ml-select', '.ml-select__dropdown'],
		['ml-autocomplete', '.ml-autocomplete__dropdown']
	])('%s opens, navigates and selects', async (tag, dropdown) => {
		await mount(`<${tag}></${tag}>`, { options });
		el.open();
		await settle();
		hideSilently(dropdown);
		await reattach();
		expect(el.isOpen).toBe(false);

		el.open();
		await settle();
		expect(el.isOpen).toBe(true);
		const press = (key: string): boolean => el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
		press('ArrowDown');
		press('Enter');
		expect(el.value).toBe('b');
	});

	it.each([
		['ml-date-picker', 'toggleCalendar', '.ml-date-picker__popover'],
		['ml-time-picker', 'togglePopover', '.ml-time-picker__popover']
	])('%s tracks its popover', async (tag, toggle, popover) => {
		await mount(`<${tag}></${tag}>`);
		el.component[toggle]();
		expect(el.isOpen).toBe(true);
		hideSilently(popover);
		await reattach();
		expect(el.isOpen).toBe(false);

		el.component[toggle]();
		expect(el.isOpen).toBe(true);
	});

	it('ml-date-time-picker reports edits, once', async () => {
		await mount('<ml-date-time-picker value="2026-02-08T09:30"></ml-date-time-picker>');
		await reattach();
		const details: unknown[] = [];
		el.addEventListener('ml:change', (event: CustomEvent) => details.push(event.detail));

		const input = el.shadowRoot.querySelector('ml-date-picker').shadowRoot.querySelector('input');
		input.value = '2026-03-01';
		input.dispatchEvent(new Event('change'));
		expect(details).toEqual([{ value: '2026-03-01T09:30', date: '2026-03-01', time: '09:30' }]);
	});

	it('ml-button-group and ml-radio-card-group take clicks', async () => {
		await mount('<ml-button-group><ml-button-group-item value="a"></ml-button-group-item></ml-button-group>');
		await reattach();
		el.firstElementChild.shadowRoot.querySelector('button').click();
		expect(el.value).toBe('a');
		root.remove();

		await mount('<ml-radio-card-group><ml-radio-card value="a"></ml-radio-card></ml-radio-card-group>');
		await reattach();
		el.firstElementChild.shadowRoot.querySelector('[role="radio"]').click();
		expect(el.value).toBe('a');
	});
});

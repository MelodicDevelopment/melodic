import { describe, it, expect, afterEach, beforeAll } from 'vitest';
import '../../../src/components/forms/autocomplete/autocomplete.component';
import { createComponent, removeComponent, shadowQuery, shadowQueryAll } from '../../helpers/component-test-utils';
import { installPopoverPolyfill } from '../../helpers/popover-polyfill';

const countries = [
	{ value: 'us', label: 'United States' },
	{ value: 'ca', label: 'Canada' },
	{ value: 'mx', label: 'Mexico' }
];
const settle = (ms = 5): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

describe('ml-autocomplete selection', () => {
	let el: any;

	beforeAll(() => installPopoverPolyfill());

	afterEach(() => {
		if (el) removeComponent(el);
	});

	const input = (): HTMLInputElement => shadowQuery<HTMLInputElement>(el, '.ml-autocomplete__input')!;
	const tags = (): string[] => shadowQueryAll(el, '.ml-autocomplete__tag-label').map((tag) => tag.textContent!);

	async function type(text: string): Promise<void> {
		input().value = text;
		input().dispatchEvent(new Event('input', { bubbles: true }));
		await settle(20);
	}

	it('keeps the tags of selected options that a new async search does not return', async () => {
		const people = [
			{ value: '1', label: 'Alice' },
			{ value: '2', label: 'Bob' }
		];
		el = createComponent('ml-autocomplete', { attributes: { multiple: '' } });
		el.debounce = 0;
		el.searchFn = async (query: string) => people.filter((person) => person.label.toLowerCase().includes(query));
		const reported: string[][] = [];
		el.addEventListener('ml:change', (event: CustomEvent) => reported.push(event.detail.options.map((option: { label: string }) => option.label)));

		await type('ali');
		el.selectOption(el.filteredOptions[0]);
		await type('bob');
		expect(tags()).toEqual(['Alice']);

		el.selectOption(el.filteredOptions[0]);
		await settle();
		expect(tags()).toEqual(['Alice', 'Bob']);
		expect(reported).toEqual([['Alice'], ['Alice', 'Bob']]);
	});

	it('shows a value set from code instead of leftover search text', async () => {
		el = createComponent('ml-autocomplete', { properties: { options: countries } });
		await type('zzz');

		el.value = 'us';
		await settle();
		expect(input().value).toBe('United States');
	});

	it('keeps the typed text when typing clears the value', async () => {
		el = createComponent('ml-autocomplete', { properties: { options: countries, value: 'us' } });
		await settle();

		await type('Uni');
		expect(el.value).toBe('');
		expect(input().value).toBe('Uni');
	});

	it('Backspace removes the last tag on screen', async () => {
		el = createComponent('ml-autocomplete', { attributes: { multiple: '' }, properties: { options: countries, values: ['mx', 'us'] } });
		await settle();
		expect(tags()).toEqual(['United States', 'Mexico']);

		input().dispatchEvent(new KeyboardEvent('keydown', { key: 'Backspace', bubbles: true, composed: true }));
		await settle();
		expect(tags()).toEqual(['United States']);
	});

	it('renders the options the first time it opens, not before', async () => {
		el = createComponent('ml-autocomplete', { properties: { options: countries } });
		await settle();
		expect(shadowQueryAll(el, '.ml-autocomplete__option').length).toBe(0);

		el.open();
		await settle();
		expect(shadowQueryAll(el, '.ml-autocomplete__option').length).toBe(3);
	});

	it('renders the options when isOpen is set directly', async () => {
		el = createComponent('ml-autocomplete', { properties: { options: countries } });
		await settle();
		el.isOpen = true;
		await settle();
		expect(shadowQueryAll(el, '.ml-autocomplete__option').length).toBe(3);
	});
});

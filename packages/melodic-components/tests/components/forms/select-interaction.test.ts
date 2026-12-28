import { describe, it, expect, afterEach, beforeAll, vi } from 'vitest';
import '../../../src/components/forms/select/select.component';
import { flush, createComponent, removeComponent, shadowQuery, shadowQueryAll } from '../../helpers/component-test-utils';
import { installPopoverPolyfill } from '../../helpers/popover-polyfill';

const options = [
	{ value: 'us', label: 'United States' },
	{ value: 'ca', label: 'Canada' },
	{ value: 'mx', label: 'Mexico' }
];

describe('ml-select interaction', () => {
	let el: any;

	beforeAll(() => installPopoverPolyfill());

	afterEach(() => {
		vi.restoreAllMocks();
		if (el) removeComponent(el);
	});

	/**
	 * Press a key on an element inside the shadow root. Browsers retarget
	 * `event.target` to the host for a listener on the host; happy-dom does
	 * not, so the event says so explicitly.
	 */
	function press(origin: HTMLElement, key: string): KeyboardEvent {
		const event = new KeyboardEvent('keydown', { key, bubbles: true, composed: true, cancelable: true });
		Object.defineProperty(event, 'target', { get: () => el });
		origin.dispatchEvent(event);
		return event;
	}

	describe('multiple mode search input', () => {
		it('leaves letters and Space to the search input', async () => {
			el = createComponent('ml-select', { attributes: { multiple: '' }, properties: { options } });
			await flush();
			const search = shadowQuery<HTMLElement>(el, '.ml-select__search')!;

			expect(press(search, 'c').defaultPrevented).toBe(false);
			expect(press(search, ' ').defaultPrevented).toBe(false);
		});

		it('leaves Enter to a tag remove button', async () => {
			el = createComponent('ml-select', { attributes: { multiple: '' }, properties: { options, values: ['us'] } });
			await flush();
			const remove = shadowQuery<HTMLElement>(el, '.ml-select__tag-remove')!;

			expect(press(remove, 'Enter').defaultPrevented).toBe(false);
			expect(el.isOpen).toBe(false);
		});
	});

	it('renders the options the first time it opens, not before', async () => {
		el = createComponent('ml-select', { properties: { options, value: 'ca' } });
		await flush();
		expect(shadowQueryAll(el, '.ml-select__option').length).toBe(0);
		expect(shadowQuery(el, '.ml-select__empty')).toBeNull();
		expect(shadowQuery(el, '.ml-select__value-text')!.textContent).toBe('Canada');

		el.open();
		await flush();
		expect(shadowQueryAll(el, '.ml-select__option').length).toBe(3);
	});

	it('scrolls to the selected option when it opens', async () => {
		el = createComponent('ml-select', { properties: { options, value: 'mx' } });
		await flush();
		const scrolled: string[] = [];
		vi.spyOn(Element.prototype, 'scrollIntoView').mockImplementation(function (this: Element) {
			scrolled.push(this.textContent!.trim());
		});

		el.open();
		await flush();
		await flush();
		expect(scrolled.length).toBe(1);
		expect(scrolled[0]).toContain('Mexico');
	});

	it('keeps the current match while a closed typeahead is refined', async () => {
		el = createComponent('ml-select', { properties: { options: [{ value: '1', label: 'California' }, { value: '2', label: 'Canada' }] } });
		await flush();
		const picked: string[] = [];
		el.addEventListener('ml:change', (event: CustomEvent) => picked.push(event.detail.option.label));

		for (const key of ['c', 'a', 'l']) press(el, key);
		expect(picked).toEqual(['California']);
	});

	it('closes and refuses clicks when it is disabled while open', async () => {
		el = createComponent('ml-select', { properties: { options } });
		await flush();
		el.open();
		await flush();
		const option = shadowQueryAll<HTMLElement>(el, '.ml-select__option')[1];

		el.disabled = true;
		await flush();
		option.click();
		expect(el.isOpen).toBe(false);
		expect(el.value).toBe('');
	});
});

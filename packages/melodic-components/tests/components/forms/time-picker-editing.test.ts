import { describe, it, expect, afterEach, beforeAll } from 'vitest';
import '../../../src/components/forms/time-picker/time-picker.component';
import { flush, createComponent, removeComponent, shadowQuery } from '../../helpers/component-test-utils';
import { installPopoverPolyfill } from '../../helpers/popover-polyfill';

describe('ml-time-picker editing', () => {
	let el: any;

	beforeAll(() => installPopoverPolyfill());

	afterEach(() => {
		if (el) removeComponent(el);
	});

	async function open(attributes: Record<string, string> = {}): Promise<void> {
		el = createComponent('ml-time-picker', { attributes: { value: '10:15', ...attributes } });
		await flush();
		el.component.togglePopover();
		await flush();
	}

	const field = (label: string): HTMLInputElement => shadowQuery<HTMLInputElement>(el, `input[aria-label="${label}"]`)!;

	/** Type as a user does after the field selected its text on focus: a render runs between keys. */
	async function type(label: string, text: string): Promise<void> {
		field(label).value = '';
		for (const char of text) {
			field(label).value += char;
			field(label).dispatchEvent(new Event('input', { bubbles: true }));
			await flush();
		}
	}

	it.each([
		['Minute', '30', {}, '10:30'],
		['Minute', '05', {}, '10:05'],
		['Hour', '09', {}, '09:15'],
		['Hour', '12', {}, '00:15'],
		['Hour', '14', { 'twelve-hour': 'false' }, '14:15']
	])('typing %s "%s" is read once it is complete', async (label, text, attributes, expected) => {
		await open(attributes);
		await type(label, text);
		expect(field(label).value).toBe(text);

		field(label).dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
		expect(el.value).toBe(expected);
	});

	it('clamps and pads on blur, and restores an emptied field', async () => {
		await open();
		await type('Minute', '99');
		field('Minute').dispatchEvent(new Event('blur'));
		await flush();
		expect(field('Minute').value).toBe('59');

		await type('Minute', '5');
		field('Minute').dispatchEvent(new Event('blur'));
		await flush();
		expect(field('Minute').value).toBe('05');

		field('Minute').value = '';
		field('Minute').dispatchEvent(new Event('input', { bubbles: true }));
		field('Minute').dispatchEvent(new Event('blur'));
		await flush();
		expect(field('Minute').value).toBe('05');
	});

	describe('typed time outside min / max', () => {
		/** happy-dom clears an out-of-range time input; browsers keep the text. */
		function typed(time: string): { value: string } {
			const target = { value: time };
			el.component.handleTimeInput({ target } as unknown as Event);
			return target;
		}

		it('is not committed, and reverts on blur', async () => {
			el = createComponent('ml-time-picker', { attributes: { value: '10:15', min: '09:00', max: '17:00' } });
			await flush();
			const target = typed('23:30');
			expect(el.value).toBe('10:15');
			expect(target.value).toBe('23:30');

			el.component.handleTimeBlur({ target } as unknown as Event);
			expect(target.value).toBe('10:15');

			typed('17:00');
			expect(el.value).toBe('17:00');
		});

		it('treats min after max as a window over midnight', async () => {
			el = createComponent('ml-time-picker', { attributes: { min: '22:00', max: '06:00' } });
			await flush();
			typed('23:30');
			expect(el.value).toBe('23:30');
			typed('12:00');
			expect(el.value).toBe('23:30');
		});
	});
});

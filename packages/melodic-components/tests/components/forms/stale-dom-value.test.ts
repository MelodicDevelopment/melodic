import { describe, it, expect, afterEach } from 'vitest';
import '../../../src/components/forms/input/input.component';
import '../../../src/components/forms/textarea/textarea.component';
import '../../../src/components/forms/slider/slider.component';
import { flush, createComponent, removeComponent, shadowQuery } from '../../helpers/component-test-utils';

describe('native value after a write-back', () => {
	let el: any;

	afterEach(() => {
		if (el) removeComponent(el);
	});

	it.each([
		['ml-input', 'input'],
		['ml-textarea', 'textarea']
	])('%s shows the value a listener restored', async (tag, selector) => {
		el = createComponent(tag, { attributes: { value: '12' } });
		await flush();
		el.addEventListener('ml:input', (event: CustomEvent) => {
			el.value = event.detail.value.replace(/\D/g, '');
		});

		const field = shadowQuery<HTMLInputElement>(el, selector)!;
		field.value = '12a';
		field.dispatchEvent(new Event('input', { bubbles: true }));
		await flush();
		expect(el.value).toBe('12');
		expect(field.value).toBe('12');
	});

	it('does not rewrite a number that is still being typed', async () => {
		el = createComponent('ml-input', { attributes: { type: 'number' } });
		await flush();
		el.addEventListener('ml:input', (event: CustomEvent) => {
			el.value = String(Number(event.detail.value));
		});

		const field = shadowQuery<HTMLInputElement>(el, 'input')!;
		field.value = '1.0';
		field.dispatchEvent(new Event('input', { bubbles: true }));
		expect(field.value).toBe('1.0');
	});

	it('ml-slider restores its value after the range grows', async () => {
		el = createComponent('ml-slider', { attributes: { value: '500' } });
		await flush();
		const field = shadowQuery<HTMLInputElement>(el, 'input')!;
		// What a browser does to a value outside the range.
		field.value = '100';

		el.max = 1000;
		await flush();
		expect(field.value).toBe('500');
	});

	it('ml-slider keeps its fill inside the track', async () => {
		el = createComponent('ml-slider', { attributes: { value: '150' } });
		expect(el.component.ratio).toBe(1);
		el.value = -5;
		expect(el.component.ratio).toBe(0);
	});
});

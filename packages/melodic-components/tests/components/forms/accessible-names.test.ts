import { describe, it, expect, afterEach } from 'vitest';
import '../../../src/components/forms/button/index';
import '../../../src/components/forms/button-group/index';
import '../../../src/components/forms/checkbox/index';
import '../../../src/components/forms/toggle/index';
import '../../../src/components/forms/slider/index';
import '../../../src/components/forms/select/index';
import '../../../src/components/forms/autocomplete/index';
import '../../../src/components/forms/radio/index';
import '../../../src/components/forms/radio-card-group/index';
import '../../../src/components/forms/date-time-picker/index';
import { flush, createComponent, removeComponent } from '../../helpers/component-test-utils';

describe('form component accessible names', () => {
	let el: any;

	afterEach(() => {
		if (el) removeComponent(el);
	});

	it.each([
		['ml-button', 'button'],
		['ml-button-group-item', 'button'],
		['ml-checkbox', 'input'],
		['ml-toggle', 'input'],
		['ml-slider', 'input'],
		['ml-select', '[role="combobox"]'],
		['ml-autocomplete', 'input'],
		['ml-date-picker', 'input'],
		['ml-time-picker', '.ml-time-picker__input'],
		['ml-radio', 'input'],
		['ml-radio-group', '[role="radiogroup"]'],
		['ml-radio-card-group', '[role="radiogroup"]'],
		['ml-button-group', '[role="group"]'],
		['ml-date-time-picker', '[role="group"]']
	])('%s forwards the host aria-label, also when it changes', async (tag, selector) => {
		el = createComponent(tag, { attributes: { 'aria-label': 'First' } });
		await flush();
		expect(el.shadowRoot.querySelector(selector).getAttribute('aria-label')).toBe('First');

		el.setAttribute('aria-label', 'Second');
		await flush();
		expect(el.shadowRoot.querySelector(selector).getAttribute('aria-label')).toBe('Second');
	});

	it.each([
		['ml-checkbox', 'input'],
		['ml-toggle', 'input'],
		['ml-slider', 'input'],
		['ml-date-picker', 'input'],
		['ml-time-picker', '.ml-time-picker__input'],
		['ml-radio-group', '[role="radiogroup"]'],
		['ml-radio-card-group', '[role="radiogroup"]'],
		['ml-date-time-picker', '[role="group"]']
	])('%s is described by its hint, then by its error', async (tag, selector) => {
		el = createComponent(tag, { attributes: { hint: 'Help' } });
		await flush();
		const description = (): string | null | undefined => {
			const id = el.shadowRoot.querySelector(selector).getAttribute('aria-describedby');
			return id && el.shadowRoot.getElementById(id)?.textContent;
		};
		expect(description()).toBe('Help');

		el.error = 'Wrong';
		await flush();
		expect(description()).toBe('Wrong');
	});

	it.each([
		['ml-date-picker', 'input'],
		['ml-time-picker', '.ml-time-picker__input']
	])('%s names its input after its label', async (tag, selector) => {
		el = createComponent(tag, { attributes: { label: 'Start' } });
		await flush();
		const id = el.shadowRoot.querySelector(selector).getAttribute('aria-labelledby');
		expect(id && el.shadowRoot.getElementById(id)?.textContent?.trim()).toBe('Start');
	});
});

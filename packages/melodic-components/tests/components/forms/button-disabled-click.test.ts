import { describe, it, expect, afterEach } from 'vitest';
import '../../../src/components/forms/button/button.component';
import { flush, createComponent, removeComponent } from '../../helpers/component-test-utils';

/**
 * The browser targets a click on a disabled ml-button at the host (its inner
 * button takes no pointer events), so these dispatch there.
 */
describe('ml-button click while disabled', () => {
	let el: any;

	afterEach(() => {
		if (el) removeComponent(el);
	});

	async function clicks(attributes: Record<string, string>): Promise<number> {
		el = createComponent('ml-button', { attributes });
		await flush();
		let count = 0;
		el.addEventListener('click', () => count++);
		el.addEventListener('click', () => count++, true);
		el.click();
		return count;
	}

	it('does not reach listeners when disabled', async () => {
		expect(await clicks({ disabled: '' })).toBe(0);
	});

	it('does not reach listeners when loading', async () => {
		expect(await clicks({ loading: '' })).toBe(0);
	});

	it('does not reach listeners from slotted content', async () => {
		el = createComponent('ml-button', { attributes: { disabled: '' } });
		const icon = el.appendChild(document.createElement('span'));
		await flush();
		let count = 0;
		el.addEventListener('click', () => count++);
		icon.click();
		expect(count).toBe(0);
	});

	it('still reaches listeners when enabled, including again after being disabled', async () => {
		expect(await clicks({})).toBe(2);
		el.disabled = true;
		el.disabled = false;
		let count = 0;
		el.addEventListener('click', () => count++);
		el.click();
		expect(count).toBe(1);
	});
});

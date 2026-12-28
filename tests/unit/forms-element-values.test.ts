import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createFormControl } from '../../src/forms';
import type { FormControl } from '../../src/forms';
import { signal } from '../../src/signals';
import { html, render } from '../../src/template';
import '../../packages/melodic-components/src/components/forms/input/input.component';

const wait = (ms: number = 5): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

describe('form values and their elements', () => {
	let host: HTMLElement;

	beforeEach(() => {
		host = document.createElement('div');
		document.body.appendChild(host);
	});

	afterEach(() => host.remove());

	const type = (element: HTMLInputElement, value: string, event: string = 'input'): void => {
		element.value = value;
		element.dispatchEvent(new CustomEvent(event, { bubbles: true, composed: true }));
	};

	describe('a <select> with interpolated options', () => {
		const options = (items: string[]) => items.map((item) => html`<option value=${item}>${item}</option>`);

		it(':formControl shows the model, now and when options arrive later', async () => {
			const control = createFormControl('b');
			const template = (items: string[]) => html`<select :formControl=${control}>${options(items)}</select>`;

			render(template(['a', 'b']), host);
			await wait();
			const select = host.querySelector('select')!;
			expect(select.value).toBe('b');

			control.setValue('d');
			render(template(['c', 'd']), host);
			await wait();
			expect(select.value).toBe('d');
		});

		it(':model shows the model', async () => {
			const model = signal('b');
			render(html`<select :model=${model}>${options(['a', 'b'])}</select>`, host);
			await wait();
			expect(host.querySelector('select')!.value).toBe('b');
		});

		it('keeps a choice that updateOn has not written yet', async () => {
			const control = createFormControl('a', { updateOn: 'blur' });
			const template = (items: string[]) => html`<select :formControl=${control}>${options(items)}</select>`;
			render(template(['a', 'b']), host);
			await wait();
			type(host.querySelector('select') as unknown as HTMLInputElement, 'b');
			render(template(['a', 'b', 'c']), host);
			await wait();
			expect(host.querySelector('select')!.value).toBe('b');
		});
	});

	describe("valueAs: 'number'", () => {
		const bindings: [string, string, (control: FormControl<number | null>) => unknown][] = [
			['<input>', 'input', (control) => html`<input type="number" :formControl=${control} />`],
			['<ml-input>', 'ml:input', (control) => html`<ml-input type="number" :formControl=${control}></ml-input>`]
		];

		it.each(bindings)('%s writes numbers, and null when empty', async (_name, event, template) => {
			const control = createFormControl<number | null>(3, { valueAs: 'number' });
			render(template(control) as ReturnType<typeof html>, host);
			await wait();
			const element = host.firstElementChild as HTMLInputElement;
			expect(element.value).toBe('3');

			type(element, '4.50', event);
			expect(control.value()).toBe(4.5);
			expect(element.value).toBe('4.50');

			type(element, '', event);
			expect(control.value()).toBeNull();

			control.setValue(7);
			expect(element.value).toBe('7');
			control.setValue(null);
			expect(element.value).toBe('');
		});

		it.each(bindings)('%s keeps writing strings without it', async (_name, event, template) => {
			const control = createFormControl<unknown>('');
			render(template(control as FormControl<number | null>) as ReturnType<typeof html>, host);
			await wait();
			type(host.firstElementChild as HTMLInputElement, '5', event);
			expect(control.value()).toBe('5');
		});
	});
});

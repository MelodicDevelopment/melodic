import { describe, it, expect, afterEach } from 'vitest';
import { html, render } from '@melodicdev/core';
import { createFormControl } from '@melodicdev/core/forms';
import '../../../src/components/forms/form-field/index';
import '../../../src/components/forms/input/index';
import '../../../src/components/forms/checkbox/index';

const settle = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

describe('ml-form-field control state', () => {
	let root: HTMLElement;

	afterEach(() => root.remove());

	async function mount(template: ReturnType<typeof html>): Promise<any> {
		root = document.body.appendChild(document.createElement('div'));
		render(template, root);
		await settle();
		return root.firstElementChild;
	}

	it('does not enable a control that is disabled itself or by its FormControl', async () => {
		const native = await mount(html`<ml-form-field label="A"><input disabled /></ml-form-field>`);
		expect(native.querySelector('input').disabled).toBe(true);
		root.remove();

		const control = createFormControl<string>('');
		control.disable();
		const field = await mount(html`<ml-form-field label="A"><ml-input :formControl=${control}></ml-input></ml-form-field>`);
		expect(field.querySelector('ml-input').disabled).toBe(true);

		field.disabled = true;
		await settle();
		field.disabled = false;
		await settle();
		expect(field.querySelector('ml-input').disabled).toBe(true);
	});

	it('disables and re-enables a control that was enabled', async () => {
		const field = await mount(html`<ml-form-field label="A" disabled><input /></ml-form-field>`);
		expect(field.querySelector('input').disabled).toBe(true);

		field.disabled = false;
		await settle();
		expect(field.querySelector('input').disabled).toBe(false);
	});

	it('names a native control after its label and follows label changes', async () => {
		const field = await mount(html`<ml-form-field label="Username"><input /></ml-form-field>`);
		const input = field.querySelector('input') as HTMLInputElement;
		expect(input.getAttribute('aria-label')).toBe('Username');

		field.label = 'Login';
		await settle();
		expect(input.getAttribute('aria-label')).toBe('Login');

		field.label = '';
		await settle();
		expect(input.hasAttribute('aria-label')).toBe(false);
	});

	it('names the control inside an ml-* component', async () => {
		const field = await mount(html`<ml-form-field label="Terms"><ml-checkbox></ml-checkbox></ml-form-field>`);
		expect(field.querySelector('ml-checkbox').shadowRoot.querySelector('input').getAttribute('aria-label')).toBe('Terms');
	});

	it('leaves a control that already has a name alone', async () => {
		const field = await mount(html`<ml-form-field label="Field"><input aria-label="Own" /></ml-form-field>`);
		expect(field.querySelector('input').getAttribute('aria-label')).toBe('Own');
	});

	it('focuses the control inside an ml-* component when the label is clicked', async () => {
		const field = await mount(html`<ml-form-field label="Username"><ml-input></ml-input></ml-form-field>`);
		field.shadowRoot.querySelector('label').click();
		const input = field.querySelector('ml-input');
		expect(input.shadowRoot.activeElement).toBe(input.shadowRoot.querySelector('input'));
	});
});

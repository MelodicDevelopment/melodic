import { describe, it, expect, afterEach, beforeAll } from 'vitest';
import { html, render } from '@melodicdev/core';
import { createFormControl } from '@melodicdev/core/forms';
import '../../../src/components/forms/select/index';
import '../../../src/components/forms/autocomplete/index';
import '../../../src/components/forms/button-group/index';
import { installPopoverPolyfill } from '../../helpers/popover-polyfill';

const settle = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

describe('resetting a multiple control to null', () => {
	let root: HTMLElement;

	beforeAll(() => installPopoverPolyfill());

	afterEach(() => root.remove());

	it.each([
		['ml-select', (control: unknown) => html`<ml-select multiple :formControl=${control}></ml-select>`],
		['ml-autocomplete', (control: unknown) => html`<ml-autocomplete multiple :formControl=${control}></ml-autocomplete>`],
		['ml-button-group', (control: unknown) => html`<ml-button-group multiple :formControl=${control}></ml-button-group>`]
	])('clears the selection of %s', async (_tag, template) => {
		const control = createFormControl<string[] | null>(null);
		root = document.body.appendChild(document.createElement('div'));
		render(template(control), root);
		const el = root.firstElementChild as any;

		control.setValue(['a', 'b']);
		await settle();
		expect(el.values).toEqual(['a', 'b']);

		control.reset();
		await settle();
		expect(el.values).toEqual([]);
	});
});

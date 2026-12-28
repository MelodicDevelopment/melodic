import { describe, expect, it, vi } from 'vitest';
import { createFormArray, createFormControl, createFormGroup, Validators } from '../../src/forms';

const wait = (ms: number = 5): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

describe('FormGroup / FormArray aggregates', () => {
	it('a failing async validator runs once per change, not forever', async () => {
		const validator = vi.fn(async () => {
			await wait(1);
			return { taken: { code: 'taken' } };
		});
		const name = createFormControl('a');
		const group = createFormGroup({ name }, { asyncValidators: [validator] });
		const array = createFormArray([createFormControl('a')], { asyncValidators: [validator] });
		await wait(40);

		expect(validator).toHaveBeenCalledTimes(2);
		expect([group.pending(), array.pending()]).toEqual([false, false]);
		expect(group.hasError('taken')).toBe(true);

		name.setValue('b');
		await wait(20);
		expect(validator).toHaveBeenCalledTimes(3);
		expect(group.hasError('taken')).toBe(true);
	});

	it('patchValue is lenient at every depth', () => {
		const form = createFormGroup({
			name: createFormControl(''),
			address: createFormGroup({ city: createFormControl('A'), zip: createFormControl('1') }),
			tags: createFormArray([createFormControl('x'), createFormControl('y')])
		});

		form.patchValue({ name: 'n', address: { city: 'B' } as { city: string; zip: string }, tags: ['z'] });
		expect(form.value()).toEqual({ name: 'n', address: { city: 'B', zip: '1' }, tags: ['z', 'y'] });

		form.patchValue({ name: 'm', address: null as never });
		expect(form.value()).toEqual({ name: 'm', address: { city: 'B', zip: '1' }, tags: ['z', 'y'] });
	});

	it('patchValue still replaces the value of a plain control that holds an object', () => {
		const form = createFormGroup({ range: createFormControl<Record<string, number>>({ from: 1, to: 2 }) });
		form.patchValue({ range: { from: 5 } });
		expect(form.value()).toEqual({ range: { from: 5 } });
	});

	it('reset() clears touched and dirty on the aggregate itself', () => {
		const group = createFormGroup({ name: createFormControl('') });
		const array = createFormArray([createFormControl('')]);
		for (const control of [group, array]) {
			control.markAllAsTouched();
			control.markAllAsDirty();
			control.reset();
			expect([control.touched(), control.dirty()]).toEqual([false, false]);
		}
	});

	it('push() and insert() take several controls and update the value once', () => {
		const array = createFormArray([createFormControl('a')]);
		const values: string[][] = [];
		array.value.subscribe((value) => void values.push(value));

		const added = createFormControl('d');
		array.push(createFormControl('c'), added);
		array.insert(1, createFormControl('b'), createFormControl('b2'));

		expect(values).toEqual([
			['a', 'c', 'd'],
			['a', 'b', 'b2', 'c', 'd']
		]);
		expect(added.parent).toBe(array);
	});

	it('requiredTrue accepts only true and has a message', () => {
		const consent = createFormControl<boolean | null>(false, { validators: [Validators.requiredTrue] });
		expect(consent.getFirstErrorMessage()).toBe('This field is required');
		consent.setValue(null);
		expect(consent.invalid()).toBe(true);
		consent.setValue(true);
		expect(consent.valid()).toBe(true);
	});
});

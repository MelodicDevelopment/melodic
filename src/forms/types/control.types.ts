import type { ValidatorFn, AsyncValidatorFn, MessageMap } from './validation.types';

export type UpdateOn = 'change' | 'blur' | 'submit';

/** Conversion applied to a bound element's value before it reaches the model. */
export type ValueAs = 'number';

export type ControlState = {
	readonly dirty: boolean;
	readonly touched: boolean;
	readonly pristine: boolean;
	readonly untouched: boolean;
	readonly valid: boolean;
	readonly invalid: boolean;
	readonly pending: boolean;
	readonly disabled: boolean;
	readonly enabled: boolean;
};

export type ControlOptions<T> = {
	validators?: ValidatorFn<T>[];
	asyncValidators?: AsyncValidatorFn<T>[];
	disabled?: boolean;
	updateOn?: UpdateOn;
	messages?: MessageMap;
	/**
	 * `'number'`: what the user types reaches the model as a number, and an
	 * empty (or unparseable) field as `null`. For a `FormControl` bound to a
	 * number input, native or `ml-input`. Without it the model gets the string.
	 */
	valueAs?: ValueAs;
};

export type SetValueOptions = {
	/** After setting the value, mark the control (and descendants) pristine instead of dirty. */
	markAsPristine?: boolean;
};

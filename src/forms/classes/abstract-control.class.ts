import { signal, computed, untracked } from '../../signals';
import type { Signal } from '../../signals';
import type { ValidatorFn, AsyncValidatorFn, ValidationErrors, ValidationError, MessageMap, MessageValue } from '../types/validation.types';
import type { ControlState, ControlOptions, SetValueOptions, UpdateOn } from '../types/control.types';
import { getGlobalMessage, resolveMessage } from '../messages/messages-registry';
import { getActiveComponent } from '../../components/functions/active-component.functions';

export abstract class AbstractControl<T = unknown> {
	public readonly value: Signal<T>;
	public readonly errors: Signal<ValidationErrors | null>;

	public dirty!: Signal<boolean>;
	public touched!: Signal<boolean>;
	public pristine!: Signal<boolean>;
	public untouched!: Signal<boolean>;
	public valid!: Signal<boolean>;
	public invalid!: Signal<boolean>;
	public pending!: Signal<boolean>;
	public disabled!: Signal<boolean>;
	public enabled!: Signal<boolean>;
	public state!: Signal<ControlState>;

	public readonly updateOn: UpdateOn;
	public readonly messages: MessageMap;

	public parent: AbstractControl<any> | null = null;

	protected _validators: ValidatorFn<T>[] = [];
	protected _asyncValidators: AsyncValidatorFn<T>[] = [];
	protected readonly _touched = signal<boolean>(false);
	protected readonly _dirty = signal<boolean>(false);
	protected readonly _pending = signal<boolean>(false);
	protected readonly _ownDisabled = signal<boolean>(false);
	protected _asyncValidationId = 0;
	protected _destroyed = false;
	/** Which validator produced each error code, for message resolution. */
	protected readonly _errorSources = new Map<string, ValidatorFn<T> | AsyncValidatorFn<T>>();

	constructor(initialValue: T, options: ControlOptions<T> = {}) {
		this.value = signal<T>(initialValue);
		this.errors = signal<ValidationErrors | null>(null);

		this._validators = options.validators ?? [];
		this._asyncValidators = options.asyncValidators ?? [];
		this._ownDisabled.set(options.disabled ?? false);
		this.updateOn = options.updateOn ?? 'change';
		this.messages = options.messages ?? {};

		// Auto-register with the active component so the control's signals/effects
		// are torn down on disconnect even if the user doesn't call .destroy()
		// explicitly. Idempotency is handled by the _destroyed flag in subclasses.
		const consumer = getActiveComponent();
		if (consumer) {
			consumer.registerDisposable(this as { destroy(): void });
		}
	}

	protected initializeAggregates(): void {
		this.dirty = computed(() => this.computeDirty());
		this.touched = computed(() => this.computeTouched());
		this.pending = computed(() => this.computePending());
		this.disabled = computed(() => this.computeDisabled());

		this.pristine = computed(() => !this.dirty());
		this.untouched = computed(() => !this.touched());
		this.enabled = computed(() => !this.disabled());
		// A disabled control takes no part in validity: it is excluded from
		// value(), so letting it stay invalid blocked submit on a field the
		// user cannot even reach. Disabled children are skipped by
		// hasInvalidChild() for the same reason.
		this.invalid = computed(() => !this.disabled() && (this.errors() !== null || this.hasInvalidChild()));
		this.valid = computed(() => !this.invalid() && !this.pending());

		this.state = computed<ControlState>(() => ({
			dirty: this.dirty(),
			touched: this.touched(),
			pristine: !this.dirty(),
			untouched: !this.touched(),
			valid: !this.invalid() && !this.pending(),
			invalid: this.invalid(),
			pending: this.pending(),
			disabled: this.disabled(),
			enabled: !this.disabled()
		}));
	}

	public abstract setValue(value: T, options?: SetValueOptions): void;
	public abstract patchValue(value: unknown, options?: SetValueOptions): void;
	public abstract reset(value?: T): void;

	/** @internal How a parent's `patchValue` reaches this control: aggregates patch, plain controls are set. */
	public applyPatch(value: unknown, options?: SetValueOptions): void {
		this.setValue(value as T, options);
	}

	public abstract destroy(): void;

	/** True once destroy() has run. Guards consumers against reading dead signals. */
	public get destroyed(): boolean {
		return this._destroyed;
	}

	/**
	 * The control's value including disabled controls. For a plain control this is
	 * just its value; aggregates (FormGroup/FormArray) override to include disabled
	 * children that are excluded from `value()`.
	 */
	public getRawValue(): T {
		return this.value();
	}

	public markAsTouched(): void {
		this._touched.set(true);
		if (this.updateOn === 'blur') {
			void this.runValidation();
		}
	}

	public markAsUntouched(): void {
		this._touched.set(false);
	}

	public markAsDirty(): void {
		this._dirty.set(true);
	}

	public markAsPristine(): void {
		this._dirty.set(false);
	}

	public markAllAsTouched(): void {
		this.markAsTouched();
	}

	public markAllAsUntouched(): void {
		this.markAsUntouched();
	}

	public markAllAsDirty(): void {
		this.markAsDirty();
	}

	public markAllAsPristine(): void {
		this.markAsPristine();
	}

	public disable(): void {
		this._ownDisabled.set(true);
	}

	public enable(): void {
		this._ownDisabled.set(false);
	}

	public setValidators(validators: ValidatorFn<T>[]): void {
		this._validators = validators;
		void this.runValidation();
	}

	public addValidators(validators: ValidatorFn<T>[]): void {
		this._validators = [...this._validators, ...validators];
		void this.runValidation();
	}

	public removeValidators(validators: ValidatorFn<T>[]): void {
		this._validators = this._validators.filter((v) => !validators.includes(v));
		void this.runValidation();
	}

	public setAsyncValidators(validators: AsyncValidatorFn<T>[]): void {
		this._asyncValidators = validators;
		void this.runValidation();
	}

	public async validate(): Promise<void> {
		await this.runValidation();
	}

	public getError(code: string): ValidationError | null {
		return this.errors()?.[code] ?? null;
	}

	public hasError(code: string): boolean {
		return this.errors()?.[code] !== undefined;
	}

	public getErrorMessage(code: string): string {
		const error = this.getError(code);
		if (!error) return '';

		const params = error.params;

		const localMessage = this.resolveFromChain(code);
		if (localMessage !== undefined) {
			return resolveMessage(localMessage, params);
		}

		const validatorMessage = this.resolveFromValidator(code);
		if (validatorMessage !== undefined) {
			return resolveMessage(validatorMessage, params);
		}

		const globalMessage = getGlobalMessage(code);
		if (globalMessage !== undefined) {
			return resolveMessage(globalMessage, params);
		}

		return code;
	}

	public getFirstErrorMessage(): string {
		const errors = this.errors();
		if (!errors) return '';
		const codes = Object.keys(errors);
		if (codes.length === 0) return '';
		return this.getErrorMessage(codes[0]);
	}

	/**
	 * Default message declared by the validator that produced `code`, if any.
	 * Scoping the message to the validator means `createValidator` no longer
	 * has to overwrite a shared global entry.
	 */
	protected resolveFromValidator(code: string): MessageValue | undefined {
		const source = this._errorSources.get(code);
		return source?.messages?.[code];
	}

	protected resolveFromChain(code: string): MessageValue | undefined {
		let control: AbstractControl<any> | null = this;
		while (control !== null) {
			if (control.messages[code] !== undefined) {
				return control.messages[code];
			}
			control = control.parent;
		}
		return undefined;
	}

	protected async runValidation(): Promise<void> {
		// Claim this run up front so a newer run deterministically cancels any
		// in-flight async pass (and the stale `pending` it would otherwise leave).
		const id = ++this._asyncValidationId;
		const value = this.value();
		let errors: ValidationErrors | null = null;

		this._errorSources.clear();

		for (const validator of this._validators) {
			const result = validator(value);
			if (result !== null) {
				for (const code of Object.keys(result)) {
					this._errorSources.set(code, validator);
				}
				errors = { ...(errors ?? {}), ...result };
			}
		}

		if (errors !== null) {
			// Sync failure: clear any pending left by a now-superseded async run.
			this._pending.set(false);
			this.errors.set(errors);
			return;
		}

		if (this._asyncValidators.length > 0) {
			// The sync validators passed for THIS value: drop whatever the
			// previous run left behind, or a stale `required` stays on screen
			// (and keeps the control invalid) until the async pass resolves.
			// Untracked: an aggregate validates inside its child-value effect,
			// and subscribing that effect to `errors` made every error the
			// async validators report start the next run.
			if (untracked(() => this.errors()) !== null) {
				this.errors.set(null);
			}
			this._pending.set(true);

			try {
				const results = await Promise.all(this._asyncValidators.map(async (v) => ({ validator: v, result: await v(value) })));
				// Superseded by a newer run, or the control was destroyed while
				// we were waiting: its signals are gone, so write nothing.
				if (id !== this._asyncValidationId || this._destroyed) {
					return;
				}

				for (const { validator, result } of results) {
					if (result !== null) {
						for (const code of Object.keys(result)) {
							this._errorSources.set(code, validator);
						}
						errors = { ...(errors ?? {}), ...result };
					}
				}
			} catch (error) {
				if (id !== this._asyncValidationId || this._destroyed) {
					return;
				}
				// A rejecting validator is a validator failure, not a valid
				// control: surface it as an error rather than an unhandled
				// rejection from the `void runValidation()` call sites.
				console.error('Async validator failed:', error);
				errors = {
					...(errors ?? {}),
					asyncValidator: { code: 'asyncValidator', params: { message: error instanceof Error ? error.message : String(error) } }
				};
			} finally {
				if (id === this._asyncValidationId && !this._destroyed) {
					this._pending.set(false);
				}
			}
		}

		if (id === this._asyncValidationId && !this._destroyed) {
			this.errors.set(errors);
		}
	}

	protected computeDirty(): boolean {
		return this._dirty();
	}

	protected computeTouched(): boolean {
		return this._touched();
	}

	protected computePending(): boolean {
		return this._pending();
	}

	protected computeDisabled(): boolean {
		return this._ownDisabled();
	}

	protected hasInvalidChild(): boolean {
		return false;
	}

	/**
	 * Whether a child value change should re-run THIS control's own validators.
	 * `updateOn: 'change'` validates on every write; `'blur'` waits for
	 * `markAsTouched()`; `'submit'` waits for an explicit `validate()`.
	 */
	protected shouldValidateOnChange(): boolean {
		return this.updateOn === 'change';
	}

	protected destroySignals(): void {
		this.value.destroy();
		this.errors.destroy();
		this._touched.destroy();
		this._dirty.destroy();
		this._pending.destroy();
		this._ownDisabled.destroy();
		this.dirty.destroy();
		this.touched.destroy();
		this.pristine.destroy();
		this.untouched.destroy();
		this.valid.destroy();
		this.invalid.destroy();
		this.pending.destroy();
		this.disabled.destroy();
		this.enabled.destroy();
		this.state.destroy();
	}
}

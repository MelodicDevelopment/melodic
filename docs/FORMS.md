# Forms

Melodic forms are signal-based, reactive form controls. The system is built around a single `AbstractControl` base with three concrete classes (`FormControl`, `FormGroup`, `FormArray`), an adapter system for binding to any form-bearing element, and a message-resolution pipeline that decouples validators from display strings.

## Table of Contents

- [Overview](#overview)
- [AbstractControl](#abstractcontrol)
- [FormControl](#formcontrol)
- [FormGroup](#formgroup)
- [FormArray](#formarray)
- [Validators](#validators)
- [Messages](#messages)
- [The :formControl directive](#the-formcontrol-directive)
- [Adapter system](#adapter-system)
- [Putting it together](#putting-it-together)

## Overview

Importing `@melodicdev/core/forms` registers the `:formControl` directive and built-in adapters automatically.

```typescript
import { createFormControl, createFormGroup, Validators } from '@melodicdev/core/forms';

const form = createFormGroup({
    name: createFormControl('', { validators: [Validators.required] }),
    email: createFormControl('', { validators: [Validators.email] })
});
```

A component that holds an `AbstractControl` (FormControl, FormGroup, FormArray) as a property is **automatically subscribed** to its `value` and `state` signals — no manual `SignalEffect` wiring required. When any part of the form changes (value, dirty, touched, errors, child controls), the component re-renders.

## AbstractControl

All control types extend `AbstractControl<T>`. It exposes:

| Signal | Type | Notes |
|--------|------|-------|
| `value` | `Signal<T>` | Current value |
| `errors` | `Signal<ValidationErrors \| null>` | Sync + async validation errors at this level |
| `dirty`, `touched`, `pristine`, `untouched` | `Signal<boolean>` | Aggregated from children for groups/arrays |
| `valid`, `invalid`, `pending` | `Signal<boolean>` | `invalid` is true if this control's errors are non-null OR any child is invalid |
| `disabled`, `enabled` | `Signal<boolean>` | |
| `state` | `Signal<ControlState>` | Composite of all the above — recommended subscription point |

Common methods: `setValue`, `patchValue`, `reset`, `getRawValue`, `markAsTouched`, `markAsUntouched`, `markAsDirty`, `markAsPristine`, `markAllAsTouched`, `markAllAsUntouched`, `disable`, `enable`, `validate`, `setValidators`, `addValidators`, `removeValidators`, `setAsyncValidators`, `getError(code)`, `hasError(code)`, `getErrorMessage(code)`, `getFirstErrorMessage()`, `destroy`.

Each control has an optional `parent` reference. Adding a control to a group/array sets it; removing clears it. The parent chain is walked when resolving error messages.

### Semantics (standard, Angular-aligned)

- **Disabled controls are excluded from `value()` AND from validity.** A disabled control reports `invalid() === false` no matter what its errors say, and its parent group ignores it — a disabled `required` field cannot block submit on a field the user cannot reach. Use `getRawValue()` to get the full value including disabled controls.
- **Disabled controls still accept programmatic writes.** `setValue` / `patchValue` on a disabled control, group or array update it (visible through `getRawValue()`); `disabled` keeps the user out of a field, not your code — so `form.patchValue(serverData)` fills read-only fields too.
- **`setValue` is strict; `patchValue` is lenient.** On a `FormGroup`, `setValue` throws if the supplied object's keys don't exactly match the controls (use `patchValue` for partial updates, at any depth). On a `FormArray`, `setValue` requires a matching length.
- **Programmatic `setValue` does not mark the control dirty.** User input dirties via the `:formControl` directive; call `markAsDirty()` explicitly for programmatic dirtying. Pass `{ markAsPristine: true }` to keep it pristine when hydrating.
- **`markAsTouched()` touches only that control; `markAllAsTouched()` cascades to children.** To show all errors on submit, call `form.markAllAsTouched()` (not `markAsTouched()`).

## FormControl

```typescript
const username = createFormControl<string>('', {
    validators: [Validators.required, Validators.minLength(3)],
    updateOn: 'blur'
});

username.value();             // ''
username.setValue('melodic'); // updates value AND validates (does not dirty)
username.errors();            // ValidationErrors | null
username.markAsTouched();     // also re-validates when updateOn is 'blur'
```

`updateOn` controls when the **view** writes to the model — that is, when the
`:formControl` directive copies what the user typed into the control:

- `'change'` (default) — on every input event
- `'blur'` — when the field loses focus
- `'submit'` — when the enclosing `<form>` is submitted

With `'blur'` and `'submit'` the write and `markAsDirty()` happen only if the value actually
changed, so tabbing through a field does not dirty it. For `'submit'` the `<form>` is looked
up again once the element is attached, so it may sit outside the control's own template.

A **programmatic** `setValue` always validates, whatever `updateOn` says: application code
that sets a value gets a validated control back. On a `FormGroup` or `FormArray`,
`updateOn` governs when the group's own validators run in response to a child change.

### Numeric values

An input's value is a string, also for `type="number"`. Opt in to numbers per control:

```typescript
const age = createFormControl<number | null>(null, { valueAs: 'number' });
// html`<ml-input type="number" label="Age" :formControl=${age}></ml-input>`
```

What the user types is written as a number, and as `null` when the field is empty or not a
number. It works with a native `<input>` and with `ml-input`.

## FormGroup

Form groups aggregate named controls.

```typescript
interface SignupForm {
    name: string;
    email: string;
    age?: number; // optional: added and removed below
}

const form = createFormGroup<SignupForm>({
    name: createFormControl<string>('', { validators: [Validators.required] }),
    email: createFormControl<string>('', { validators: [Validators.email] })
});

form.value();                  // { name: '', email: '' }
form.valid();                  // boolean
form.get('name').setValue('Ada');
form.addControl('age', createFormControl<number>(0));
form.removeControl('age');     // also destroys the removed control
```

`controls` is a signal — adding or removing a control automatically re-aggregates state across the group. No manual rewiring needed.

Group-level validators receive the aggregate value:

```typescript
const passwordsMatch = (value: { password: string; confirmPassword: string }) =>
    value.password !== value.confirmPassword
        ? { mismatch: { code: 'mismatch' } }
        : null;

createFormGroup(
    { password: createFormControl(''), confirmPassword: createFormControl('') },
    { validators: [passwordsMatch], messages: { mismatch: 'Passwords do not match' } }
);
```

## FormArray

Ordered lists of controls.

```typescript
const tags = createFormArray<string>([
    createFormControl<string>('hello'),
    createFormControl<string>('world')
]);

tags.length;                   // 2
tags.push(createFormControl<string>('!')); // accepts several controls, as one update
tags.at(0)?.setValue('hi');
tags.removeAt(2);              // destroys the removed control
tags.value();                  // ['hi', 'world']
```

## Validators

Validators are pure functions that return `{ code, params? } | null`. The display message is resolved separately, allowing override and i18n.

Built-ins: `required`, `requiredTrue` (for a checkbox that must be checked), `minLength(n)`, `maxLength(n)`, `pattern(regex)`, `email`, `min(n)`, `max(n)`, `range(min, max)`, `compose(...)`, `composeAsync(...)`.

```typescript
import { Validators, createValidator, createAsyncValidator } from '@melodicdev/core/forms';

const passwordStrength = createValidator<string>(
    'passwordStrength',
    (value) => /[A-Z]/.test(value) && /[0-9]/.test(value),
    'Password must include an uppercase letter and a number'
);

const emailAvailable = createAsyncValidator<string>(
    'emailAvailable',
    async (email) => {
        const res = await fetch(`/api/email-available?q=${email}`);
        return (await res.json()).available;
    },
    'This email is already registered'
);
```

The third argument to `createValidator`/`createAsyncValidator` is the validator's default
message. It is attached **to that validator**, so two validators can use the same error
code with different wording without one overwriting the other. Pass a function
`(params) => string` for parameterized messages.

To register the message globally as well — so every control producing that code picks it
up, including ones using a different validator — pass `{ global: true }`:

```typescript
createValidator('slug', isSlug, 'Letters, numbers and dashes only', { global: true });
```

An async validator that **rejects** (a failed lookup, for example) does not leave the control valid: the control records an `asyncValidator` error whose `params.message` is the rejection message, clears `pending`, and logs the failure. A validator that settles after a newer validation run started, or after the control was destroyed, is ignored.

### Bulk writes

`setValue`, `patchValue`, `reset`, `enable`, `disable` and the `markAllAs*` methods on `FormGroup` and `FormArray` are batched: the group's `value`, `errors` and `state` signals emit **once** for the whole write, and group-level validation runs once against the final aggregate value — not once per child control.

## Messages

Messages live in four layers:

1. **Per-control overrides** via `messages: { code: string | (params) => string }` in `ControlOptions`.
2. **Parent chain** — message overrides on a parent group/array apply to its descendants.
3. **The validator that produced the error** — its own default message, if it declared one.
4. **Global registry** — defaults registered via `registerDefaultMessages`, or by
   `createValidator(..., { global: true })`.

Resolution order: per-control → walk parent chain → producing validator → global →
fallback to the code string.

```typescript
import { registerDefaultMessages } from '@melodicdev/core/forms';

registerDefaultMessages({
    required: 'This is required',
    minLength: ({ min }) => `Must be at least ${min} characters`
});

createFormControl('', {
    validators: [Validators.required],
    messages: { required: 'Name is required.' }   // overrides the default
});
```

Read messages off any control:

```typescript
control.getErrorMessage('required');   // resolved string for one code
control.getFirstErrorMessage();        // resolved string for the first error
```

## The :formControl directive

Bind any `AbstractControl` to a form element. The directive handles value sync, touched-on-blur (via `focusout` so it works on custom elements through shadow DOM), validation CSS classes, and the `error` attribute.

```typescript
html`
    <input :formControl=${form.get('name')} />
    <input type="checkbox" :formControl=${form.get('acceptTerms')} />
    <select :formControl=${form.get('country')}><option>...</option></select>
    <ml-input :formControl=${form.get('email')}></ml-input>
`;
```

CSS classes added to the bound element: `mf-valid`, `mf-invalid`, `mf-dirty`, `mf-pristine`, `mf-touched`, `mf-pending`, `mf-disabled`.

When the control is touched and invalid, the directive sets the `error` attribute on the host with the resolved message. For Melodic form components (`ml-input`, `ml-textarea`, `ml-select`, `ml-checkbox`, `ml-date-picker`, etc.) which observe the `error` attribute, this surfaces validation messages with zero additional template wiring.

## Adapter system

The directive uses an adapter to read/write the bound element's value and identify its input/blur events. Native adapters for `<input>`, `<input type="checkbox">`, `<input type="radio">`, `<select>`, `<textarea>` are pre-registered. Adapters for `ml-*` form components are registered when the component is imported.

To support a custom form element, register an adapter:

```typescript
import { registerAdapter } from '@melodicdev/core/forms';
import type { FormControlAdapter } from '@melodicdev/core/forms';

const myColorPickerAdapter: FormControlAdapter<string> = {
    inputEvent: 'color-change',
    blurEvent: 'focusout',
    getValue: (el) => (el as MyColorPicker).hex,
    setValue: (el, value) => { (el as MyColorPicker).hex = value; },
    setDisabled: (el, disabled) => { (el as MyColorPicker).disabled = disabled; }
};

registerAdapter((el) => el.tagName === 'MY-COLOR-PICKER', myColorPickerAdapter);
```

Predicates are checked in reverse registration order, so later-registered adapters take precedence.

## Putting it together

```typescript
@MelodicComponent({
    selector: 'signup-form',
    template: (self) => html`
        <form @submit=${(e: Event) => self.submit(e)}>
            <ml-input label="Name"  :formControl=${self.form.get('name')}></ml-input>
            <ml-input label="Email" :formControl=${self.form.get('email')}></ml-input>
            <ml-button type="submit" ?disabled=${self.form.invalid()}>Sign up</ml-button>
        </form>
    `
})
export class SignupFormComponent {
    readonly form = createFormGroup({
        name:  createFormControl<string>('', { validators: [Validators.required] }),
        email: createFormControl<string>('', { validators: [Validators.required, Validators.email] })
    });

    submit(event: Event): void {
        event.preventDefault();
        this.form.markAllAsTouched();
        if (this.form.invalid()) return;
        // submit ...
    }
}
```

The component re-renders automatically on any form state change. Errors appear under each `ml-input` because the directive populates the host's `error` attribute. No manual subscriptions, no per-field `error=${...}` bindings.

### Lifecycle

Controls created inside a component scope (template render, `onCreate`, or a class-field initializer like `readonly form = createFormGroup(...)`) auto-register with the host component and are destroyed when the component is permanently removed (teardown is deferred one microtask after disconnect; a reconnect cancels it). You don't need to call `this.form.destroy()` from `onDestroy()` — it happens for you.

`AbstractControl.destroy()` is idempotent and recursive: it cleans up internal signals and (for groups/arrays) destroys all child controls. Calling it manually before the component is removed is still supported and safe; the auto-destroy at teardown becomes a no-op.

If you create a control **outside** any active component (e.g., in a shared service that outlives any one component), no auto-registration happens — the caller owns the lifetime and must call `.destroy()` explicitly when done.

After destruction, accessing any of a control's signals (`form.value()`, `form.state()`, etc.) throws a clear error. Don't hold references to a destroyed control.

## Two-way binding without a form

`:formControl` gives you validation, touched/dirty state and grouping. When all you need is
a value bound to a signal, use `:model`:

```typescript
export class SearchComponent {
	query = signal('');

	// html`<ml-input label="Search" :model=${this.query}></ml-input>`
}
```

It reads and writes through the same adapter registry `:formControl` uses, so it works with
every `ml-*` control (including `multiple` ones) and with plain `input`/`select`/`textarea`,
checkboxes included. The exception is a native `<select multiple>`: only its first selected
value is read.

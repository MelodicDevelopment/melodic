# Component System

The Melodic component system provides a decorator-based approach for creating web components with Shadow DOM encapsulation, reactive properties, and lifecycle hooks.

## Table of Contents

- [Overview](#overview)
- [Creating a Component](#creating-a-component)
- [The @MelodicComponent Decorator](#the-melodiccomponent-decorator)
- [Component Metadata](#component-metadata)
- [Separating Templates and Styles](#separating-templates-and-styles)
- [Lifecycle Hooks](#lifecycle-hooks)
- [Property Reactivity](#property-reactivity)
- [Accessing the Host Element](#accessing-the-host-element)
- [Attributes](#attributes)
- [Complete Example](#complete-example)
- [Content Projection (Slots)](#content-projection-slots)
- [Emitting Events](#emitting-events)
- [Re-rendering](#re-rendering)
- [Property naming](#property-naming)
- [Testing components](#testing-components)

## Overview

Melodic components are standard Web Components built using:

- **TypeScript decorators** for component registration
- **Shadow DOM** for style and DOM encapsulation
- **Reactive properties** that automatically trigger re-renders
- **Template functions** using tagged template literals

## Creating a Component

A basic component consists of a class decorated with `@MelodicComponent`:

```typescript
import { MelodicComponent, html, css } from '@melodicdev/core';

@MelodicComponent({
    selector: 'my-greeting',
    template: (self: MyGreeting) => html`
        <h1>Hello, ${self.name}!</h1>
    `,
    styles: () => css`
        h1 {
            color: blue;
        }
    `
})
export class MyGreeting {
    name = 'World';
}
```

Usage in HTML:
```html
<my-greeting></my-greeting>
```

## The @MelodicComponent Decorator

```typescript
import { MelodicComponent } from '@melodicdev/core';
```

The `@MelodicComponent` decorator transforms a plain class into a custom element. It:

1. Creates a custom element class extending `HTMLElement`
2. Registers it with the browser via `customElements.define()`
3. Sets up Shadow DOM with the provided template and styles
4. Makes component properties reactive
5. Handles dependency injection for constructor parameters

### Signature

```typescript
function MelodicComponent<C extends Component>(
    meta: TypedComponentMeta<C>
): (component: INewable<C>) => void
```

## Component Metadata

The decorator accepts a metadata object with the following properties:

### `selector` (required)

```typescript
selector: string
```

The custom element tag name. Must contain a hyphen per Web Components spec.

```typescript
@MelodicComponent({
    selector: 'user-profile',  // Used as <user-profile></user-profile>
    // ...
})
```

### `template` (optional)

```typescript
template?: (component: T, attributes?: Record<string, string>) => TemplateResult
```

A function that receives the component instance and returns a `TemplateResult` (created via the `html` tagged template).

```typescript
@MelodicComponent({
    selector: 'my-component',
    template: (self: MyComponent, attrs) => html`
        <div>
            <p>Name: ${self.name}</p>
            <p>ID Attribute: ${attrs?.id}</p>
        </div>
    `
})
```

**Parameters:**
- `component` - The component instance with all its properties and methods
- `attributes` - Optional object containing all HTML attributes on the element

### `styles` (optional)

```typescript
styles?: () => TemplateResult
```

A function that returns CSS styles using the `css` tagged template.

```typescript
@MelodicComponent({
    selector: 'styled-button',
    styles: () => css`
        :host {
            display: inline-block;
        }
        button {
            padding: 8px 16px;
            border-radius: 4px;
            background: #007bff;
            color: white;
            border: none;
            cursor: pointer;
        }
        button:hover {
            background: #0056b3;
        }
    `
})
```

**Note:** Use `:host` to style the custom element itself.

### Global Styles (optional)

Melodic can copy a shared stylesheet into every component root. Add a `<style>` or `<link>` tag with the `melodic-styles` attribute in your HTML, and all components will inherit those rules.

```html
<style melodic-styles>
	a { color: #1a64ff; text-decoration: none; }
	a:hover { text-decoration: underline; }
</style>
```

```html
<link rel="stylesheet" href="/src/styles/global.css" melodic-styles />
```

Melodic collects the matching tags once, converts them to `CSSStyleSheet` objects, and adopts them into each component's shadow root via `adoptedStyleSheets`. The sheets are cached at module level, so every component after the first reuses them.

This happens automatically — `ComponentBase` calls `applyGlobalStyles(shadowRoot)` during setup. You only need to call it yourself if you are building a shadow root outside the component system:

```typescript
import { applyGlobalStyles } from '@melodicdev/core/components';

applyGlobalStyles(myShadowRoot);
```

Notes:
- Global sheets come **after** the component's own styles, so a global rule wins when specificity is equal, whenever the component was created. A more specific component rule still wins.
- A `<link>` tag can point at a file under `/src` (minified + cache-busted in Vite builds) or at a public asset like `/styles/global.css` (path is preserved).
- `<link melodic-styles>` sheets are read through the CSSOM, so the file must be same-origin — a cross-origin stylesheet exposes no `cssRules` and contributes nothing.
- The `melodic-styles` attribute name is fixed; it is not currently configurable at runtime.
- Tags are collected the first time a component adopts them. Add your `melodic-styles` tags to the initial HTML. If you add, change or remove one later, `await refreshGlobalStyles()` (from `@melodicdev/core/components`) replaces the global sheets in every component root created so far.

#### Vite plugin (optional)

If you prefer to keep a `<link>` tag and still minify the file in build output, you can use a Vite plugin that preserves `melodic-styles` links. The example app uses `vite-plugin-melodic-styles.ts` at the repository root.

Add the plugin to your project and wire it in:

```ts
// vite.config.ts
import { defineConfig } from 'vite';
import { melodicStylesPlugin } from './vite-plugin-melodic-styles';

export default defineConfig({
	plugins: [melodicStylesPlugin()]
});
```

Then include the link in HTML. For minified output, keep the file in `src/`:

```html
<link rel="stylesheet" href="/src/styles/global.css" melodic-styles />
```

```
src/
	styles/
		global.css
```

If you point the link at a public file (for example `/styles/global.css` under `public/styles/`), the plugin keeps that path intact.

The plugin accepts an `attribute` option, but leave it at its `melodic-styles` default — the runtime looks for that exact attribute, so changing it on the plugin side would stop components from adopting the sheet.

## Separating Templates and Styles

When templates or styles grow beyond a few lines, it is recommended to move them into dedicated files for clarity and reuse.

```typescript
// user-profile.template.ts
import { html } from '@melodicdev/core';
import type { UserProfileComponent } from './user-profile.component';

export const userProfileTemplate = (self: UserProfileComponent) => html`
	<section>
		<h2>${self.name}</h2>
		<p>${self.role}</p>
	</section>
`;
```

```typescript
// user-profile.styles.ts
import { css } from '@melodicdev/core';

export const userProfileStyles = () => css`
	:host {
		display: block;
	}
`;
```

```typescript
// user-profile.component.ts
import { MelodicComponent } from '@melodicdev/core';
import { userProfileTemplate } from './user-profile.template';
import { userProfileStyles } from './user-profile.styles';

@MelodicComponent({
	selector: 'user-profile',
	template: userProfileTemplate,
	styles: userProfileStyles
})
export class UserProfileComponent {
	name = 'Ada Lovelace';
	role = 'Engineer';
}
```

### `attributes` (optional)

```typescript
attributes?: string[] | Record<string, AttributeType>   // AttributeType = 'boolean' | 'number' | 'string'
```

HTML attributes to observe: a list of names, or a map that also declares each attribute's type (`{ open: 'boolean', offset: 'number' }` — see [Attribute → property coercion](#attribute--property-coercion)). When these attributes change, `attributeChangedCallback` fires and the component re-renders.

```typescript
@MelodicComponent({
    selector: 'user-card',
    attributes: ['user-id', 'theme'],
    template: (self: UserCard) => html`
        <div>User ID: ${self.userId}</div>
    `
})
export class UserCard {
    userId = '';  // Will sync with 'user-id' attribute
    theme = 'light';
}
```

### Attribute → property coercion

Attribute values are strings; when an observed attribute changes, the string is coerced onto the matching (camelCase) property by the property's type, determined in this order:

1. A typed `attributes` map (preferred) or an explicit `static propertyTypes` declaration.
2. The property's **initial value** type, captured when the component was constructed.
3. The property's **current value** type.
4. No type information at all: the canonical literals `"true"`/`"false"` become booleans (so an initially-undefined `open?: boolean` never receives the truthy string `"false"`); everything else passes through as the raw string.

Coercion rules per type — **boolean**: present with any value except the literal `"false"` is `true`, absent is `false`; **number**: numeric strings are parsed, non-numeric strings pass through unchanged (never `NaN`); **string**: never coerced.

Steps 2–4 are heuristics, so optional or union-typed properties can coerce differently depending on the property's history. Declare the type explicitly when the initializer doesn't reveal it:

```typescript
@MelodicComponent({
    selector: 'my-dialog',
    // Map form: names AND types in one place.
    attributes: { open: 'boolean', offset: 'number', label: 'string' },
    template: myDialogTemplate
})
export class MyDialog {
    open?: boolean;          // no initializer — declared boolean above
    offset?: number;
    label?: string;          // declared string: label="false" stays the string "false"
}
```

An observed attribute whose property holds a signal is written **into** the signal, coerced by the signal's current value (or the declared type). A form control is left alone, with the `host-write-control` dev warning.

The list form (`attributes: ['open', 'offset']`) still works and infers types from the
initial values. `static propertyTypes` also still works and wins on conflict.

Dev mode warns about two attribute declarations that silently do nothing: a name
containing an uppercase letter (HTML lowercases attribute names, so it can never fire),
and a name whose property holds a method (the attribute string would replace it).

## Lifecycle Hooks

Components can implement lifecycle hooks by defining methods with specific names. All hooks are optional.

### `onInit()`

```typescript
onInit?: () => void
```

Called after property observation is set up, but **before** the component is attached to the DOM.

```typescript
export class MyComponent {
    onInit() {
        console.log('Component initialized');
        // Good for: initial data fetching, setting up subscriptions
    }
}
```

### `onCreate()`

```typescript
onCreate?: () => void
```

Called **once**, the first time the component is attached to the DOM (`connectedCallback`).

```typescript
export class MyComponent {
    onCreate() {
        console.log('Component added to DOM');
        // Good for: DOM measurements, focus management
    }
}
```

### `onConnect()`

```typescript
onConnect?: () => void
```

Called on **every** connect to the DOM, including the first (right after `onCreate`). Use this — rather than `onCreate` — for work that must repeat if the element is moved or re-attached, since re-parenting an element disconnects and reconnects it.

```typescript
export class MyComponent {
    onConnect() {
        // Runs on first mount and on every re-attach
    }
}
```

### `onDisconnect()`

```typescript
onDisconnect?: () => void
```

Called on **every** disconnect from the DOM (`disconnectedCallback`). Reactive subscriptions are torn down here and re-established on the next connect. This fires even for a transient move; for permanent-removal cleanup use `onDestroy`.

```typescript
export class MyComponent {
    onDisconnect() {
        // Runs every time the element leaves the DOM
    }
}
```

### `onRender()`

```typescript
onRender?: () => void
```

Called after each render cycle.

```typescript
export class MyComponent {
    onRender() {
        console.log('Component rendered');
        // Good for: post-render DOM manipulation, third-party library integration
    }
}
```

### `onDestroy()`

```typescript
onDestroy?: () => void
```

Called **once**, when the component is permanently removed. Unlike `onDisconnect`, this does not fire for a transient move: teardown is deferred to a microtask after `disconnectedCallback`, and a reconnect within that window cancels it — so re-parenting an element preserves its state instead of destroying it.

```typescript
export class MyComponent {
    private interval?: number;

    onCreate() {
        this.interval = setInterval(() => this.tick(), 1000);
    }

    onDestroy() {
        clearInterval(this.interval);
        // Good for: cleanup, unsubscribing, removing event listeners
    }
}
```

`onDestroy` runs **before** disposables registered with the host component are destroyed, so you can still read signals (`form.value()`, computeds returned by `select()`, etc.) inside the hook.

- **Re-attaching after teardown revives the element.** An element attached again after its teardown ran gets its template, handlers and field subscriptions back, and `onConnect` fires; `onCreate` does not run again and `onDestroy` still fires only once per component. The computeds, effects, form controls and store selections it owned were destroyed and are not recreated — reading one throws — so dev mode warns (`reconnect-after-destroy`), naming the element. Prefer creating a new element.
- **Moving to another document keeps styles.** `adoptedCallback` rebuilds the component and global stylesheets for the new document (an iframe, a new window), falling back to a `<style>` element where that document cannot construct sheets.

### Registering Disposables

Anything resembling `{ destroy(): void }` can be tied to the component's lifetime:

```typescript
import { getActiveComponent } from '@melodicdev/core/components';

// Inside any code that runs during template render, onCreate, or class-field init:
const consumer = getActiveComponent();
consumer?.registerDisposable({ destroy: () => /* cleanup */ });
```

Disposables registered this way are destroyed (in registration order) during the component's
**deferred teardown** — a microtask after `disconnectedCallback`, which a reconnect within
that window cancels — after the user's `onDestroy` runs. `select()` and `AbstractControl` use this hook internally; you only need to call `registerDisposable` for raw `SignalEffect`s or other custom resources you create yourself.

### `onAttributeChange()`

```typescript
onAttributeChange?: (attribute: string, oldVal: unknown, newVal: unknown) => void
```

Called when an observed attribute changes.

```typescript
@MelodicComponent({
    selector: 'my-component',
    attributes: ['theme']
})
export class MyComponent {
    theme = 'light';

    onAttributeChange(attribute: string, oldVal: unknown, newVal: unknown) {
        console.log(`${attribute} changed from ${oldVal} to ${newVal}`);
    }
}
```

### `onPropertyChange()`

```typescript
onPropertyChange?: (property: string, oldVal: unknown, newVal: unknown) => void
```

Called when a reactive property changes.

```typescript
export class MyComponent {
    count = 0;

    onPropertyChange(property: string, oldVal: unknown, newVal: unknown) {
        if (property === 'count') {
            console.log(`Count changed from ${oldVal} to ${newVal}`);
        }
    }
}
```

### `onError()`

```typescript
onError?: (error: unknown, phase: ComponentErrorPhase) => unknown
```

Called when the component's template or one of its lifecycle hooks throws. `phase` is `'render'` for the template, otherwise the name of the hook (`'onInit'`, `'onCreate'`, `'onConnect'`, `'onRender'`, `'onDisconnect'`, `'onDestroy'`, `'onAttributeChange'`, `'onPropertyChange'`).

- **Return `true`** and the error is handled: it goes no further, and the component carries on. After a failed render the DOM keeps what it had and `onRender` does not run for that pass; after a failed `onPropertyChange` the property is still written.
- **Return anything else** (or nothing) and the error propagates exactly as it does without the hook, so a hook that only logs hides nothing. An error thrown by `onError` itself propagates instead of the original.

```typescript
@MelodicComponent({
    selector: 'user-panel',
    template: (self: UserPanel) => self.failure
        ? html`<p role="alert">Something went wrong.</p>`
        : html`<h2>${self.user.name}</h2>`
})
export class UserPanel {
    user!: User;
    failure: unknown = undefined;

    onError(error: unknown, phase: ComponentErrorPhase) {
        report(error, phase);
        this.failure = error;   // re-renders with the fallback
        return true;
    }
}
```

Only synchronous errors of the component itself reach the hook: not a rejected promise from an `async` hook, an event handler, an effect, `onRouteChange`, or a child component (which has its own `onError`). Without the hook, nothing changes.

If the first render throws, `onCreate` and `onConnect` still run, so a component that loads its data in `onCreate` recovers when the data arrives.

## Property Reactivity

Component properties are automatically made reactive. When a property value changes, the component re-renders.

### How It Works

1. During initialization, `ComponentBase.observe()` wraps each property with getters/setters
2. When a setter is called with a new value, it schedules a render in a microtask, so several writes in a row produce one render
3. When that render runs, the template function is called with the updated component state

### What Gets Observed

Properties are observed **unless** they are:

- **Private** (start with `_`) - Skipped for internal state
- **Functions** - Not wrapped as reactive data; a function-valued field can still be set by a parent (see [Binding From a Parent](#binding-from-a-parent))
- **Signals and form controls** - Not wrapped either; the component subscribes to them instead, and a parent can still bind to the field
- **`elementRef`** - Reserved property for host element access

```typescript
export class MyComponent {
    // Reactive - changes trigger re-render
    count = 0;
    name = 'John';
    items: string[] = [];

    // NOT reactive - private by convention
    private _cache = new Map();

    // NOT reactive - it's a function
    increment = () => {
        this.count++;
    };

    // NOT reactive - it's a signal (handled separately)
    heading = signal('Hello');
}
```

### Binding From a Parent

Not being observed does not put a field out of a parent's reach. Function-valued fields (`formatter = (x) => x`), signal and form-control fields, and every observed-attribute property (even one with no initializer) are exposed on the host element as passthroughs, so a parent's `.prop=${value}` reaches them. Prototype methods stay off the host, and so does any field named after a native `HTMLElement` property such as `title` (see [Property naming](#property-naming)).

A write to a passthrough is ignored when the value is unchanged (`Object.is`); otherwise:

| Field holds | Value bound | Result |
|-------------|-------------|--------|
| a signal | a plain value | `signal.set(value)` — the signal itself is kept. A read-only signal (a `computed`) ignores the write with a dev warning (`host-write-readonly`) |
| a signal | another signal | The field is replaced by the bound signal |
| a form control | another `AbstractControl` | The field is replaced by the bound control |
| a form control | anything else | Ignored, with a dev warning (`host-write-control`) |
| a function, or an observed-attribute property | anything | Assigned to the field; a render is scheduled |

A value bound to a property the component does not declare at all — typically a field with no initializer that is not an observed attribute — never reaches the component. Dev mode reports it (`unknown-prop`); give the field an initializer (`= undefined` is enough) or list it in `attributes`.

### Preserving Custom Getters/Setters

If you define a getter or setter on your component, the framework preserves it:

```typescript
export class MyComponent {
    private _value = 0;

    get value() {
        return this._value;
    }

    set value(newVal: number) {
        // Custom logic runs, then re-render is triggered
        this._value = Math.max(0, newVal);  // Ensure non-negative
    }
}
```

A value a parent binds before the element is upgraded goes through the setter too, during construction. Changing the backing field yourself does not render (`_` fields are not reactive), but writing the property afterwards does, even with the value last written.

## Accessing the Host Element

The component instance has access to its host element via `elementRef`:

```typescript
export class MyComponent {
    elementRef!: HTMLElement;

    focusInput() {
        const input = this.elementRef.shadowRoot?.querySelector('input');
        input?.focus();
    }
}
```

**Type:** The `elementRef` is typed as `HTMLElement` but is actually the custom element instance (which extends `HTMLElement`).

## Attributes

### Observing Attributes

To react to attribute changes, list them in the `attributes` array:

```typescript
@MelodicComponent({
    selector: 'theme-toggle',
    attributes: ['theme', 'size'],
    template: (self: ThemeToggle) => html`
        <button class="${self.theme} ${self.size}">Toggle</button>
    `
})
export class ThemeToggle {
    theme = 'light';
    size = 'medium';
}
```

### Attribute to Property Sync

When an attribute changes:
1. The value is coerced (see [Attribute → property coercion](#attribute--property-coercion)) and compared with the matching camelCase property (`user-id` → `userId`)
2. If the coerced value differs, the property is updated and a render is scheduled in a microtask; an equal value changes nothing and does not render
3. `onAttributeChange` is called (if defined), synchronously — before that render runs, and whether or not the value changed

**HTML:**
```html
<theme-toggle theme="dark" size="large"></theme-toggle>
```

### Accessing All Attributes

The template function receives all attributes as its second parameter:

```typescript
template: (self: MyComponent, attrs) => html`
    <div id="${attrs?.id}" data-testid="${attrs?.['data-testid']}">
        Content
    </div>
`
```

## Complete Example

```typescript
import { MelodicComponent, html, css, emit } from '@melodicdev/core';

@MelodicComponent({
    selector: 'todo-item',
    attributes: ['todo-id'],
    template: (self: TodoItem) => html`
        <div class="todo ${self.completed ? 'completed' : ''}">
            <input
                type="checkbox"
                .checked=${self.completed}
                @change=${self.toggle}
            />
            <span class="text">${self.text}</span>
            <button @click=${self.remove}>Delete</button>
        </div>
    `,
    styles: () => css`
        :host {
            display: block;
            margin: 8px 0;
        }
        .todo {
            display: flex;
            align-items: center;
            gap: 8px;
            padding: 8px;
            border: 1px solid #ddd;
            border-radius: 4px;
        }
        .todo.completed .text {
            text-decoration: line-through;
            color: #888;
        }
        .text {
            flex: 1;
        }
        button {
            padding: 4px 8px;
            background: #dc3545;
            color: white;
            border: none;
            border-radius: 4px;
            cursor: pointer;
        }
    `
})
export class TodoItem {
    // Reference to host element
    elementRef!: HTMLElement;

    // Synced with todo-id attribute
    todoId = '';

    // Reactive properties
    text = '';
    completed = false;

    // Event handlers
    toggle = () => {
        this.completed = !this.completed;
        emit(this.elementRef, 'toggle', { id: this.todoId, completed: this.completed });
    };

    remove = () => {
        emit(this.elementRef, 'remove', { id: this.todoId });
    };

    // `emit()` from @melodicdev/core supplies the defaults a component wants
    // (bubbles AND composed — without `composed` the event stops at the shadow
    // boundary and the consumer never sees it).

    // Lifecycle hooks
    // Runs before attributes are applied: `todoId` still has its default here
    onInit() {
        console.log('TodoItem initialized');
    }

    onCreate() {
        console.log('TodoItem added to DOM with ID:', this.todoId);
    }

    onDestroy() {
        console.log('TodoItem removed from DOM');
    }

    onAttributeChange(attr: string, oldVal: unknown, newVal: unknown) {
        console.log(`Attribute ${attr} changed:`, oldVal, '->', newVal);
    }

    onPropertyChange(prop: string, oldVal: unknown, newVal: unknown) {
        console.log(`Property ${prop} changed:`, oldVal, '->', newVal);
    }
}
```

**Usage:**
```html
<todo-item todo-id="1"></todo-item>

<script>
    const item = document.querySelector('todo-item');
    item.text = 'Buy groceries';
    item.addEventListener('toggle', (e) => console.log('Toggled:', e.detail));
    item.addEventListener('remove', (e) => console.log('Remove:', e.detail));
</script>
```

## Content Projection (Slots)

Melodic components use native Shadow DOM slots for content projection - no special framework syntax needed.

### Basic Slots

Define a `<slot>` in your component template to accept projected content:

```typescript
@MelodicComponent({
    selector: 'ui-card',
    template: () => html`
        <div class="card">
            <div class="card-body">
                <slot>Default content if nothing projected</slot>
            </div>
        </div>
    `
})
export class CardComponent {}
```

**Usage:**
```html
<ui-card>
    <p>This content is projected into the slot</p>
</ui-card>
```

### Named Slots

Use named slots for multiple projection points:

```typescript
@MelodicComponent({
    selector: 'ui-card',
    template: () => html`
        <div class="card">
            <div class="card-header">
                <slot name="header">Default Header</slot>
            </div>
            <div class="card-body">
                <slot>Default content</slot>
            </div>
            <div class="card-footer">
                <slot name="footer"></slot>
            </div>
        </div>
    `,
    styles: () => css`
        .card-footer:empty {
            display: none;
        }
    `
})
export class CardComponent {}
```

**Usage:**
```html
<ui-card>
    <span slot="header">Custom Header</span>
    <p>Main content goes in the default slot</p>
    <button slot="footer">Action Button</button>
</ui-card>
```

### Slot Features

| Feature | Description |
|---------|-------------|
| Default slot | `<slot>` without a name receives unassigned content |
| Named slots | `<slot name="x">` receives content with `slot="x"` attribute |
| Fallback content | Content inside `<slot>` shows when nothing is projected |
| CSS `:empty` | Hide slots when nothing is projected |
| `::slotted()` | Style projected content from within the component |

### Styling Slotted Content

Use the `::slotted()` pseudo-element to style projected content:

```typescript
styles: () => css`
    ::slotted(p) {
        margin: 0;
        color: #333;
    }

    ::slotted([slot="header"]) {
        font-weight: bold;
        font-size: 1.2em;
    }
`
```

**Note:** `::slotted()` only selects top-level projected elements, not their descendants.

## Emitting Events

```typescript
import { emit } from '@melodicdev/core';

emit(this.elementRef, 'ml:change', { value });
```

The defaults are the ones a component almost always wants and are easy to get wrong by
hand: `composed: true` (without it the event stops at the shadow boundary and the consumer
never sees it) and `bubbles: true`. Pass `{ cancelable: true }` to allow
`preventDefault()`; `emit()` then returns `false` when a listener cancelled it.

## Re-rendering

A component re-renders when:

- a reactive property is assigned a different value,
- an observed attribute changes,
- **any signal read while the template ran** changes — a signal on an injected service, a
  signal nested in an object or array, a computed from anywhere (see
  [SIGNALS.md](./SIGNALS.md)),
- a component field holding a `Signal` or `AbstractControl` emits.

Lifecycle hooks are deliberately not tracked: reads in `onInit`, `onCreate`, `onRender` and
friends belong to your code, not to the render.

Call `element.requestRender()` when something the template reads changed outside the
reactive graph.

Renders are batched into a microtask, so a burst of writes produces one render. A component
that renders 25 times in a single macrotask is treated as a **render loop**, stopped, and
reported — the usual cause is a property written from `onRender`.

## Property naming

A public field whose name matches a native `HTMLElement` property (`hidden`, `title`, `id`,
`slot`, `dir`, `tabIndex`, …) is **not** mirrored onto the element, and dev mode warns.
The platform behaviour wins: `element.hidden` stays the real `hidden`. Rename the field
(`isHidden`, `cardTitle`) to avoid the collision.

## Testing components

`@melodicdev/core/testing` has the pieces every component test needs:

```typescript
import { mount, flush, query, text, unmountAll } from '@melodicdev/core/testing';
import './my-counter.component';

afterEach(unmountAll);

it('increments', async () => {
	const el = await mount('my-counter', { count: 3 });
	query<HTMLButtonElement>(el, 'button')!.click();
	await flush();
	expect(text(el)).toContain('4');
});
```

`mount` assigns the properties before connecting the element (as a parent template's
`.prop=` bindings would) and waits for the first render. `flush()` lets pending renders and
deferred teardown run. Also exported: `queryAll`, `captureEvents`, and `unmountAll` for an
`afterEach`.

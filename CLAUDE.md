# CLAUDE.md

This file provides guidance to Claude Code when working with code in this repository.

## Project Overview

**Melodic** is a lightweight web component framework monorepo featuring:
- Custom element system using TypeScript decorators
- Ultra-fast template system with tagged template literals
- Plugin-friendly directive system for DOM manipulation
- Shadow DOM encapsulation
- Reactive property observation with Signals
- Client-side routing with guards and resolvers
- Reactive forms system
- HTTP client with interceptors
- Dependency injection
- State management
- Environment-aware configuration
- Themeable UI component library

## Monorepo Structure

```
melodic/
├── packages/
│   ├── melodic-components/  # @melodicdev/components - UI component library
│   └── cli/                 # @melodicdev/cli - Scaffolding tool
├── src/                     # @melodicdev/core - Core framework
├── web/
│   ├── demo/               # Component library demo
│   └── example/            # Framework example app
└── docs/                   # Core framework documentation files
```

### Packages

| Package | Version | Description |
|---------|---------|-------------|
| `@melodicdev/core` | 4.2.0 | Core framework |
| `@melodicdev/components` | 4.3.0 | Themeable UI component library |
| `@melodicdev/cli` | 4.2.0 | CLI scaffolding tool |

## Build Commands

```bash
npm run dev      # Start Vite dev server
npm run build    # Compile TypeScript and build for production
npm run preview  # Preview production build
```

## Core Modules

### Import Paths

```typescript
import { ... } from '@melodicdev/core';           // Main exports
import { ... } from '@melodicdev/core/bootstrap'; // App bootstrap
import { ... } from '@melodicdev/core/components';// Component utilities
import { ... } from '@melodicdev/core/config';    // Configuration
import { ... } from '@melodicdev/core/forms';     // Forms system
import { ... } from '@melodicdev/core/http';      // HTTP client
import { ... } from '@melodicdev/core/injection'; // Dependency injection
import { ... } from '@melodicdev/core/routing';   // Router
import { ... } from '@melodicdev/core/signals';   // Signals
import { ... } from '@melodicdev/core/state';     // State management
import { ... } from '@melodicdev/core/template';  // Template utilities
import { ... } from '@melodicdev/core/testing';   // mount/flush/query for tests
import { ... } from '@melodicdev/core/devtools';  // dev-mode switch + in-page hook
```

### Component System (`src/components/`)

Components use the `@MelodicComponent` decorator and extend `HTMLElement` via `ComponentBase`:

```typescript
@MelodicComponent({
  selector: 'my-component',
  template: myTemplate,
  styles: myStyles,
  attributes: ['my-attr']   // or { open: 'boolean', offset: 'number' }
})
export class MyComponent {
  count = 0;

  onInit() { }
  onCreate() { }
  onRender() { }
  onDestroy() { }
  onPropertyChange(name, oldVal, newVal) { }
  onAttributeChange(name, oldVal, newVal) { }
}
```

**Lifecycle Hooks:**
- `onInit()` - Before DOM attachment, after property observation
- `onCreate()` - Once, the first time the element enters the DOM
- `onConnect()` - Every connect, including the first
- `onRender()` - After each render
- `onDisconnect()` - Every disconnect
- `onDestroy()` - Permanent removal (deferred teardown; a reconnect cancels it)
- `onAttributeChange(name, oldVal, newVal)` - Observed attribute changes
- `onPropertyChange(name, oldVal, newVal)` - Before property changes
- `onRouteChange(change)` - Routed component whose params, query string or resolved data changed while mounted

Hooks are **not** signal-tracked: reads there belong to your code, not the render.

**Important:** Properties prefixed with `_` are excluded from reactivity. Use `_` for private fields that should not trigger re-renders.

**Render tracking:** the template runs inside a signal effect, so **any** signal read while
rendering re-renders the component — a signal on an injected service, one nested in an
object or array, a computed from anywhere. A field named like a native `HTMLElement`
property (`hidden`, `title`, `id`, …) is not mirrored onto the element and warns in dev.

### Configuration (`src/config/`)

Environment-aware configuration with DI integration:

```typescript
import { defineConfig, provideConfig } from '@melodicdev/core/config';

const appConfig = defineConfig({
  base: { appName: 'My App', apiBaseURL: '/data' },
  prod: { apiBaseURL: 'https://api.example.com' },
});

// Monorepo: extend a shared config with app-specific overrides (deep-merged)
const dashboardConfig = defineConfig({
  extends: appConfig,
  base: { appName: 'Dashboard', dashboardRefreshMs: 30000 },
});

// Register in bootstrap
await bootstrap({
  providers: [provideConfig(dashboardConfig)],
});
```

**Key exports:** `defineConfig`, `provideConfig`, `APP_CONFIG` token, `environment`, `getEnvironment`, `Environment` type, `ConfigDefinition` interface

### Signals System (`src/signals/`)

Fine-grained reactive primitives:

```typescript
import { signal, computed, effect, untracked } from '@melodicdev/core/signals';

const count = signal(0);
const doubled = computed(() => count() * 2); // lazy + read-only: .set()/.update() throw

// Runs immediately, then again whenever a signal it read changes. Created in a
// component it is destroyed with that component; elsewhere call ref.destroy().
const ref = effect(() => {
  console.log('Count:', count());
});

count.set(5);        // Triggers effect
count.update(n => n + 1);
```

### Routing System (`src/routing/`)

Client-side routing with guards and resolvers:

```typescript
import { RouterService, RouterOutletComponent, RouterLinkComponent, provideRouter } from '@melodicdev/core/routing';
// Register via bootstrap: providers: [provideRouter()] — installs history events idempotently.
// The full match→guards→resolvers→commit pipeline runs in RouterService (incl. popstate);
// outlets render the committed route.

// `component` is the custom element TAG NAME, and activation guards go in
// `canActivate` (`canDeactivate` for leave guards).
const routes: IRoute[] = [
  { path: '', component: 'home-page' },
  { path: 'users/:id', component: 'user-detail', canActivate: [authGuard] },
  { path: '**', component: 'not-found-page' }
];

// Navigation. Paths are root-relative: navigate('about') means '/about'. It never
// rejects — check result.success (a URL on another origin resolves success: false).
router.navigate('/users/123', { scrollToTop: true });
// A route's `redirectTo` keeps the query string and fragment.

// Reactive route state (signals): params, queryParams, resolvedData, events.
// Reading router.params() in a template re-renders on /users/1 → /users/2,
// where the component stays mounted and onCreate does not run again.
```

### Forms System (`src/forms/`)

Reactive forms built on a single `AbstractControl` base. Concrete classes: `FormControl`, `FormGroup`, `FormArray`. Components that hold an `AbstractControl` field auto-subscribe to its `value` and `state` signals — no manual `SignalEffect` wiring.

```typescript
import { createFormControl, createFormGroup, Validators } from '@melodicdev/core/forms';

const form = createFormGroup({
  email: createFormControl<string>('', { validators: [Validators.required, Validators.email] }),
  password: createFormControl<string>('', { validators: [Validators.required] })
});

form.value();    // { email: '', password: '' } (Signal)
form.valid();    // boolean (Signal)
form.errors();   // group-level validation errors (Signal)
```

Bind controls to elements with `:formControl`, or bind a bare signal two-way with
`:model=${this.query}`. Disabled controls are excluded from validity as well as from
`value()`, but `setValue` / `patchValue` still write to them. `updateOn` governs when the
VIEW writes to the model; a programmatic `setValue` always validates. Validator messages auto-populate the `error` attribute on form components
when touched + invalid:

```typescript
html`<ml-input label="Email" :formControl=${form.get('email')}></ml-input>`;
```

See `docs/FORMS.md` for the full guide (validators, message overrides, FormArray, adapters).

### HTTP Module (`src/http/`)

HTTP client with interceptors. Register a shared `HttpClient` via `provideHttp` in bootstrap, then inject it with `@Service(HttpClient)`:

```typescript
import { provideHttp, HttpClient } from '@melodicdev/core/http';

// bootstrap
await bootstrap({
  providers: [
    provideHttp({ baseURL: '/api' }, {
      request: [authInterceptor],
      response: [errorInterceptor]
    })
  ]
});

// in a component/service
@Service(HttpClient) private _http!: HttpClient;
const response = await this._http.get<User[]>('/users');
const users = response.data;
```

`defaultHeaders` and `credentials` set on the client are sent only to the `baseURL` origin
and the page origin; `allowCrossOriginDefaults: true` sends them everywhere. Per-request
options: `signal`, `timeout`, `responseType` (`'json' | 'text' | 'blob' | 'arrayBuffer'`).

### Dependency Injection (`src/injection/`)

```typescript
import { Injectable, Inject } from '@melodicdev/core/injection';

@Injectable()
class MyService {
  constructor(@Inject(OtherService) private other: OtherService) {}
}
```

### State Management (`src/state/`)

Redux-style state with signals. Register state, reducers, and effects via `provideRX` in bootstrap, then inject `SignalStoreService` to dispatch/select:

```typescript
import { provideRX, SignalStoreService, createAction, createReducer, createState } from '@melodicdev/core/state';

// bootstrap
await bootstrap({
  providers: [provideRX(appState, appReducers, appEffects, /* debug */ false)]
});

// in a component
@Service(SignalStoreService) private _store!: SignalStoreService<AppState>;
const count = this._store.select('count', (count) => count); // Signal — (slice key, selector over that slice)
this._store.dispatch(increment());
```

## Template System (`src/template/`)

**Parse-once, update-forever strategy:**

```typescript
import { html, render } from '@melodicdev/core';

const template = (name: string) => html`
  <div class="greeting">Hello, ${name}!</div>
  <button @click=${handleClick}>Click me</button>
  <input .value=${inputValue} />
`;
```

**Binding types:**
- `${value}` - Text interpolation
- `@event=${handler}` - Event binding
- `.property=${value}` - Property binding
- `attribute=${value}` - Attribute binding

**Built-in directives:**
- `repeat(items, keyFn, template)` - Keyed list rendering
- `when(condition, template)` - Conditional rendering
- `classMap({ class: boolean })` - Dynamic CSS classes
- `styleMap({ prop: value })` - Dynamic inline styles
- `unsafeHTML(htmlString)` - Raw HTML rendering
- `live(value)` - Property binding compared against the DOM's current value (user-editable fields)

---

## Melodic Components Library

Located in `packages/melodic-components/`. Full documentation in `packages/melodic-components/docs/`.

### Component Import Paths

```typescript
// Register a component's custom element
import '@melodicdev/components/button';
import '@melodicdev/components/table';
// etc.

// Theme system
import { applyTheme, toggleTheme, injectTheme, createBrandTheme } from '@melodicdev/components/theme';

// Utilities (positioning, a11y, virtual scroll, styles)
import { computePosition, focusTrap, announce, VirtualScroller, resetStyles } from '@melodicdev/components/utils';

// Event/DOM directives
import { clickOutside } from '@melodicdev/components/utils';
import { tooltipDirective } from '@melodicdev/components/directives';

// Misc functions
import { newID } from '@melodicdev/components/functions';

// Design token objects (for JS use)
import { breakpoints, colorTokens, allTokens, tokensToCss } from '@melodicdev/components/theme';
```

### Available Components

**Forms:** `ml-button`, `ml-button-group`, `ml-input`, `ml-textarea`, `ml-checkbox`, `ml-radio`, `ml-radio-group`, `ml-radio-card-group`, `ml-toggle`, `ml-select`, `ml-autocomplete`, `ml-slider`, `ml-date-picker`, `ml-time-picker`, `ml-date-time-picker`, `ml-file-upload`, `ml-form-field`

**Pages:** `ml-login-page`, `ml-signup-page`, `ml-dashboard-page`

**Feedback:** `ml-spinner`, `ml-alert`, `ml-progress`, `ml-toast` (+ `ToastService`)

**Foundation:** `ml-card`, `ml-divider`, `ml-stack`, `ml-container`

**Data Display:** `ml-avatar`, `ml-badge`, `ml-badge-group`, `ml-tag`, `ml-list`, `ml-list-item`, `ml-activity-feed`, `ml-activity-feed-item`, `ml-table`, `ml-data-grid`, `ml-calendar-view`, `ml-stat-card`, `ml-profile-card`

**Navigation:** `ml-tabs`, `ml-tab`, `ml-tab-panel`, `ml-breadcrumb`, `ml-breadcrumb-item`, `ml-pagination`, `ml-sidebar`, `ml-sidebar-group`, `ml-sidebar-item`, `ml-steps`, `ml-step`, `ml-step-panel`

**Overlays:** `ml-dialog` (+ `DialogService`), `ml-drawer`, `ml-popover`, `ml-dropdown`, `ml-dropdown-item`, `ml-dropdown-group`, `ml-dropdown-separator`, `ml-tooltip`

**Sections:** `ml-app-shell`, `ml-page-header`, `ml-hero-section`, `ml-page-section`

**General:** `ml-icon` (Phosphor Icons via font ligatures)

### Theme System

Token-based CSS custom property system with light/dark/system mode and custom theme support.

```typescript
import { applyTheme, toggleTheme, injectTheme, createBrandTheme } from '@melodicdev/components/theme';

// Built-in modes — applyTheme handles setAttribute internally
applyTheme('light');   // data-theme="light"
applyTheme('dark');    // data-theme="dark"
applyTheme('system');  // follows OS preference, auto-updates

toggleTheme();         // flip between light and dark

// Named custom theme (manual setAttribute required — do NOT also call applyTheme)
injectTheme('brand', {
  '--ml-color-primary':       '#7c3aed',
  '--ml-color-primary-hover': '#6d28d9',
});
document.documentElement.setAttribute('data-theme', 'brand');

// Brand color convenience helper
const css = createBrandTheme('brand', { primary: '#7c3aed', secondary: '#6b7280' });
```

**Token categories:** colors (semantic + primitive palette), typography, spacing (4px scale), shadows, borders/radius, breakpoints, transitions

**Every global token a component reads must exist in the theme.** `tests/theme/undefined-tokens.test.ts` fails on a `var(--ml-x)` with no fallback whose token is defined nowhere. `--ml-color-error`, `--ml-color-surface-hover`, `--ml-color-text-tertiary` and seven others are aliases of the canonical tokens (`danger`, `surface-raised`, `text-muted`, …); prefer the canonical names in new code.

**IMPORTANT:** `applyTheme` and named themes via `setAttribute` are mutually exclusive. Calling `applyTheme` after setting a custom `data-theme` will overwrite it.

### Virtual Scrolling

`ml-table` and `ml-data-grid` support virtual scrolling via the `virtual` attribute. The parent element must have a defined height.

```html
<div style="height: 500px;">
  <ml-table virtual .rows=${rows} .columns=${cols}></ml-table>
</div>

<div style="height: 500px;">
  <ml-data-grid virtual .rows=${rows} .columns=${cols}></ml-data-grid>
</div>
```

The underlying `VirtualScroller` class is exported from `@melodicdev/components/utils` for use in custom components.

### Key Utilities

```typescript
import { computePosition, autoUpdate, offset, flip, shift, arrow } from '@melodicdev/components/utils';
import { focusTrap, createFocusTrap, getFocusableElements, announce } from '@melodicdev/components/utils';
import { focusVisible, isFocusVisible } from '@melodicdev/components/utils';
import { clickOutside } from '@melodicdev/components/utils';
import { VirtualScroller } from '@melodicdev/components/utils';
import { resetStyles, visuallyHiddenStyles, componentBaseStyles } from '@melodicdev/components/utils';
import { newID } from '@melodicdev/components/functions';
```

See `packages/melodic-components/docs/utilities.md` and `packages/melodic-components/docs/directives-and-functions.md` for full API details.

### Component File Structure

```
component-name/
├── index.ts                     # Barrel export
├── component-name.component.ts  # Component class (@MelodicComponent)
├── component-name.template.ts   # HTML template function
├── component-name.styles.ts     # CSS styles (css tagged template)
└── component-name.types.ts      # Shared types (optional)
```

Multi-component directories (e.g. tabs, sidebar, steps) use the same pattern with one file per element and a shared `index.ts` barrel.

### Adding a New Component Checklist

1. Create files in `packages/melodic-components/src/components/<category>/<name>/`
2. Add `<name>/index.ts` barrel exports
3. Add `"./name"` export entry to `packages/melodic-components/package.json`
4. Add path alias to `tsconfig.json`
5. Add Vite alias to `vite.config.demo.ts`
6. Add `import '@melodicdev/components/name'` to `web/demo/main.ts`
7. Add nav link + demo section to `web/demo/components/demo-app/demo-app.template.ts`

### Component CSS Custom Properties (Required)

Every component **must** expose component-scoped CSS custom properties for all visual properties. Rules read these properties with the default as the `var()` fallback, never global tokens directly and never a `:host` declaration. This lets consumers customize individual components without overriding global tokens, and lets a value set on any ancestor (a wrapping element's `:host`) inherit into the component — a `:host { --ml-button-bg: … }` declaration would shadow that inherited value.

**Pattern:**
```css
/*
 * Tokens. Rules read each one with its default as the var() fallback,
 * so a value set on the element or inherited from any ancestor wins.
 *
 * Colors
 * --ml-button-bg: var(--ml-color-primary)
 * --ml-button-color: var(--ml-color-text-inverse)
 * --ml-button-hover-bg: var(--ml-color-primary-hover)
 *
 * Shape
 * --ml-button-radius: var(--ml-radius)
 * --ml-button-transition-duration: var(--ml-duration-150)
 */

:host {
    display: inline-block;
}
.ml-button {
    background-color: var(--ml-button-bg, var(--ml-color-primary));
    color: var(--ml-button-color, var(--ml-color-text-inverse));
    border-radius: var(--ml-button-radius, var(--ml-radius));
}
.ml-button:hover {
    background-color: var(--ml-button-hover-bg, var(--ml-color-primary-hover));
}
```

**Rules:**
- Naming: `--ml-{component}-{state?}-{property}` (states: hover, active, focus, disabled, checked)
- Do NOT declare a token on the plain `:host` block; a test in `packages/melodic-components/tests/components/token-inheritance.test.ts` fails if a rule-read token is. The only exception is a token read by the component's JavaScript instead of a rule (drawer timing, app-shell breakpoint).
- A token whose default is another component token nests the fallback: `var(--ml-button-hover-border-color, var(--ml-button-hover-bg, var(--ml-color-primary-hover)))`
- Variant and size classes must never declare or bypass the public token. They set a private `--_ml-{component}-{property}` from a per-variant token, and the rule reads public, then private, then default: `.ml-button--secondary { --_ml-button-bg: var(--ml-button-secondary-bg, var(--ml-color-surface)); }` with `background-color: var(--ml-button-bg, var(--_ml-button-bg, var(--ml-color-primary)))`
- Every element with a class in a template also carries `part="…"`: `base` for the outermost, otherwise the BEM element name. List them in `docs/styling.md`
- Expose `border-width` and `border-color` separately, not the full shorthand
- Expose transitions as `--ml-{component}-transition-duration` and `--ml-{component}-transition-easing`
- Do NOT expose structural properties (display, overflow, position, flex-direction)
- List every token with its default in the comment block at the top of the styles file, grouped by section
- No inline styles for layout — the component's shadow DOM handles all slot layout

---

## CLI Tool

```bash
# Initialize new project
melodic init <dir> [--monorepo] [--app-name <name>]   # alias: create; --app-name defaults to `app`, monorepo only

# Add to existing project
melodic add app <name> [--dir apps]       # --dir may be nested (packages/apps)
melodic add lib <name> [--dir libs]
melodic add config [--path .]
melodic add testing [--path .]            # Vitest + happy-dom + a mount()/flush() example test

# Generate code (alias: melodic g)
melodic generate component <name>            [--path src/components]
melodic generate directive <name>            [--path src/directives]
melodic generate attribute-directive <name>  [--path src/directives]
melodic generate service <name>              [--path src/services]
melodic generate interceptor <name>          [--path src/http/interceptors]
melodic generate guard <name>                [--path src/guards]
melodic generate resolver <name>             [--path src/resolvers]
melodic generate class <name>                [--path src]

melodic version
```

- `--dry-run` and `--force` belong to `generate` only. `init`/`add` refuse `--dry-run` and warn on `--force`.
- Names are kebab-cased (runs of hyphens, underscores and spaces collapse to one hyphen) and must then match `^[a-z][a-z0-9]*(-[a-z0-9]+)*$`; `generate directive` also refuses JavaScript reserved words (`delete`, `new`, …).
- `generate --path` and `add app|lib --dir` must stay inside the project, including through symlinks. `add config|testing --path` names the project directory to operate on, like `init <dir>`.
- Every CLI change needs a test in `packages/cli/tests/`; CI also scaffolds real projects, runs every generator and type-checks the result.

**Templates:** `app-basic`, `lib-basic`, `monorepo-basic`, `monorepo-app`

## TypeScript Configuration

- `experimentalDecorators: true` - Required for decorators
- `emitDecoratorMetadata: true` - Set in this repo's tsconfig but **not required**: nothing reads `design:*` metadata, and the CLI templates omit it
- `useDefineForClassFields: false` - Ensures decorator field behavior
- `verbatimModuleSyntax: true` - Requires `import type` for type-only imports

## Documentation Files

Top-level references:
- `USING_MELODIC.md` - For projects that build on Melodic: recommended patterns, rules, mistakes to avoid. Other projects reference this file; keep it current when public behaviour changes
- `MELODIC_FRAMEWORK.md` - Every `@melodicdev/core` API in one file
- `MELODIC_COMPONENTS.md` - Every `ml-*` component, token and utility in one file
- `MIGRATION.md` / `CHANGELOG.md` - Per-version behaviour changes

Core framework docs in `/docs/`:
- `API_SURFACE.md` - Every export, grouped application / extension / internal
- `CONFIG.md` - Configuration and environment management
- `COMPONENT_SYSTEM.md` - Component creation and lifecycle
- `TEMPLATE_SYSTEM.md` - Template syntax and directives
- `SIGNALS.md` - Reactive signals system
- `ROUTING.md` - Router configuration and navigation
- `FORMS.md` - Forms and validation
- `HTTP.md` - HTTP client usage
- `INJECTION.md` - Dependency injection
- `BOOTSTRAP.md` - App initialization
- `STATE.md` - State management
- `TESTING.md` - `@melodicdev/core/testing`, mounting and flushing components
- `CODING_PRACTICES.md` - Code standards and ESLint

Component library docs in `packages/melodic-components/docs/`:
- `theming.md` - Token system, theme API, dark mode, custom themes
- `styling.md` - Restyling components: tokens, variant tokens, `::part()` names
- `utilities.md` - Positioning, accessibility, virtual scroll, style utilities
- `directives-and-functions.md` - clickOutside, newID, token objects
- `components/forms.md`
- `components/foundation.md`
- `components/feedback.md`
- `components/data-display.md`
- `components/navigation.md`
- `components/overlays.md`
- `components/sections.md`
- `components/pages.md`

## Git Commit Preferences

- **Do not add Claude as co-author** on commits (no `Co-Authored-By` line)
- **Do not auto-commit** — never commit changes unless explicitly asked

## Testing

Unit tests are located in `/tests/unit/` covering signals, templates, routing, HTTP, state, and component lifecycle.

```bash
npm test
```

## Notes for Development

- **Directive state caching:** Custom directives should always return state from render functions
- **Property observation:** The `observe()` method preserves existing getters/setters on component properties
- **Shadow DOM styling:** All components use Shadow DOM. External styles reach internals via CSS custom properties (tokens) and `::part()`. Override tokens on the host element or a parent selector.
- **Virtual scroll layout:** When using the `virtual` attribute on `ml-table` or `ml-data-grid`, the parent must have a defined height. The host uses `:host([virtual]) { height: 100% }` so it fills that container via a flex column layout.
- **`ml-list` virtual scrolling:** `ml-list` uses `<slot>` for composition and cannot support virtual scrolling — use `ml-table` or `ml-data-grid` for large virtualized datasets.
- **Overlays:** Popover and dropdown use the Popover API + `computePosition`/`autoUpdate` from `utils/positioning/`; tooltip uses the same positioning but is a fixed-position element (`--ml-tooltip-z-index`), not a popover. Import `Placement` type from `../../../types/index.js` in component files.

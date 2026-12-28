# Forms Components

- [ml-button](#ml-button)
- [ml-button-group](#ml-button-group)
- [ml-input](#ml-input)
- [ml-textarea](#ml-textarea)
- [ml-checkbox](#ml-checkbox)
- [ml-radio / ml-radio-group](#ml-radio--ml-radio-group)
- [ml-radio-card-group / ml-radio-card](#ml-radio-card-group--ml-radio-card)
- [ml-toggle](#ml-toggle)
- [ml-select](#ml-select)
- [ml-autocomplete](#ml-autocomplete)
- [ml-slider](#ml-slider)
- [ml-date-picker](#ml-date-picker)
- [ml-date-time-picker](#ml-date-time-picker)
- [ml-time-picker](#ml-time-picker)
- [ml-form-field](#ml-form-field)
- [ml-file-upload](#ml-file-upload)

## FormControl integration

Every error-bearing form component (`ml-input`, `ml-textarea`, `ml-select`, `ml-autocomplete`, `ml-checkbox`, `ml-toggle`, `ml-radio-group`, `ml-radio-card-group`, `ml-button-group`, `ml-slider`, `ml-date-picker`, `ml-time-picker`, `ml-date-time-picker`, `ml-file-upload`) registers an adapter at import time and works with the `:formControl` directive from `@melodicdev/core/forms`.

```ts
html`<ml-input label="Email" :formControl=${form.get('email')}></ml-input>`;
```

When the bound control is touched and invalid, the resolved validator message is written to the host's `error` attribute automatically — no per-field `error=${...}` binding required. Setting `error` manually still works for non-FormControl usage.

**Accessible names:** every form component is named by its `label`. Without one, an `aria-label` on the element is forwarded to the control inside it — use it for icon-only buttons and unlabelled fields: `<ml-button aria-label="Close"><ml-icon icon="x"></ml-icon></ml-button>`.

See `docs/FORMS.md` in the core for the full forms guide (validators, message overrides, FormGroup/FormArray, custom adapters).

---

## ml-button

```ts
import '@melodicdev/components/button';
```

```html
<ml-button variant="primary">Save</ml-button>
<ml-button variant="outline" size="sm">Cancel</ml-button>
<ml-button variant="danger" loading>Deleting...</ml-button>
<ml-button variant="ghost" full-width>
  <ml-icon slot="icon-start" icon="plus"></ml-icon>
  Add item
</ml-button>
```

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `variant` | `'primary'` \| `'secondary'` \| `'outline'` \| `'ghost'` \| `'danger'` \| `'link'` | `'primary'` | Visual style |
| `size` | `'xs'` \| `'sm'` \| `'md'` \| `'lg'` \| `'xl'` | `'md'` | Button size |
| `type` | `'button'` \| `'submit'` \| `'reset'` | `'button'` | HTML button type |
| `disabled` | `boolean` | `false` | Disable the button |
| `loading` | `boolean` | `false` | Show loading spinner, disables click |
| `fullWidth` | `boolean` | `false` | Stretch to container width (attribute: `full-width`) |

**Slots:** `default` (label text), `icon-start` (left icon), `icon-end` (right icon)

**Events:** `ml:click`

---

## ml-button-group

A group of connected toggle buttons for single or multiple selection.

```ts
import '@melodicdev/components/button-group';
```

```html
<!-- Single selection (toolbar view switcher) -->
<ml-button-group value="list" @ml:change=${e => this.view = e.detail.value}>
  <ml-button-group-item value="list" icon="list">List</ml-button-group-item>
  <ml-button-group-item value="grid" icon="grid-four">Grid</ml-button-group-item>
  <ml-button-group-item value="map" icon="map-pin">Map</ml-button-group-item>
</ml-button-group>

<!-- Multiple selection (text formatting) -->
<ml-button-group multiple variant="solid">
  <ml-button-group-item value="bold" icon="text-bolder"></ml-button-group-item>
  <ml-button-group-item value="italic" icon="text-italic"></ml-button-group-item>
  <ml-button-group-item value="underline" icon="text-underline"></ml-button-group-item>
</ml-button-group>
```

**ml-button-group:**

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `value` | `string` | `''` | Active value (single mode) |
| `values` | `string[]` | `[]` | Active values (multiple mode) |
| `variant` | `'outline'` \| `'solid'` | `'outline'` | Active item style — `outline` uses gray, `solid` uses primary color |
| `size` | `ControlSize` (`sm`, `md`, `lg`) | `'md'` | Group size |
| `disabled` | `boolean` | `false` | Disable entire group |
| `multiple` | `boolean` | `false` | Allow multiple selections |

**Events:** `ml:change` — single: `{ value: string }`, multiple: `{ values: string[] }`

**ml-button-group-item:**

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `value` | `string` | `''` | Item identifier |
| `icon` | `string` | `''` | Optional Phosphor icon |
| `disabled` | `boolean` | `false` | Disable this item |

**Slots:** `default` (label — can be omitted for icon-only items)

---

## ml-input

```ts
import '@melodicdev/components/input';
```

```html
<ml-input label="Email" type="email" placeholder="you@example.com" hint="We'll never share your email."></ml-input>

<ml-input label="Search" error="No results found">
  <ml-icon slot="prefix" icon="magnifying-glass"></ml-icon>
</ml-input>
```

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `type` | `'text'` \| `'email'` \| `'password'` \| `'number'` \| `'tel'` \| `'url'` \| `'search'` | `'text'` | Input type |
| `value` | `string` | `''` | Current value |
| `placeholder` | `string` | `''` | Placeholder text |
| `label` | `string` | `''` | Label text |
| `hint` | `string` | `''` | Hint text below input |
| `error` | `string` | `''` | Error message (shows error state) |
| `size` | `ControlSize` (`sm`, `md`, `lg`) | `'md'` | Input size |
| `disabled` | `boolean` | `false` | Disable the input |
| `readonly` | `boolean` | `false` | Read-only |
| `required` | `boolean` | `false` | Required indicator |
| `autocomplete` | `string` | `'off'` | HTML autocomplete |

**Slots:** `prefix` (left decoration), `suffix` (right decoration)

**Events:** `ml:input` `{ value }`, `ml:change` `{ value }`, `ml:focus`, `ml:blur`

**Key CSS Custom Properties:**

| Property | Default | Description |
|----------|---------|-------------|
| `--ml-input-bg` | `var(--ml-color-input-bg)` | Input background |
| `--ml-input-color` | `var(--ml-color-text)` | Text color |
| `--ml-input-border-color` | `var(--ml-color-border-strong)` | Border color |
| `--ml-input-focus-border-color` | `var(--ml-color-primary)` | Focus border color |
| `--ml-input-focus-shadow` | `var(--ml-shadow-focus-ring)` | Focus ring shadow |
| `--ml-input-focus-inset-shadow` | `none` | Additional inset shadow on focus (composited with focus-shadow) |

---

## ml-textarea

```ts
import '@melodicdev/components/textarea';
```

```html
<ml-textarea
  label="Message"
  placeholder="Type your message..."
  rows="5"
  max-length="500"
  @ml:change=${this.handleChange}
></ml-textarea>
```

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `value` | `string` | `''` | Current value |
| `placeholder` | `string` | `''` | Placeholder text |
| `label` | `string` | `''` | Label text |
| `hint` | `string` | `''` | Hint text |
| `error` | `string` | `''` | Error message |
| `size` | `ControlSize` (`sm`, `md`, `lg`) | `'md'` | Size variant |
| `rows` | `number` | `3` | Visible text lines |
| `maxLength` | `number` | `0` | Character limit (attribute: `max-length`; 0 = unlimited) |
| `disabled` | `boolean` | `false` | Disable textarea |
| `readonly` | `boolean` | `false` | Read-only |
| `required` | `boolean` | `false` | Required indicator |
| `resize` | `boolean` | `false` | Allow vertical resize handle |

**Events:** `ml:input` `{ value }`, `ml:change` `{ value }`, `ml:focus`, `ml:blur`

A character counter appears automatically when `maxLength` is set.

**Key CSS Custom Properties:**

| Property | Default | Description |
|----------|---------|-------------|
| `--ml-textarea-focus-shadow` | `var(--ml-shadow-focus-ring)` | Focus ring shadow |
| `--ml-textarea-focus-inset-shadow` | `none` | Additional inset shadow on focus (composited with focus-shadow) |

---

## ml-checkbox

```ts
import '@melodicdev/components/checkbox';
```

```html
<ml-checkbox label="Accept terms" hint="You must agree to continue"></ml-checkbox>

<!-- Indeterminate (e.g. select-all) -->
<ml-checkbox label="Select all" .indeterminate=${someSelected}></ml-checkbox>
```

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `label` | `string` | `''` | Label text |
| `hint` | `string` | `''` | Hint text |
| `size` | `ControlSize` (`sm`, `md`, `lg`) | `'md'` | Checkbox size |
| `checked` | `boolean` | `false` | Checked state |
| `indeterminate` | `boolean` | `false` | Indeterminate state |
| `disabled` | `boolean` | `false` | Disabled state |

**Events:** `ml:change` `{ checked: boolean }`

---

## ml-radio / ml-radio-group

```ts
import '@melodicdev/components/radio';
```

```html
<ml-radio-group
  label="Preferred contact"
  name="contact"
  value="email"
  @ml:change=${this.handleChange}
>
  <ml-radio value="email" label="Email"></ml-radio>
  <ml-radio value="phone" label="Phone"></ml-radio>
  <ml-radio value="mail" label="Mail" disabled></ml-radio>
</ml-radio-group>
```

**ml-radio-group:**

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `label` | `string` | `''` | Group label |
| `name` | `string` | `''` | Form field name |
| `value` | `string` | `''` | Selected value |
| `hint` | `string` | `''` | Hint text |
| `error` | `string` | `''` | Error message |
| `orientation` | `'horizontal'` \| `'vertical'` | `'vertical'` | Layout direction |
| `disabled` | `boolean` | `false` | Disable all radios |
| `required` | `boolean` | `false` | Required indicator |

**Events:** `ml:change` `{ value: string }`

**ml-radio:**

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `value` | `string` | `''` | Radio value |
| `label` | `string` | `''` | Label text |
| `hint` | `string` | `''` | Hint text |
| `size` | `ControlSize` (`sm`, `md`, `lg`) | `'md'` | Size variant |
| `checked` | `boolean` | `false` | Checked state |
| `disabled` | `boolean` | `false` | Disabled state |

**Events:** `ml:change` `{ value, checked }`

---

## ml-radio-card-group / ml-radio-card

Card-style radio selection. Great for pricing plans, plan selection, or any scenario where you want visually prominent options.

```ts
import '@melodicdev/components/radio-card-group';
```

```html
<ml-radio-card-group value="basic" label="Select a plan" @ml:change=${e => this.plan = e.detail.value}>
  <ml-radio-card
    value="basic"
    label="Basic"
    description="Up to 5 users"
    detail="$10/mo"
    icon="user"
  ></ml-radio-card>
  <ml-radio-card
    value="pro"
    label="Business"
    description="Up to 50 users"
    detail="$25/mo"
    icon="users"
  ></ml-radio-card>
  <ml-radio-card
    value="enterprise"
    label="Enterprise"
    description="Unlimited users"
    detail="Custom"
    icon="buildings"
    disabled
  ></ml-radio-card>
</ml-radio-card-group>
```

**ml-radio-card-group:**

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `value` | `string` | `''` | Selected card value |
| `label` | `string` | `''` | Group label |
| `hint` | `string` | `''` | Hint text |
| `error` | `string` | `''` | Error message |
| `orientation` | `'vertical'` \| `'horizontal'` | `'vertical'` | Layout direction |
| `disabled` | `boolean` | `false` | Disable all cards |
| `required` | `boolean` | `false` | Required indicator |

**Events:** `ml:change` `{ value: string }`

**ml-radio-card:**

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `value` | `string` | `''` | Card value identifier |
| `label` | `string` | `''` | Primary label |
| `description` | `string` | `''` | Supporting text below label |
| `detail` | `string` | `''` | Right-aligned detail text (e.g. price) |
| `icon` | `string` | `''` | Optional Phosphor icon |
| `disabled` | `boolean` | `false` | Disable this card |

**Slots:** `default` (additional content below label/description)

---

## ml-toggle

```ts
import '@melodicdev/components/toggle';
```

```html
<ml-toggle label="Dark mode" hint="Toggle dark theme" @ml:change=${this.handleToggle}></ml-toggle>
```

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `label` | `string` | `''` | Label text |
| `hint` | `string` | `''` | Hint text |
| `size` | `ControlSize` (`sm`, `md`, `lg`) | `'md'` | Toggle size |
| `checked` | `boolean` | `false` | On/off state |
| `disabled` | `boolean` | `false` | Disabled state |

**Events:** `ml:change` `{ checked: boolean }`

---

## ml-select

```ts
import '@melodicdev/components/select';
```

```html
<!-- Single select -->
<ml-select
  label="Country"
  placeholder="Choose a country"
  .options=${countryOptions}
  @ml:change=${this.handleChange}
></ml-select>

<!-- Multi-select -->
<ml-select
  label="Tags"
  multiple
  .options=${tagOptions}
  .values=${selectedTags}
  @ml:change=${this.handleMultiChange}
></ml-select>
```

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `label` | `string` | `''` | Label text |
| `placeholder` | `string` | `'Select an option'` | Placeholder |
| `hint` | `string` | `''` | Hint text |
| `error` | `string` | `''` | Error message |
| `size` | `Size` | `'md'` | Size variant |
| `disabled` | `boolean` | `false` | Disable the select |
| `required` | `boolean` | `false` | Required indicator |
| `multiple` | `boolean` | `false` | Multi-select mode |
| `value` | `string` | `''` | Selected value (single mode) |
| `values` | `string[]` | `[]` | Selected values (multi mode) |
| `options` | `SelectOption[]` | `[]` | Available options |

**SelectOption interface:**

```ts
interface SelectOption {
  value: string;
  label: string;
  icon?: string;        // Phosphor icon name
  disabled?: boolean;
  avatarUrl?: string;
  avatarAlt?: string;
}
```

**Events:**
- Single: `ml:change` `{ value, option }`
- Multi: `ml:change` `{ values, options, option }` (last toggled option is in `option`); removing a tag sends `{ values, options }` with no `option`
- `ml:open`, `ml:close`

**Methods:** `open()`, `close()`, `toggle()` — callable on the element (`selectEl.open()`) or through `.component`

**Keyboard navigation:**

| Key | Behavior |
|-----|----------|
| `Enter` / `Space` | Open the dropdown; while open, select the focused option |
| `ArrowDown` | Open the dropdown, or move focus to the next enabled option |
| `ArrowUp` | Move focus to the previous enabled option (does not open the dropdown) |
| `Home` / `End` | Focus the first / last enabled option |
| `Escape` | Close the dropdown |
| `Tab` | Close the dropdown and move focus on |
| Printable characters | Typeahead (see below) |

**Typeahead (type-to-jump):** typing jumps to the first enabled option whose label starts with the typed characters, matching native `<select>` behavior. Characters accumulate into a buffer that resets after 700ms of inactivity, so typing `m`, `i` matches *Michigan* while a pause between presses starts a new search. Repeated presses of the same letter cycle through that letter's matches (`m`, `m` → *Maine* → *Maryland* → ...), wrapping to the top. Matching is case-insensitive and skips disabled options.

- **Closed select:** the match is selected directly and `ml:change` fires, without opening the dropdown.
- **Open dropdown:** keyboard focus moves to the match and it scrolls into view; nothing is selected until `Enter`/`Space`.
- **Multi mode:** typeahead moves focus only — it never toggles values.
- Keystrokes inside the multi-select search input are ignored by typeahead; that input filters the option list instead.

**`value`, `values` and `multiple`:** the three are kept consistent whichever order they are set in.

- Turning `multiple` on carries the current `value` into `values` (unless `values` is already set, which is kept).
- Turning `multiple` off keeps the first of `values` as `value` and empties `values`.
- In multiple mode, assigning `value` adds it to `values`.
- In single mode, assigning a non-empty `values` mirrors its first entry onto `value`; `values = []` leaves `value` unchanged.
- `values` accepts an array or a comma-separated string (`"us, ca"`); duplicates are removed.

**Accessibility:** the hint or error is announced as the control's description, and `error` / `required` are exposed as `aria-invalid` / `aria-required`. In `multiple` mode the search input is the combobox and the single tab stop.

Multi-select shows selected items as inline tags with search filtering.

**Key CSS Custom Properties:**

| Property | Default | Description |
|----------|---------|-------------|
| `--ml-select-focus-shadow` | `var(--ml-shadow-focus-ring)` | Focus ring shadow |
| `--ml-select-focus-inset-shadow` | `none` | Additional inset shadow on focus (composited with focus-shadow) |

---

## ml-autocomplete

Typeahead/autocomplete input with dropdown suggestions. Supports static option lists or async search via a promise-returning function. Single and multi-select modes.

```ts
import '@melodicdev/components/autocomplete';
```

```html
<!-- Static options -->
<ml-autocomplete
  label="Country"
  placeholder="Search countries..."
  .options=${countryOptions}
  @ml:change=${this.handleChange}
></ml-autocomplete>

<!-- Async search -->
<ml-autocomplete
  label="Search users"
  placeholder="Type to search..."
  .searchFn=${async (query) => fetch(`/api/users?q=${query}`).then(r => r.json())}
  .debounce=${300}
></ml-autocomplete>

<!-- Multi-select -->
<ml-autocomplete
  label="Assign users"
  multiple
  .options=${userOptions}
  .values=${selectedUsers}
  @ml:change=${this.handleMultiChange}
></ml-autocomplete>
```

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `label` | `string` | `''` | Label text |
| `placeholder` | `string` | `'Search'` | Placeholder text |
| `hint` | `string` | `''` | Hint text below input |
| `error` | `string` | `''` | Error message (shows error state) |
| `size` | `Size` | `'md'` | Component size |
| `disabled` | `boolean` | `false` | Disable the component |
| `required` | `boolean` | `false` | Required indicator |
| `multiple` | `boolean` | `false` | Enable multi-select mode |
| `value` | `string` | `''` | Selected value (single mode) |
| `values` | `string[]` | `[]` | Selected values (multi mode) |
| `options` | `AutocompleteOption[]` | `[]` | Static options list |
| `searchFn` | `AutocompleteSearchFn` | `null` | Async search function |
| `debounce` | `number` | `300` | Debounce ms for async search |
| `minChars` | `number` | `0` | Min characters before searching (0 = show on focus) |
| `showIcon` | `boolean` | `true` | Show search icon |
| `openOnFocus` | `boolean` | `true` | Open the dropdown when the input gains focus (attribute: `open-on-focus`; `open-on-focus="false"` turns it off) |
| `initialOption` | `AutocompleteOption \| null` | `null` | Label for a pre-set `value` when using `searchFn` |
| `initialOptions` | `AutocompleteOption[]` | `[]` | Labels for pre-set `values` when using `searchFn` |

**AutocompleteOption interface:**

```ts
interface AutocompleteOption {
  value: string;
  label: string;
  subtitle?: string;
  avatarUrl?: string;
  avatarAlt?: string;
  icon?: string;       // Phosphor icon name
  disabled?: boolean;
}

type AutocompleteSearchFn = (query: string) => Promise<AutocompleteOption[]>;
```

**Events:**
- Single: `ml:change` `{ value, option }`, or `{ value: '', option: null }` when cleared
- Multi: `ml:change` `{ values, options, option }`; clicking a tag's remove button sends `{ values, options }` with no `option`, and when `Backspace` removes the last tag the detail is `{ values, options, removedValue }`
- `ml:search` `{ query }` — emitted on input change
- `ml:search-error` `{ query, error }` — emitted when `searchFn` rejects
- `ml:open`, `ml:close`

**Methods:** `open()`, `close()` — callable on the element (`autocompleteEl.open()`) or through `.component`

Supports full keyboard navigation (`ArrowDown`/`ArrowUp` to navigate, `Enter` to select, `Escape` to close, `Backspace` removes last tag in multi mode). The highlighted option is scrolled into view as you arrow through a long list.

`value`, `values` and `multiple` are kept consistent in either order of assignment — see the note under `ml-select`.

---

## ml-slider

```ts
import '@melodicdev/components/slider';
```

```html
<ml-slider
  label="Volume"
  value="75"
  min="0"
  max="100"
  show-value
  @ml:change=${this.handleChange}
></ml-slider>
```

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `label` | `string` | `''` | Label text |
| `value` | `number` | `50` | Current value |
| `min` | `number` | `0` | Minimum value |
| `max` | `number` | `100` | Maximum value |
| `step` | `number` | `1` | Step increment |
| `size` | `ControlSize` (`sm`, `md`, `lg`) | `'md'` | Slider size |
| `disabled` | `boolean` | `false` | Disable slider |
| `showValue` | `boolean` | `false` | Show current value label (attribute: `show-value`) |
| `hint` | `string` | `''` | Hint text |
| `error` | `string` | `''` | Error message |

**Events:** `ml:input` `{ value }` (while dragging), `ml:change` `{ value }` (on release)

---

## ml-date-picker

Date input with a calendar dropdown. Stores and emits ISO 8601 date strings (`YYYY-MM-DD`).

```ts
import '@melodicdev/components/date-picker';
```

```html
<ml-date-picker
  label="Start date"
  value="2026-02-08"
  @ml:change=${e => this.startDate = e.detail.value}
></ml-date-picker>

<ml-date-picker
  label="Expiry date"
  placeholder="Pick a date"
  min="2026-01-01"
  max="2026-12-31"
  required
></ml-date-picker>
```

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `value` | `string` | `''` | Selected date (`YYYY-MM-DD`) |
| `placeholder` | `string` | `'Select date'` | Placeholder text |
| `label` | `string` | `''` | Field label |
| `hint` | `string` | `''` | Hint text |
| `error` | `string` | `''` | Error message |
| `size` | `'sm'` \| `'md'` \| `'lg'` | `'md'` | Input size |
| `disabled` | `boolean` | `false` | Disabled state |
| `required` | `boolean` | `false` | Required indicator |
| `min` | `string` | `''` | Earliest selectable date (`YYYY-MM-DD`) |
| `max` | `string` | `''` | Latest selectable date (`YYYY-MM-DD`) |
| `minYear` | `number` | current year − 120 | Earliest year the calendar's year picker can reach (attribute: `min-year`) |
| `maxYear` | `number` | current year + 10 | Latest year the calendar's year picker can reach (attribute: `max-year`) |
| `locale` | `string` | `''` | BCP 47 locale for the displayed and typed date format. Defaults to the browser's locale; an invalid tag falls back to it. When set, the calendar's month and weekday names use it too (English otherwise) |
| `weekStartsOn` | `number` | `0` | Day the calendar's weeks start on: `0` = Sunday, `1` = Monday, … (attribute: `week-starts-on`) |

**Events:** `ml:change` `{ value: string }` — emitted with the ISO date string when a date is selected

Keyboard support: `F4` or `Alt` + `ArrowDown` opens the calendar (as does clicking the field), `Escape` closes it and returns focus to the input.

Inside the calendar's day grid: arrow keys move by a day / a week and carry on into the previous or next month, `PageUp` / `PageDown` move by a month (`Shift` + `PageUp` / `PageDown` by a year), `Home` / `End` go to the start / end of the focused week. A move that would land on a date outside `min` / `max` is refused — focus stays where it is rather than skipping over the disabled dates.

Typed dates are accepted as `YYYY-MM-DD` or in the locale's own short format — whatever the field displays can be typed back, including formats such as `2001. 02. 03.` (ko-KR, hu-HU) and non-Latin digits. Dates are always Gregorian, also in locales that default to another calendar (th-TH, fa-IR).

---

## ml-date-time-picker

Combined date + time input. Without the `timezone` attribute it works exactly like an unzoned `YYYY-MM-DDTHH:mm` field. With `timezone` set to an IANA name, it anchors the wall-clock the user types to that zone and exposes the equivalent UTC instant on the `ml:change` event detail — useful for multi-tenant SaaS, calendar apps, and anything that stores datetimes server-side as UTC.

```ts
import '@melodicdev/components/date-time-picker';
```

**Naive (default — unchanged):**

```html
<ml-date-time-picker
  label="Event start"
  value="2026-02-08T09:30"
></ml-date-time-picker>
```

**Timezone-anchored:**

```html
<ml-date-time-picker
  label="Event start"
  timezone="America/Detroit"
  value="2026-04-27T13:00:00Z"
  timezone-label="short"
  viewer-hint
></ml-date-time-picker>
```

```ts
picker.addEventListener('ml:change', (e) => {
  // e.detail.value    — naive wall-clock the user sees: "2026-04-27T09:00"
  // e.detail.valueUtc — real UTC instant: "2026-04-27T13:00:00.000Z"
  // e.detail.timezone — "America/Detroit"
  fetch('/api/events', {
    method: 'POST',
    body: JSON.stringify({ startsAt: e.detail.valueUtc })
  });
});
```

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `value` | `string` | `''` | When `timezone` is unset: naive `YYYY-MM-DDTHH:mm`. When set: either a UTC ISO (`...Z` / `±HH:MM`) parsed as a real instant, or a naive string interpreted as wall-clock in `timezone`. |
| `timezone` | `string` | `''` | IANA zone name (e.g. `America/Detroit`). When set, the picker anchors values to this zone and emits `valueUtc`. |
| `timezone-label` | `'short' \| 'long' \| 'offset' \| 'none'` | `'short'` | How to render the trailing zone label: `EDT`, `Eastern Daylight Time`, `GMT-4`, or hidden. |
| `viewer-hint` | `boolean` | `false` | When the browser's UTC offset differs from `timezone` at the current value's instant, show a small subdued line below the input with the equivalent wall-clock in the viewer's zone. |
| `placeholder` | `string` | `'Select date and time'` | Placeholder text |
| `label` | `string` | `''` | Field label |
| `hint` | `string` | `''` | Hint text |
| `error` | `string` | `''` | Error message |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | Input size |
| `disabled` | `boolean` | `false` | Disabled state |
| `required` | `boolean` | `false` | Required indicator |
| `min-date` / `max-date` | `string` | `''` | Earliest / latest selectable date (`YYYY-MM-DD`) |
| `min-time` / `max-time` | `string` | `''` | Earliest / latest selectable time (`HH:mm`) |
| `step` | `number` | `15` | Passed to the inner time picker: `1` shows a seconds stepper and the time part becomes `HH:mm:ss`; any other value has no visible effect |
| `twelve-hour` | `boolean` | `true` | Use 12-hour time format |
| `locale` | `string` | `''` | Passed to the date picker: date format, month and weekday names |
| `week-starts-on` | `number` | `0` | Day the calendar's weeks start on: `0` = Sunday, `1` = Monday, … |

**Events:** `ml:change` — `{ value, date, time, valueUtc?, timezone? }`. `valueUtc` and `timezone` are present only when the `timezone` attribute is set.

**DST policy:** Spring-forward gaps (e.g. `2026-03-08T02:30:00` in `America/Detroit`) are interpreted as the post-jump wall clock (i.e. `03:30 EDT`). Fall-back ambiguities (e.g. `2026-11-01T01:30:00`) resolve to the FIRST occurrence (still-DST). This matches major calendar apps and RFC 5545 VTIMEZONE behavior.

---

## ml-time-picker

Time input with a popover selector (hour / minute steppers, an AM/PM toggle in 12-hour mode, and Now / OK buttons). Stores and emits 24-hour `HH:mm` (or `HH:mm:ss` when `step="1"`) strings; displays 12-hour AM/PM by default.

```ts
import '@melodicdev/components/time-picker';
```

```html
<ml-time-picker label="Start time" value="09:30"></ml-time-picker>

<!-- 24-hour display -->
<ml-time-picker label="Meeting" twelve-hour="false" value="14:00"></ml-time-picker>

<!-- Seconds precision -->
<ml-time-picker label="Precise" step="1"></ml-time-picker>

<!-- Constrained range -->
<ml-time-picker label="Delivery window" min="08:00" max="18:00"></ml-time-picker>
```

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `value` | `string` | `''` | Selected time (`HH:mm` or `HH:mm:ss`) |
| `placeholder` | `string` | `'Select time'` | Placeholder text |
| `label` | `string` | `''` | Field label |
| `hint` | `string` | `''` | Hint text |
| `error` | `string` | `''` | Error message |
| `size` | `'sm'` \| `'md'` \| `'lg'` | `'md'` | Input size |
| `disabled` | `boolean` | `false` | Disabled state |
| `required` | `boolean` | `false` | Required indicator |
| `min` | `string` | `''` | Earliest selectable time (`HH:mm`) |
| `max` | `string` | `''` | Latest selectable time (`HH:mm`) |
| `step` | `number` | `15` | `1` shows a seconds stepper and emits `HH:mm:ss`; any other value has no visible effect |
| `twelveHour` | `boolean` | `true` | 12-hour AM/PM display (attribute: `twelve-hour`) |

**Events:** `ml:change` `{ value: string }` — emitted when the time changes

Keyboard support: `Space`, `F4` or `Alt` + `ArrowDown` opens the popover (as does clicking the field), `Escape` closes it. A typed time outside `min` / `max` is not committed and reverts when the field loses focus; a `min` later than `max` describes a window over midnight.

Inside the popover, `ArrowUp` / `ArrowDown` in the hour, minute or second field step it by one and `Enter` confirms.

Registers a `:formControl` adapter at import time, so it participates in the reactive forms system like the other inputs.

---

## ml-form-field

Wrapper that adds a label, hint, error, and required indicator to any form control. The label names the control (unless the control already has a name of its own) and clicking it focuses the control, the hint and error text are exposed as the control's `aria-description`, and `aria-invalid` / `aria-required` are kept in sync with `error` / `required`.

```ts
import '@melodicdev/components/form-field';
```

```html
<!-- Wrap any control -->
<ml-form-field label="Username" hint="Choose a unique name" required>
  <ml-input placeholder="Enter username"></ml-input>
</ml-form-field>

<!-- Horizontal layout -->
<ml-form-field label="Notifications" orientation="horizontal">
  <ml-toggle></ml-toggle>
</ml-form-field>
```

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `label` | `string` | `''` | Label text |
| `hint` | `string` | `''` | Hint text below the control |
| `error` | `string` | `''` | Error message (shown together with `hint` when both are set) |
| `size` | `ControlSize` (`sm`, `md`, `lg`) | `'md'` | Field size |
| `orientation` | `'vertical'` \| `'horizontal'` | `'vertical'` | Layout direction |
| `disabled` | `boolean` | `false` | Disables the field and the slotted control. Clearing it re-enables only a control the field itself disabled |
| `required` | `boolean` | `false` | Required asterisk |

**Slots:** `default` (the wrapped form control)

---

## ml-file-upload

Drag-and-drop file selection area with client-side validation (accepted types, max size, max file count). Pair with `ml-file-upload-item` to render the selected-file list.

```ts
import '@melodicdev/components/file-upload';
```

```html
<ml-file-upload
  accept=".pdf,image/*"
  multiple
  max-size="5242880"
  max-files="5"
  @ml:change=${e => this.handleFiles(e.detail.files)}
  @ml:error=${e => this.showErrors(e.detail.errors)}
></ml-file-upload>

<!-- Selected-file list -->
<ml-file-upload-item
  name="report.pdf"
  size="1.2 MB"
  status="uploading"
  progress="60"
  @ml:dismiss=${e => this.remove(e)}
  @ml:retry=${e => this.retry(e)}
></ml-file-upload-item>
```

**ml-file-upload properties:**

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `accept` | `string` | `''` | Accepted types (extension, MIME, or `type/*` — same syntax as native `accept`) |
| `multiple` | `boolean` | `false` | Allow selecting multiple files |
| `maxSize` | `number` | `0` | Max size per file in bytes (attribute: `max-size`; `0` = unlimited) |
| `maxFiles` | `number` | `0` | Max number of files (attribute: `max-files`; `0` = unlimited) |
| `disabled` | `boolean` | `false` | Disabled state |
| `label` | `string` | `'Click to upload'` | Primary label text |
| `sublabel` | `string` | `'or drag and drop'` | Secondary label text |
| `hint` | `string` | `''` | Hint text |
| `error` | `string` | `''` | Error message |
| `icon` | `string` | `'cloud-arrow-up'` | Icon name |
| `files` | `File[]` | `[]` | The current valid selection (property only). Accumulates in `multiple` mode, otherwise holds the latest file. Settable, e.g. `[]` to reset |

**ml-file-upload methods:** `removeFile(file)` — removes a selected file and emits `ml:change`; callable on the element or through `.component`. `processFiles(files)` — validates and adds files as if the user had selected them; reachable only through the component instance (`uploadEl.component.processFiles(files)`).

**ml-file-upload events:**

- `ml:change` `{ files: File[], added: File[] }` after a selection/drop, `{ files: File[], removed: File[] }` after `removeFile()` — `files` is always the full current selection
- `ml:error` `{ errors: Array<{ type: 'accept' | 'max-size' | 'max-files'; file?: File; message: string }> }` — emitted when any file fails validation

**ml-file-upload-item properties:** `name`, `size` (display string), `status` (`'idle' | 'uploading' | 'complete' | 'error'`), `progress` (0–100), `error`, `file` (`File | null`, property only).

**ml-file-upload-item events:** `ml:dismiss` `{ name, file }` (`ml:remove` is a deprecated alias, fired alongside it), `ml:retry` `{ name, file }`.

Registers a `:formControl` adapter at import time, like the other form inputs. The control value is the `File[]` in `multiple` mode, or a single `File | null` otherwise.

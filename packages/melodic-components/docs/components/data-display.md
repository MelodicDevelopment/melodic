# Data Display Components

- [ml-avatar](#ml-avatar)
- [ml-badge](#ml-badge)
- [ml-badge-group](#ml-badge-group)
- [ml-tag](#ml-tag)
- [ml-list / ml-list-item](#ml-list--ml-list-item)
- [ml-activity-feed / ml-activity-feed-item](#ml-activity-feed--ml-activity-feed-item)
- [ml-stat-card](#ml-stat-card)
- [ml-profile-card](#ml-profile-card)
- [ml-table](#ml-table)
- [ml-data-grid](#ml-data-grid)
- [ml-calendar-view](#ml-calendar-view)

---

## ml-avatar

```ts
import '@melodicdev/components/avatar';
```

```html
<!-- Image -->
<ml-avatar src="https://example.com/photo.jpg" alt="Jane Doe" size="lg"></ml-avatar>

<!-- Initials fallback -->
<ml-avatar initials="JD" size="md"></ml-avatar>

<!-- Custom icon fallback -->
<ml-avatar rounded>
  <ml-icon icon="user"></ml-icon>
</ml-avatar>
```

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `src` | `string` | `''` | Image URL |
| `alt` | `string` | `''` | Alt text for the image |
| `initials` | `string` | `''` | Initials shown when no image (max 2 chars) |
| `size` | `'xs'` \| `'sm'` \| `'md'` \| `'lg'` \| `'xl'` | `'md'` | Avatar size |
| `rounded` | `boolean` | `false` | Rounded square instead of circle |

**Slots:** `default` (custom fallback content — used when no `src` or `initials`)

Fallback order: image → initials → slot content → generic user icon.

**CSS custom properties:** `--ml-avatar-border-color` controls the border/ring color around the avatar.

---

## ml-badge

```ts
import '@melodicdev/components/badge';
```

```html
<ml-badge variant="success">Active</ml-badge>
<ml-badge variant="error" dot>Errors</ml-badge>
<ml-badge variant="warning" pill size="sm">Pending</ml-badge>
```

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `variant` | `'default'` \| `'primary'` \| `'secondary'` \| `'success'` \| `'warning'` \| `'error'` | `'default'` | Color variant |
| `size` | `'xs'` \| `'sm'` \| `'md'` \| `'lg'` | `'md'` | Badge size |
| `dot` | `boolean` | `false` | Show a colored dot to the left of the label |
| `pill` | `boolean` | `false` | Fully rounded shape |
| `color` | `string` | `''` | Custom background color (overrides variant color) |

**Slots:** `default` (label text)

---

## ml-badge-group

A compound element pairing a badge label with supporting text. Useful for announcement banners and release callouts.

```ts
import '@melodicdev/components/badge-group';
```

```html
<ml-badge-group label="New" variant="primary">
  We just released a new feature
</ml-badge-group>

<ml-badge-group label="v2.0" variant="success" icon="arrow-right" badge-position="trailing">
  Check out the latest updates
</ml-badge-group>
```

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `label` | `string` | `''` | Text inside the inner badge |
| `variant` | `'default'` \| `'primary'` \| `'success'` \| `'warning'` \| `'error'` | `'default'` | Badge color variant |
| `theme` | `'pill'` \| `'modern'` | `'pill'` | Overall shape style |
| `size` | `'sm'` \| `'md'` \| `'lg'` | `'md'` | Size |
| `badge-position` | `'leading'` \| `'trailing'` | `'leading'` | Badge left or right of the message |
| `icon` | `string` | `''` | Optional trailing Phosphor icon |

**Slots:** `default` (the message text)

---

## ml-tag

Compact interactive labels. Supports avatars, icons, counts, close buttons, and checkbox states.

```ts
import '@melodicdev/components/tag';
```

```html
<!-- Basic -->
<ml-tag>Design</ml-tag>

<!-- With dot indicator -->
<ml-tag dot dot-color="success">Online</ml-tag>

<!-- With avatar -->
<ml-tag avatar-src="photo.jpg">Jane Doe</ml-tag>

<!-- Closable -->
<ml-tag closable @ml:dismiss=${e => this.removeTag(tag)}>React</ml-tag>

<!-- With count -->
<ml-tag count="12">Comments</ml-tag>

<!-- Checkable (toggle state) -->
<ml-tag checkable .checked=${selected} @ml:change=${e => this.selected = e.detail.checked}>
  TypeScript
</ml-tag>
```

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `size` | `'sm'` \| `'md'` \| `'lg'` | `'md'` | Tag size |
| `dot` | `boolean` | `false` | Show colored dot |
| `dot-color` | `'success'` \| `'warning'` \| `'error'` \| `'info'` \| `'primary'` \| `'secondary'` | `'success'` | Dot color (`'danger'` is a deprecated alias of `'error'`) |
| `closable` | `boolean` | `false` | Show × close button |
| `avatar-src` | `string` | `''` | Avatar image URL |
| `icon` | `string` | `''` | Phosphor icon name |
| `count` | `string` | `''` | Count badge on the right |
| `checkable` | `boolean` | `false` | Renders as a checkbox toggle |
| `checked` | `boolean` | `false` | Checked state (checkable mode) |
| `disabled` | `boolean` | `false` | Disabled state |

**Slots:** `default` (label text)

**Events:**
- `ml:dismiss` — fired when close button is clicked (`ml:close` is a deprecated alias, fired alongside it)
- `ml:change` `{ checked: boolean }` — fired when checkbox state changes

---

## ml-list / ml-list-item

A styled list container for contacts, settings rows, or any structured item-based content.

```ts
import '@melodicdev/components/list';
```

```html
<ml-list>
  <ml-list-item
    primary="Phoenix Baker"
    secondary="Member since Feb 2025"
    interactive
    @click=${this.handleClick}
  >
    <ml-avatar slot="leading" initials="PB"></ml-avatar>
    <ml-badge slot="trailing" variant="success">Active</ml-badge>
  </ml-list-item>

  <ml-list-item primary="Olivia Rhye" secondary="olivia@example.com">
    <ml-avatar slot="leading" src="olivia.jpg" alt="Olivia"></ml-avatar>
  </ml-list-item>
</ml-list>
```

**ml-list:**

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `variant` | `'default'` \| `'plain'` | `'default'` | `default` adds borders between items; `plain` removes them |
| `size` | `'sm'` \| `'md'` \| `'lg'` | `'md'` | Controls item padding |

**Slots:** `default` (list items)

**ml-list-item:**

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `primary` | `string` | `''` | Primary text |
| `secondary` | `string` | `''` | Secondary/subtitle text |
| `disabled` | `boolean` | `false` | Disabled appearance |
| `interactive` | `boolean` | `false` | Hover and focus states (use for clickable items) |

**Slots:** `leading` (left content — avatars, icons), `default` (overrides primary/secondary text), `trailing` (right content — badges, actions)

---

## ml-activity-feed / ml-activity-feed-item

Display a chronological stream of user activity.

```ts
import '@melodicdev/components/activity-feed';
```

```html
<!-- List layout (default) -->
<ml-activity-feed>
  <ml-activity-feed-item
    name="Jane Doe"
    timestamp="2 hours ago"
    avatar-initials="JD"
    subtitle="@janedoe"
    indicator
    indicator-color="success"
  >
    Updated the project status to <strong>In Review</strong>
    <div slot="content">
      <ml-badge variant="primary">v2.3.0</ml-badge>
    </div>
  </ml-activity-feed-item>

  <ml-activity-feed-item
    name="Alex Chen"
    timestamp="Yesterday"
    avatar-src="alex.jpg"
  >
    Pushed 3 commits to <code>main</code>
  </ml-activity-feed-item>
</ml-activity-feed>

<!-- Timeline layout -->
<ml-activity-feed variant="timeline">
  ...
</ml-activity-feed>
```

**ml-activity-feed:**

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `variant` | `'list'` \| `'timeline'` | `'list'` | `list` is a plain stack; `timeline` adds a vertical connector line |

**Slots:** `default` (activity items)

**ml-activity-feed-item:**

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `name` | `string` | `''` | User display name |
| `timestamp` | `string` | `''` | Timestamp text (e.g. "2 hours ago") |
| `avatar-src` | `string` | `''` | Avatar image URL |
| `avatar-initials` | `string` | `''` | Avatar initials fallback |
| `avatar-size` | `Size` | `'sm'` | Avatar size |
| `subtitle` | `string` | `''` | Secondary text below name (e.g. @handle) |
| `indicator` | `boolean` | `false` | Show a colored dot indicator |
| `indicator-color` | `string` | `'gray'` | Indicator dot color — accepts semantic presets (`'success'`, `'warning'`, `'error'`, `'primary'`, `'gray'`) or any CSS color string |

**Slots:** `default` (activity description), `avatar` (custom avatar override), `content` (extra content below description)

---

## ml-stat-card

Dashboard metric card for displaying KPIs and summary statistics.

```ts
import '@melodicdev/components/stat-card';
```

```html
<!-- Basic -->
<ml-stat-card label="Revenue" value="$45,231" trend="+12.5%" trend-direction="up"></ml-stat-card>

<!-- With icon -->
<ml-stat-card
  label="Active Users"
  value="2,340"
  trend="-3.1%"
  trend-direction="down"
  icon="users"
  icon-color="var(--ml-color-primary)"
></ml-stat-card>

<!-- Neutral trend, sans value font -->
<ml-stat-card label="Avg. Session" value="4m 32s" trend="0%" trend-direction="neutral" value-font="sans"></ml-stat-card>
```

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `label` | `string` | `''` | Metric label text |
| `value` | `string` | `''` | Metric value text |
| `trend` | `string` | `''` | Trend text (e.g. "+12.5%") |
| `trend-direction` | `'up'` \| `'down'` \| `'neutral'` | `'neutral'` | Direction of the trend (controls the trend text color) |
| `icon` | `string` | `''` | Optional Phosphor icon |
| `icon-color` | `string` | `''` | CSS color for the icon |
| `value-font` | `'serif'` \| `'sans'` | `'serif'` | Font family for the value text |

**CSS custom properties:**

| Property | Description |
|----------|-------------|
| `--ml-stat-card-bg` | Card background color |
| `--ml-stat-card-icon-bg` | Icon container background |
| `--ml-stat-card-icon-color` | Icon color |
| `--ml-stat-card-value-font` | Value font family |
| `--ml-stat-card-value-size` | Value font size |
| `--ml-stat-card-trend-up-color` | Color for upward trends |
| `--ml-stat-card-trend-down-color` | Color for downward trends |

---

## ml-profile-card

Person identity card for displaying user profiles with avatar, contact details, and actions.

```ts
import '@melodicdev/components/profile-card';
```

```html
<!-- Basic -->
<ml-profile-card name="Jane Doe" subtitle="Product Designer" avatar="jane.jpg">
  <ml-button slot="actions" variant="primary" size="sm">Message</ml-button>
  <ml-button slot="actions" variant="outline" size="sm">Follow</ml-button>
</ml-profile-card>

<!-- With details, tags, and meta -->
<ml-profile-card name="Alex Chen" subtitle="Engineering Lead" avatar="alex.jpg" avatar-size="lg">
  <div slot="details">
    <div>alex@example.com</div>
    <div>+1 (555) 123-4567</div>
  </div>

  <div slot="tags">
    <ml-badge variant="primary">React</ml-badge>
    <ml-badge variant="success">TypeScript</ml-badge>
  </div>

  <div slot="meta">
    <span>San Francisco, CA</span>
    <span>Joined Mar 2024</span>
  </div>

  <ml-button slot="actions" variant="primary" size="sm">Message</ml-button>
</ml-profile-card>
```

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `name` | `string` | `''` | Person's display name |
| `subtitle` | `string` | `''` | Role, title, or secondary text |
| `avatar` | `string` | `''` | Avatar image URL |
| `avatar-size` | `'xs'` \| `'sm'` \| `'md'` \| `'lg'` \| `'xl'` | `'lg'` | Avatar size |

**Slots:**

| Slot | Description |
|------|-------------|
| `actions` | Action buttons displayed below the name/subtitle |
| `details` | Contact rows (email, phone, etc.) |
| `tags` | Badges or tags for skills, roles, etc. |
| `meta` | Additional detail fields (location, join date, etc.) |

**CSS custom properties:**

| Property | Description |
|----------|-------------|
| `--ml-profile-card-bg` | Card background color |
| `--ml-profile-card-banner-from` | Banner gradient start color |
| `--ml-profile-card-banner-to` | Banner gradient end color |
| `--ml-profile-card-banner-height` | Banner height |
| `--ml-profile-card-name-font` | Name font family |
| `--ml-profile-card-avatar-ring-color` | Avatar ring/border color |

---

## ml-table

Data table with sorting, selection, and custom cell rendering. Supports virtual scrolling for large datasets.

```ts
import '@melodicdev/components/table';
```

```html
<ml-table
  .columns=${columns}
  .rows=${rows}
  striped
  hoverable
  table-title="Users"
  clickable-rows
  @ml:sort=${this.handleSort}
  @ml:row-click=${this.handleRowClick}
></ml-table>

<!-- With footer slot -->
<ml-table .columns=${columns} .rows=${rows}>
  <ml-pagination slot="footer" .page=${page} .totalPages=${totalPages}></ml-pagination>
</ml-table>

<!-- Virtual scrolling for large datasets (parent must have a fixed height) -->
<div style="height: 500px">
  <ml-table .columns=${columns} .rows=${largeDataset} virtual sticky-header></ml-table>
</div>
```

**TableColumn interface:**

```ts
interface TableColumn {
  key: string;
  label: string;
  sortable?: boolean;
  width?: string;       // e.g. '200px' or '20%'
  align?: 'left' | 'center' | 'right';
  render?: (value: unknown, row: Record<string, unknown>, index: number) => unknown;
}
```

**Attributes:**

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `columns` | `TableColumn[]` | `[]` | Column definitions (property) |
| `rows` | `Record<string, unknown>[]` | `[]` | Row data (property) |
| `selectable` | `boolean` | `false` | Row checkboxes |
| `striped` | `boolean` | `false` | Alternating row backgrounds |
| `hoverable` | `boolean` | `true` | Row highlight on hover |
| `sticky-header` | `boolean` | `false` | Freeze header row on scroll |
| `virtual` | `boolean` | `false` | Virtual scrolling (requires fixed parent height) |
| `size` | `'sm'` \| `'md'` | `'md'` | Row height and text size |
| `table-title` | `string` | `''` | Title shown above the table |
| `description` | `string` | `''` | Description text below title |
| `clickable-rows` | `boolean` | `false` | Pointer/hover affordance for rows, and makes each row a tab stop that fires `ml:row-click` on Enter / Space. Set it whenever you listen for `ml:row-click` |
| `row-key` | `string` \| `(row, index) => unknown` | `null` | Row identity — a property name (attribute or property) or a function (property `rowKey`). See below |
| `manual-sort` | `boolean` | `false` | Skip client-side sorting: `rows` render in the order given, while header clicks still update `sortKey` / `sortDirection` and fire `ml:sort` (server-side sorting) |
| `loading` | `boolean` | `false` | Marks the table busy and shows / announces `loading-text` |
| `loading-text` | `string` | `'Loading…'` | Text for the loading state |
| `empty-text` | `string` | `''` | Text shown when there are no rows; nothing is shown while it is empty |
| `selectedIndices` | `number[]` | `[]` | Selected rows, as positions in the displayed order (property) |
| `selectedKeys` | `unknown[]` | `[]` | Keys of the selected rows; used with `row-key` (property) |
| `sortKey` | `string` | `''` | Currently sorted column key (property) |
| `sortDirection` | `'asc'` \| `'desc'` | `'asc'` | Current sort direction (property) |

**Slots:** `footer` (pagination, etc.), `header-actions` (buttons next to the title), `empty`, `loading`

**CSS parts:** `header-cell`, `row`, `cell`

**Row identity (`row-key`):** by default rows are keyed by position, so after a sort the DOM of row *N* is reused for whichever record is now at *N*. If a custom `render` cell holds state (an input, a focused control, an open menu), set `row-key` so each record keeps its own row element:

```html
<ml-table row-key="id" .columns=${columns} .rows=${rows}></ml-table>
<ml-table .rowKey=${(row) => `${row.tenant}:${row.id}`} .columns=${columns} .rows=${rows}></ml-table>
```

Keys must be unique within the rows.

**Selection by key:** selection is positional by default: sorting or replacing `rows` clears it, also when done in code. With `row-key` it follows the record instead and survives all of these. `selectedKeys` holds the keys and can be written. Select-all adds or removes only the rows on display.

```html
<ml-table selectable row-key="id" .columns=${columns} .rows=${rows} @ml:select=${(e) => (this.ids = e.detail.selectedKeys)}></ml-table>
```

**Empty and loading states:** nothing is shown for an empty table unless you set `empty-text` or fill the `empty` slot. `loading` sets `aria-busy` and announces `loading-text` (or the `loading` slot): with no rows the text is visible, with rows on screen they stay, dimmed.

```html
<ml-table ?loading=${this.loading} empty-text="No members yet" .columns=${columns} .rows=${rows}></ml-table>
```

**Sorting:** numbers sort numerically, `Date` values chronologically, and everything else as text in natural order (`"item 2"` before `"item 10"`). `null`, `undefined`, `NaN` and invalid dates always sort last.

**Keyboard:** sortable headers are tab stops (Enter / Space sorts). With `clickable-rows`, rows are tab stops (Enter / Space fires `ml:row-click`).

**Events:**
- `ml:sort` `{ key, direction: 'asc' | 'desc' }`
- `ml:select` `{ selectedRows, selectedIndices, allSelected }` — `selectedRows` are the selected row objects, `selectedIndices` their indices in the original `rows` array. Also fired when sorting clears a non-empty selection; replacing `rows`, or changing the sort in code, clears the selection without an event. With `row-key`, the detail also has `selectedKeys`, and the selection is kept
- `ml:row-click` `{ row, index }` — `index` is the row's position in the rendered (sorted) order

> **Virtual scrolling:** When `virtual` is set, the table wrapper becomes the scroll container. The parent element **must have a defined height** (e.g. `height: 500px` or `height: 100%` inside a flex/grid). Row heights are fixed (`44px` for `md`, `36px` for `sm`).

**Key CSS Custom Properties:**

| Property | Default | Description |
|----------|---------|-------------|
| `--ml-table-bg` | `var(--ml-color-surface)` | Table background |
| `--ml-table-container-border-width` | `var(--ml-border)` | Outer container border width (set to `0` to remove) |
| `--ml-table-container-border-color` | `var(--ml-color-border)` | Outer container border color |
| `--ml-table-container-radius` | `var(--ml-radius-lg)` | Outer container corner radius |
| `--ml-table-divider-width` | `var(--ml-border)` | Internal header/row/footer separator width |
| `--ml-table-divider-color` | `var(--ml-color-border)` | Internal header/row/footer separator color |
| `--ml-table-header-bg` | `var(--ml-color-surface-sunken)` | Column header background |
| `--ml-table-row-hover-bg` | `var(--ml-color-surface-sunken)` | Row hover background |
| `--ml-table-row-hover-border-left-width` | `0` | Left border width on row hover (bookmark accent) |
| `--ml-table-row-hover-border-left-color` | `transparent` | Left border color on row hover |
| `--ml-table-cell-color` | `var(--ml-color-text)` | Cell text color |
| `--ml-table-row-focus-outline-color` | `var(--ml-color-primary)` | Keyboard focus outline on a clickable row |
| `--ml-table-empty-color` / `-padding` | `var(--ml-color-text-muted)` / `var(--ml-space-8) var(--ml-space-6)` | Empty state text |
| `--ml-table-loading-color` / `-padding` | `var(--ml-color-text-muted)` / `var(--ml-space-8) var(--ml-space-6)` | Loading state text |
| `--ml-table-loading-opacity` | `0.5` | Opacity of the rows while `loading` |

---

## ml-data-grid

Full-featured enterprise data grid with virtual scrolling, sorting, filtering, selection, column resizing, column reordering, pinned columns, and pagination.

```ts
import '@melodicdev/components/data-grid';
```

```html
<ml-data-grid
  .columns=${columns}
  .rows=${rows}
  selectable
  virtual
  show-filter-row
  grid-title="Users"
  description="Manage your team"
  page-size="50"
  clickable-rows
  @ml:sort=${this.handleSort}
  @ml:filter=${this.handleFilter}
  @ml:select=${this.handleSelect}
  @ml:row-click=${this.handleRowClick}
  @ml:page-change=${this.handlePageChange}
></ml-data-grid>
```

**DataGridColumn interface:**

```ts
interface DataGridColumn {
  key: string;
  label: string;
  sortable?: boolean;
  filterable?: boolean;
  width?: number;         // pixels (default: 150)
  minWidth?: number;      // pixels (default: 80)
  resizable?: boolean;    // default: true
  reorderable?: boolean;  // default: true
  pinned?: 'left' | 'right' | false;
  align?: 'left' | 'center' | 'right';
  render?: (value: unknown, row: Record<string, unknown>, index: number) => unknown;
}
```

**Attributes:**

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `columns` | `DataGridColumn[]` | `[]` | Column definitions (property) |
| `rows` | `Record<string, unknown>[]` | `[]` | Row data (property) |
| `selectable` | `boolean` | `false` | Row checkboxes with select-all |
| `striped` | `boolean` | `false` | Alternating row backgrounds |
| `hoverable` | `boolean` | `true` | Row highlight on hover |
| `virtual` | `boolean` | `true` | Virtual scrolling |
| `show-filter-row` | `boolean` | `false` | Per-column filter inputs |
| `size` | `'sm'` \| `'md'` | `'md'` | Row height |
| `grid-title` | `string` | `''` | Title in the toolbar |
| `description` | `string` | `''` | Description in the toolbar |
| `page-size` | `number` | `50` | Rows per page |
| `server-side` | `boolean` | `false` | Disables client-side sort/filter/pagination |
| `total-rows` | `number` | – | With `server-side`: rows in the whole dataset, so the grid can page. Property `totalRows`; without `server-side` it reads as the filtered row count and writes have no effect |
| `loading` | `boolean` | `false` | Marks the grid busy and shows / announces `loading-text` |
| `loading-text` | `string` | `'Loading…'` | Text for the loading state |
| `empty-text` | `string` | `''` | Text shown when no rows match; nothing is shown while it is empty |
| `clickable-rows` | `boolean` | `false` | Makes each row a tab stop that fires `ml:row-click` on Enter / Space. Set it whenever you listen for `ml:row-click` |
| `row-key` | `string` \| `(row, index) => unknown` | `null` | Row identity — a property name or a function (property `rowKey`). Keeps each record on its own row element across sort / filter / paging; see `ml-table` |

**State properties:** `sortKey` (`''`), `sortDirection` (`'asc'`), `filters` (`Record<string, string>`, `{}`), `currentPage` (`1`), `colWidths` (`Record<string, number>`), `colOrder` (`string[]`), `selectedIndices` (`number[]`), `selectedKeys` (`unknown[]`, with `row-key`).

Setting a new `columns` array keeps the user's column order and widths, unless the new array itself reorders the columns or changes a column's `width`. The filter of a removed column is dropped.

**Methods:** `goToPage(page: number)`, `moveColumn(key: string, delta: number)`, `resizeColumnBy(key: string, delta: number)` (delta in px; respects `minWidth` and `resizable: false`; fires `ml:column-resize`) — callable on the element or on `el.component`

**Slots:** `toolbar-actions` (buttons placed in the toolbar), `empty`, `loading`

**Server-side paging:** set `total-rows` and replace `rows` on `ml:page-change`:

```html
<ml-data-grid server-side .totalRows=${this.total} page-size="25" .rows=${this.page} .columns=${columns} @ml:page-change=${(e) => this.load(e.detail.page)}></ml-data-grid>
```

**Selection by key:** selection is positional by default: sorting, filtering, paging or replacing `rows` clears it, also when done in code. With `row-key` it follows the record instead and survives all of these. `selectedKeys` holds the keys and can be written. Select-all adds or removes only the rows on display.
With `server-side`, `selectedRows` also includes selected rows from pages loaded earlier.

**Empty and loading states:** nothing is shown for an empty table unless you set `empty-text` or fill the `empty` slot. `loading` sets `aria-busy` and announces `loading-text` (or the `loading` slot): with no rows the text is visible, with rows on screen they stay, dimmed.

**Events:**
- `ml:sort` `{ key, direction }`
- `ml:filter` `{ filters: Record<string, string> }`
- `ml:select` `{ selectedRows, selectedIndices, allSelected }` — `selectedRows` are the selected row objects, `selectedIndices` their indices in the original `rows` array. Also fired when sorting, filtering or paging clears a non-empty selection; replacing `rows`, or changing the sort, filters or page in code, clears the selection without an event. With `row-key`, the detail also has `selectedKeys`, and the selection is kept
- `ml:row-click` `{ row, index }` — `index` is the row's position on the current page
- `ml:column-resize` `{ key, width }`
- `ml:column-reorder` `{ order: string[] }`
- `ml:page-change` `{ page, pageSize }`

Column interactions: drag headers to reorder, drag resize handles to resize, click column headers to sort.

**Keyboard:** with a column header focused — Enter / Space sorts, Ctrl/Cmd + ←/→ moves the column, Shift + ←/→ resizes it by 16px (respecting `minWidth`, and firing `ml:column-resize`). With `clickable-rows`, Enter / Space on a focused row fires `ml:row-click`.

**Semantics:** the grid is exposed as a table (`role="table"` / `row` / `columnheader` / `cell`, with `aria-rowcount` and `aria-rowindex` so virtualised and paged rows report their real position; with `server-side`, positions are relative to the rows supplied unless `total-rows` is set).

Column `key`s may contain any characters (`user.name`, `first name`); sorting follows the same rules as `ml-table`.

| CSS Custom Property | Default | Description |
|----------|---------|-------------|
| `--ml-data-grid-row-focus-outline-color` | `var(--ml-color-primary)` | Keyboard focus outline on a row |
| `--ml-data-grid-empty-color` / `-padding` | `var(--ml-color-text-muted)` / `var(--ml-space-8) var(--ml-space-6)` | Empty state text |
| `--ml-data-grid-loading-color` / `-padding` | `var(--ml-color-text-muted)` / `var(--ml-space-8) var(--ml-space-6)` | Loading state text |
| `--ml-data-grid-loading-opacity` | `0.5` | Opacity of the rows while `loading` |

---

## ml-calendar-view

Full-featured calendar with month, week, and day views.

```ts
import '@melodicdev/components/calendar-view';
```

```html
<ml-calendar-view
  .events=${events}
  view="month"
  @ml:event-click=${this.handleEventClick}
  @ml:date-click=${this.handleDateClick}
  @ml:add-event=${this.handleAddEvent}
></ml-calendar-view>
```

**CalendarEvent interface:**

```ts
interface CalendarEvent {
  id: string;
  title: string;
  start: string;  // ISO datetime
  end: string;    // ISO datetime, or a date: the last day, inclusive
  color?: 'gray' | 'blue' | 'purple' | 'green' | 'pink' | 'orange' | 'yellow';
  allDay?: boolean;
  description?: string;
}
```

**Attributes:**

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `events` | `CalendarEvent[]` | `[]` | Calendar events (property) |
| `view` | `'month'` \| `'week'` \| `'day'` | `'month'` | Active view mode |
| `date` | `string` | today | Currently navigated date (`YYYY-MM-DD`) |
| `locale` | `string` | `''` | BCP 47 tag for month and weekday names. Defaults to the document's `lang`, then the browser's |
| `week-starts-on` | `number` | `0` | First day of week: `0` = Sunday, `1` = Monday |
| `max-visible-events` | `number` | `3` | Max events visible per day cell in month view |
| `add-button-text` | `string` | `'Add event'` | Label for the add button |
| `hide-nav` | `boolean` | `false` | Hide prev/next navigation arrows |
| `hide-today-button` | `boolean` | `false` | Hide the "Today" button |
| `hide-view-selector` | `boolean` | `false` | Hide the view dropdown |
| `hide-add-button` | `boolean` | `false` | Hide the add event button |

**Slots:** `header-left`, `header-actions` — each replaces the default header content on its side when used

**Events:**
- `ml:view-change` `{ view }` — emitted when the user switches views
- `ml:date-change` `{ date }` — emitted when navigating to a new date
- `ml:event-click` `{ event }` — emitted when an event is clicked
- `ml:date-click` `{ date }` — emitted when a date cell is clicked
- `ml:add-event` — `{}` from the header add button, `{ date }` from a day cell's add button

**Keyboard (month view):** the day grid is one tab stop; arrow keys move between the days shown, and Enter / Space fires `ml:date-click`. Events are focusable in every view and activate on Enter / Space.

**Multi-day events** appear on each day they cover, in all views; one that ends exactly at midnight ends on the day before. `allDay` events are listed above the time grid in week view, and beside it in day view.

Clicking "more events" in month view automatically switches to day view for that date.

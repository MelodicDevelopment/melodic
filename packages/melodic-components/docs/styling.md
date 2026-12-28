# Restyling components

There are three ways to change how an `ml-*` component looks. Use the first one that does the
job.

## 1. Tokens

Every component reads `--ml-{component}-*` custom properties. Set one on the element or on any
ancestor:

```css
.toolbar { --ml-button-font-weight: 400; }          /* every ml-button inside .toolbar */
ml-button.cta { --ml-button-bg: #c9a84c; --ml-button-hover-bg: #b8963d; }
```

A component token applies to **every variant and size**. To change one variant or size
everywhere, use its own token:

```css
:root {
	--ml-button-secondary-bg: #f4efe2;
	--ml-button-sm-height: 2rem;
}
```

The order is: component token (`--ml-button-bg`), then variant or size token
(`--ml-button-secondary-bg`), then the theme default. So a component token on `:root` flattens
all variants; put it on the elements you mean, or use the variant tokens.

States have their own tokens. Setting `--ml-button-bg` alone leaves the variant's hover colour,
so set `--ml-button-hover-bg` with it. Status colours in `ml-steps` and in sidebar badges are
set only by their own tokens (`--ml-steps-primary-color`, `--ml-sidebar-badge-error-bg`).

The full list for a component is the comment block at the top of its `*.styles.ts` file.

## 2. Parts

For anything a token does not cover, `::part()` reaches an element inside the component:

```css
ml-button::part(base) { text-transform: uppercase; }
ml-button[variant='secondary']::part(base):hover { text-decoration: underline; }
ml-input::part(label) { letter-spacing: 0.02em; }
```

A `::part()` rule beats the component's own rules whatever their specificity. It works from
the stylesheet of whatever contains the element: the page, or your component's `styles`. It
does not reach through a second component: `ml-login-page::part(...)` cannot style the inside
of an `ml-input` that the page itself renders. A `melodic-styles` sheet can, because it is
copied into every shadow root.

`base` is the component's outermost element. The others are named after the element's class:
`.ml-input__label` is `label`.

## 3. A `melodic-styles` stylesheet

Rules in a `<style melodic-styles>` or `<link rel="stylesheet" melodic-styles>` are copied into
every component's shadow root, **after** the component's own styles. With equal specificity
your rule wins; a more specific component rule still beats it.

```css
.ml-card__header { background: #fdf9f0; }
```

Class names are internal and can change between versions. Prefer tokens and parts.

## Parts by component

| Component | Parts |
|---|---|
| `ml-activity-feed` | `base` |
| `ml-activity-feed-item` | `base`, `left`, `avatar`, `connector`, `body`, `header`, `meta`, `name`, `timestamp`, `indicator`, `subtitle`, `description`, `content` |
| `ml-alert` | `base`, `icon`, `content`, `title`, `message`, `dismiss` |
| `ml-app-shell` | `base`, `backdrop`, `sidebar`, `main`, `header`, `menu-btn`, `content` |
| `ml-autocomplete` | `base`, `label`, `required`, `control`, `trigger`, `dropdown`, `loading`, `empty`, `error`, `hint`, `search-icon`, `input`, `clear`, `tags`, `tag`, `tag-avatar`, `tag-label`, `tag-remove`, `option`, `option-avatar`, `option-icon`, `option-content`, `option-label`, `option-subtitle`, `option-check` |
| `ml-avatar` | `base`, `image`, `initials`, `fallback` |
| `ml-badge` | `base`, `dot` |
| `ml-badge-group` | `base`, `label`, `text`, `icon` |
| `ml-breadcrumb` | `base`, `list` |
| `ml-breadcrumb-item` | `base`, `separator`, `link`, `text` |
| `ml-button` | `base`, `spinner`, `content` |
| `ml-button-group` | `base`, `error` |
| `ml-button-group-item` | `base` |
| `ml-calendar` | `base`, `weekdays`, `weekday`, `grid`, `day`, `day-number`, `today-dot`, `cell-grid`, `cell`, `header`, `nav-group`, `nav`, `title`, `title-btn`, `footer`, `today-btn` |
| `ml-calendar-view` | `base`, `time-event`, `time-event-title`, `time-event-time`, `mini-cal`, `mini-cal-header`, `mini-cal-title`, `mini-cal-nav`, `mini-cal-btn`, `mini-cal-weekdays`, `mini-cal-weekday`, `mini-cal-grid`, `mini-cal-day`, `mini-cal-dot`, `sidebar-title`, `sidebar-empty`, `sidebar-events`, `sidebar-event`, `sidebar-event-bar`, `sidebar-event-content`, `sidebar-event-title`, `sidebar-event-time`, `day-layout`, `day-main`, `time-layout`, `time-header`, `time-header-gutter`, `time-header-day`, `time-header-label`, `time-header-number`, `time-scroll`, `time-body`, `time-gutter`, `time-column`, `time-row`, `time-label`, `day-sidebar`, `today-badge`, `today-badge-month`, `today-badge-day`, `title-group`, `title-row`, `title`, `week-badge`, `subtitle`, `nav-group`, `nav-btn`, `today-btn`, `view-dropdown`, `view-trigger`, `view-menu`, `view-option`, `add-btn`, `header`, `header-left`, `header-right`, `event-pill`, `event-pill-time`, `event-pill-title`, `month`, `weekday-header`, `weekday`, `month-grid`, `week-row`, `day-cell`, `day-number`, `day-events`, `more-link`, `day-add`, `all-day`, `all-day-label`, `all-day-cell` |
| `ml-card` | `base`, `header`, `body`, `footer` |
| `ml-checkbox` | `base`, `input`, `box`, `check`, `minus`, `label`, `error`, `hint` |
| `ml-container` | `base` |
| `ml-dashboard-page` | `base`, `metrics`, `body`, `main`, `aside` |
| `ml-data-grid` | `base`, `toolbar`, `toolbar-text`, `title`, `description`, `viewport`, `inner`, `header-row`, `th`, `checkbox`, `th-content`, `sort-icon`, `resize-handle`, `filter-row`, `filter-cell`, `filter-input`, `top-spacer`, `row`, `td`, `bottom-spacer`, `state`, `loading`, `empty`, `footer`, `footer-count`, `footer-pagination`, `page-info`, `page-controls`, `page-btn` |
| `ml-date-picker` | `base`, `label`, `required`, `trigger`, `input`, `calendar-btn`, `icon`, `popover`, `error`, `hint` |
| `ml-date-time-picker` | `base`, `label`, `required`, `row`, `divider`, `tz-label`, `viewer-hint`, `error`, `hint` |
| `ml-dialog` | `base`, `header`, `body`, `footer` |
| `ml-divider` | `base`, `label` |
| `ml-drawer` | `base`, `panel`, `header`, `header-content`, `close`, `body`, `footer` |
| `ml-dropdown` | `base`, `trigger`, `menu`, `arrow` |
| `ml-dropdown-group` | `base`, `label` |
| `ml-dropdown-item` | `base`, `icon`, `label`, `addon` |
| `ml-dropdown-separator` | `base` |
| `ml-file-icon` | `base`, `svg`, `body`, `fold`, `badge` |
| `ml-file-upload` | `base`, `dropzone`, `icon`, `text`, `label`, `sublabel`, `input`, `error`, `hint` |
| `ml-file-upload-item` | `base`, `icon`, `content`, `header`, `info`, `name`, `size`, `remove`, `progress`, `progress-track`, `progress-fill`, `progress-text`, `status-row`, `error-text`, `retry` |
| `ml-form-field` | `base`, `label`, `required`, `control`, `error`, `hint` |
| `ml-hero-section` | `base`, `container`, `content`, `title`, `description`, `actions`, `social-proof`, `media` |
| `ml-icon` | `base` |
| `ml-input` | `base`, `label`, `required`, `wrapper`, `field`, `error`, `hint` |
| `ml-list` | `base` |
| `ml-list-item` | `base`, `leading`, `content`, `primary`, `secondary`, `trailing` |
| `ml-login-page` | `base`, `logo`, `header`, `title`, `description`, `social`, `form`, `footer`, `form-side`, `card`, `brand-side`, `brand-content` |
| `ml-page-header` | `base`, `breadcrumb`, `main`, `content`, `title`, `description`, `meta`, `actions`, `tabs` |
| `ml-page-section` | `base`, `header`, `heading`, `title`, `subtitle`, `action`, `action-link`, `content` |
| `ml-pagination` | `base`, `btn`, `pages`, `ellipsis` |
| `ml-popover` | `base`, `trigger`, `content`, `arrow` |
| `ml-profile-card` | `base`, `banner`, `identity`, `avatar`, `name`, `subtitle`, `section`, `section-label` |
| `ml-progress` | `base`, `header`, `label`, `value`, `bar-row`, `track-wrapper`, `floating`, `floating-value`, `floating-arrow`, `track`, `fill`, `svg`, `center` |
| `ml-radio` | `base`, `input`, `circle`, `dot`, `label`, `hint` |
| `ml-radio-card` | `base`, `radio`, `circle`, `dot`, `content`, `icon`, `text`, `label`, `description`, `detail` |
| `ml-radio-card-group` | `base`, `legend`, `required`, `options`, `error`, `hint` |
| `ml-radio-group` | `base`, `legend`, `required`, `options`, `error`, `hint` |
| `ml-select` | `base`, `label`, `required`, `control`, `trigger`, `value`, `chevron`, `dropdown`, `empty`, `error`, `hint`, `value-icon`, `value-text`, `placeholder`, `search-icon`, `tags`, `tag`, `tag-avatar`, `tag-label`, `tag-remove`, `search`, `option`, `option-avatar`, `option-icon`, `option-label`, `option-check` |
| `ml-sidebar` | `base`, `header`, `search`, `main`, `footer`, `footer-nav`, `feature`, `user`, `group`, `group-label`, `group-items`, `item-leading`, `item-label`, `item-trailing`, `item-badge`, `item-chevron`, `item`, `item-link`, `item-submenu` |
| `ml-sidebar-group` | `base`, `label`, `items` |
| `ml-sidebar-item` | `base`, `leading`, `label`, `trailing`, `badge`, `chevron`, `link`, `submenu` |
| `ml-signup-page` | `base`, `logo`, `header`, `title`, `description`, `social`, `form`, `footer`, `form-side`, `card`, `brand-side`, `brand-content` |
| `ml-slider` | `base`, `header`, `label`, `value`, `track-wrapper`, `track`, `fill`, `input`, `error`, `hint` |
| `ml-spinner` | `base`, `svg`, `track`, `indicator` |
| `ml-stack` | `base` |
| `ml-stat-card` | `base`, `header`, `label`, `icon`, `value`, `trend` |
| `ml-step` | `base`, `bar`, `content`, `label`, `description`, `track`, `connector-before`, `indicator`, `connector-after`, `dot`, `indicator-inner`, `indicator-dot` |
| `ml-step-panel` | `base` |
| `ml-steps` | `base`, `list`, `compact-label`, `panels`, `step`, `bar`, `content`, `label`, `description`, `track`, `connector-before`, `indicator`, `connector-after`, `dot`, `indicator-inner`, `indicator-dot` |
| `ml-tab` | `base`, `label` |
| `ml-tab-panel` | `base` |
| `ml-table` | `base`, `header`, `header-text`, `title`, `description`, `wrapper`, `check-cell`, `checkbox`, `header-cell`, `th-content`, `sort-icon`, `spacer`, `row`, `cell`, `state`, `loading`, `empty`, `footer` |
| `ml-tabs` | `base`, `list`, `panels`, `tab`, `tab-label` |
| `ml-tag` | `base`, `checkbox`, `icon`, `avatar`, `dot`, `content`, `count`, `close` |
| `ml-textarea` | `base`, `label`, `required`, `field`, `footer`, `error`, `hint`, `counter` |
| `ml-time-picker` | `base`, `label`, `required`, `trigger`, `input`, `clock-btn`, `icon`, `popover`, `spinner-group`, `spinner`, `spin-btn`, `spin-input`, `separator`, `period`, `period-btn`, `footer`, `now-btn`, `confirm-btn`, `error`, `hint` |
| `ml-toast` | `base`, `icon`, `content`, `title`, `message`, `dismiss` |
| `ml-toast-container` | `base` |
| `ml-toggle` | `base`, `input`, `track`, `thumb`, `label`, `error`, `hint` |
| `ml-tooltip` | `base`, `trigger`, `content`, `arrow` |

import { html, classMap, when, repeat } from '@melodicdev/core';
import type { SelectComponent } from './select.component.js';
import type { SelectOption } from './select.types.js';

export function selectTemplate(c: SelectComponent) {
	return html`
		<div
			part="base"
			class=${classMap({
				'ml-select': true,
				[`ml-select--${c.size}`]: true,
				'ml-select--open': c.isOpen,
				'ml-select--disabled': c.disabled,
				'ml-select--error': !!c.error,
				'ml-select--has-value': c.hasValue,
				'ml-select--multiple': c.multiple
			})}
		>
			${when(
				!!c.label,
				() => html`
					<label id=${c.labelId} part="label" class="ml-select__label">
						${c.label}
						${when(c.required, () => html`<span part="required" class="ml-select__required">*</span>`)}
					</label>
				`
			)}

			<div part="control" class="ml-select__control">
				<div
					part="trigger"
					class="ml-select__trigger"
					role=${c.multiple ? undefined : 'combobox'}
					tabindex=${c.multiple ? undefined : c.disabled ? '-1' : '0'}
					aria-haspopup=${c.multiple ? undefined : 'listbox'}
					aria-expanded=${c.multiple ? undefined : String(c.isOpen)}
					aria-controls=${c.multiple ? undefined : c.listboxId}
					aria-activedescendant=${c.multiple ? undefined : c.activeDescendant}
					aria-labelledby=${!c.multiple && c.label ? c.labelId : undefined}
					aria-label=${!c.multiple && !c.label ? c.hostLabel : undefined}
					aria-describedby=${c.multiple ? undefined : c.describedBy}
					aria-invalid=${!c.multiple && c.error ? 'true' : undefined}
					aria-required=${!c.multiple && c.required ? 'true' : undefined}
					aria-disabled=${!c.multiple && c.disabled ? 'true' : undefined}
					@click=${c.toggle}
				>
					<span part="value" class="ml-select__value">
						${when(
							c.multiple,
							() => renderMultiValue(c),
							() => renderSingleValue(c)
						)}
					</span>
					<ml-icon icon="caret-down" size="sm" format="regular" part="chevron" class="ml-select__chevron"></ml-icon>
				</div>

				<div
					id=${c.listboxId}
					part="dropdown"
					class="ml-select__dropdown"
					role="listbox"
					popover="auto"
					aria-multiselectable=${c.multiple || false}
				>
					${!c.isOpen && !c.optionsRendered
						? ''
						: c.filteredOptions.length
						? repeat(
								c.filteredOptions,
								// Key by identity only. Embedding the selection state in the
							// key made every toggle destroy and rebuild the option's
							// DOM — losing hover, focus and any in-flight click.
							(option) => option.value,
								(option, index) => renderOption(c, option, index)
							)
						: html`<div part="empty" class="ml-select__empty">No results found</div>`}
				</div>
			</div>

			${when(
				!!c.error,
				() => html`<span id=${c.errorId} part="error" class="ml-select__error">${c.error}</span>`,
				() => html`${when(!!c.hint, () => html`<span id=${c.hintId} part="hint" class="ml-select__hint">${c.hint}</span>`)}`
			)}
		</div>
	`;
}

function renderSingleValue(c: SelectComponent) {
	return html`
		${when(
			!!c.selectedOption?.icon,
			() => html`<ml-icon icon="${c.selectedOption?.icon ?? ''}" size="sm" part="value-icon" class="ml-select__value-icon"></ml-icon>`
		)}
		${c.displayText
			? html`<span part="value-text" class="ml-select__value-text">${c.displayText}</span>`
			: html`<span part="placeholder" class="ml-select__placeholder">${c.placeholder}</span>`}
	`;
}

function renderMultiValue(c: SelectComponent) {
	return html`
		<ml-icon icon="magnifying-glass" size="sm" format="regular" part="search-icon" class="ml-select__search-icon"></ml-icon>
		<span part="tags" class="ml-select__tags">
			${repeat(
				c.selectedOptions,
				(option) => option.value,
				(option) => html`
					<span part="tag" class="ml-select__tag">
						${option.avatarUrl
							? html`<img part="tag-avatar" class="ml-select__tag-avatar" src="${option.avatarUrl}" alt="${option.avatarAlt || option.label}" />`
							: html``}
						<span part="tag-label" class="ml-select__tag-label">${option.label}</span>
						<button type="button" part="tag-remove" class="ml-select__tag-remove" aria-label="Remove ${option.label}" @click=${(event: Event) => c.handleTagRemove(event, option.value)}>
							<ml-icon icon="x" size="sm" format="bold"></ml-icon>
						</button>
					</span>
				`
			)}
		</span>
		<input
			part="search"
			class="ml-select__search"
			type="text"
			role="combobox"
			aria-haspopup="listbox"
			aria-autocomplete="list"
			aria-expanded=${String(c.isOpen)}
			aria-controls=${c.listboxId}
			aria-activedescendant=${c.activeDescendant}
			aria-labelledby=${c.label ? c.labelId : undefined}
			aria-describedby=${c.describedBy}
			aria-invalid=${c.error ? 'true' : undefined}
			aria-required=${c.required ? 'true' : undefined}
			placeholder=${c.values.length ? '' : c.placeholder}
			aria-label=${c.label ? undefined : c.hostLabel || c.placeholder || 'Search'}
			aria-disabled=${c.disabled ? 'true' : undefined}
			tabindex=${c.disabled ? '-1' : undefined}
			.value=${c.search}
			@input=${c.handleSearchInput}
			@click=${c.handleSearchClick}
		/>
	`;
}

function renderOption(c: SelectComponent, option: SelectOption, index: number) {
	const isSelected = c.multiple ? c.values.includes(option.value) : c.value === option.value;
	const isFocused = c.focusedIndex === index;

	return html`
		<div
			id=${c.optionId(index)}
			part="option"
			class=${classMap({
				'ml-select__option': true,
				'ml-select__option--selected': isSelected,
				'ml-select__option--focused': isFocused,
				'ml-select__option--disabled': !!option.disabled
			})}
			role="option"
			aria-selected=${isSelected}
			aria-disabled=${option.disabled || false}
			@click=${(e: Event) => c.handleOptionClick(e, option)}
		>
			${when(!!option.avatarUrl, () => html`<img part="option-avatar" class="ml-select__option-avatar" src="${option.avatarUrl}" alt="${option.avatarAlt || option.label}" />`)}
			${when(!option.avatarUrl && !!option.icon, () => html`<ml-icon icon="${option.icon}" size="sm" part="option-icon" class="ml-select__option-icon"></ml-icon>`)}
			<span part="option-label" class="ml-select__option-label">${option.label}</span>
			${when(isSelected, () => html`<ml-icon icon="check" size="sm" format="regular" part="option-check" class="ml-select__option-check"></ml-icon>`)}
		</div>
	`;
}

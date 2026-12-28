import { MelodicComponent } from '@melodicdev/core';
import type { IElementRef, OnConnect, OnDestroy, OnDisconnect } from '@melodicdev/core';
import type { Size } from '../../../types/index.js';
import type { AutocompleteOption, AutocompleteSearchFn } from './autocomplete.types.js';
import { OverlayPositioner } from '../../../utils/overlay/index.js';
import { newID } from '../../../functions/index.js';
import {
	ListboxValueSync,
	registerListboxAdapter,
	findNextEnabledIndex,
	findPreviousEnabledIndex,
	findFirstEnabledIndex as firstEnabledIndex,
	scrollOptionIntoView
} from '../listbox-core/index.js';
import { getHostLabel } from '../host-label.js';
import { autocompleteTemplate } from './autocomplete.template.js';
import { autocompleteStyles } from './autocomplete.styles.js';

registerListboxAdapter('ML-AUTOCOMPLETE');

/**
 * ml-autocomplete - Typeahead/autocomplete form component
 *
 * Provides a text input with dropdown suggestions. Supports static option lists
 * or async search via a promise-returning function.
 *
 * @example
 * ```html
 * <ml-autocomplete
 *   label="Search users"
 *   placeholder="Type to search..."
 *   .options=${userOptions}
 * ></ml-autocomplete>
 *
 * <ml-autocomplete
 *   label="Search"
 *   .searchFn=${async (query) => fetch(`/api/search?q=${query}`).then(r => r.json())}
 *   .debounce=${300}
 * ></ml-autocomplete>
 * ```
 *
 * @fires ml:change - Emitted when selection changes
 * @fires ml:search - Emitted when search query changes
 * @fires ml:open - Emitted when dropdown opens
 * @fires ml:close - Emitted when dropdown closes
 */
@MelodicComponent({
	selector: 'ml-autocomplete',
	template: autocompleteTemplate,
	styles: autocompleteStyles,
	attributes: ['label', 'placeholder', 'hint', 'error', 'size', 'disabled', 'required', 'value', 'multiple', 'open-on-focus', 'aria-label']
})
export class AutocompleteComponent implements IElementRef, OnConnect, OnDisconnect, OnDestroy {
	public elementRef!: HTMLElement;

	/** Label text */
	public label = '';

	/** Placeholder text */
	public placeholder = 'Search';

	/** Hint text shown below input */
	public hint = '';

	/** Error message (shows error state when set) */
	public error = '';

	/** Component size */
	public size: Size = 'md';

	/** Disable the component */
	public disabled = false;

	/** Mark as required */
	public required = false;

	/** Enable multi-select mode */
	public multiple = false;

	/** Currently selected value (single mode) */
	public value = '';

	/** Currently selected values (multi mode) */
	public values: string[] = [];

	/** Static options list */
	public options: AutocompleteOption[] = [];

	/** Async search function */
	public searchFn: AutocompleteSearchFn | null = null;

	/** Debounce ms for async search */
	public debounce = 300;

	/** Min chars before searching (0 = show on focus) */
	public minChars = 0;

	/** Open the dropdown when the input gains focus */
	public openOnFocus = true;

	/** Show search icon */
	public showIcon = true;

	/** Current search query */
	public search = '';

	/** Whether dropdown is open */
	public isOpen = false;

	/** Currently focused option index */
	public focusedIndex = -1;

	/** Whether the option list has been rendered (built the first time the dropdown opens) */
	public optionsRendered = false;

	/** Loading state for async search */
	public loading = false;

	/** Resolved async results */
	public asyncOptions: AutocompleteOption[] = [];

	/** Initial option providing label for pre-set value (single mode, async) */
	public initialOption: AutocompleteOption | null = null;

	/** Initial options providing labels for pre-set values (multi mode, async) */
	public initialOptions: AutocompleteOption[] = [];

	private readonly _handleKeyDown = this.onKeyDown.bind(this);
	private readonly _handleDocumentClick = this.onDocumentClick.bind(this);
	private readonly _uid = newID();
	private readonly _positioner = new OverlayPositioner(() => ({
		placement: 'bottom-start',
		offset: 4,
		matchTriggerWidth: true
	}));
	private _debounceTimer: ReturnType<typeof setTimeout> | null = null;
	private _searchGeneration = 0;
	/** True while typing clears `value`, so that does not clear the typed text. */
	private _typing = false;
	/**
	 * Options seen while selected, by value. Async results are replaced on every
	 * search, and a selected option missing from the new ones would lose its
	 * label, tag and entry in `detail.options`.
	 */
	private readonly _selectedCache = new Map<string, AutocompleteOption>();
	/** Keeps value / values / multiple consistent (shared with ml-select). */
	private readonly _valueSync = new ListboxValueSync(this);

	public onConnect(): void {
		this.elementRef.addEventListener('keydown', this._handleKeyDown);
	}

	public onDisconnect(): void {
		this.elementRef.removeEventListener('keydown', this._handleKeyDown);
		this.getDropdownEl()?.removeEventListener('toggle', this.handlePopoverToggle);
		// Leaving the document hides the popover without a `toggle` event.
		this.resetOpenState();
	}

	public onDestroy(): void {
		if (this._debounceTimer) {
			clearTimeout(this._debounceTimer);
		}
	}

	public onPropertyChange(name: string, _: unknown, newValue: unknown): void {
		if (name === 'disabled' && newValue && this.isOpen) {
			this.close();
		}
		// Unfinished search text belongs to the previous state: a value set from
		// code must be what the field shows.
		if (name === 'value' && !this.multiple && !this._typing) {
			this.search = '';
		}
		this._valueSync.handlePropertyChange(name, newValue);
	}

	/** Accessible name set through `aria-label` on the host. */
	public get hostLabel(): string | undefined {
		return getHostLabel(this.elementRef);
	}

	/** Get the selected option (single mode) */
	public get selectedOption(): AutocompleteOption | undefined {
		return this.allOptions.find((opt) => opt.value === this.value)
			?? this.options.find((opt) => opt.value === this.value)
			?? (this.initialOption?.value === this.value ? this.initialOption : undefined)
			?? this._selectedCache.get(this.value);
	}

	/** Get selected options (multi mode) */
	public get selectedOptions(): AutocompleteOption[] {
		if (!this.multiple) {
			return this.selectedOption ? [this.selectedOption] : [];
		}
		const found = this.allOptions.filter((opt) => this.values.includes(opt.value));
		const foundValues = new Set(found.map((opt) => opt.value));
		const staticFallback = this.options.filter((opt) => this.values.includes(opt.value) && !foundValues.has(opt.value));
		staticFallback.forEach((opt) => foundValues.add(opt.value));
		const initialFallback = this.initialOptions.filter((opt) => this.values.includes(opt.value) && !foundValues.has(opt.value));
		initialFallback.forEach((opt) => foundValues.add(opt.value));
		const cached = this.values
			.filter((value) => !foundValues.has(value))
			.map((value) => this._selectedCache.get(value))
			.filter((opt): opt is AutocompleteOption => opt !== undefined);
		const selected = [...found, ...staticFallback, ...initialFallback, ...cached];

		// Async results change with every search; ordering by selection keeps the
		// tags from moving around while the user types.
		return this.searchFn ? selected.sort((a, b) => this.values.indexOf(a.value) - this.values.indexOf(b.value)) : selected;
	}

	/** All available options (static or async) */
	public get allOptions(): AutocompleteOption[] {
		return this.searchFn ? this.asyncOptions : this.options;
	}

	/** Filtered options for display */
	public get filteredOptions(): AutocompleteOption[] {
		if (this.searchFn) {
			return this.asyncOptions;
		}

		const query = this.search.trim().toLowerCase();
		if (!query) return this.options;

		return this.options.filter((option) => {
			const labelMatch = option.label.toLowerCase().includes(query);
			const valueMatch = option.value.toLowerCase().includes(query);
			const subtitleMatch = option.subtitle?.toLowerCase().includes(query) ?? false;
			return labelMatch || valueMatch || subtitleMatch;
		});
	}

	public get hasValue(): boolean {
		return this.multiple ? this.values.length > 0 : !!this.value;
	}

	/** Unique id of the error element (for aria-describedby) */
	public get errorId(): string {
		return `ml-autocomplete-error-${this._uid}`;
	}

	/** Unique id of the hint element (for aria-describedby) */
	public get hintId(): string {
		return `ml-autocomplete-hint-${this._uid}`;
	}

	/** Id of the message that describes the input, or undefined when there is none. */
	public get describedBy(): string | undefined {
		if (this.error) return this.errorId;
		if (this.hint) return this.hintId;
		return undefined;
	}

	/** Unique id of the listbox element (for aria-controls) */
	public get listboxId(): string {
		return `ml-autocomplete-listbox-${this._uid}`;
	}

	/** Unique id for the option at the given display index */
	public optionId = (index: number): string => {
		return `${this.listboxId}-option-${index}`;
	};

	/** Id of the keyboard-focused option, or undefined when none (omits the attribute) */
	public get activeDescendant(): string | undefined {
		return this.isOpen && this.focusedIndex >= 0 ? this.optionId(this.focusedIndex) : undefined;
	}

	/** Display text for the input in single mode */
	public get displayText(): string {
		if (this.multiple) return '';
		return this.selectedOption?.label || '';
	}

	/**
	 * The platform can hide a popover without going through `close()` — a
	 * dialog closing above it, another popover taking the top layer, the
	 * element being removed. Without observing `toggle`, `isOpen` stayed true
	 * and the component refused to reopen.
	 */
	private readonly handlePopoverToggle = (event: Event): void => {
		const state = (event as ToggleEvent).newState;

		if (state === 'closed' && this.isOpen) {
			this.resetOpenState();
		}
	};

	/** Open the dropdown */
	public open = (): void => {
		if (this.disabled || this.isOpen) return;
		if (this.minChars > 0 && this.search.length < this.minChars) return;

		const dropdownEl = this.getDropdownEl();
		if (!dropdownEl) return;

		this.optionsRendered = true;
		dropdownEl.addEventListener('toggle', this.handlePopoverToggle);
		dropdownEl.showPopover();
		this.isOpen = true;
		this.focusedIndex = this.findFirstEnabledIndex();
		this.startPositioning();
		this.addDocumentClickListener();

		this.elementRef.dispatchEvent(
			new CustomEvent('ml:open', { bubbles: true, composed: true })
		);
	};

	/** Close the dropdown */
	public close = (): void => {
		if (!this.isOpen) return;

		this.getDropdownEl()?.hidePopover();
		this.resetOpenState();

		this.elementRef.dispatchEvent(
			new CustomEvent('ml:close', { bubbles: true, composed: true })
		);
	};

	/** Select an option */
	public selectOption = (option: AutocompleteOption): void => {
		if (option.disabled) return;

		if (this.multiple) {
			this.toggleOption(option);
			return;
		}

		this._selectedCache.set(option.value, option);
		this.value = option.value;
		this.search = '';
		this.close();

		this.elementRef.dispatchEvent(
			new CustomEvent('ml:change', {
				bubbles: true,
				composed: true,
				detail: { value: this.value, option }
			})
		);
	};

	/** Handle click on option */
	public handleOptionClick = (event: Event, option: AutocompleteOption): void => {
		event.stopPropagation();
		if (this.disabled) return;
		this.selectOption(option);
	};

	/** Handle input changes */
	public handleInput = (event: Event): void => {
		if (this.disabled) return;
		const target = event.target as HTMLInputElement;
		this.search = target.value;

		// In single mode, clear the current value when the user types
		if (!this.multiple && this.value) {
			this._typing = true;
			this.value = '';
			this._typing = false;
			this.elementRef.dispatchEvent(
				new CustomEvent('ml:change', {
					bubbles: true,
					composed: true,
					detail: { value: '', option: null }
				})
			);
		}

		this.elementRef.dispatchEvent(
			new CustomEvent('ml:search', {
				bubbles: true,
				composed: true,
				detail: { query: this.search }
			})
		);

		if (this.minChars > 0 && this.search.length < this.minChars) {
			this.close();
			return;
		}

		this.focusedIndex = this.findFirstEnabledIndex();

		if (!this.isOpen) {
			this.open();
		}

		if (this.searchFn) {
			this.debouncedSearch(this.search);
		}
	};

	/** Handle input focus */
	public handleFocus = (): void => {
		if (this.disabled) return;
		if (!this.openOnFocus) return;

		if (this.minChars === 0) {
			if (this.searchFn && this.asyncOptions.length === 0) {
				this.debouncedSearch('');
			}
			if (!this.isOpen) {
				this.open();
			}
		}
	};

	/** Handle input click */
	public handleInputClick = (event: Event): void => {
		event.stopPropagation();
		if (this.disabled) return;
		if (!this.isOpen && this.minChars === 0) {
			if (this.searchFn && this.asyncOptions.length === 0) {
				this.debouncedSearch('');
			}
			this.open();
		}
	};

	/** Handle tag remove in multi mode */
	public handleTagRemove = (event: Event, value: string): void => {
		event.stopPropagation();
		if (this.disabled) return;

		this.values = this.values.filter((item) => item !== value);
		this.elementRef.dispatchEvent(
			new CustomEvent('ml:change', {
				bubbles: true,
				composed: true,
				detail: { values: [...this.values], options: this.selectedOptions }
			})
		);
	};

	/** Clear the current value (single mode) */
	public handleClear = (event: Event): void => {
		event.stopPropagation();
		if (this.disabled) return;

		this.value = '';
		this.search = '';
		this.elementRef.dispatchEvent(
			new CustomEvent('ml:change', {
				bubbles: true,
				composed: true,
				detail: { value: '', option: null }
			})
		);

		// Focus the input after clearing
		const input = this.elementRef.shadowRoot?.querySelector('.ml-autocomplete__input') as HTMLInputElement | null;
		input?.focus();
	};

	private toggleOption(option: AutocompleteOption): void {
		const exists = this.values.includes(option.value);
		this._selectedCache.set(option.value, option);
		this.values = exists ? this.values.filter((v) => v !== option.value) : [...this.values, option.value];

		this.elementRef.dispatchEvent(
			new CustomEvent('ml:change', {
				bubbles: true,
				composed: true,
				detail: { values: [...this.values], options: this.selectedOptions, option }
			})
		);

		// Clear search and refocus input
		this.search = '';
		const input = this.elementRef.shadowRoot?.querySelector('.ml-autocomplete__input') as HTMLInputElement | null;
		input?.focus();
	}

	private debouncedSearch(query: string): void {
		if (this._debounceTimer) {
			clearTimeout(this._debounceTimer);
		}
		this._debounceTimer = setTimeout(() => {
			this.executeSearch(query);
		}, this.debounce);
	}

	private async executeSearch(query: string): Promise<void> {
		if (!this.searchFn) return;

		// Request-generation counter: each search invalidates all in-flight
		// requests so a slow earlier response can never overwrite newer results.
		const generation = ++this._searchGeneration;

		this.loading = true;
		try {
			const results = await this.searchFn(query);
			if (generation !== this._searchGeneration) return;
			this.rememberSelectedOptions();
			this.asyncOptions = results;
			this.focusedIndex = this.findFirstEnabledIndex();
		} catch (error) {
			// A rejected searchFn used to become an unhandled rejection and
			// leave the spinner running forever. Report it as an event the app
			// can surface, show no results, and clear loading in `finally`.
			if (generation === this._searchGeneration) {
				this.rememberSelectedOptions();
				this.asyncOptions = [];
				this.focusedIndex = -1;
				this.elementRef.dispatchEvent(
					new CustomEvent('ml:search-error', {
						bubbles: true,
						composed: true,
						detail: { query, error }
					})
				);
			}
			console.error(`[Melodic] ml-autocomplete search failed for '${query}':`, error);
		} finally {
			if (generation === this._searchGeneration) {
				this.loading = false;
			}
		}
	}

	/** Keep the selected options before the results they came from are replaced. */
	private rememberSelectedOptions(): void {
		for (const option of this.selectedOptions) {
			this._selectedCache.set(option.value, option);
		}
	}

	/** Put every piece of open-dropdown state back to closed. */
	private resetOpenState(): void {
		this.isOpen = false;
		this.focusedIndex = -1;
		this.stopPositioning();
		this.removeDocumentClickListener();
	}

	/** Close dropdown on clicks outside the component */
	private onDocumentClick(event: MouseEvent): void {
		const path = event.composedPath();
		if (!path.includes(this.elementRef)) {
			this.close();
		}
	}

	private addDocumentClickListener(): void {
		document.addEventListener('click', this._handleDocumentClick, true);
	}

	private removeDocumentClickListener(): void {
		document.removeEventListener('click', this._handleDocumentClick, true);
	}

	/** Keep the dropdown positioned while open (repositions on scroll/resize). */
	private startPositioning(): void {
		const triggerEl = this.elementRef.shadowRoot?.querySelector('.ml-autocomplete__trigger') as HTMLElement | null;
		const dropdownEl = this.getDropdownEl();
		if (!triggerEl || !dropdownEl) return;

		this._positioner.start(triggerEl, dropdownEl);
	}

	private stopPositioning(): void {
		this._positioner.stop();
	}

	private getDropdownEl(): HTMLElement | null {
		return this.elementRef.shadowRoot?.querySelector('.ml-autocomplete__dropdown') as HTMLElement | null;
	}

	private onKeyDown(event: KeyboardEvent): void {
		if (this.disabled) return;

		switch (event.key) {
			case 'Enter':
				if (this.isOpen && this.focusedIndex >= 0) {
					event.preventDefault();
					const option = this.filteredOptions[this.focusedIndex];
					if (option && !option.disabled) {
						this.selectOption(option);
					}
				}
				break;

			case 'Escape':
				// Only claim Escape while the listbox is actually open.
				// preventDefault() on a closed control cancelled the platform's
				// close-watcher, so an enclosing dialog or drawer could not be
				// dismissed with Escape while focus sat on this field.
				if (!this.isOpen) {
					return;
				}
				event.preventDefault();
				this.close();
				break;

			case 'ArrowDown':
				event.preventDefault();
				if (!this.isOpen) {
					this.open();
				} else {
					this.focusNextOption();
				}
				break;

			case 'ArrowUp':
				event.preventDefault();
				if (this.isOpen) {
					this.focusPreviousOption();
				}
				break;

			case 'Backspace':
				if (this.multiple && this.search === '' && this.values.length > 0) {
					// The last tag on screen, which is not always the last of `values`:
					// tags follow the order of the options.
					const lastValue = this.selectedOptions.at(-1)?.value ?? this.values[this.values.length - 1];
					this.values = this.values.filter((value) => value !== lastValue);
					this.elementRef.dispatchEvent(
						new CustomEvent('ml:change', {
							bubbles: true,
							composed: true,
							detail: { values: [...this.values], options: this.selectedOptions, removedValue: lastValue }
						})
					);
				}
				break;

			case 'Tab':
				this.close();
				break;

			default:
				break;
		}
	}

	/**
	 * Keep the keyboard-focused option visible. Arrowing past the visible
	 * part of a long list used to move the highlight out of view.
	 */
	private scrollFocusedOptionIntoView(): void {
		if (this.focusedIndex < 0) return;
		scrollOptionIntoView(this.elementRef.shadowRoot, this.optionId(this.focusedIndex));
	}

	private focusNextOption(): void {
		const index = findNextEnabledIndex(this.filteredOptions, this.focusedIndex);
		if (index >= 0) {
			this.focusedIndex = index;
			this.scrollFocusedOptionIntoView();
		}
	}

	private focusPreviousOption(): void {
		const index = findPreviousEnabledIndex(this.filteredOptions, this.focusedIndex);
		if (index >= 0) {
			this.focusedIndex = index;
			this.scrollFocusedOptionIntoView();
		}
	}

	private findFirstEnabledIndex(): number {
		return firstEnabledIndex(this.filteredOptions);
	}
}

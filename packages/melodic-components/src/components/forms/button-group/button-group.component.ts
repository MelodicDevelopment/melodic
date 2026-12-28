import { MelodicComponent } from '@melodicdev/core';
import type { IElementRef, OnConnect, OnDisconnect, OnRender } from '@melodicdev/core';
import { registerAdapter } from '@melodicdev/core/forms';
import type { ControlSize } from '../../../types/index.js';
import { getHostLabel } from '../host-label.js';
import { buttonGroupTemplate } from './button-group.template.js';
import { buttonGroupStyles } from './button-group.styles.js';

registerAdapter<string | string[]>((el) => el.tagName === 'ML-BUTTON-GROUP', {
	inputEvent: 'ml:change',
	blurEvent: 'focusout',
	getValue: (el) => {
		const e = el as unknown as { value: string; values?: string[]; multiple?: boolean };
		return e.multiple ? (e.values ?? []) : (e.value ?? '');
	},
	setValue: (el, value) => {
		const e = el as unknown as { value: string; values?: string[]; multiple?: boolean };
		if (Array.isArray(value)) {
			e.values = value;
			return;
		}
		// In multiple mode the selection lives in `values`; a reset to null clears it.
		if (e.multiple && (value === null || value === undefined || value === '')) e.values = [];
		e.value = value !== null && value !== undefined ? String(value) : '';
	},
	setDisabled: (el, disabled) => { (el as unknown as { disabled: boolean }).disabled = disabled; }
});

/**
 * ml-button-group - A group of connected toggle buttons
 *
 * @example Single selection:
 * ```html
 * <ml-button-group value="list">
 *   <ml-button-group-item value="list" icon="list">List</ml-button-group-item>
 *   <ml-button-group-item value="grid" icon="grid-four">Grid</ml-button-group-item>
 * </ml-button-group>
 * ```
 *
 * @example Multiple selection:
 * ```html
 * <ml-button-group multiple>
 *   <ml-button-group-item value="bold" icon="text-bolder"></ml-button-group-item>
 *   <ml-button-group-item value="italic" icon="text-italic"></ml-button-group-item>
 *   <ml-button-group-item value="underline" icon="text-underline"></ml-button-group-item>
 * </ml-button-group>
 * ```
 *
 * @fires ml:change - Emitted when selection changes. Detail: { value: string } or { values: string[] }
 */
@MelodicComponent({
	selector: 'ml-button-group',
	template: buttonGroupTemplate,
	styles: buttonGroupStyles,
	attributes: ['value', 'variant', 'size', 'disabled', 'multiple', 'error', 'aria-label']
})
export class ButtonGroupComponent implements IElementRef, OnConnect, OnDisconnect, OnRender {
	public elementRef!: HTMLElement;

	/** Currently selected value (single selection mode) */
	public value = '';

	/** Active state style: 'outline' (gray) or 'solid' (primary color) */
	public variant: 'outline' | 'solid' = 'outline';

	/** Size variant */
	public size: ControlSize = 'md';

	/** Disable the entire group */
	public disabled = false;

	/** Allow multiple selections */
	public multiple = false;

	/** Selected values (multiple mode) */
	public values: string[] = [];

	/** Error message (shows error state when set; auto-populated by the forms system) */
	public error = '';

	/** Accessible name set through `aria-label` on the host. */
	public get hostLabel(): string | undefined {
		return getHostLabel(this.elementRef);
	}

	public onConnect(): void {
		this.elementRef.addEventListener('ml:item-click', this._handleItemClick as EventListener);
		this.syncItems();
	}

	public onRender(): void {
		// Sync slotted items after every render, so a programmatic `value` /
		// `values` / `disabled` write — including one from a :formControl
		// binding, setValue or reset — reaches them. Running the sync only on
		// create, slotchange and click meant the group ignored every
		// programmatic change.
		this.syncItems();
	}

	public onDisconnect(): void {
		this.elementRef.removeEventListener('ml:item-click', this._handleItemClick as EventListener);
	}

	/** Handle slot changes to sync initial state */
	public handleSlotChange = (): void => {
		this.syncItems();
	};

	private readonly _handleItemClick = (event: CustomEvent<{ value: string }>): void => {
		event.stopPropagation();
		const itemValue = event.detail.value;

		if (this.multiple) {
			const idx = this.values.indexOf(itemValue);
			if (idx >= 0) {
				this.values = this.values.filter((v) => v !== itemValue);
			} else {
				this.values = [...this.values, itemValue];
			}
			this.syncItems();
			this.elementRef.dispatchEvent(
				new CustomEvent('ml:change', {
					bubbles: true,
					composed: true,
					detail: { values: this.values }
				})
			);
		} else {
			this.value = itemValue;
			this.syncItems();
			this.elementRef.dispatchEvent(
				new CustomEvent('ml:change', {
					bubbles: true,
					composed: true,
					detail: { value: this.value }
				})
			);
		}
	};

	private syncItems(): void {
		const items = this.elementRef.querySelectorAll('ml-button-group-item');
		items.forEach((item) => {
			// Read the PROPERTY first: `.value=${x}` never writes an attribute,
			// so an attribute-only read saw nothing for property-bound items.
			const itemValue = (item as unknown as { value?: string }).value ?? item.getAttribute('value') ?? '';
			const isActive = this.multiple ? this.values.includes(itemValue) : itemValue === this.value;

			item.toggleAttribute('active', isActive);
			item.toggleAttribute('group-disabled', this.disabled);
			item.setAttribute('group-size', this.size);
			item.setAttribute('group-variant', this.variant);
		});
	}
}

import { MelodicComponent } from '@melodicdev/core';
import type { IElementRef, OnConnect, OnDisconnect } from '@melodicdev/core';
import { registerAdapter } from '@melodicdev/core/forms';
import { OverlayPositioner } from '../../../utils/overlay/index.js';
import { getHostLabel } from '../host-label.js';
import { timePickerTemplate } from './time-picker.template.js';
import { timePickerStyles } from './time-picker.styles.js';
import { getDeepActiveElement } from '../../../utils/accessibility/focus-trap.js';

registerAdapter<string>((el) => el.tagName === 'ML-TIME-PICKER', {
	inputEvent: 'ml:change',
	blurEvent: 'focusout',
	getValue: (el) => (el as unknown as { value: string }).value ?? '',
	setValue: (el, value) => { (el as unknown as { value: string }).value = value !== null && value !== undefined ? String(value) : ''; },
	setDisabled: (el, disabled) => { (el as unknown as { disabled: boolean }).disabled = disabled; }
});

function pad(n: number): string {
	return String(n).padStart(2, '0');
}

function formatDisplay(value: string, use12Hour: boolean): string {
	if (!value) return '';
	const parts = value.split(':');
	if (parts.length < 2) return value;
	let h = parseInt(parts[0], 10);
	const m = parts[1];
	const s = parts[2];
	const timeSuffix = s ? `:${s}` : '';
	if (!use12Hour) return `${pad(h)}:${m}${timeSuffix}`;
	const period = h >= 12 ? 'PM' : 'AM';
	if (h === 0) h = 12;
	else if (h > 12) h -= 12;
	return `${h}:${m}${timeSuffix} ${period}`;
}

function clamp(val: number, min: number, max: number): number {
	if (val < min) return max;
	if (val > max) return min;
	return val;
}

/** A field of the popover that can be typed into. */
type TimeField = 'hour' | 'minute' | 'second';

/**
 * ml-time-picker - Time input with dropdown selector
 *
 * @example
 * ```html
 * <ml-time-picker label="Start time" value="09:30"></ml-time-picker>
 * <ml-time-picker label="Meeting" use-12-hour value="14:00"></ml-time-picker>
 * <ml-time-picker label="Precise" step="1"></ml-time-picker>
 * ```
 *
 * @fires ml:change - Emitted when the time changes. Detail: { value: string }
 */
@MelodicComponent({
	selector: 'ml-time-picker',
	template: timePickerTemplate,
	styles: timePickerStyles,
	attributes: ['value', 'placeholder', 'label', 'hint', 'error', 'size', 'disabled', 'required', 'min', 'max', 'step', 'twelve-hour', 'aria-label']
})
export class TimePickerComponent implements IElementRef, OnConnect, OnDisconnect {
	public elementRef!: HTMLElement;

	/** Selected time in HH:mm or HH:mm:ss format */
	public value = '';

	/** Placeholder text */
	public placeholder = 'Select time';

	/** Field label */
	public label = '';

	/** Hint text */
	public hint = '';

	/** Error message */
	public error = '';

	/** Input size */
	public size: 'sm' | 'md' | 'lg' = 'md';

	/** Disabled state */
	public disabled = false;

	/** Required state */
	public required = false;

	/** Minimum selectable time (HH:mm) */
	public min = '';

	/** Maximum selectable time (HH:mm) */
	public max = '';

	/** Step in minutes (default 15) for the preset list. Use 1 to show seconds spinner. */
	public step = 15;

	/** Use 12-hour format with AM/PM (default: true) */
	public twelveHour = true;

	/** Whether the popover is open */
	public isOpen = false;

	/** Current editing hour */
	public editHour = 0;

	/** Current editing minute */
	public editMinute = 0;

	/** Current editing second */
	public editSecond = 0;

	/** AM or PM when in 12-hour mode */
	public editPeriod: 'AM' | 'PM' = 'AM';

	private readonly _positioner = new OverlayPositioner(() => ({
		placement: 'bottom-start',
		offset: 4
	}));

	/**
	 * Text being typed into a popover field. It is shown as typed and only read
	 * on blur, Enter or OK: clamping and zero-padding each keystroke turned
	 * "30" into 3 and "09" into 12.
	 */
	private _draft: { field: TimeField; text: string } | null = null;

	/** Accessible name set through `aria-label` on the host. */
	public get hostLabel(): string | undefined {
		return getHostLabel(this.elementRef);
	}

	public get use12Hour(): boolean {
		return this.twelveHour;
	}

	public get showSeconds(): boolean {
		return Number(this.step) === 1;
	}

	public get displayValue(): string {
		return formatDisplay(this.value, this.use12Hour);
	}

	public get displayHour(): string {
		if (this._draft?.field === 'hour') return this._draft.text;
		if (this.use12Hour) {
			let h = this.editHour;
			if (h === 0) h = 12;
			else if (h > 12) h -= 12;
			return String(h);
		}
		return pad(this.editHour);
	}

	public get displayMinute(): string {
		if (this._draft?.field === 'minute') return this._draft.text;
		return pad(this.editMinute);
	}

	public get displaySecond(): string {
		if (this._draft?.field === 'second') return this._draft.text;
		return pad(this.editSecond);
	}

	public onConnect(): void {
		const popoverEl = this.getPopoverEl();
		if (popoverEl) {
			popoverEl.addEventListener('toggle', this._handleToggle);
		}
	}

	public onDisconnect(): void {
		// Leaving the document hides the popover without a `toggle` event.
		this.isOpen = false;
		this._draft = null;
		this._positioner.stop();
		const popoverEl = this.getPopoverEl();
		if (popoverEl) {
			popoverEl.removeEventListener('toggle', this._handleToggle);
		}
	}

	public togglePopover = (): void => {
		if (this.disabled) return;
		const popoverEl = this.getPopoverEl();
		if (popoverEl) {
			popoverEl.togglePopover();
		}
	};

	public incrementHour = (): void => {
		this.commitDraft();
		if (this.use12Hour) {
			// Cycle within the current 12-hour half (AM: 0–11, PM: 12–23)
			const base = this.editPeriod === 'AM' ? 0 : 12;
			const offset = (this.editHour - base + 1) % 12;
			this.editHour = base + offset;
		} else {
			this.editHour = clamp(this.editHour + 1, 0, 23);
		}
	};

	public decrementHour = (): void => {
		this.commitDraft();
		if (this.use12Hour) {
			const base = this.editPeriod === 'AM' ? 0 : 12;
			const offset = (this.editHour - base - 1 + 12) % 12;
			this.editHour = base + offset;
		} else {
			this.editHour = clamp(this.editHour - 1, 0, 23);
		}
	};

	public incrementMinute = (): void => {
		this.commitDraft();
		this.editMinute = clamp(this.editMinute + 1, 0, 59);
	};

	public decrementMinute = (): void => {
		this.commitDraft();
		this.editMinute = clamp(this.editMinute - 1, 0, 59);
	};

	public incrementSecond = (): void => {
		this.commitDraft();
		this.editSecond = clamp(this.editSecond + 1, 0, 59);
	};

	public decrementSecond = (): void => {
		this.commitDraft();
		this.editSecond = clamp(this.editSecond - 1, 0, 59);
	};

	public togglePeriod = (): void => {
		this.commitDraft();
		this.editPeriod = this.editPeriod === 'AM' ? 'PM' : 'AM';
		const h12 = this.editHour % 12 || 12;
		this.editHour = this.to24Hour(h12, this.editPeriod);
	};

	public confirmSelection = (): void => {
		this.commitDraft();
		this.clampEditToRange();
		let timeStr = `${pad(this.editHour)}:${pad(this.editMinute)}`;
		if (this.showSeconds) {
			timeStr += `:${pad(this.editSecond)}`;
		}
		this.commitValue(timeStr);
		this.closePopover();
	};

	public handleNowClick = (): void => {
		this._draft = null;
		const now = new Date();
		this.editHour = now.getHours();
		this.editMinute = now.getMinutes();
		this.editSecond = now.getSeconds();
		this.editPeriod = this.editHour >= 12 ? 'PM' : 'AM';
		this.clampEditToRange();
	};

	/** Called when the user types a time into the input */
	public handleTimeInput = (event: Event): void => {
		const input = event.target as HTMLInputElement;
		// Browsers report every edited segment, so an out-of-range time may be
		// one on its way to a valid one. Hold it; handleTimeBlur settles it.
		if (input.value && !this.isWithinRange(input.value)) return;
		this.commitValue(input.value);
	};

	/** An out-of-range time left in the input reverts to the last committed one. */
	public handleTimeBlur = (event: Event): void => {
		const input = event.target as HTMLInputElement;
		if (input.value && !this.isWithinRange(input.value)) {
			input.value = this.value;
		}
	};

	/** Clicking the input opens the popover */
	public handleInputClick = (): void => {
		if (!this.isOpen) {
			this.togglePopover();
		}
	};

	public handleKeyDown = (event: KeyboardEvent): void => {
		if (event.key === 'Escape' && this.isOpen) {
			event.preventDefault();
			this.closePopover();
		}
		// Prevent Space from triggering the native time picker
		if (event.key === ' ') {
			event.preventDefault();
			if (!this.isOpen) {
				this.togglePopover();
			}
		}
		// Prevent F4 / Alt+Down from triggering the native picker in some browsers
		if (event.key === 'F4' || (event.altKey && event.key === 'ArrowDown')) {
			event.preventDefault();
			if (!this.isOpen) {
				this.togglePopover();
			}
		}
	};

	public handleHourInput = (event: Event): void => this.updateDraft('hour', event);

	public handleMinuteInput = (event: Event): void => this.updateDraft('minute', event);

	public handleSecondInput = (event: Event): void => this.updateDraft('second', event);

	public handleHourBlur = (event?: Event): void => this.settleField(event);

	public handleMinuteBlur = (event?: Event): void => this.settleField(event);

	public handleSecondBlur = (event?: Event): void => this.settleField(event);

	private updateDraft(field: TimeField, event: Event): void {
		const input = event.target as HTMLInputElement;
		const text = input.value.replace(/\D/g, '').slice(0, 2);
		if (input.value !== text) {
			input.value = text;
		}
		this._draft = { field, text };
	}

	/** Read the typed text into the edited time, clamped to the field's range. */
	private commitDraft(): void {
		const draft = this._draft;
		this._draft = null;
		if (!draft || draft.text === '') return;

		const typed = Number.parseInt(draft.text, 10);
		if (draft.field === 'minute') {
			this.editMinute = Math.min(typed, 59);
		} else if (draft.field === 'second') {
			this.editSecond = Math.min(typed, 59);
		} else if (this.use12Hour) {
			this.editHour = this.to24Hour(Math.max(1, Math.min(typed, 12)), this.editPeriod);
		} else {
			this.editHour = Math.min(typed, 23);
		}
	}

	/**
	 * Commit the draft and show the formatted result. Written directly because
	 * an unchanged value ("5" over "05") does not render.
	 */
	private settleField(event?: Event): void {
		this.commitDraft();
		const input = event?.target as HTMLInputElement | undefined;
		if (!input) return;
		const label = input.getAttribute('aria-label');
		input.value = label === 'Hour' ? this.displayHour : label === 'Minute' ? this.displayMinute : this.displaySecond;
	}

	public handleInputFocus = (event: Event): void => {
		(event.target as HTMLInputElement).select();
	};

	public handleSpinnerKeyDown = (event: KeyboardEvent): void => {
		const target = event.target as HTMLInputElement;
		if (event.key === 'ArrowUp') {
			event.preventDefault();
			const label = target.getAttribute('aria-label');
			if (label === 'Hour') this.incrementHour();
			else if (label === 'Minute') this.incrementMinute();
			else if (label === 'Second') this.incrementSecond();
		} else if (event.key === 'ArrowDown') {
			event.preventDefault();
			const label = target.getAttribute('aria-label');
			if (label === 'Hour') this.decrementHour();
			else if (label === 'Minute') this.decrementMinute();
			else if (label === 'Second') this.decrementSecond();
		} else if (event.key === 'Enter') {
			event.preventDefault();
			this.confirmSelection();
		}
	};

	private to24Hour(h12: number, period: 'AM' | 'PM'): number {
		if (period === 'AM') return h12 === 12 ? 0 : h12;
		return h12 === 12 ? 12 : h12 + 12;
	}

	private syncEditFromValue(): void {
		this._draft = null;
		if (this.value) {
			const parts = this.value.split(':');
			this.editHour = parseInt(parts[0], 10) || 0;
			this.editMinute = parseInt(parts[1], 10) || 0;
			this.editSecond = parts[2] ? parseInt(parts[2], 10) : 0;
		} else {
			const now = new Date();
			this.editHour = now.getHours();
			this.editMinute = now.getMinutes();
			this.editSecond = 0;
		}
		this.editPeriod = this.editHour >= 12 ? 'PM' : 'AM';
	}

	private commitValue(timeStr: string): void {
		this.value = timeStr;
		this.elementRef.dispatchEvent(
			new CustomEvent('ml:change', {
				bubbles: true,
				composed: true,
				detail: { value: timeStr }
			})
		);
	}

	private readonly _handleToggle = (event: Event): void => {
		const toggleEvent = event as ToggleEvent;
		if (toggleEvent.newState === 'open') {
			this.isOpen = true;
			this.syncEditFromValue();
			this.startPositioning();
		} else {
			this.isOpen = false;
			this._positioner.stop();
			this.returnFocus();
		}
	};

	private closePopover(): void {
		const popoverEl = this.getPopoverEl();
		if (popoverEl && this.isOpen) {
			popoverEl.hidePopover();
		}
	}

	private startPositioning(): void {
		const triggerEl = this.getTriggerEl();
		const popoverEl = this.getPopoverEl();
		if (!triggerEl || !popoverEl) return;

		this._positioner.start(triggerEl, popoverEl);
	}

	/**
	 * Return focus to the input — but only when focus was still inside this
	 * component (Escape, a selection, a click on the trigger). Closing because
	 * the user clicked or tabbed somewhere else used to yank focus back here,
	 * which made the picker impossible to leave.
	 */
	private returnFocus(): void {
		const active = getDeepActiveElement();
		const focusMovedAway = active !== null && active !== document.body && !this.elementRef.contains(active) && !this.elementRef.shadowRoot?.contains(active);

		if (focusMovedAway) {
			return;
		}

		this.getInputEl()?.focus();
	}

	/** Seconds since midnight for an `HH:mm[:ss]` string, or null. */
	private toSeconds(time: string): number | null {
		const [hours, minutes, seconds = 0] = time.split(':').map((part) => Number.parseInt(part, 10));
		return minutes === undefined || [hours, minutes, seconds].some(Number.isNaN) ? null : hours * 3600 + minutes * 60 + seconds;
	}

	/** Whether `time` is inside `min` / `max`. A `min` after `max` spans midnight, as in native inputs. */
	private isWithinRange(time: string): boolean {
		const value = this.toSeconds(time);
		const min = this.min ? this.toSeconds(this.min) : null;
		const max = this.max ? this.toSeconds(this.max) : null;
		if (value === null) return true;
		if (min !== null && max !== null && min > max) return value >= min || value <= max;
		return (min === null || value >= min) && (max === null || value <= max);
	}

	/**
	 * Clamp the edited time into the `min`/`max` window, so the popover's
	 * steppers and Now button cannot produce a value the same component
	 * rejects when typed.
	 */
	private clampEditToRange(): void {
		const current = `${pad(this.editHour)}:${pad(this.editMinute)}:${pad(this.showSeconds ? this.editSecond : 0)}`;
		if (this.isWithinRange(current)) {
			return;
		}

		const min = this.min ? this.toSeconds(this.min) : null;
		const max = this.max ? this.toSeconds(this.max) : null;
		const clamped = min !== null && this.toSeconds(current)! < min ? min : (max ?? min ?? 0);

		this.editHour = Math.floor(clamped / 3600);
		this.editMinute = Math.floor((clamped % 3600) / 60);
		this.editSecond = clamped % 60;
		this.editPeriod = this.editHour >= 12 ? 'PM' : 'AM';
	}

	private getInputEl(): HTMLElement | null {
		return this.elementRef.shadowRoot?.querySelector('.ml-time-picker__input') as HTMLElement | null;
	}

	private getTriggerEl(): HTMLElement | null {
		return this.elementRef.shadowRoot?.querySelector('.ml-time-picker__trigger') as HTMLElement | null;
	}

	private getPopoverEl(): HTMLElement | null {
		return this.elementRef.shadowRoot?.querySelector('.ml-time-picker__popover') as HTMLElement | null;
	}
}

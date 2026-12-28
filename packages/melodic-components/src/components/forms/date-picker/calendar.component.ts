import { MelodicComponent } from '@melodicdev/core';
import type { IElementRef, OnInit, OnRender } from '@melodicdev/core';
import { calendarTemplate } from './calendar.template.js';
import { calendarStyles } from './calendar.styles.js';
import { getCalendarNames } from './calendar-locale.js';

export interface CalendarDay {
	date: number;
	month: number;
	year: number;
	iso: string;
	isCurrentMonth: boolean;
	isToday: boolean;
	isSelected: boolean;
	isDisabled: boolean;
}

export interface CalendarMonth {
	index: number;
	label: string;
	isSelected: boolean;
	isCurrent: boolean;
	isDisabled: boolean;
}

export interface CalendarYear {
	year: number;
	isSelected: boolean;
	isCurrent: boolean;
	isDisabled: boolean;
	isPlaceholder: boolean;
}

export type CalendarView = 'day' | 'month' | 'year';

const YEARS_PER_PAGE = 12;
const DEFAULT_MIN_YEAR_OFFSET = 120;
const DEFAULT_MAX_YEAR_OFFSET = 10;

function toIso(year: number, month: number, day: number): string {
	return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function todayIso(): string {
	const d = new Date();
	return toIso(d.getFullYear(), d.getMonth(), d.getDate());
}

function parseYear(val: string | number): number | null {
	if (typeof val === 'number' && Number.isFinite(val)) return val;
	if (typeof val === 'string' && val.trim() !== '') {
		const n = Number.parseInt(val, 10);
		if (Number.isFinite(n)) return n;
	}
	return null;
}

/**
 * ml-calendar - Standalone calendar grid
 *
 * @example
 * ```html
 * <ml-calendar value="2026-02-08"></ml-calendar>
 * <ml-calendar min="2026-01-01" max="2026-12-31"></ml-calendar>
 * <ml-calendar min-year="1900" max-year="2030"></ml-calendar>
 * ```
 *
 * @fires ml:select - Emitted when a date is selected. Detail: { value: string }
 */
@MelodicComponent({
	selector: 'ml-calendar',
	template: calendarTemplate,
	styles: calendarStyles,
	attributes: ['value', 'min', 'max', 'min-year', 'max-year', 'locale', 'week-starts-on']
})
export class CalendarComponent implements IElementRef, OnInit, OnRender {
	public elementRef!: HTMLElement;

	/** Selected date in ISO format (YYYY-MM-DD) */
	public value = '';

	/** Minimum selectable date (YYYY-MM-DD) */
	public min = '';

	/** Maximum selectable date (YYYY-MM-DD) */
	public max = '';

	/** Earliest year reachable in the year picker (defaults to currentYear - 120) */
	public minYear: number | string = '';

	/** Latest year reachable in the year picker (defaults to currentYear + 10) */
	public maxYear: number | string = '';

	/**
	 * BCP 47 locale for month, weekday and day names. Empty (the default) keeps
	 * the English names.
	 */
	public locale = '';

	/** Day the week starts on (0=Sunday, 1=Monday) */
	public weekStartsOn = 0;

	/** Currently viewed month (0-11) */
	public viewMonth = new Date().getMonth();

	/** Currently viewed year */
	public viewYear = new Date().getFullYear();

	/** Which sub-view the calendar is showing */
	public view: CalendarView = 'day';

	/** First year shown on the current page of the year grid */
	public yearPageStart = 0;

	public onInit(): void {
		this.navigateToValue();
		this.yearPageStart = this.computeYearPageStart(this.viewYear);
	}

	/**
	 * Navigate to a newly set date. This is the only hook needed: an observed
	 * attribute write lands on the property too, while `.value=${iso}` never
	 * writes an attribute (so an attribute hook alone missed it).
	 */
	public onPropertyChange(name: string, _: unknown, newValue: unknown): void {
		if (name !== 'value' || !newValue) {
			return;
		}

		const parts = String(newValue).split('-');
		if (parts.length !== 3) {
			return;
		}

		this.viewYear = Number.parseInt(parts[0], 10);
		this.viewMonth = Number.parseInt(parts[1], 10) - 1;
		this.yearPageStart = this.computeYearPageStart(this.viewYear);
		this.rovingKey = String(newValue);
	}

	private navigateToValue(): void {
		if (!this.value) return;
		const parts = this.value.split('-');
		if (parts.length === 3) {
			this.viewYear = Number.parseInt(parts[0], 10);
			this.viewMonth = Number.parseInt(parts[1], 10) - 1;
		}
	}

	public get monthLabel(): string {
		return getCalendarNames(this.locale).months[this.viewMonth];
	}

	public get yearLabel(): string {
		return String(this.viewYear);
	}

	public get yearRangeLabel(): string {
		return `${this.yearPageStart} – ${this.yearPageStart + YEARS_PER_PAGE - 1}`;
	}

	public get headerLabel(): string {
		if (this.view === 'year') return this.yearRangeLabel;
		if (this.view === 'month') return this.yearLabel;
		return `${this.monthLabel} ${this.viewYear}`;
	}

	public get weekdays(): string[] {
		const names = getCalendarNames(this.locale).weekdays;
		return names.map((_, index) => names[(index + this.firstWeekday) % 7]);
	}

	/** `weekStartsOn` as a valid Date#getDay() index. */
	private get firstWeekday(): number {
		const day = Math.trunc(Number(this.weekStartsOn));
		return Number.isFinite(day) ? ((day % 7) + 7) % 7 : 0;
	}

	/** Days between the start of the week and `date`. */
	private weekOffset(date: Date): number {
		return (date.getDay() - this.firstWeekday + 7) % 7;
	}

	/** Accessible name of a day cell. */
	public dayLabel(day: CalendarDay): string {
		return getCalendarNames(this.locale).dayLabel(day.iso);
	}

	public get resolvedMinYear(): number {
		const parsed = parseYear(this.minYear);
		return parsed ?? new Date().getFullYear() - DEFAULT_MIN_YEAR_OFFSET;
	}

	public get resolvedMaxYear(): number {
		const parsed = parseYear(this.maxYear);
		return parsed ?? new Date().getFullYear() + DEFAULT_MAX_YEAR_OFFSET;
	}

	public get days(): CalendarDay[] {
		const year = this.viewYear;
		const month = this.viewMonth;
		const leadingDays = this.weekOffset(new Date(year, month, 1));
		const daysInMonth = new Date(year, month + 1, 0).getDate();
		const daysInPrevMonth = new Date(year, month, 0).getDate();
		const today = todayIso();

		const result: CalendarDay[] = [];

		// Leading days from previous month
		const prevMonth = month === 0 ? 11 : month - 1;
		const prevYear = month === 0 ? year - 1 : year;
		for (let i = leadingDays - 1; i >= 0; i--) {
			const d = daysInPrevMonth - i;
			const iso = toIso(prevYear, prevMonth, d);
			result.push({
				date: d,
				month: prevMonth,
				year: prevYear,
				iso,
				isCurrentMonth: false,
				isToday: iso === today,
				isSelected: iso === this.value,
				isDisabled: this.isDisabled(iso)
			});
		}

		// Current month days
		for (let d = 1; d <= daysInMonth; d++) {
			const iso = toIso(year, month, d);
			result.push({
				date: d,
				month,
				year,
				iso,
				isCurrentMonth: true,
				isToday: iso === today,
				isSelected: iso === this.value,
				isDisabled: this.isDisabled(iso)
			});
		}

		// Trailing days to complete the last row only
		const nextMonth = month === 11 ? 0 : month + 1;
		const nextYear = month === 11 ? year + 1 : year;
		const remainder = result.length % 7;
		if (remainder > 0) {
			const trailingCount = 7 - remainder;
			for (let t = 1; t <= trailingCount; t++) {
				const iso = toIso(nextYear, nextMonth, t);
				result.push({
					date: t,
					month: nextMonth,
					year: nextYear,
					iso,
					isCurrentMonth: false,
					isToday: iso === today,
					isSelected: iso === this.value,
					isDisabled: this.isDisabled(iso)
				});
			}
		}

		return result;
	}

	public get months(): CalendarMonth[] {
		const selectedMonth = this.selectedMonthForYear(this.viewYear);
		const now = new Date();
		return getCalendarNames(this.locale).monthsShort.map((label, index) => ({
			index,
			label,
			isSelected: selectedMonth === index,
			isCurrent: now.getFullYear() === this.viewYear && now.getMonth() === index,
			isDisabled: this.isMonthDisabled(this.viewYear, index)
		}));
	}

	public get years(): CalendarYear[] {
		const result: CalendarYear[] = [];
		const selectedYear = this.selectedYear();
		const now = new Date().getFullYear();
		const minY = this.resolvedMinYear;
		const maxY = this.resolvedMaxYear;
		for (let i = 0; i < YEARS_PER_PAGE; i++) {
			const year = this.yearPageStart + i;
			const inRange = year >= minY && year <= maxY;
			result.push({
				year,
				isSelected: selectedYear === year,
				isCurrent: year === now,
				isDisabled: !inRange,
				isPlaceholder: !inRange
			});
		}
		return result;
	}

	public get canPageYearsBack(): boolean {
		return this.yearPageStart > this.resolvedMinYear;
	}

	public get canPageYearsForward(): boolean {
		return this.yearPageStart + YEARS_PER_PAGE - 1 < this.resolvedMaxYear;
	}

	// ── Navigation ──────────────────────────────────────────────────────────

	public prevYear = (): void => {
		this.viewYear--;
	};

	public nextYear = (): void => {
		this.viewYear++;
	};

	public prevMonth = (): void => {
		if (this.viewMonth === 0) {
			this.viewMonth = 11;
			this.viewYear--;
		} else {
			this.viewMonth--;
		}
	};

	public nextMonth = (): void => {
		if (this.viewMonth === 11) {
			this.viewMonth = 0;
			this.viewYear++;
		} else {
			this.viewMonth++;
		}
	};

	public headerPrev = (): void => {
		if (this.view === 'year') this.prevYearPage();
		else if (this.view === 'month') this.prevYear();
		else this.prevMonth();
	};

	public headerNext = (): void => {
		if (this.view === 'year') this.nextYearPage();
		else if (this.view === 'month') this.nextYear();
		else this.nextMonth();
	};

	public headerPrevFar = (): void => {
		if (this.view === 'year') this.prevYearPage();
		else this.prevYear();
	};

	public headerNextFar = (): void => {
		if (this.view === 'year') this.nextYearPage();
		else this.nextYear();
	};

	public prevYearPage = (): void => {
		const next = this.yearPageStart - YEARS_PER_PAGE;
		const minPage = this.computeYearPageStart(this.resolvedMinYear);
		this.yearPageStart = Math.max(next, minPage);
	};

	public nextYearPage = (): void => {
		const next = this.yearPageStart + YEARS_PER_PAGE;
		const maxPage = this.computeYearPageStart(this.resolvedMaxYear);
		this.yearPageStart = Math.min(next, maxPage);
	};

	// ── View switching ──────────────────────────────────────────────────────

	public openMonthView = (): void => {
		this.view = this.view === 'month' ? 'day' : 'month';
	};

	public openYearView = (): void => {
		if (this.view === 'year') {
			this.view = 'day';
			return;
		}
		this.yearPageStart = this.computeYearPageStart(this.viewYear);
		this.view = 'year';
	};

	public selectViewMonth = (month: CalendarMonth): void => {
		if (month.isDisabled) return;
		this.viewMonth = month.index;
		this.view = 'day';
	};

	public selectViewYear = (year: CalendarYear): void => {
		if (year.isDisabled) return;
		this.viewYear = year.year;
		this.view = 'month';
	};

	// ── Day selection ───────────────────────────────────────────────────────

	public selectDay = (day: CalendarDay): void => {
		if (day.isDisabled) return;
		this.value = day.iso;
		this.viewMonth = day.month;
		this.viewYear = day.year;
		this.elementRef.dispatchEvent(
			new CustomEvent('ml:select', {
				bubbles: true,
				composed: true,
				detail: { value: day.iso }
			})
		);
	};

	public goToToday = (): void => {
		const now = new Date();
		this.viewMonth = now.getMonth();
		this.viewYear = now.getFullYear();
		this.view = 'day';
		const iso = todayIso();
		if (!this.isDisabled(iso)) {
			this.value = iso;
			this.elementRef.dispatchEvent(
				new CustomEvent('ml:select', {
					bubbles: true,
					composed: true,
					detail: { value: iso }
				})
			);
		}
	};

	// ── Keyboard navigation ─────────────────────────────────────────────────

	/**
	 * Key of the single tabbable cell (roving tabindex).
	 *
	 * Every current-month day used to be `tabindex="0"`, so tabbing through a
	 * form meant ~30 stops inside one calendar. A grid is one tab stop; arrow
	 * keys move within it.
	 */
	public rovingKey = '';

	/** Day cell that carries the tab stop. */
	public get dayTabStop(): string {
		const candidates = this.days.filter((day) => day.isCurrentMonth && !day.isDisabled);
		if (candidates.length === 0) {
			return '';
		}

		if (this.rovingKey && candidates.some((day) => day.iso === this.rovingKey)) {
			return this.rovingKey;
		}

		return (candidates.find((day) => day.isSelected) ?? candidates.find((day) => day.isToday) ?? candidates[0]).iso;
	}

	/** Month cell that carries the tab stop. */
	public get monthTabStop(): number {
		const candidates = this.months.filter((month) => !month.isDisabled);
		if (candidates.length === 0) {
			return -1;
		}

		const roving = Number.parseInt(this.rovingKey, 10);
		if (!Number.isNaN(roving) && candidates.some((month) => month.index === roving)) {
			return roving;
		}

		return (candidates.find((month) => month.isSelected) ?? candidates.find((month) => month.isCurrent) ?? candidates[0]).index;
	}

	/** Year cell that carries the tab stop. */
	public get yearTabStop(): number {
		const candidates = this.years.filter((year) => !year.isDisabled);
		if (candidates.length === 0) {
			return -1;
		}

		const roving = Number.parseInt(this.rovingKey, 10);
		if (!Number.isNaN(roving) && candidates.some((year) => year.year === roving)) {
			return roving;
		}

		return (candidates.find((year) => year.isSelected) ?? candidates.find((year) => year.isCurrent) ?? candidates[0]).year;
	}

	/** Cell to focus once the next render has produced it (month changed by keyboard). */
	private _pendingFocusKey = '';

	public onRender(): void {
		if (!this._pendingFocusKey) {
			return;
		}

		const key = this._pendingFocusKey;
		this._pendingFocusKey = '';
		const cell = this.elementRef.shadowRoot?.querySelector<HTMLButtonElement>(`.ml-calendar__grid button[data-key="${key}"]`);
		if (cell && !cell.disabled) {
			cell.focus();
		}
	}

	/**
	 * Day-grid keyboard navigation (WAI-ARIA date picker pattern).
	 *
	 * Arrows move by a day / a week and cross month boundaries, PageUp /
	 * PageDown move by a month (with Shift: a year), Home / End go to the
	 * start / end of the week. Movement used to be index arithmetic over the
	 * enabled buttons of the visible month, so it stopped dead at the month's
	 * edges and jumped unevenly around disabled dates.
	 *
	 * Returns true when the key was handled.
	 */
	private handleDayGridKey(event: KeyboardEvent, fromIso: string): boolean {
		const parts = fromIso.split('-').map((part) => Number.parseInt(part, 10));
		if (parts.length !== 3 || parts.some((part) => Number.isNaN(part))) {
			return false;
		}
		const [year, month, day] = parts;
		const from = new Date(year, month - 1, day);
		let target: Date;

		switch (event.key) {
			case 'ArrowLeft': target = new Date(year, month - 1, day - 1); break;
			case 'ArrowRight': target = new Date(year, month - 1, day + 1); break;
			case 'ArrowUp': target = new Date(year, month - 1, day - 7); break;
			case 'ArrowDown': target = new Date(year, month - 1, day + 7); break;
			case 'Home': target = new Date(year, month - 1, day - this.weekOffset(from)); break;
			case 'End': target = new Date(year, month - 1, day + (6 - this.weekOffset(from))); break;
			case 'PageUp':
			case 'PageDown': {
				const step = (event.key === 'PageUp' ? -1 : 1) * (event.shiftKey ? 12 : 1);
				const first = new Date(year, month - 1 + step, 1);
				const lastDay = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
				target = new Date(first.getFullYear(), first.getMonth(), Math.min(day, lastDay));
				break;
			}
			default:
				return false;
		}

		event.preventDefault();

		const iso = toIso(target.getFullYear(), target.getMonth(), target.getDate());
		if (this.isDisabled(iso)) {
			return true;
		}

		this.rovingKey = iso;
		if (target.getMonth() !== this.viewMonth || target.getFullYear() !== this.viewYear) {
			// The cell does not exist (or is an inert other-month cell) until
			// the new month renders; focus it from onRender.
			this.viewMonth = target.getMonth();
			this.viewYear = target.getFullYear();
			this._pendingFocusKey = iso;
			return true;
		}

		this.elementRef.shadowRoot?.querySelector<HTMLButtonElement>(`.ml-calendar__grid button[data-key="${iso}"]`)?.focus();
		return true;
	}

	public handleGridKeyDown = (event: KeyboardEvent): void => {
		const key = event.key;
		const target = event.target as HTMLElement | null;
		if (!target || target.tagName !== 'BUTTON') return;

		if (this.view === 'day' && this.handleDayGridKey(event, target.dataset.key ?? '')) {
			return;
		}

		if (key !== 'ArrowLeft' && key !== 'ArrowRight' && key !== 'ArrowUp' && key !== 'ArrowDown' && key !== 'Home' && key !== 'End') {
			return;
		}
		const grid = target.closest('.ml-calendar__grid, .ml-calendar__cell-grid') as HTMLElement | null;
		if (!grid) return;
		// Every enabled cell participates in arrow navigation; only one of them
		// is a tab stop, so filtering by tabIndex here would leave the arrows
		// with a single cell to move between.
		const cells = Array.from(grid.querySelectorAll<HTMLButtonElement>('button:not([disabled])'));
		if (cells.length === 0) return;
		const idx = cells.indexOf(target as HTMLButtonElement);
		if (idx === -1) return;

		const cols = this.view === 'day' ? 7 : 3;
		let nextIdx = idx;
		switch (key) {
			case 'ArrowLeft': nextIdx = idx - 1; break;
			case 'ArrowRight': nextIdx = idx + 1; break;
			case 'ArrowUp': nextIdx = idx - cols; break;
			case 'ArrowDown': nextIdx = idx + cols; break;
			case 'Home': nextIdx = 0; break;
			case 'End': nextIdx = cells.length - 1; break;
			default: break;
		}
		if (nextIdx < 0 || nextIdx >= cells.length) {
			event.preventDefault();
			return;
		}
		event.preventDefault();
		const next = cells[nextIdx];
		this.rovingKey = next.dataset.key ?? '';
		next.focus();
	};

	// ── Helpers ─────────────────────────────────────────────────────────────

	private computeYearPageStart(year: number): number {
		const minY = this.resolvedMinYear;
		return minY + Math.floor((year - minY) / YEARS_PER_PAGE) * YEARS_PER_PAGE;
	}

	private selectedMonthForYear(year: number): number | null {
		if (!this.value) return null;
		const parts = this.value.split('-');
		if (parts.length !== 3) return null;
		const y = Number.parseInt(parts[0], 10);
		if (y !== year) return null;
		return Number.parseInt(parts[1], 10) - 1;
	}

	private selectedYear(): number | null {
		if (!this.value) return null;
		const parts = this.value.split('-');
		if (parts.length !== 3) return null;
		return Number.parseInt(parts[0], 10);
	}

	private isMonthDisabled(year: number, month: number): boolean {
		// A month is disabled only if its entire range falls outside min/max.
		const lastDay = new Date(year, month + 1, 0).getDate();
		const monthEnd = toIso(year, month, lastDay);
		const monthStart = toIso(year, month, 1);
		if (this.min && monthEnd < this.min) return true;
		if (this.max && monthStart > this.max) return true;
		return false;
	}

	private isDisabled(iso: string): boolean {
		if (this.min && iso < this.min) return true;
		if (this.max && iso > this.max) return true;
		return false;
	}
}

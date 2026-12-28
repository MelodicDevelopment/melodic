import { MelodicComponent } from '@melodicdev/core';
import type { IElementRef, OnConnect, OnCreate, OnDisconnect, OnRender } from '@melodicdev/core';
import type { CalendarViewMode, CalendarEvent, CalendarDayCell, CalendarTimeColumn } from './calendar-view.types.js';
import {
	resolveCalendarLocale,
	bucketEventsByDate,
	toIsoDate,
	parseDate,
	addDays,
	addMonths,
	startOfWeek,
	getMonthGrid,
	getWeekColumns,
	getDayColumn,
	getWeekdayHeaders,
	getISOWeekNumber,
	formatMonthYear,
	formatDateRange,
	getMonthAbbrev,
	getDayName,
	getEventsForDate,
	getTimeSlots,
	getMonthGrid as getMiniGrid,
	getMiniCalendarDots
} from './calendar-view.utils.js';
import { calendarViewTemplate } from './calendar-view.template.js';
import { calendarViewStyles } from './calendar-view.styles.js';

/**
 * ml-calendar-view - Full-featured calendar component with month, week, and day views
 *
 * @example
 * ```html
 * <ml-calendar-view .events=${events} view="month"></ml-calendar-view>
 * ```
 *
 * @fires ml:view-change - Emitted when the view mode changes. Detail: { view }
 * @fires ml:date-change - Emitted when the navigated date changes. Detail: { date }
 * @fires ml:event-click - Emitted when a calendar event is clicked. Detail: { event }
 * @fires ml:date-click - Emitted when a date cell is clicked. Detail: { date }
 * @fires ml:add-event - Emitted when the add event button is clicked. Detail: { date? }
 */
@MelodicComponent({
	selector: 'ml-calendar-view',
	template: calendarViewTemplate,
	styles: calendarViewStyles,
	attributes: [
		'view',
		'date',
		'week-starts-on',
		'max-visible-events',
		'add-button-text',
		'hide-nav',
		'hide-today-button',
		'hide-view-selector',
		'hide-add-button',
		'locale'
	]
})
export class CalendarViewComponent implements IElementRef, OnCreate, OnConnect, OnDisconnect, OnRender {
	public elementRef!: HTMLElement;

	/** Current view mode */
	public view: CalendarViewMode = 'month';

	/** Navigated date (ISO date string) */
	public date = '';

	/**
	 * BCP 47 locale for month and weekday names. Defaults to the document's
	 * `lang` (then the browser's) — these used to be hardcoded English arrays,
	 * so the calendar showed "January" and "Mon" on every page regardless of
	 * language.
	 */
	public locale = '';

	/** Day the week starts on (0=Sunday, 1=Monday) */
	public weekStartsOn = 0;

	/** Maximum visible events per day cell in month view */
	public maxVisibleEvents = 3;

	/** Label for the add event button */
	public addButtonText = 'Add event';

	/** Hide prev/next navigation arrows */
	public hideNav = false;

	/** Hide the "Today" button */
	public hideTodayButton = false;

	/** Hide the view dropdown */
	public hideViewSelector = false;

	/** Hide the add event button */
	public hideAddButton = false;

	/** Calendar events (property-only) */
	public events: CalendarEvent[] = [];

	/** Whether the view dropdown is open */
	public isViewDropdownOpen = false;

	/** Check if header-left slot has consumer content */
	public get hasHeaderLeftSlot(): boolean {
		return this.elementRef?.querySelector('[slot="header-left"]') !== null;
	}

	/** Check if header-actions slot has consumer content */
	public get hasHeaderActionsSlot(): boolean {
		return this.elementRef?.querySelector('[slot="header-actions"]') !== null;
	}

	/**
	 * Mini calendar state for the day-view sidebar.
	 *
	 * Public (not `_`-prefixed) on purpose: `_` fields are excluded from
	 * reactivity, so the previous/next buttons changed the month and nothing
	 * re-rendered — the mini calendar simply never moved.
	 */
	public miniCalYear = 0;
	public miniCalMonth = 0;
	private _hasScrolledToTime = false;

	/** Close the view dropdown on an outside click. */
	private readonly _closeDropdown = (e: Event): void => {
		if (!this.isViewDropdownOpen) return;
		const dropdown = this.elementRef.shadowRoot?.querySelector('.ml-cv__view-dropdown');
		if (dropdown && !e.composedPath().includes(dropdown)) {
			this.isViewDropdownOpen = false;
		}
	};

	// Current date object derived from the `date` attribute
	private get _currentDate(): Date {
		if (this.date) return parseDate(this.date);
		return new Date();
	}

	public onCreate(): void {
		// Initialize date if not set
		if (!this.date) {
			const now = new Date();
			this.date = toIsoDate(now.getFullYear(), now.getMonth(), now.getDate());
		}
		// Init mini cal to current date's month
		const d = this._currentDate;
		this.miniCalYear = d.getFullYear();
		this.miniCalMonth = d.getMonth();
	}

	public onConnect(): void {
		document.addEventListener('click', this._closeDropdown, true);
	}

	public onDisconnect(): void {
		document.removeEventListener('click', this._closeDropdown, true);
	}

	public onRender(): void {
		// Auto-scroll time grid to ~6 AM on initial load
		if ((this.view === 'week' || this.view === 'day') && !this._hasScrolledToTime) {
			const shadow = this.elementRef.shadowRoot;
			if (!shadow) return;
			const scrollEl = shadow.querySelector('.ml-cv__time-scroll');
			if (scrollEl) {
				// 6 AM = row 12 (at 30-min increments), each row is 40px
				scrollEl.scrollTop = 12 * 40;
				this._hasScrolledToTime = true;
			}
		}
	}

	/* ── Header computed getters ── */

	public get todayMonthAbbrev(): string {
		return getMonthAbbrev(new Date(), this.locale);
	}

	public get todayDayNumber(): number {
		return new Date().getDate();
	}

	public get headerTitle(): string {
		return formatMonthYear(this._currentDate, this.locale);
	}

	public get weekNumber(): number {
		return getISOWeekNumber(this._currentDate);
	}

	public get headerSubtitle(): string {
		if (this.view === 'month') {
			return `Week ${this.weekNumber}`;
		}
		if (this.view === 'week') {
			const start = startOfWeek(this._currentDate, this.weekStartsOn);
			const end = addDays(start, 6);
			return formatDateRange(start, end, this.locale);
		}
		// day view
		return getDayName(this._currentDate, this.locale);
	}

	public get currentIsoDate(): string {
		const d = this._currentDate;
		return toIsoDate(d.getFullYear(), d.getMonth(), d.getDate());
	}

	/* ── Month view getters ── */

	public get weekdayHeaders(): { short: string; full: string }[] {
		return getWeekdayHeaders(this.weekStartsOn, this.locale);
	}

	public get monthGrid(): CalendarDayCell[] {
		const d = this._currentDate;
		const grid = getMonthGrid(d.getFullYear(), d.getMonth(), this.weekStartsOn);
		// Populate events for each day cell
		const buckets = bucketEventsByDate(this.events, grid[0].iso, grid[grid.length - 1].iso);
		for (const cell of grid) {
			cell.events = buckets.get(cell.iso) ?? [];
		}
		return grid;
	}

	/* ── Week view getters ── */

	public get weekColumns(): CalendarTimeColumn[] {
		return getWeekColumns(this._currentDate, this.weekStartsOn, this.events, this.locale);
	}

	public get timeSlots(): { label: string; hour: number; minute: number }[] {
		return getTimeSlots();
	}

	/* ── Day view getters ── */

	public get dayColumn(): CalendarTimeColumn {
		return getDayColumn(this._currentDate, this.events, this.locale);
	}

	public get dayEvents(): CalendarEvent[] {
		return getEventsForDate(this.events, this.currentIsoDate);
	}

	public get dayViewDateLabel(): string {
		const d = this._currentDate;
		return d.toLocaleDateString(resolveCalendarLocale(this.locale), { weekday: 'long', month: 'long', day: 'numeric' });
	}

	/* ── Mini calendar getters (day view sidebar) ── */

	public get miniCalendarTitle(): string {
		return formatMonthYear(new Date(this.miniCalYear, this.miniCalMonth, 1), this.locale);
	}

	public get miniCalendarWeekdays(): string[] {
		return getWeekdayHeaders(this.weekStartsOn, this.locale).map((h) => h.short.charAt(0));
	}

	public get miniCalendarGrid(): CalendarDayCell[] {
		return getMiniGrid(this.miniCalYear, this.miniCalMonth, this.weekStartsOn);
	}

	public get miniCalendarDots(): Set<string> {
		return getMiniCalendarDots(this.miniCalYear, this.miniCalMonth, this.events);
	}

	/* ── Navigation handlers ── */

	public navigatePrev = (): void => {
		const d = this._currentDate;
		let next: Date;
		if (this.view === 'month') {
			next = addMonths(d, -1);
		} else if (this.view === 'week') {
			next = addDays(d, -7);
		} else {
			next = addDays(d, -1);
		}
		this.setDate(next);
	};

	public navigateNext = (): void => {
		const d = this._currentDate;
		let next: Date;
		if (this.view === 'month') {
			next = addMonths(d, 1);
		} else if (this.view === 'week') {
			next = addDays(d, 7);
		} else {
			next = addDays(d, 1);
		}
		this.setDate(next);
	};

	public goToToday = (): void => {
		this.setDate(new Date());
	};

	/* ── View dropdown ── */

	public toggleViewDropdown = (): void => {
		this.isViewDropdownOpen = !this.isViewDropdownOpen;
	};

	public setView = (view: CalendarViewMode): void => {
		this.view = view;
		this.isViewDropdownOpen = false;
		this._hasScrolledToTime = false;
		this.elementRef.dispatchEvent(
			new CustomEvent('ml:view-change', {
				bubbles: true,
				composed: true,
				detail: { view }
			})
		);
	};

	/* ── Event handlers ── */

	public handleEventClick = (event: CalendarEvent): void => {
		this.elementRef.dispatchEvent(
			new CustomEvent('ml:event-click', {
				bubbles: true,
				composed: true,
				detail: { event }
			})
		);
	};

	/**
	 * Key of the single tabbable day cell. A month grid is one tab stop;
	 * arrows move within it (the cells were previously not focusable at all).
	 */
	public rovingDay = '';

	public get dayTabStop(): string {
		return this.dayTabStopIn(this.monthGrid);
	}

	/** `dayTabStop` for a grid already at hand; building one walks every event. */
	public dayTabStopIn(grid: CalendarDayCell[]): string {
		if (grid.length === 0) {
			return '';
		}

		if (this.rovingDay && grid.some((day) => day.iso === this.rovingDay)) {
			return this.rovingDay;
		}

		return (grid.find((day) => day.isToday) ?? grid.find((day) => day.isCurrentMonth) ?? grid[0]).iso;
	}

	public handleDayKeyDown = (iso: string, event: KeyboardEvent): void => {
		if (event.key === 'Enter' || event.key === ' ') {
			// The cell holds buttons ("+N more", "+") that own these keys.
			if (event.target !== event.currentTarget) return;
			event.preventDefault();
			this.handleDateClick(iso);
			return;
		}

		const deltas: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
		const delta = deltas[event.key];
		if (delta === undefined) {
			return;
		}

		const grid = this.monthGrid;
		const index = grid.findIndex((day) => day.iso === iso);
		const next = grid[index + delta];
		if (index === -1 || !next) {
			return;
		}

		event.preventDefault();
		this.rovingDay = next.iso;

		const cell = this.elementRef.shadowRoot?.querySelector<HTMLElement>(`.ml-cv__day-cell[data-key="${next.iso}"]`);
		cell?.focus();
	};

	/** Enter/Space on an event rendered as a `role="button"` element. */
	public handleEventKeyDown = (event: CalendarEvent, keyboardEvent: KeyboardEvent): void => {
		if (keyboardEvent.key !== 'Enter' && keyboardEvent.key !== ' ') return;
		keyboardEvent.preventDefault();
		keyboardEvent.stopPropagation();
		this.handleEventClick(event);
	};

	public handleDateClick = (iso: string): void => {
		this.elementRef.dispatchEvent(
			new CustomEvent('ml:date-click', {
				bubbles: true,
				composed: true,
				detail: { date: iso }
			})
		);
	};

	public handleAddEvent = (): void => {
		this.elementRef.dispatchEvent(
			new CustomEvent('ml:add-event', {
				bubbles: true,
				composed: true,
				detail: {}
			})
		);
	};

	public handleAddEventOnDate = (iso: string): void => {
		this.elementRef.dispatchEvent(
			new CustomEvent('ml:add-event', {
				bubbles: true,
				composed: true,
				detail: { date: iso }
			})
		);
	};

	public showMoreEvents = (iso: string): void => {
		// Switch to day view for the date
		this.date = iso;
		this.setView('day');
	};

	/* ── Mini calendar handlers ── */

	public miniCalPrevMonth = (): void => {
		if (this.miniCalMonth === 0) {
			this.miniCalMonth = 11;
			this.miniCalYear--;
		} else {
			this.miniCalMonth--;
		}
	};

	public miniCalNextMonth = (): void => {
		if (this.miniCalMonth === 11) {
			this.miniCalMonth = 0;
			this.miniCalYear++;
		} else {
			this.miniCalMonth++;
		}
	};

	public handleMiniCalSelect = (iso: string): void => {
		this.setDate(parseDate(iso));
	};

	/* ── Private helpers ── */

	private setDate(d: Date): void {
		this.date = toIsoDate(d.getFullYear(), d.getMonth(), d.getDate());
		this.miniCalYear = d.getFullYear();
		this.miniCalMonth = d.getMonth();
		this.elementRef.dispatchEvent(
			new CustomEvent('ml:date-change', {
				bubbles: true,
				composed: true,
				detail: { date: this.date }
			})
		);
	}
}

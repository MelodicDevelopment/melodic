import type { CalendarEvent, CalendarDayCell, CalendarTimeColumn, PositionedEvent } from './calendar-view.types.js';

/**
 * Month and weekday names, resolved through `Intl` for the active locale.
 *
 * These were hardcoded English arrays, so the calendar rendered "January" and
 * "Mon" no matter what language the page was in. Each function takes the
 * locale to use (`<ml-calendar-view locale="fr-FR">` passes its own); the
 * default follows `document.documentElement.lang`, falling back to the browser
 * locale.
 *
 * The formatters are built once per locale — constructing an `Intl` formatter
 * is expensive and these run inside render.
 */
let activeLocale: string | undefined;

/**
 * Set the locale used when a function is called without one.
 *
 * @deprecated Pass `locale` to the function instead. This is module-wide: the
 * component used to call it, so two calendars overwrote each other's language.
 */
export function setCalendarLocale(locale: string | undefined): void {
	activeLocale = locale || undefined;
}

/** The locale to format with: `locale`, else the default described above. */
export function resolveCalendarLocale(locale?: string): string | undefined {
	if (locale) {
		return locale;
	}

	if (activeLocale) {
		return activeLocale;
	}

	if (typeof document !== 'undefined') {
		const lang = document.documentElement.lang?.trim();
		if (lang) {
			return lang;
		}
	}

	return undefined;
}

const nameCache = new Map<string, string[]>();

function names(kind: 'month' | 'weekday', width: 'long' | 'short', requested?: string): string[] {
	const locale = resolveCalendarLocale(requested);
	const key = `${locale ?? 'default'}:${kind}:${width}`;
	const cached = nameCache.get(key);
	if (cached) {
		return cached;
	}

	const formatter = new Intl.DateTimeFormat(locale, kind === 'month' ? { month: width } : { weekday: width });

	// 2021-01-03 was a Sunday, so index 0 is Sunday, matching Date#getDay().
	const values =
		kind === 'month'
			? Array.from({ length: 12 }, (_, i) => formatter.format(new Date(2021, i, 1)))
			: Array.from({ length: 7 }, (_, i) => formatter.format(new Date(2021, 0, 3 + i)));

	nameCache.set(key, values);
	return values;
}

/** Full month names for the active locale ("January"). */
export function monthNames(locale?: string): string[] {
	return names('month', 'long', locale);
}

/** Abbreviated month names for the active locale ("Jan"). */
export function monthAbbrevs(locale?: string): string[] {
	return names('month', 'short', locale);
}

/** Full weekday names, Sunday first, for the active locale. */
export function dayNames(locale?: string): string[] {
	return names('weekday', 'long', locale);
}

/** Abbreviated weekday names, Sunday first, for the active locale. */
export function dayAbbrevs(locale?: string): string[] {
	return names('weekday', 'short', locale);
}

/** 30-minute time slots = 48 rows for 24 hours */
export const TIME_INCREMENT = 30;
export const TOTAL_ROWS = 48;

export function toIsoDate(year: number, month: number, day: number): string {
	return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function parseDate(iso: string): Date {
	const [y, m, d] = iso.split('T')[0].split('-').map(Number);
	return new Date(y, m - 1, d);
}

/**
 * Parse an event timestamp on the single timezone basis the calendar uses
 * everywhere: LOCAL time. Full timestamps go through `new Date(iso)` so any
 * offset/Z suffix is honored and converted to local time; date-only strings
 * are treated as local midnight (never `new Date('YYYY-MM-DD')`, which is UTC
 * midnight and shifts a day in negative-offset timezones).
 */
export function parseEventDate(iso: string): Date {
	return iso.includes('T') ? new Date(iso) : parseDate(iso);
}

/** Local-time calendar date (YYYY-MM-DD) of an event timestamp. */
export function toLocalIsoDate(date: Date): string {
	return toIsoDate(date.getFullYear(), date.getMonth(), date.getDate());
}

export function isSameDay(a: Date, b: Date): boolean {
	return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

export function isToday(date: Date): boolean {
	return isSameDay(date, new Date());
}

export function addDays(date: Date, days: number): Date {
	const result = new Date(date);
	result.setDate(result.getDate() + days);
	return result;
}

/** Same day `months` away, or that month's last day when it is shorter (Jan 31 → Feb 28). */
export function addMonths(date: Date, months: number): Date {
	const result = new Date(date);
	result.setDate(1);
	result.setMonth(result.getMonth() + months);
	result.setDate(Math.min(date.getDate(), endOfMonth(result).getDate()));
	return result;
}

export function startOfWeek(date: Date, weekStartsOn: number = 0): Date {
	const d = new Date(date);
	const day = d.getDay();
	const diff = (day - weekStartsOn + 7) % 7;
	d.setDate(d.getDate() - diff);
	return d;
}

export function startOfMonth(date: Date): Date {
	return new Date(date.getFullYear(), date.getMonth(), 1);
}

export function endOfMonth(date: Date): Date {
	return new Date(date.getFullYear(), date.getMonth() + 1, 0);
}

export function getISOWeekNumber(date: Date): number {
	const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
	d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
	const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
	return Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
}

export function formatTime(iso: string): string {
	const date = parseEventDate(iso);
	const h = date.getHours();
	const m = date.getMinutes();
	const ampm = h >= 12 ? 'PM' : 'AM';
	const hour = h % 12 || 12;
	return m === 0 ? `${hour} ${ampm}` : `${hour}:${String(m).padStart(2, '0')} ${ampm}`;
}

export function formatMonthYear(date: Date, locale?: string): string {
	return `${monthNames(locale)[date.getMonth()]} ${date.getFullYear()}`;
}

export function formatDateRange(start: Date, end: Date, locale?: string): string {
	const sMonth = monthAbbrevs(locale)[start.getMonth()];
	const eMonth = monthAbbrevs(locale)[end.getMonth()];
	if (start.getMonth() === end.getMonth() && start.getFullYear() === end.getFullYear()) {
		return `${sMonth} ${start.getDate()} – ${end.getDate()}, ${start.getFullYear()}`;
	}
	if (start.getFullYear() === end.getFullYear()) {
		return `${sMonth} ${start.getDate()} – ${eMonth} ${end.getDate()}, ${start.getFullYear()}`;
	}
	return `${sMonth} ${start.getDate()}, ${start.getFullYear()} – ${eMonth} ${end.getDate()}, ${end.getFullYear()}`;
}

export function getMonthGrid(year: number, month: number, weekStartsOn: number = 0): CalendarDayCell[] {
	const firstDay = new Date(year, month, 1);
	const firstDayOfWeek = firstDay.getDay();
	const daysInMonth = new Date(year, month + 1, 0).getDate();
	const daysInPrevMonth = new Date(year, month, 0).getDate();
	const today = new Date();
	const todayIso = toIsoDate(today.getFullYear(), today.getMonth(), today.getDate());

	const result: CalendarDayCell[] = [];

	// Leading days from previous month
	const offset = (firstDayOfWeek - weekStartsOn + 7) % 7;
	const prevMonth = month === 0 ? 11 : month - 1;
	const prevYear = month === 0 ? year - 1 : year;
	for (let i = offset - 1; i >= 0; i--) {
		const d = daysInPrevMonth - i;
		const iso = toIsoDate(prevYear, prevMonth, d);
		result.push({
			date: d, month: prevMonth, year: prevYear, iso,
			isCurrentMonth: false,
			isToday: iso === todayIso,
			events: []
		});
	}

	// Current month days
	for (let d = 1; d <= daysInMonth; d++) {
		const iso = toIsoDate(year, month, d);
		result.push({
			date: d, month, year, iso,
			isCurrentMonth: true,
			isToday: iso === todayIso,
			events: []
		});
	}

	// Trailing days to complete rows
	const totalNeeded = Math.ceil(result.length / 7) * 7;
	const nextMonth = month === 11 ? 0 : month + 1;
	const nextYear = month === 11 ? year + 1 : year;
	for (let t = 1; result.length < totalNeeded; t++) {
		const iso = toIsoDate(nextYear, nextMonth, t);
		result.push({
			date: t, month: nextMonth, year: nextYear, iso,
			isCurrentMonth: false,
			isToday: iso === todayIso,
			events: []
		});
	}

	return result;
}

export function getWeekDays(date: Date, weekStartsOn: number = 0): Date[] {
	const start = startOfWeek(date, weekStartsOn);
	return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

export function getWeekdayHeaders(weekStartsOn: number = 0, locale?: string): { short: string; full: string }[] {
	return Array.from({ length: 7 }, (_, i) => {
		const idx = (weekStartsOn + i) % 7;
		return { short: dayAbbrevs(locale)[idx], full: dayNames(locale)[idx] };
	});
}

/**
 * First and last LOCAL calendar date (YYYY-MM-DD) an event occupies.
 *
 * Local dates are the same basis used to render the time, so a `…T23:00:00Z`
 * event never lands on its UTC date while displaying a local-shifted time on
 * the wrong day. A date-only `end` is the last day, inclusive; a timestamp that
 * ends exactly at midnight ends with the day before.
 */
export function getEventDays(event: CalendarEvent): { first: string; last: string } {
	const start = parseEventDate(event.start);
	const first = toLocalIsoDate(start);
	if (!event.end) return { first, last: first };

	let end = parseEventDate(event.end);
	if (event.end.includes('T') && end.getTime() > start.getTime()) {
		end = new Date(end.getTime() - 1);
	}
	// A missing, invalid or reversed end leaves the event on its start day.
	return { first, last: end.getTime() > start.getTime() ? toLocalIsoDate(end) : first };
}

/**
 * Events per local date, for the dates from `from` to `to` (inclusive). One
 * pass over the events, however many days are displayed.
 */
export function bucketEventsByDate(events: CalendarEvent[], from: string, to: string): Map<string, CalendarEvent[]> {
	const buckets = new Map<string, CalendarEvent[]>();
	for (const event of events) {
		const { first, last } = getEventDays(event);
		if (first > to || last < from) continue;

		const until = last < to ? last : to;
		for (let iso = first > from ? first : from; iso <= until; iso = toLocalIsoDate(addDays(parseDate(iso), 1))) {
			const bucket = buckets.get(iso);
			if (bucket) bucket.push(event);
			else buckets.set(iso, [event]);
		}
	}
	return buckets;
}

/** Events that occupy a local date, including ones that started earlier. */
export function getEventsForDate(events: CalendarEvent[], iso: string): CalendarEvent[] {
	return events.filter((event) => {
		const { first, last } = getEventDays(event);
		return first <= iso && iso <= last;
	});
}

export function getMonthAbbrev(date: Date, locale?: string): string {
	return monthAbbrevs(locale)[date.getMonth()];
}

export function getDayAbbrev(date: Date, locale?: string): string {
	return dayAbbrevs(locale)[date.getDay()];
}

export function getDayName(date: Date, locale?: string): string {
	return dayNames(locale)[date.getDay()];
}

/** Minutes from local midnight, rounded out to whole 30-minute rows. */
interface EventSpan {
	/** Exact start, for ordering events that share a row */
	exactStart: number;
	start: number;
	end: number;
}

/**
 * The part of an event that falls on one local day.
 *
 * Without `iso` that is the event's start day. An event that began earlier
 * starts at midnight and one that continues runs to the end of the day, so grid
 * spans stay valid (gridRowEnd > gridRowStart). Reversed or zero-length input
 * gets one row.
 *
 * Spans are rounded out to rows here, before column packing: packing by exact
 * minutes let 9:00–9:10 and 9:15–9:25 share a column although both are drawn in
 * the 9:00 row, one on top of the other.
 */
function getEventSpan(event: CalendarEvent, iso?: string): EventSpan {
	const { first, last } = getEventDays(event);
	const day = iso ?? first;
	const startDate = parseEventDate(event.start);
	const endDate = parseEventDate(event.end);

	const exactStart = day > first ? 0 : startDate.getHours() * 60 + startDate.getMinutes();
	let end = endDate.getHours() * 60 + endDate.getMinutes();
	// Ends on a later day, or at the midnight that closes this one, or on a
	// date-only last day (which is inclusive).
	if (day < last || !isSameDay(parseDate(day), endDate) || (first !== last && !event.end.includes('T'))) {
		end = endDate.getTime() > startDate.getTime() ? 24 * 60 : exactStart;
	}

	const start = Math.floor(exactStart / TIME_INCREMENT) * TIME_INCREMENT;
	return { exactStart, start, end: Math.max(Math.ceil(end / TIME_INCREMENT) * TIME_INCREMENT, start + TIME_INCREMENT) };
}

/**
 * Position a day's events on the time grid, side by side where they overlap.
 *
 * @param iso - The day being laid out; defaults to each event's start day
 */
export function layoutOverlappingEvents(events: CalendarEvent[], iso?: string): PositionedEvent[] {
	if (events.length === 0) return [];

	// Keyed by the event object: recurring entries may share an id.
	const spans = new Map<CalendarEvent, EventSpan>();
	for (const event of events) {
		spans.set(event, getEventSpan(event, iso));
	}
	const spanOf = (event: CalendarEvent): EventSpan => spans.get(event)!;

	const sorted = [...spans.keys()].sort((a, b) => {
		const aSpan = spanOf(a);
		const bSpan = spanOf(b);
		if (aSpan.exactStart !== bSpan.exactStart) return aSpan.exactStart - bSpan.exactStart;
		return (bSpan.end - bSpan.start) - (aSpan.end - aSpan.start);
	});

	// End of the last event in each column.
	const columnEnds: number[] = [];
	const eventColumns = new Map<CalendarEvent, number>();
	const result: PositionedEvent[] = [];

	let group: CalendarEvent[] = [];
	let groupEnd = 0;

	/** Events that overlap, directly or through each other, share one column count. */
	const closeGroup = (): void => {
		const total = columnEnds.length;
		for (const event of group) {
			const { start, end } = spanOf(event);
			result.push({
				event,
				gridRowStart: start / TIME_INCREMENT + 1,
				gridRowEnd: end / TIME_INCREMENT + 1,
				left: eventColumns.get(event)! / total,
				width: 1 / total
			});
		}
		group = [];
		columnEnds.length = 0;
	};

	for (const event of sorted) {
		const { start, end } = spanOf(event);
		if (group.length > 0 && start >= groupEnd) {
			closeGroup();
			groupEnd = 0;
		}

		const free = columnEnds.findIndex((columnEnd) => columnEnd <= start);
		const column = free === -1 ? columnEnds.length : free;
		columnEnds[column] = end;
		eventColumns.set(event, column);
		group.push(event);
		groupEnd = Math.max(groupEnd, end);
	}
	closeGroup();

	return result;
}

export function getTimeSlots(): { label: string; hour: number; minute: number }[] {
	const slots: { label: string; hour: number; minute: number }[] = [];
	for (let h = 0; h < 24; h++) {
		for (let m = 0; m < 60; m += TIME_INCREMENT) {
			const ampm = h >= 12 ? 'PM' : 'AM';
			const hour = h % 12 || 12;
			const label = m === 0 ? `${hour} ${ampm}` : '';
			slots.push({ label, hour: h, minute: m });
		}
	}
	return slots;
}

export function getWeekColumns(date: Date, weekStartsOn: number, events: CalendarEvent[], locale?: string): CalendarTimeColumn[] {
	const days = getWeekDays(date, weekStartsOn);
	const buckets = bucketEventsByDate(events, toLocalIsoDate(days[0]), toLocalIsoDate(days[6]));
	return days.map((day) => toTimeColumn(day, buckets.get(toLocalIsoDate(day)) ?? [], locale));
}

export function getDayColumn(date: Date, events: CalendarEvent[], locale?: string): CalendarTimeColumn {
	return toTimeColumn(date, getEventsForDate(events, toLocalIsoDate(date)), locale);
}

function toTimeColumn(date: Date, events: CalendarEvent[], locale?: string): CalendarTimeColumn {
	const iso = toLocalIsoDate(date);
	return {
		date: iso,
		dayLabel: dayAbbrevs(locale)[date.getDay()],
		dayNumber: date.getDate(),
		isToday: isToday(date),
		events: layoutOverlappingEvents(events.filter((event) => !event.allDay), iso),
		allDayEvents: events.filter((event) => event.allDay)
	};
}

export function getMiniCalendarDots(year: number, month: number, events: CalendarEvent[]): Set<string> {
	const daysInMonth = new Date(year, month + 1, 0).getDate();
	return new Set(bucketEventsByDate(events, toIsoDate(year, month, 1), toIsoDate(year, month, daysInMonth)).keys());
}

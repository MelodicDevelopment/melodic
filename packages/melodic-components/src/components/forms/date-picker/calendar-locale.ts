/**
 * Month, weekday and day names for ml-calendar.
 *
 * Without a locale the calendar keeps its English names. With one they come
 * from `Intl`, always in the Gregorian calendar: the grid is Gregorian, and
 * locales such as th-TH or fa-IR default to another calendar system.
 *
 * INTERNAL: not exported from the package root.
 */

export interface CalendarNames {
	months: string[];
	monthsShort: string[];
	/** Sunday first, matching Date#getDay(). */
	weekdays: string[];
	/** Full date for a day cell's accessible name. */
	dayLabel: (iso: string) => string;
}

const DEFAULT_NAMES: CalendarNames = {
	months: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
	monthsShort: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
	weekdays: ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'],
	dayLabel: (iso) => iso
};

/** Building Intl formatters is expensive and these names are read on every render. */
const namesByLocale = new Map<string, CalendarNames>();

/** Names for a BCP 47 `locale`; the English defaults when it is empty or malformed. */
export function getCalendarNames(locale: string): CalendarNames {
	if (!locale) {
		return DEFAULT_NAMES;
	}

	let names = namesByLocale.get(locale);
	if (!names) {
		names = buildNames(locale);
		namesByLocale.set(locale, names);
	}
	return names;
}

function buildNames(locale: string): CalendarNames {
	try {
		const formatter = (options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat => new Intl.DateTimeFormat(locale, { calendar: 'gregory', ...options });
		const months = (width: 'long' | 'short'): string[] => {
			const format = formatter({ month: width });
			return Array.from({ length: 12 }, (_, index) => format.format(new Date(2021, index, 1)));
		};
		const weekday = formatter({ weekday: 'short' });
		const day = formatter({ weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

		return {
			months: months('long'),
			monthsShort: months('short'),
			// 2021-01-03 was a Sunday.
			weekdays: Array.from({ length: 7 }, (_, index) => weekday.format(new Date(2021, 0, 3 + index))),
			dayLabel: (iso) => {
				const [year, month, date] = iso.split('-').map(Number);
				return day.format(new Date(year, month - 1, date));
			}
		};
	} catch {
		return DEFAULT_NAMES;
	}
}

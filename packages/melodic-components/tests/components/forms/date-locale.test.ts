import { describe, it, expect, afterEach } from 'vitest';
import '../../../src/components/forms/date-time-picker/index';
import '../../../src/components/forms/date-picker/index';
import { flush, createComponent, removeComponent, shadowQuery, shadowQueryAll } from '../../helpers/component-test-utils';

describe('date locale and week start', () => {
	let el: any;

	afterEach(() => {
		if (el) removeComponent(el);
	});

	const weekdays = (host: HTMLElement): string[] => shadowQueryAll(host, '.ml-calendar__weekday').map((day) => day.textContent!);
	const firstCell = (): string | undefined => shadowQuery<HTMLElement>(el, '.ml-calendar__day')!.dataset.key;

	it.each(['th-TH', 'fa-IR', 'ar-SA', 'he-IL', 'ja-JP'])('%s dates commit back unchanged', async (locale) => {
		el = createComponent('ml-date-picker', { attributes: { value: '2026-02-08', locale } });
		await flush();
		shadowQuery(el, 'input')!.dispatchEvent(new Event('change'));
		expect(el.value).toBe('2026-02-08');
		await flush();

		// A different date typed in the displayed format is read as Gregorian too.
		const input = shadowQuery<HTMLInputElement>(el, 'input')!;
		el.value = '2025-11-30';
		await flush();
		const text = input.value;
		el.value = '';
		await flush();
		input.value = text;
		input.dispatchEvent(new Event('change'));
		expect(el.value).toBe('2025-11-30');
	});

	it('ml-calendar is English and starts on Sunday by default', async () => {
		el = createComponent('ml-calendar', { attributes: { value: '2026-02-08' } });
		await flush();
		expect(weekdays(el)).toEqual(['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']);
		expect(el.component.monthLabel).toBe('February');
		expect(firstCell()).toBe('2026-02-01');
		expect(shadowQuery(el, '[data-key="2026-02-08"]')!.getAttribute('aria-label')).toBe('2026-02-08');
	});

	it('ml-calendar follows locale and week-starts-on', async () => {
		el = createComponent('ml-calendar', { attributes: { value: '2026-02-11', locale: 'de-DE', 'week-starts-on': '1' } });
		await flush();
		expect(weekdays(el)).toEqual(['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So']);
		expect(el.component.monthLabel).toBe('Februar');
		expect(firstCell()).toBe('2026-01-26');
		expect(shadowQueryAll(el, '.ml-calendar__day').length % 7).toBe(0);
		expect(shadowQuery(el, '[data-key="2026-02-11"]')!.getAttribute('aria-label')).toBe('Mittwoch, 11. Februar 2026');

		const press = async (from: string, key: string): Promise<string | undefined> => {
			shadowQuery(el, `[data-key="${from}"]`)!.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
			await flush();
			return (el.shadowRoot.activeElement as HTMLElement | null)?.dataset.key;
		};
		expect(await press('2026-02-11', 'Home')).toBe('2026-02-09');
		expect(await press('2026-02-11', 'End')).toBe('2026-02-15');
	});

	it('ml-calendar falls back to English for a malformed locale', async () => {
		el = createComponent('ml-calendar', { attributes: { locale: 'not_a_locale' } });
		await flush();
		expect(weekdays(el)[0]).toBe('Su');
	});

	it('ml-date-time-picker passes both down to the calendar', async () => {
		el = createComponent('ml-date-time-picker', { attributes: { locale: 'de-DE', 'week-starts-on': '1' } });
		await flush();
		const calendar = el.shadowRoot.querySelector('ml-date-picker').shadowRoot.querySelector('ml-calendar');
		await flush();
		expect(weekdays(calendar)[0]).toBe('Mo');
		expect(weekdays(calendar)[1]).toBe('Di');
	});
});

describe('ml-date-time-picker partial values', () => {
	let el: any;

	afterEach(() => removeComponent(el));

	it('reads back the time-only value it emits', async () => {
		el = createComponent('ml-date-time-picker', { attributes: { value: '09:30' } });
		await flush();
		expect([el.dateValue, el.timeValue]).toEqual(['', '09:30']);
	});

	it('drops the old time when a date-only value is set', async () => {
		el = createComponent('ml-date-time-picker', { attributes: { value: '2026-02-08T09:30' } });
		await flush();
		el.value = '2026-03-01';
		await flush();
		await flush();
		expect([el.dateValue, el.timeValue]).toEqual(['2026-03-01', '']);
	});
});

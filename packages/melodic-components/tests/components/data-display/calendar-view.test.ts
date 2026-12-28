import { describe, it, expect, afterEach, vi } from 'vitest';
import '../../../src/components/data-display/calendar-view/calendar-view.component';
import * as utils from '../../../src/components/data-display/calendar-view/calendar-view.utils';
import { createComponent, shadowQuery, shadowQueryAll, shadowText } from '../../helpers/component-test-utils';

const settle = (): Promise<void> => new Promise((r) => setTimeout(r, 5));
const ev = (id: string, start: string, end: string, extra = {}): any => ({ id, title: id, start, end, ...extra });

describe('calendar utils', () => {
	it('addMonths stays in the target month', () => {
		const next = utils.addMonths(new Date(2026, 0, 31), 1);
		expect([next.getMonth(), next.getDate()]).toEqual([1, 28]);
		const back = utils.addMonths(new Date(2026, 2, 31), -1);
		expect([back.getMonth(), back.getDate()]).toEqual([1, 28]);
	});

	it('puts a multi-day event on each of its days', () => {
		const conf = ev('conf', '2026-01-12', '2026-01-14', { allDay: true });
		const days = ['2026-01-11', '2026-01-12', '2026-01-13', '2026-01-14', '2026-01-15'];
		expect(days.map((d) => utils.getEventsForDate([conf], d).length)).toEqual([0, 1, 1, 1, 0]);
		expect([...utils.getMiniCalendarDots(2026, 0, [conf])]).toEqual(['2026-01-12', '2026-01-13', '2026-01-14']);
	});

	it('ends an event at midnight on the day before, and a reversed one on its start day', () => {
		expect(utils.getEventsForDate([ev('x', '2026-01-12T20:00:00', '2026-01-13T00:00:00')], '2026-01-13')).toEqual([]);
		expect(utils.getEventsForDate([ev('x', '2026-01-12T20:00:00', '2026-01-10T00:00:00')], '2026-01-12')).toHaveLength(1);
	});

	it('splits an overnight event into the part on each day', () => {
		const night = ev('night', '2026-01-12T23:00:00', '2026-01-13T01:00:00');
		const spans = ['2026-01-12', '2026-01-13'].map((iso) => {
			const [p] = utils.getDayColumn(utils.parseDate(iso), [night]).events;
			return [p.gridRowStart, p.gridRowEnd];
		});
		expect(spans).toEqual([[47, 49], [1, 3]]);
	});

	it('covers the row an event ends in, and never stacks two events in one row', () => {
		const [long] = utils.layoutOverlappingEvents([ev('l', '2026-01-12T09:00:00', '2026-01-12T09:45:00')]);
		expect([long.gridRowStart, long.gridRowEnd]).toEqual([19, 21]);
		const short = utils.layoutOverlappingEvents([ev('a', '2026-01-12T09:00:00', '2026-01-12T09:10:00'), ev('b', '2026-01-12T09:15:00', '2026-01-12T09:25:00')]);
		expect(short.map((p) => [p.left, p.width])).toEqual([[0, 0.5], [0.5, 0.5]]);
	});
});

describe('ml-calendar-view', () => {
	let els: any[] = [];
	const mount = async (properties: Record<string, unknown>): Promise<any> => {
		const el = createComponent('ml-calendar-view', { properties });
		els.push(el);
		await settle();
		return el;
	};
	afterEach(() => {
		els.forEach((el) => el.remove());
		els = [];
	});

	it('shows all-day events in the week view', async () => {
		const el = await mount({ date: '2026-01-13', view: 'week', events: [ev('Conf', '2026-01-12', '2026-01-14', { allDay: true })] });
		expect(shadowQueryAll(el, '.ml-cv__all-day-cell .ml-cv__event-pill')).toHaveLength(3);
		el.events = [];
		await settle();
		expect(shadowQuery(el, '.ml-cv__all-day')).toBeNull();
	});

	it('leaves Enter on a button inside a day to that button', async () => {
		const el = await mount({ date: '2026-01-13' });
		const clicks = vi.fn();
		el.addEventListener('ml:date-click', clicks);
		const add = shadowQuery<HTMLElement>(el, '.ml-cv__day-add')!;
		const event = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
		add.dispatchEvent(event);
		expect(clicks).not.toHaveBeenCalled();
		expect(event.defaultPrevented).toBe(false);
	});

	it('two calendars keep their own language, and a change applies at once', async () => {
		const fr = await mount({ date: '2026-01-13', locale: 'fr-FR' });
		await mount({ date: '2026-01-13', locale: 'de-DE' });
		expect(fr.headerTitle).toBe('janvier 2026');
		fr.locale = 'es-ES';
		await settle();
		expect(shadowText(fr)).toContain('enero 2026');
	});

	it('walks the events once per render, not once per cell', async () => {
		let reads = 0;
		const events = Array.from({ length: 50 }, (_, i) => ({ id: `e${i}`, title: 'x', end: '2026-01-13T10:00:00', get start() { reads++; return '2026-01-13T09:00:00'; } }));
		const el = await mount({ date: '2026-01-13', events, maxVisibleEvents: 1 });
		reads = 0;
		el.maxVisibleEvents = 2;
		await settle();
		expect(reads).toBeLessThan(50 * 12);
	});

	it('has grid semantics and keyboard-operable events', async () => {
		const el = await mount({ date: '2026-01-13', events: [ev('m', '2026-01-13T09:00:00', '2026-01-13T10:00:00')] });
		expect(shadowQueryAll(el, '[role="grid"] [role="row"] [role="gridcell"]').length % 7).toBe(0);
		expect(shadowQueryAll(el, '[role="row"] [role="gridcell"]').length).toBeGreaterThan(27);
		expect(shadowQueryAll(el, '[role="columnheader"]')).toHaveLength(7);
		const clicks = vi.fn();
		el.addEventListener('ml:event-click', clicks);
		for (const [view, selector] of [['week', '.ml-cv__time-event'], ['day', '.ml-cv__time-event'], ['day', '.ml-cv__sidebar-event']]) {
			el.view = view;
			await settle();
			const node = shadowQuery<HTMLElement>(el, selector)!;
			expect([node.getAttribute('role'), node.getAttribute('tabindex')]).toEqual(['button', '0']);
			node.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
		}
		expect(clicks).toHaveBeenCalledTimes(3);
	});

	it('closes the view menu on an outside click after being attached again', async () => {
		const el = await mount({ date: '2026-01-13' });
		el.remove();
		await settle();
		document.body.appendChild(el);
		await settle();
		el.isViewDropdownOpen = true;
		await settle();
		document.body.click();
		expect(el.isViewDropdownOpen).toBe(false);
	});
});

import { html, repeat, when, classMap } from '@melodicdev/core';
import type { CalendarViewComponent } from './calendar-view.component.js';
import type { CalendarDayCell, CalendarEvent } from './calendar-view.types.js';
import { formatTime, getEventDays } from './calendar-view.utils.js';

/** An event as a pill, on day `iso` (it may have started on an earlier one). */
export function renderEventPill(c: CalendarViewComponent, event: CalendarEvent, iso: string) {
	const color = event.color || 'blue';
	// A click-only <div> is invisible to keyboard and assistive tech; give the
	// pill a button role, a tab stop and Enter/Space activation.
	return html`
		<div
			part="event-pill"
			class=${classMap({
				'ml-cv__event-pill': true,
				[`ml-cv__event-pill--${color}`]: true
			})}
			role="button"
			tabindex="0"
			aria-label=${event.title}
			@click=${(e: Event) => { e.stopPropagation(); c.handleEventClick(event); }}
			@keydown=${(e: KeyboardEvent) => c.handleEventKeyDown(event, e)}
		>
			${when(!event.allDay && getEventDays(event).first === iso, () => html`
				<span part="event-pill-time" class="ml-cv__event-pill-time">${formatTime(event.start)}</span>
			`)}
			<span part="event-pill-title" class="ml-cv__event-pill-title">${event.title}</span>
		</div>
	`;
}

export function renderMonthView(c: CalendarViewComponent) {
	const headers = c.weekdayHeaders;
	const grid = c.monthGrid;
	// Once per render: this was read per cell, rebuilding the grid 42 times.
	const tabStop = c.dayTabStopIn(grid);
	const weeks = Array.from({ length: grid.length / 7 }, (_, i) => grid.slice(i * 7, i * 7 + 7));
	const today = new Date();
	const todayDayIndex = today.getDay();
	const weekStartsOn = c.weekStartsOn;

	return html`
		<div part="month" class="ml-cv__month" role="grid" aria-label=${c.headerTitle}>
			<div part="weekday-header" class="ml-cv__weekday-header" role="row">
				${repeat(headers, (h: { short: string; full: string }) => h.short, (h: { short: string; full: string }, i: number) => {
					const dayIndex = (weekStartsOn + i) % 7;
					return html`
						<div part="weekday" class=${classMap({
							'ml-cv__weekday': true,
							'ml-cv__weekday--today': dayIndex === todayDayIndex
						})} role="columnheader" aria-label=${h.full}>${h.short}</div>
					`;
				})}
			</div>

			<div part="month-grid" class="ml-cv__month-grid" role="rowgroup">
				${repeat(weeks, (week: CalendarDayCell[]) => week[0].iso, (week: CalendarDayCell[]) => html`<div part="week-row" class="ml-cv__week-row" role="row">
				${repeat(week, (day: CalendarDayCell) => day.iso, (day: CalendarDayCell) => {
					const visible = day.events.slice(0, c.maxVisibleEvents);
					const overflow = day.events.length - c.maxVisibleEvents;

					return html`
						<div
							part="day-cell"
							class=${classMap({
								'ml-cv__day-cell': true,
								'ml-cv__day-cell--other-month': !day.isCurrentMonth
							})}
							role="gridcell"
							tabindex=${day.iso === tabStop ? '0' : '-1'}
							data-key=${day.iso}
							aria-label=${day.iso}
							@click=${() => c.handleDateClick(day.iso)}
							@keydown=${(e: KeyboardEvent) => c.handleDayKeyDown(day.iso, e)}
						>
							<div part="day-number" class=${classMap({
								'ml-cv__day-number': true,
								'ml-cv__day-number--today': day.isToday
							})}>${day.date}</div>

							<div part="day-events" class="ml-cv__day-events">
								${repeat(visible, (e: CalendarEvent) => e.id, (e: CalendarEvent) => renderEventPill(c, e, day.iso))}
								${when(overflow > 0, () => html`
									<button
										type="button"
										part="more-link"
										class="ml-cv__more-link"
										@click=${(e: Event) => { e.stopPropagation(); c.showMoreEvents(day.iso); }}
									>${overflow} more...</button>
								`)}
							</div>

							<button
								type="button"
								part="day-add"
								class="ml-cv__day-add"
								aria-label="Add event"
								@click=${(e: Event) => { e.stopPropagation(); c.handleAddEventOnDate(day.iso); }}
							>+</button>
						</div>
					`;
				})}
				</div>`)}
			</div>
		</div>
	`;
}

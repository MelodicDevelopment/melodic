import { html, repeat, when, classMap } from '@melodicdev/core';
import type { CalendarViewComponent } from './calendar-view.component.js';
import type { CalendarEvent, CalendarTimeColumn, PositionedEvent } from './calendar-view.types.js';
import { formatTime, TOTAL_ROWS } from './calendar-view.utils.js';
import { renderEventPill } from './calendar-view-month.template.js';

function renderTimeEvent(c: CalendarViewComponent, pe: PositionedEvent, colIndex: number) {
	const color = pe.event.color || 'blue';
	return html`
		<div
			part="time-event"
			class=${classMap({
				'ml-cv__time-event': true,
				[`ml-cv__time-event--${color}`]: true
			})}
			style="grid-row: ${pe.gridRowStart} / ${pe.gridRowEnd}; grid-column: ${colIndex + 2}; margin-left: ${pe.left * 100}%; width: ${pe.width * 100}%;"
			role="button"
			tabindex="0"
			@click=${(e: Event) => { e.stopPropagation(); c.handleEventClick(pe.event); }}
			@keydown=${(e: KeyboardEvent) => c.handleEventKeyDown(pe.event, e)}
		>
			<div part="time-event-title" class="ml-cv__time-event-title">${pe.event.title}</div>
			<div part="time-event-time" class="ml-cv__time-event-time">${formatTime(pe.event.start)} – ${formatTime(pe.event.end)}</div>
		</div>
	`;
}

export function renderWeekView(c: CalendarViewComponent) {
	const columns = c.weekColumns;
	const timeSlots = c.timeSlots;

	return html`
		<div part="time-layout" class="ml-cv__time-layout">
			<div part="time-header" class="ml-cv__time-header ml-cv__time-header--week">
				<div part="time-header-gutter" class="ml-cv__time-header-gutter"></div>
				${repeat(columns, (col: CalendarTimeColumn) => col.date, (col: CalendarTimeColumn) => html`
					<div part="time-header-day" class=${classMap({
						'ml-cv__time-header-day': true,
						'ml-cv__time-header-day--today': col.isToday
					})}>
						<span part="time-header-label" class="ml-cv__time-header-label">${col.dayLabel}</span>
						<span part="time-header-number" class="ml-cv__time-header-number">${col.dayNumber}</span>
					</div>
				`)}
			</div>

			${when(columns.some((col: CalendarTimeColumn) => (col.allDayEvents ?? []).length > 0), () => html`
				<div part="all-day" class="ml-cv__all-day">
					<div part="all-day-label" class="ml-cv__all-day-label">All day</div>
					${repeat(columns, (col: CalendarTimeColumn) => col.date, (col: CalendarTimeColumn) => html`
						<div part="all-day-cell" class="ml-cv__all-day-cell">
							${repeat(col.allDayEvents ?? [], (event: CalendarEvent) => event.id, (event: CalendarEvent) => renderEventPill(c, event, col.date))}
						</div>
					`)}
				</div>
			`)}

			<div part="time-scroll" class="ml-cv__time-scroll">
				<div part="time-body" class="ml-cv__time-body ml-cv__time-body--week" style="--cv-rows: ${TOTAL_ROWS};">
					<!-- Time gutter column -->
					<div part="time-gutter" class="ml-cv__time-gutter" style="grid-row: 1 / ${TOTAL_ROWS + 1}; grid-column: 1;"></div>

					<!-- Day columns (background grid lines) -->
					${repeat(columns, (col: CalendarTimeColumn) => col.date, (_col: CalendarTimeColumn, colIdx: number) => html`
						<div
							part="time-column"
							class=${classMap({ 'ml-cv__time-column': true, 'ml-cv__time-column--last': colIdx === 6 })}
							style="grid-row: 1 / ${TOTAL_ROWS + 1}; grid-column: ${colIdx + 2};"
						></div>
					`)}

					<!-- Row grid lines -->
					${repeat(timeSlots, (_slot: { label: string; hour: number; minute: number }, i: number) => `row-${i}`, (_: { label: string; hour: number; minute: number }, i: number) => html`
						<div part="time-row" class="ml-cv__time-row" style="grid-row: ${i + 1}; grid-column: 1 / ${columns.length + 2};"></div>
					`)}

					<!-- Time slot labels in gutter -->
					${repeat(timeSlots, (_slot: { label: string; hour: number; minute: number }, i: number) => `label-${i}`, (slot: { label: string; hour: number; minute: number }, i: number) => html`
						<div part="time-label" class="ml-cv__time-label" style="grid-row: ${i + 1}; grid-column: 1;">${slot.label}</div>
					`)}

					<!-- Events placed on the grid -->
					${repeat(
						columns.flatMap((col: CalendarTimeColumn, colIdx: number) =>
							col.events.map((pe: PositionedEvent) => ({ pe, colIdx, date: col.date }))
						),
						// An event that crosses midnight is in two columns.
						(entry: { pe: PositionedEvent; colIdx: number; date: string }) => `${entry.date}:${entry.pe.event.id}`,
						(entry: { pe: PositionedEvent; colIdx: number; date: string }) => renderTimeEvent(c, entry.pe, entry.colIdx)
					)}
				</div>
			</div>
		</div>
	`;
}

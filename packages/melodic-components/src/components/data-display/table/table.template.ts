import { html, classMap, when, repeat } from '@melodicdev/core';
import type { TableComponent } from './table.component.js';
import type { TableColumn } from './table.types.js';
import { renderCell } from '../table-core/index.js';

export function tableTemplate(c: TableComponent) {
	return html`
		<div part="base" class=${classMap({
			'ml-table': true,
			[`ml-table--${c.size}`]: true,
			'ml-table--striped': c.striped,
			'ml-table--hoverable': c.hoverable,
			'ml-table--row-clickable': c.clickableRows,
			'ml-table--sticky-header': c.stickyHeader,
			'ml-table--virtual': c.virtual,
			'ml-table--loading': c.loading
		})}>
			${when(!!c.tableTitle || !!c.description, () => html`
				<div part="header" class="ml-table__header">
					<div part="header-text" class="ml-table__header-text">
						${when(!!c.tableTitle, () => html`<h3 part="title" class="ml-table__title">${c.tableTitle}</h3>`)}
						${when(!!c.description, () => html`<p part="description" class="ml-table__description">${c.description}</p>`)}
					</div>
					<slot name="header-actions"></slot>
				</div>
			`)}

			<div part="wrapper" class="ml-table__wrapper">
				<table aria-rowcount=${c.virtual ? c.sortedRows.length + 1 : undefined} aria-busy=${c.loading ? 'true' : undefined}>
					<thead>
						<tr aria-rowindex=${c.virtual ? 1 : undefined}>
							${when(c.selectable, () => html`
								<th part="check-cell" class="ml-table__check-cell">
									<input
										type="checkbox"
										part="checkbox"
										class="ml-table__checkbox"
										.checked=${c.allSelected}
										.indeterminate=${c.someSelected}
										@change=${c.handleSelectAll}
										aria-label="Select all rows"
									/>
								</th>
							`)}
							${repeat(c.columns, (col: TableColumn) => col.key, (col: TableColumn) => html`
								<th
									part="header-cell"
									class=${classMap({
										'ml-table__th': true,
										'ml-table__th--sortable': !!col.sortable,
										'ml-table__th--sorted': c.sortKey === col.key,
										[`ml-table__th--${col.align ?? 'left'}`]: true
									})}
									style=${col.width ? `width: ${col.width}` : ''}
									tabindex=${col.sortable ? '0' : ''}
									role=${col.sortable ? 'columnheader' : undefined}
									@click=${() => c.handleSort(col)}
									@keydown=${(e: KeyboardEvent) => c.handleHeaderKeyDown(col, e)}
									aria-sort=${col.sortable ? (c.sortKey === col.key ? (c.sortDirection === 'asc' ? 'ascending' : 'descending') : 'none') : undefined}
								>
									<span part="th-content" class="ml-table__th-content">
										${col.label}
										${when(!!col.sortable, () => html`
											<span part="sort-icon" class="ml-table__sort-icon">
												${c.sortKey === col.key
													? (c.sortDirection === 'asc'
														? html`<ml-icon icon="caret-up" size="xs"></ml-icon>`
														: html`<ml-icon icon="caret-down" size="xs"></ml-icon>`)
													: html`<ml-icon icon="caret-up-down" size="xs"></ml-icon>`
												}
											</span>
										`)}
									</span>
								</th>
							`)}
						</tr>
					</thead>
					<tbody>
						${when(c.virtual && c.topSpacerHeight > 0, () => html`
							<tr part="spacer" class="ml-table__spacer" aria-hidden="true">
								<td colspan="${c.colCount}" style="height: ${c.topSpacerHeight}px"></td>
							</tr>
						`)}
						${repeat(c.visibleRows, (row: Record<string, unknown>, i: number) => c.getRowKey(row, c.startIndex + i), (row: Record<string, unknown>, i: number) => {
							const absoluteIndex = c.startIndex + i;
							return html`
								<tr
									part="row"
									class=${classMap({
										'ml-table__row': true,
										'ml-table__row--selected': c.isRowSelected(absoluteIndex)
									})}
									aria-rowindex=${c.virtual ? absoluteIndex + 2 : undefined}
									tabindex=${c.clickableRows ? '0' : undefined}
									@click=${() => c.handleRowClick(row, absoluteIndex)}
									@keydown=${(e: KeyboardEvent) => c.handleRowKeyDown(row, absoluteIndex, e)}
								>
									${when(c.selectable, () => html`
										<td part="check-cell" class="ml-table__check-cell">
											<input
												type="checkbox"
												part="checkbox"
												class="ml-table__checkbox"
												.checked=${c.isRowSelected(absoluteIndex)}
												@change=${(e: Event) => c.handleSelectRow(absoluteIndex, e)}
												@click=${(e: Event) => e.stopPropagation()}
												aria-label=${`Select row ${absoluteIndex + 1}`}
											/>
										</td>
									`)}
									${repeat(c.columns, (col: TableColumn) => col.key, (col: TableColumn) => html`
										<td
											part="cell"
											class=${classMap({
												'ml-table__td': true,
												[`ml-table__td--${col.align ?? 'left'}`]: true
											})}
										>
											${renderCell(col, row, absoluteIndex)}
										</td>
									`)}
								</tr>
							`;
						})}
						${when(c.virtual && c.bottomSpacerHeight > 0, () => html`
							<tr part="spacer" class="ml-table__spacer" aria-hidden="true">
								<td colspan="${c.colCount}" style="height: ${c.bottomSpacerHeight}px"></td>
							</tr>
						`)}
					</tbody>
				</table>
				<div part="state" class="ml-table__state" role="status">
					<div part="loading" class=${classMap({
						'ml-table__loading': true,
						'ml-table__state--hidden': !c.loading,
						'ml-table__state--sr-only': c.loading && c.sortedRows.length > 0
					})}><slot name="loading">${c.loadingText}</slot></div>
					<div part="empty" class=${classMap({
						'ml-table__empty': true,
						'ml-table__state--hidden': !c.showEmpty
					})}><slot name="empty">${c.emptyText}</slot></div>
				</div>
			</div>

			<div part="footer" class=${classMap({
				'ml-table__footer': true,
				'ml-table__footer--visible': c.hasFooter
			})}>
				<slot name="footer"></slot>
			</div>
		</div>
	`;
}

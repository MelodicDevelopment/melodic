import { html, classMap, when, repeat } from '@melodicdev/core';
import type { DataGridComponent } from './data-grid.component.js';
import type { DataGridColumn } from './data-grid.types.js';
import { renderCell } from '../table-core/index.js';

export function dataGridTemplate(c: DataGridComponent) {
	// Once per render: these used to be recomputed for every cell.
	const layout = c.getColumnLayout();
	const gtc = layout.gridTemplateColumns;
	const totalW = layout.totalWidth;
	const lastPage = c.totalPages;
	const pinStyle = (col: DataGridColumn): string => layout.pinStyles.get(col.key) ?? '';

	return html`
		<div part="base" class=${classMap({
			'ml-data-grid': true,
			[`ml-data-grid--${c.size}`]: true,
			'ml-data-grid--striped': c.striped,
			'ml-data-grid--hoverable': c.hoverable,
			'ml-data-grid--selectable': c.selectable,
			'ml-data-grid--virtual': c.virtual,
			'ml-data-grid--loading': c.loading
		})}>

			${when(!!c.gridTitle || !!c.description, () => html`
				<div part="toolbar" class="ml-data-grid__toolbar">
					<div part="toolbar-text" class="ml-data-grid__toolbar-text">
						${when(!!c.gridTitle, () => html`<h3 part="title" class="ml-data-grid__title">${c.gridTitle}</h3>`)}
						${when(!!c.description, () => html`<p part="description" class="ml-data-grid__description">${c.description}</p>`)}
					</div>
					<slot name="toolbar-actions"></slot>
				</div>
			`)}

			<div part="viewport" class="ml-data-grid__viewport">
				<div part="inner" class="ml-data-grid__inner" style="min-width: ${totalW}px" role="table" aria-rowcount=${c.totalRows + 1} aria-busy=${c.loading ? 'true' : undefined}>

					<!-- Header row -->
					<div part="header-row" class="ml-data-grid__header-row" style="grid-template-columns: ${gtc}" role="row" aria-rowindex="1">
						${when(c.selectable, () => html`
							<div part="th" class="ml-data-grid__th ml-data-grid__check-cell" role="columnheader">
								<input
									type="checkbox"
									part="checkbox"
									class="ml-data-grid__checkbox"
									.checked=${c.allSelected}
									.indeterminate=${c.someSelected}
									@change=${c.handleSelectAll}
									aria-label="Select all rows"
								/>
							</div>
						`)}
						${repeat(layout.columns, (col: DataGridColumn) => col.key, (col: DataGridColumn) => html`
							<div
								part="th"
								class=${classMap({
									'ml-data-grid__th': true,
									[`ml-data-grid__th--${col.align ?? 'left'}`]: true,
									'ml-data-grid__th--sortable': !!col.sortable,
									'ml-data-grid__th--sorted': c.sortKey === col.key,
									'ml-data-grid__th--pinned-left': col.pinned === 'left',
									'ml-data-grid__th--pinned-right': col.pinned === 'right',
									'ml-data-grid__th--pinned-left-edge': col.key === layout.lastLeftPinnedKey,
									'ml-data-grid__th--pinned-right-edge': col.key === layout.firstRightPinnedKey,
									'ml-data-grid__th--drag-over': c.dragOverKey === col.key,
									'ml-data-grid__th--dragging': c.draggingKey === col.key,
									'ml-data-grid__th--resizing': c.resizingKey === col.key
								})}
								style=${pinStyle(col)}
								data-column-key=${col.key}
								draggable=${col.reorderable !== false ? 'true' : 'false'}
								@dragstart=${(e: DragEvent) => c.handleDragStart(col.key, e)}
								@dragover=${(e: DragEvent) => c.handleDragOver(col.key, e)}
								@dragend=${c.handleDragEnd}
								@drop=${() => c.handleDrop(col.key)}
								@click=${() => c.handleSort(col)}
								@keydown=${(e: KeyboardEvent) => c.handleHeaderKeyDown(col, e)}
								tabindex=${col.sortable || col.reorderable !== false || col.resizable !== false ? '0' : ''}
								role="columnheader"
								aria-sort=${c.sortKey === col.key
									? (c.sortDirection === 'asc' ? 'ascending' : 'descending')
									: 'none'}
							>
								<span part="th-content" class="ml-data-grid__th-content">
									${col.label}
									${when(!!col.sortable, () => html`
										<span part="sort-icon" class="ml-data-grid__sort-icon">
											${c.sortKey === col.key
												? (c.sortDirection === 'asc'
													? html`<ml-icon icon="caret-up" size="xs"></ml-icon>`
													: html`<ml-icon icon="caret-down" size="xs"></ml-icon>`)
												: html`<ml-icon icon="caret-up-down" size="xs"></ml-icon>`
											}
										</span>
									`)}
								</span>
								${when(col.resizable !== false, () => html`
									<div
										part="resize-handle"
										class="ml-data-grid__resize-handle"
										@pointerdown=${(e: PointerEvent) => c.handleResizeStart(col.key, e)}
										@pointermove=${(e: PointerEvent) => c.handleResizeMove(col.key, e)}
										@pointerup=${c.handleResizeEnd}
										@pointercancel=${c.handleResizeCancel}
										@lostpointercapture=${c.handleResizeCancel}
										@click=${(e: Event) => e.stopPropagation()}
									></div>
								`)}
							</div>
						`)}
					</div>

					<!-- Filter row -->
					${when(c.showFilterRow, () => html`
						<div part="filter-row" class="ml-data-grid__filter-row" style="grid-template-columns: ${gtc}" role="row">
							${when(c.selectable, () => html`
								<div part="filter-cell" class="ml-data-grid__filter-cell ml-data-grid__check-cell" role="cell"></div>
							`)}
							${repeat(layout.columns, (col: DataGridColumn) => col.key, (col: DataGridColumn) => html`
								<div
									part="filter-cell"
									class=${classMap({
										'ml-data-grid__filter-cell': true,
										'ml-data-grid__filter-cell--pinned-left': col.pinned === 'left',
										'ml-data-grid__filter-cell--pinned-right': col.pinned === 'right'
									})}
									style=${pinStyle(col)}
									role="cell"
								>
									${when(!!col.filterable, () => html`
										<input
											type="text"
											part="filter-input"
											class="ml-data-grid__filter-input"
											placeholder="Filter..."
											aria-label=${`Filter ${col.label}`}
											.value=${c.filters[col.key] ?? ''}
											@input=${(e: Event) => c.handleFilterInput(col.key, e)}
										/>
									`)}
								</div>
							`)}
						</div>
					`)}

					<!-- Virtual top spacer -->
					${when(c.virtual && c.topSpacerHeight > 0, () => html`
						<div part="top-spacer" class="ml-data-grid__top-spacer" style="height: ${c.topSpacerHeight}px" aria-hidden="true"></div>
					`)}

					<!-- Data rows -->
					${repeat(
						c.visibleRows,
						(row: Record<string, unknown>, i: number) => c.getRowKey(row, c.startIndex + i),
						(row: Record<string, unknown>, i: number) => html`
							<div
								part="row"
								class=${classMap({
									'ml-data-grid__row': true,
									'ml-data-grid__row--selected': c.isRowSelected(c.startIndex + i),
									'ml-data-grid__row--even': (c.startIndex + i) % 2 === 1
								})}
								style="grid-template-columns: ${gtc}"
								role="row"
								aria-rowindex=${c.rowAriaIndex(c.startIndex + i)}
								tabindex=${c.clickableRows ? '0' : undefined}
								@click=${() => c.handleRowClick(row, c.startIndex + i)}
								@keydown=${(e: KeyboardEvent) => c.handleRowKeyDown(row, c.startIndex + i, e)}
							>
								${when(c.selectable, () => html`
									<div part="td" class="ml-data-grid__td ml-data-grid__check-cell" role="cell">
										<input
											type="checkbox"
											part="checkbox"
											class="ml-data-grid__checkbox"
											.checked=${c.isRowSelected(c.startIndex + i)}
											@change=${(e: Event) => c.handleSelectRow(c.startIndex + i, e)}
											@click=${(e: Event) => e.stopPropagation()}
											aria-label=${`Select row ${c.startIndex + i + 1}`}
										/>
									</div>
								`)}
								${repeat(layout.columns, (col: DataGridColumn) => col.key, (col: DataGridColumn) => html`
									<div
										part="td"
										class=${classMap({
											'ml-data-grid__td': true,
											[`ml-data-grid__td--${col.align ?? 'left'}`]: true,
											'ml-data-grid__td--pinned-left': col.pinned === 'left',
											'ml-data-grid__td--pinned-right': col.pinned === 'right',
											'ml-data-grid__td--pinned-left-edge': col.key === layout.lastLeftPinnedKey,
											'ml-data-grid__td--pinned-right-edge': col.key === layout.firstRightPinnedKey
										})}
										style=${pinStyle(col)}
										role="cell"
									>
										${renderCell(col, row, c.startIndex + i)}
									</div>
								`)}
							</div>
						`
					)}

					<!-- Virtual bottom spacer -->
					${when(c.virtual && c.bottomSpacerHeight > 0, () => html`
						<div part="bottom-spacer" class="ml-data-grid__bottom-spacer" style="height: ${c.bottomSpacerHeight}px" aria-hidden="true"></div>
					`)}

				</div>

				<div part="state" class="ml-data-grid__state" role="status">
					<div part="loading" class=${classMap({
						'ml-data-grid__loading': true,
						'ml-data-grid__state--hidden': !c.loading,
						'ml-data-grid__state--sr-only': c.loading && c.processedRows.length > 0
					})}><slot name="loading">${c.loadingText}</slot></div>
					<div part="empty" class=${classMap({
						'ml-data-grid__empty': true,
						'ml-data-grid__state--hidden': !c.showEmpty
					})}><slot name="empty">${c.emptyText}</slot></div>
				</div>
			</div>

			<!-- Footer / Pagination -->
			<div part="footer" class="ml-data-grid__footer">
				<span part="footer-count" class="ml-data-grid__footer-count">
					${when(
						c.selectable && c.selectedCount > 0,
						() => html`${c.selectedCount} of ${c.totalRows} rows selected`,
						() => html`${c.totalRows} rows`
					)}
				</span>
				<div part="footer-pagination" class="ml-data-grid__footer-pagination">
					${when(lastPage > 1, () => html`
						<span part="page-info" class="ml-data-grid__page-info">Page ${c.currentPage} of ${lastPage}</span>
						<div part="page-controls" class="ml-data-grid__page-controls">
							<button
								part="page-btn"
								class="ml-data-grid__page-btn"
								.disabled=${c.currentPage === 1}
								@click=${() => c.goToPage(1)}
								aria-label="First page"
							><ml-icon icon="caret-double-left" size="xs"></ml-icon></button>
							<button
								part="page-btn"
								class="ml-data-grid__page-btn"
								.disabled=${c.currentPage === 1}
								@click=${() => c.goToPage(Math.min(c.currentPage - 1, lastPage))}
								aria-label="Previous page"
							><ml-icon icon="caret-left" size="xs"></ml-icon></button>
							<button
								part="page-btn"
								class="ml-data-grid__page-btn"
								.disabled=${c.currentPage >= lastPage}
								@click=${() => c.goToPage(c.currentPage + 1)}
								aria-label="Next page"
							><ml-icon icon="caret-right" size="xs"></ml-icon></button>
							<button
								part="page-btn"
								class="ml-data-grid__page-btn"
								.disabled=${c.currentPage >= lastPage}
								@click=${() => c.goToPage(lastPage)}
								aria-label="Last page"
							><ml-icon icon="caret-double-right" size="xs"></ml-icon></button>
						</div>
					`)}
				</div>
			</div>

		</div>
	`;
}

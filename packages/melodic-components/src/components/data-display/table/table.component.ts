import { MelodicComponent } from '@melodicdev/core';
import type { IElementRef, OnConnect, OnDisconnect, OnRender, OnPropertyChange } from '@melodicdev/core';
import type { TableColumn, SortDirection } from './table.types.js';
import { watchSlots } from '../functions/watch-slots.function.js';
import { tableTemplate } from './table.template.js';
import { tableStyles } from './table.styles.js';
import { TableCore, memoOn, resolveRowKey } from '../table-core/index.js';
import type { TableRowKey } from '../table-core/index.js';

/**
 * ml-table - Data table with sorting, selection, and custom cell rendering
 *
 * @example
 * ```html
 * <ml-table .columns=${columns} .rows=${rows} striped hoverable></ml-table>
 *
 * <!-- Server-paginated: parent handles ordering -->
 * <ml-table
 *     manual-sort
 *     .columns=${columns}
 *     .rows=${pageRows}
 *     .sortKey=${sortKey}
 *     .sortDirection=${sortDirection}
 *     @ml:sort=${handleSort}
 * ></ml-table>
 * ```
 *
 * @fires ml:sort - Emitted when a sortable column header is clicked. Detail: { key, direction }
 * @fires ml:select - Emitted when row selection changes (including when sorting clears a
 *   non-empty selection). Detail: { selectedRows, selectedIndices, allSelected } where
 *   `selectedRows` contains the selected row OBJECTS and `selectedIndices` their indices
 *   in the original `rows` array (consumer order, independent of the current sort).
 *   BREAKING (2.x): `selectedRows` previously contained sorted-order indices.
 *   With `row-key` set, the detail also has `selectedKeys`, and the selection survives
 *   sorting and `rows` replacement.
 * @fires ml:row-click - Emitted when a row is clicked. Detail: { row, index }
 *
 * @slot footer - Content for the table footer area (e.g. pagination)
 * @slot header-actions - Actions placed in the header next to title/description
 * @slot empty - Shown when there are no rows (or set `empty-text`)
 * @slot loading - Shown while `loading` is set and there are no rows (or set `loading-text`)
 */
@MelodicComponent({
	selector: 'ml-table',
	template: tableTemplate,
	styles: tableStyles,
	attributes: ['selectable', 'striped', 'hoverable', 'size', 'table-title', 'description', 'sticky-header', 'virtual', 'manual-sort', 'clickable-rows', 'row-key', 'loading', 'loading-text', 'empty-text']
})
export class TableComponent implements IElementRef, OnConnect, OnDisconnect, OnRender, OnPropertyChange {
	public elementRef!: HTMLElement;

	/**
	 * Apply the clickable-row affordance (pointer cursor + hover highlight).
	 * Set this when you also listen for `ml:row-click`. Replaces the previous
	 * auto-detection that globally patched EventTarget.prototype.addEventListener.
	 */
	public clickableRows = false;

	/** Whether the footer slot has content */
	public hasFooter = false;

	/** Whether the header-actions slot has content */
	public hasHeaderActions = false;

	/** Enable row selection via checkboxes */
	public selectable = false;

	/** Alternating row backgrounds */
	public striped = false;

	/** Highlight rows on hover */
	public hoverable = true;

	/** Sticky table header */
	public stickyHeader = false;

	/** Table size */
	public size: 'sm' | 'md' = 'md';

	/** Table header title */
	public tableTitle = '';

	/** Table header description */
	public description = '';

	/** Enable virtual scrolling (renders only visible rows) */
	public virtual = false;

	/**
	 * Opt out of client-side row sorting. When true, `rows` is rendered in the
	 * order provided and `sortedRows` returns it untouched, but `sortKey` /
	 * `sortDirection` still update on header clicks and `ml:sort` still fires
	 * so the consumer can re-query the server with the new ordering.
	 */
	public manualSort = false;

	/** Column definitions */
	public columns: TableColumn[] = [];

	/**
	 * Row identity: a property name (attribute `row-key="id"`) or a function
	 * `(row, index) => key`. Optional. When set, each rendered row's DOM
	 * follows its record across sorting instead of being reused by position,
	 * so state held inside custom cells stays with the right row, and
	 * selection follows the record (see `selectedKeys`).
	 */
	public rowKey: TableRowKey | null = null;

	/** Row data */
	public rows: Record<string, unknown>[] = [];

	/** Currently sorted column key */
	public sortKey = '';

	/** Current sort direction */
	public sortDirection: SortDirection = 'asc';

	/** Indices of selected rows */
	public selectedIndices: number[] = [];

	/**
	 * Keys of the selected rows. Used only with a `rowKey`: selection then
	 * survives sorting and `rows` replacement (paging, live updates). Write it
	 * to set or clear the selection.
	 */
	public selectedKeys: unknown[] = [];

	/** Data is being loaded: marks the table busy and announces `loadingText` */
	public loading = false;

	/** Text for the loading state (the `loading` slot replaces it) */
	public loadingText = 'Loading…';

	/** Text shown when there are no rows; nothing is shown while empty (the `empty` slot replaces it) */
	public emptyText = '';

	/** Whether the empty slot has content */
	public hasEmptySlot = false;

	// ── Virtual scroll state ─────────────────────────────────────────────────────

	public startIndex = 0;
	public endIndex = 50;

	// ── Private ──────────────────────────────────────────────────────────────────

	/** Shared table pipeline: sorting, selection, ml:* events, virtual window. */
	private _core = new TableCore(this, {
		viewportSelector: '.ml-table__wrapper',
		displayRows: () => this.sortedRows
	});

	// ── Row height by size ────────────────────────────────────────────────────────

	public get rowHeight(): number {
		return this.size === 'sm' ? 36 : 44;
	}

	// ── Lifecycle ─────────────────────────────────────────────────────────────────

	public onPropertyChange(name: string, _oldVal: unknown, newVal: unknown): void {
		if (name === 'columns') {
			this._core.invalidateScroller();
		}

		if (name === 'rows') {
			// Selection is positional; a new dataset invalidates it. Reset silently
			// (the consumer initiated the change) and recompute the virtual window
			// after the new value commits — same behavior as ml-data-grid.
			this._core.handleRowsChange();
		}

		if (name === 'manualSort' || ((name === 'sortKey' || name === 'sortDirection') && !this.manualSort)) {
			this._core.handleDisplayChange();
		}

		if (name === 'virtual' || name === 'size') {
			this._core.recomputeAfterCommit();
		}

		if (name === 'selectedIndices') {
			this._core.handleIndicesWrite(newVal);
		}

		if (name === 'rowKey') {
			this._core.handleRowKeyChange(newVal);
		}
	}

	public onConnect(): void {
		watchSlots(this.elementRef.shadowRoot, (name, hasContent) => {
			if (name === 'footer') this.hasFooter = hasContent;
			else if (name === 'header-actions') this.hasHeaderActions = hasContent;
			else if (name === 'empty') this.hasEmptySlot = hasContent;
		});
		this._core.attachScroller();
	}

	public onRender(): void {
		// The host rule that bounds the scroll height matches the attribute. With
		// only the property set the wrapper grew to fit, and every row rendered.
		if (this.elementRef.hasAttribute('virtual') !== this.virtual) {
			this.elementRef.toggleAttribute('virtual', this.virtual);
		}
		this._core.syncRenderWindow();
	}

	public onDisconnect(): void {
		this._core.detach();
	}

	// ── Data ──────────────────────────────────────────────────────────────────────

	/** Rows sorted by current sort key/direction */
	private readonly _sortedRowsMemo = memoOn<Record<string, unknown>[]>();

	public get sortedRows(): Record<string, unknown>[] {
		// Memoized: this is read by VirtualScroller.itemCount on every scroll
		// event and several times per render, and each call cloned and sorted
		// the whole dataset.
		return this._sortedRowsMemo([this.rows, this.manualSort, this.sortKey, this.sortDirection], () =>
			this.manualSort ? this.rows : this._core.sortRows(this.rows)
		);
	}

	public get visibleRows(): Record<string, unknown>[] {
		return this._core.visibleRows;
	}

	public get topSpacerHeight(): number {
		return this._core.topSpacerHeight;
	}

	public get bottomSpacerHeight(): number {
		return this._core.bottomSpacerHeight;
	}

	public get colCount(): number {
		return this.columns.length + (this.selectable ? 1 : 0);
	}

	/** Whether the empty state is shown (opt-in: needs `emptyText` or the slot) */
	public get showEmpty(): boolean {
		return !this.loading && this.sortedRows.length === 0 && (!!this.emptyText || this.hasEmptySlot);
	}

	public get allSelected(): boolean {
		return this._core.allSelected;
	}

	public get someSelected(): boolean {
		return this._core.someSelected;
	}

	public isRowSelected = (index: number): boolean => {
		return this._core.isRowSelected(index);
	};

	/** `repeat` key for a rendered row (see `rowKey`). */
	public getRowKey = (row: Record<string, unknown>, index: number): unknown => {
		return resolveRowKey(this.rowKey, row, index);
	};

	// ── Event handlers ────────────────────────────────────────────────────────────

	/**
	 * Sort headers were mouse-only: a `<th>` with a click handler is not
	 * focusable and does not respond to Enter/Space, so a keyboard user could
	 * not sort at all.
	 */
	public handleHeaderKeyDown = (column: TableColumn, event: KeyboardEvent): void => {
		if (!column.sortable || (event.key !== 'Enter' && event.key !== ' ')) {
			return;
		}

		event.preventDefault();
		this.handleSort(column);
	};

	public handleSort = (column: TableColumn): void => {
		this._core.handleSortClick(column);
	};

	public handleSelectAll = (): void => {
		this._core.toggleSelectAll();
	};

	public handleSelectRow = (index: number, event: Event): void => {
		this._core.toggleSelectRow(index, event);
	};

	public handleRowClick = (row: Record<string, unknown>, index: number): void => {
		this._core.emitRowClick(row, index);
	};

	/**
	 * Keyboard activation for clickable rows. With `clickable-rows` a row is a
	 * tab stop and Enter/Space fire `ml:row-click`, which used to be reachable
	 * with a mouse only. Keys pressed inside a cell's own controls are theirs.
	 */
	public handleRowKeyDown = (row: Record<string, unknown>, index: number, event: KeyboardEvent): void => {
		if (!this.clickableRows || event.target !== event.currentTarget) {
			return;
		}
		if (event.key !== 'Enter' && event.key !== ' ') {
			return;
		}

		event.preventDefault();
		this._core.emitRowClick(row, index);
	};
}

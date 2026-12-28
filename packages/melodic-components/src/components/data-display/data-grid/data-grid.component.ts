import { MelodicComponent } from '@melodicdev/core';
import type { IElementRef, OnAttributeChange, OnConnect, OnCreate, OnDisconnect, OnRender, OnPropertyChange } from '@melodicdev/core';
import type { DataGridColumn, SortDirection } from './data-grid.types.js';
import { dataGridTemplate } from './data-grid.template.js';
import { dataGridStyles } from './data-grid.styles.js';
import { TableCore, memoOn, resolveRowKey } from '../table-core/index.js';
import type { TableRowKey } from '../table-core/index.js';
import { watchSlots } from '../functions/watch-slots.function.js';

/** Column facts the template needs for every cell, resolved once per render. */
export interface DataGridColumnLayout {
	columns: DataGridColumn[];
	widths: Record<string, number>;
	gridTemplateColumns: string;
	totalWidth: number;
	/** Inline `left` / `right` offset per pinned column key */
	pinStyles: Map<string, string>;
	lastLeftPinnedKey: string | null;
	firstRightPinnedKey: string | null;
}

/** Step, in px, for keyboard column resizing (Shift + Arrow). */
const KEYBOARD_RESIZE_STEP = 16;

/**
 * Name of the custom property that carries a column's live width.
 *
 * The column key used to be interpolated as-is, so a key that is not a valid
 * CSS identifier (`user.name`, `first name`, `a/b`) produced an invalid
 * `var()` — which invalidates the whole `grid-template-columns` declaration
 * and collapsed the grid. Keys that are already valid keep the same name.
 */
export function columnWidthVar(key: string): string {
	const safe = /^[a-zA-Z0-9_-]+$/.test(key) ? key : key.replace(/[^a-zA-Z0-9_-]/g, (char) => `_${char.codePointAt(0)!.toString(16)}_`);
	return `--ml-grid-col-${safe}`;
}

/**
 * ml-data-grid — Full-featured data grid with virtual scrolling, sorting, filtering,
 * selection, column resizing, column reordering, pinned columns, and pagination.
 *
 * @example
 * ```html
 * <ml-data-grid
 *   .columns=${columns}
 *   .rows=${rows}
 *   selectable
 *   virtual
 *   show-filter-row
 *   grid-title="Users"
 *   page-size="50"
 * ></ml-data-grid>
 * ```
 *
 * @fires ml:sort           - { key, direction }
 * @fires ml:filter         - { filters: Record<string, string> }
 * @fires ml:select         - { selectedRows, selectedIndices, allSelected } where `selectedRows`
 *   contains the selected row OBJECTS and `selectedIndices` their indices in the original
 *   `rows` array (consumer order). Also emitted when sorting/filtering/paging clears a
 *   non-empty selection. BREAKING (2.x): `selectedRows` previously contained page-relative indices.
 *   With `row-key` set, the detail also has `selectedKeys`, and the selection survives sorting,
 *   filtering, paging and `rows` replacement.
 * @fires ml:row-click      - { row, index }
 * @fires ml:column-resize  - { key, width }
 * @fires ml:column-reorder - { order: string[] }
 * @fires ml:page-change    - { page, pageSize }
 *
 * @slot toolbar-actions — Actions placed in the toolbar next to title/description
 * @slot empty — Shown when there are no rows to display (or set `empty-text`)
 * @slot loading — Shown while `loading` is set and there are no rows (or set `loading-text`)
 */
@MelodicComponent({
	selector: 'ml-data-grid',
	template: dataGridTemplate,
	styles: dataGridStyles,
	attributes: [
		'selectable',
		'striped',
		'hoverable',
		'size',
		'grid-title',
		'description',
		'server-side',
		'total-rows',
		'page-size',
		'virtual',
		'show-filter-row',
		'clickable-rows',
		'row-key',
		'loading',
		'loading-text',
		'empty-text'
	]
})
export class DataGridComponent implements IElementRef, OnAttributeChange, OnCreate, OnConnect, OnDisconnect, OnRender, OnPropertyChange {
	public elementRef!: HTMLElement;

	// ── Attributes ───────────────────────────────────────────────────────────────

	/** Enable row selection via checkboxes */
	public selectable = false;

	/** Alternating row backgrounds */
	public striped = false;

	/** Highlight rows on hover */
	public hoverable = true;

	/** Grid size variant */
	public size: 'sm' | 'md' = 'md';

	/** Optional grid title shown in toolbar */
	public gridTitle = '';

	/** Optional grid description shown in toolbar */
	public description = '';

	/** When true, the grid renders rows as-is without sorting/filtering/pagination */
	public serverSide = false;

	/** Data is being loaded: marks the grid busy and announces `loadingText` */
	public loading = false;

	/** Text for the loading state (the `loading` slot replaces it) */
	public loadingText = 'Loading…';

	/** Text shown when no rows match; nothing is shown while empty (the `empty` slot replaces it) */
	public emptyText = '';

	/** Whether the empty slot has content */
	public hasEmptySlot = false;

	/** Number of rows per page */
	public pageSize = 50;

	/** Enable virtual scrolling (renders only visible rows) */
	public virtual = true;

	/** Show per-column filter inputs below the header row */
	public showFilterRow = false;

	/**
	 * Make rows keyboard-operable: each row becomes a tab stop and Enter/Space
	 * fire `ml:row-click` (which a click always fires). Set this when you
	 * listen for `ml:row-click`. Mirrors ml-table's `clickable-rows`.
	 */
	public clickableRows = false;

	// ── Properties ───────────────────────────────────────────────────────────────

	/** Column definitions */
	public columns: DataGridColumn[] = [];

	/** Row data */
	public rows: Record<string, unknown>[] = [];

	/**
	 * Row identity: a property name (attribute `row-key="id"`) or a function
	 * `(row, index) => key`. Optional. When set, each rendered row's DOM
	 * follows its record across sorting, filtering and paging instead of being
	 * reused by position, so state held inside custom cells stays with the
	 * right row, and selection follows the record (see `selectedKeys`).
	 */
	public rowKey: TableRowKey | null = null;

	// ── Sort state ───────────────────────────────────────────────────────────────

	public sortKey = '';
	public sortDirection: SortDirection = 'asc';

	// ── Filter state ─────────────────────────────────────────────────────────────

	public filters: Record<string, string> = {};

	// ── Selection state ──────────────────────────────────────────────────────────

	public selectedIndices: number[] = [];

	/**
	 * Keys of the selected rows. Used only with a `rowKey`: selection then
	 * survives sorting, filtering, paging and `rows` replacement. Write it to
	 * set or clear the selection.
	 */
	public selectedKeys: unknown[] = [];

	// ── Pagination state ─────────────────────────────────────────────────────────

	public currentPage = 1;

	// ── Virtual scroll state (reactive — no _ prefix) ────────────────────────────

	public startIndex = 0;
	public endIndex = 50;

	// ── Column sizing / order (reactive — no _ prefix) ───────────────────────────

	public colWidths: Record<string, number> = {};
	public colOrder: string[] = [];

	// ── Resize drag state (reactive for visual feedback) ─────────────────────────

	public resizingKey: string | null = null;

	// ── Reorder drag state (reactive) ────────────────────────────────────────────

	public draggingKey: string | null = null;
	public dragOverKey: string | null = null;

	// ── Private (non-reactive) drag intermediates and shared core ────────────────
	// Properties starting with _ are intentionally excluded from reactivity.

	/** Shared table pipeline: sorting, selection, ml:* events, virtual window. */
	private _core = new TableCore(this, {
		viewportSelector: '.ml-data-grid__viewport',
		displayRows: () => this.processedRows,
		hasAllRows: () => !this.serverSide
	});

	/** Columns the column state was last synced from. */
	private _syncedColumns: DataGridColumn[] = [];

	/** Total supplied through `totalRows`; null while the consumer has not set one. */
	private _suppliedTotal: number | null = null;

	/** Header to focus again after the next render (a keyboard move takes it out of the DOM). */
	private _refocusHeaderKey: string | null = null;

	private _resizeStartX = 0;
	private _resizeStartWidth = 0;

	// ── Row height by size ────────────────────────────────────────────────────────

	public get rowHeight(): number {
		return this.size === 'sm' ? 36 : 44;
	}

	// ── Lifecycle ─────────────────────────────────────────────────────────────────

	public onPropertyChange(name: string, _oldVal: unknown, newVal: unknown): void {
		if (name === 'columns' && Array.isArray(newVal)) {
			this._syncColumnState(newVal as DataGridColumn[]);
		}

		if (name === 'rows') {
			// Selection is positional; a new dataset invalidates it. The virtual
			// window recomputes after the new value commits (onPropertyChange fires
			// before the assignment) — after clamping the page when the new dataset
			// has fewer pages than the current one (internal filter/sort already
			// reset it; an external rows replacement must not leave e.g.
			// "Page 5 of 2" and a blank grid).
			this._core.handleRowsChange(() => {
				// Server-side, `rows` is one page and says nothing about how many there are.
				if (!this.serverSide) this._clampPage();
			});
		}

		if (name === 'serverSide') {
			this._core.handleDisplayChange();
		}

		// Server-side none of these change the rows on display; the consumer
		// replaces `rows`, which is handled above.
		if (!this.serverSide) {
			if (name === 'sortKey' || name === 'sortDirection' || name === 'currentPage') {
				this._core.handleDisplayChange();
			} else if (name === 'filters' || name === 'pageSize') {
				this._core.handleDisplayChange(() => {
					// Not before data arrives: a page restored up front has to survive.
					if (this.rows.length > 0) this._clampPage();
				});
			}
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

	public onAttributeChange(name: string, _oldVal: unknown, newVal: unknown): void {
		// The framework skips a write equal to the current value, and `totalRows`
		// reads as the row count until it is supplied: `total-rows="50"` with 50
		// rows would otherwise never register.
		if (name === 'total-rows') this._supplyTotal(newVal);
	}

	public onCreate(): void {
		this._syncColumnState(this.columns);
	}

	public onConnect(): void {
		watchSlots(this.elementRef.shadowRoot, (name, hasContent) => {
			if (name === 'empty') this.hasEmptySlot = hasContent;
		});
		this._core.attachScroller();
	}

	public onRender(): void {
		this.syncHeaderHeight();
		this._core.syncRenderWindow();
		this._restoreHeaderFocus();
	}

	/**
	 * Publish the header height as a CSS variable for the sticky filter row.
	 *
	 * `getBoundingClientRect()` forces a synchronous layout, and this ran on
	 * every render — including the render each `pointermove` of a column
	 * resize produced. Only write when the value actually changed, and skip
	 * entirely while resizing (the header height cannot change then).
	 */
	private _headerHeight = 0;

	private syncHeaderHeight(): void {
		if (this.resizingKey) {
			return;
		}

		const headerRow = this.elementRef.shadowRoot?.querySelector('.ml-data-grid__header-row') as HTMLElement | null;
		if (!headerRow) {
			return;
		}

		const height = headerRow.getBoundingClientRect().height;
		if (height > 0 && height !== this._headerHeight) {
			this._headerHeight = height;
			this.elementRef.style.setProperty('--ml-grid-header-h', `${height}px`);
		}
	}

	public onDisconnect(): void {
		this._core.detach();
	}

	// ── Private helpers ───────────────────────────────────────────────────────────

	private _clampPage(): void {
		if (this.currentPage > this.totalPages) {
			this.currentPage = this.totalPages;
		}
	}

	private _supplyTotal(value: unknown): void {
		const total = value === null || value === undefined || value === '' ? NaN : Number(value);
		const supplied = Number.isFinite(total) && total >= 0 ? Math.floor(total) : null;
		if (supplied === this._suppliedTotal) return;
		this._suppliedTotal = supplied;
		(this.elementRef as HTMLElement & { requestRender?: () => void }).requestRender?.();
	}

	/**
	 * Carry order, widths and filters over to a new `columns` array. Parents
	 * commonly pass a new array holding the same columns on every render, which
	 * must not undo what the user did; a real change by the consumer wins.
	 */
	private _syncColumnState(cols: DataGridColumn[]): void {
		const previous = this._syncedColumns;
		this._syncedColumns = cols;
		const previousByKey = new Map(previous.map((col) => [col.key, col]));

		const order = this._mergeColumnOrder(previous.map((col) => col.key), cols.map((col) => col.key));
		if (order.length !== this.colOrder.length || order.some((key, i) => key !== this.colOrder[i])) {
			this.colOrder = order;
		}

		const newWidths: Record<string, number> = {};
		for (const col of cols) {
			const before = previousByKey.get(col.key);
			const widthChanged = before !== undefined && before.width !== col.width;
			newWidths[col.key] = (widthChanged ? undefined : this.colWidths[col.key]) ?? col.width ?? 150;
		}
		this.colWidths = newWidths;

		// A filter whose column (and input) is gone kept hiding rows with no way to clear it.
		const keys = new Set(cols.map((col) => col.key));
		const orphaned = Object.keys(this.filters).filter((key) => previousByKey.has(key) && !keys.has(key));
		if (orphaned.length > 0) {
			this.filters = Object.fromEntries(Object.entries(this.filters).filter(([key]) => !orphaned.includes(key)));
		}
	}

	/** Order for the new column keys, keeping a user's reordering where it still applies. */
	private _mergeColumnOrder(previous: string[], next: string[]): string[] {
		const nextKeys = new Set(next);
		const previousKeys = new Set(previous);
		const kept = this.colOrder.filter((key) => nextKeys.has(key));
		const shared = next.filter((key) => previousKeys.has(key));
		const reorderedByConsumer = previous.filter((key) => nextKeys.has(key)).some((key, i) => key !== shared[i]);
		if (reorderedByConsumer) return next;

		// Put each added column after the one it follows in `next`.
		const order = [...kept];
		next.forEach((key, i) => {
			if (order.includes(key)) return;
			order.splice(i === 0 ? 0 : order.indexOf(next[i - 1]) + 1, 0, key);
		});
		return order;
	}

	private _restoreHeaderFocus(): void {
		const key = this._refocusHeaderKey;
		if (key === null) return;
		this._refocusHeaderKey = null;
		const shadow = this.elementRef.shadowRoot;
		const header = Array.from(shadow?.querySelectorAll<HTMLElement>('.ml-data-grid__th[data-column-key]') ?? []).find((el) => el.dataset.columnKey === key);
		if (header && shadow?.activeElement !== header) header.focus();
	}

	// ── Data pipeline ─────────────────────────────────────────────────────────────

	private readonly _filteredRowsMemo = memoOn<Record<string, unknown>[]>();
	private readonly _sortedRowsMemo = memoOn<Record<string, unknown>[]>();
	private readonly _pagedRowsMemo = memoOn<Record<string, unknown>[]>();

	// The filter object is mutated in place, so its identity is not a usable
	// memo key; its serialized contents are.
	private get _filterKey(): string {
		return JSON.stringify(this.filters);
	}

	public get filteredRows(): Record<string, unknown>[] {
		// Memoized — see the note on ml-table.sortedRows.
		return this._filteredRowsMemo([this.rows, this.serverSide, this._filterKey], () => {
			if (this.serverSide) return this.rows;
			const entries = Object.entries(this.filters).filter(([, v]) => v !== '');
			if (!entries.length) return this.rows;
			return this.rows.filter((row) => entries.every(([key, val]) => String(row[key] ?? '').toLowerCase().includes(val.toLowerCase())));
		});
	}

	public get sortedRows(): Record<string, unknown>[] {
		const filtered = this.filteredRows;
		return this._sortedRowsMemo([filtered, this.serverSide, this.sortKey, this.sortDirection], () =>
			this.serverSide ? filtered : this._core.sortRows(filtered)
		);
	}

	public get pagedRows(): Record<string, unknown>[] {
		if (this.serverSide) return this.rows;
		const sorted = this.sortedRows;
		return this._pagedRowsMemo([sorted, this.currentPage, this.pageSize], () => {
			const start = (this.currentPage - 1) * this.pageSize;
			return sorted.slice(start, start + this.pageSize);
		});
	}

	public get processedRows(): Record<string, unknown>[] {
		return this.pagedRows;
	}

	public get visibleRows(): Record<string, unknown>[] {
		return this._core.visibleRows;
	}

	/**
	 * Rows in the whole (filtered) dataset. Client-side this is computed.
	 * Server-side, set it to the server's count (attribute `total-rows`) so the
	 * grid can page; until then it reads as `rows.length`.
	 */
	public get totalRows(): number {
		// The @MelodicComponent dev check reads observed names off the prototype,
		// where no field exists yet.
		if (this._core === undefined) return 0;
		if (!this.serverSide) return this.filteredRows.length;
		return this._suppliedTotal ?? this.rows.length;
	}

	public set totalRows(value: number | null | undefined) {
		this._supplyTotal(value);
	}

	/** Whether the empty state is shown (opt-in: needs `emptyText` or the slot) */
	public get showEmpty(): boolean {
		return !this.loading && this.processedRows.length === 0 && (!!this.emptyText || this.hasEmptySlot);
	}

	public get totalPages(): number {
		return Math.max(1, Math.ceil(this.totalRows / this.pageSize));
	}

	// ── Column helpers ────────────────────────────────────────────────────────────

	public get orderedColumns(): DataGridColumn[] {
		if (!this.colOrder.length) return this.columns;
		const colMap = new Map(this.columns.map(c => [c.key, c]));
		return this.colOrder
			.filter(k => colMap.has(k))
			.map(k => colMap.get(k)!);
	}

	public get columnWidths(): Record<string, number> {
		const result: Record<string, number> = {};
		for (const col of this.columns) {
			result[col.key] = this.colWidths[col.key] ?? col.width ?? 150;
		}
		return result;
	}

	/**
	 * Everything the template needs to know about the columns, computed in one
	 * pass. Each getter below rebuilds the ordered column list, and the
	 * template used to read several of them for every cell.
	 */
	public getColumnLayout(): DataGridColumnLayout {
		const columns = this.orderedColumns;
		const widths = this.columnWidths;
		const pinStyles = new Map<string, string>();
		const tracks: string[] = this.selectable ? ['44px'] : [];
		let totalWidth = this.selectable ? 44 : 0;
		let left = totalWidth;
		let lastLeftPinnedKey: string | null = null;
		let firstRightPinnedKey: string | null = null;

		for (const col of columns) {
			const width = widths[col.key] ?? 150;
			// `var(--ml-grid-col-<key>, <committed>px)` lets a live column drag
			// update the layout by writing one custom property, without a render.
			tracks.push(`var(${columnWidthVar(col.key)}, ${width}px)`);
			totalWidth += width;
			if (col.pinned === 'left') {
				pinStyles.set(col.key, `left: ${left}px`);
				left += width;
				lastLeftPinnedKey = col.key;
			} else if (col.pinned === 'right') {
				firstRightPinnedKey ??= col.key;
			}
		}

		let right = 0;
		for (let i = columns.length - 1; i >= 0; i--) {
			const col = columns[i];
			if (col.pinned !== 'right') continue;
			pinStyles.set(col.key, `right: ${right}px`);
			right += widths[col.key] ?? 150;
		}

		return { columns, widths, gridTemplateColumns: tracks.join(' '), totalWidth, pinStyles, lastLeftPinnedKey, firstRightPinnedKey };
	}

	public get totalGridWidth(): number {
		return this.getColumnLayout().totalWidth;
	}

	public get gridTemplateColumns(): string {
		return this.getColumnLayout().gridTemplateColumns;
	}

	public getPinnedLeftOffset(key: string): number {
		let offset = this.selectable ? 44 : 0;
		for (const col of this.orderedColumns) {
			if (col.key === key) return offset;
			if (col.pinned === 'left') {
				offset += this.columnWidths[col.key] ?? 150;
			}
		}
		return 0;
	}

	public getPinnedRightOffset(key: string): number {
		let offset = 0;
		for (let i = this.orderedColumns.length - 1; i >= 0; i--) {
			const col = this.orderedColumns[i];
			if (col.key === key) return offset;
			if (col.pinned === 'right') {
				offset += this.columnWidths[col.key] ?? 150;
			}
		}
		return 0;
	}

	public get lastLeftPinnedKey(): string | null {
		let key: string | null = null;
		for (const col of this.orderedColumns) {
			if (col.pinned === 'left') key = col.key;
		}
		return key;
	}

	public get firstRightPinnedKey(): string | null {
		for (const col of this.orderedColumns) {
			if (col.pinned === 'right') return col.key;
		}
		return null;
	}

	public get topSpacerHeight(): number {
		return this._core.topSpacerHeight;
	}

	public get bottomSpacerHeight(): number {
		return this._core.bottomSpacerHeight;
	}

	// ── Selection ─────────────────────────────────────────────────────────────────

	public get allSelected(): boolean {
		return this._core.allSelected;
	}

	/** Number of selected rows (with a `rowKey`, on every page) */
	public get selectedCount(): number {
		return this._core.selectedCount;
	}

	public get someSelected(): boolean {
		return this._core.someSelected;
	}

	public isRowSelected = (index: number): boolean => this._core.isRowSelected(index);

	/** 1-based position of a page row within the whole (filtered) dataset; the header is row 1. */
	public rowAriaIndex = (pageIndex: number): number => {
		const pageOffset = this.serverSide && this._suppliedTotal === null ? 0 : (this.currentPage - 1) * this.pageSize;
		return pageOffset + pageIndex + 2;
	};

	/** `repeat` key for a rendered row (see `rowKey`). */
	public getRowKey = (row: Record<string, unknown>, index: number): unknown => resolveRowKey(this.rowKey, row, index);

	// ── Event handlers ────────────────────────────────────────────────────────────

	public handleSort = (col: DataGridColumn): void => {
		// Sorting restarts pagination from the first page before events fire.
		this._core.handleSortClick(col, () => {
			this.currentPage = 1;
		});
	};

	public handleFilterInput = (key: string, e: Event): void => {
		const val = (e.target as HTMLInputElement).value;
		// Filtering changes which rows are present; positional selection no longer applies.
		const hadSelection = this._core.changeDisplay(() => {
			this.filters = { ...this.filters, [key]: val };
			this.currentPage = 1;
		});
		this._core.scrollViewportToTop();
		this._core.invalidateScroller();
		this.elementRef.dispatchEvent(
			new CustomEvent('ml:filter', {
				bubbles: true,
				composed: true,
				detail: { filters: this.filters }
			})
		);
		if (hadSelection) this._core.emitSelect();
	};

	public handleSelectAll = (): void => {
		this._core.toggleSelectAll();
	};

	public handleSelectRow = (index: number, e: Event): void => {
		this._core.toggleSelectRow(index, e);
	};

	public handleRowClick = (row: Record<string, unknown>, index: number): void => {
		this._core.emitRowClick(row, index);
	};

	/** Enter/Space on a focused row fires `ml:row-click` (see `clickableRows`). */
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

	public handleResizeStart = (key: string, e: PointerEvent): void => {
		this.resizingKey = key;
		this._resizeStartX = e.clientX;
		this._resizeStartWidth = this.columnWidths[key] ?? 150;
		(e.target as HTMLElement).setPointerCapture(e.pointerId);
		e.stopPropagation();
		e.preventDefault();
	};

	public handleResizeMove = (key: string, e: PointerEvent): void => {
		if (this.resizingKey !== key) return;
		const delta = e.clientX - this._resizeStartX;
		const col = this.columns.find((c) => c.key === key);
		const minW = col?.minWidth ?? 80;
		const width = Math.max(minW, this._resizeStartWidth + delta);

		// Writing to `colWidths` re-renders the entire grid — every row, every
		// cell — on each pointermove. Drive the live drag through a CSS custom
		// property instead and commit the value once, on pointerup.
		this._pendingResizeWidth = width;
		this.elementRef.style.setProperty(columnWidthVar(key), `${width}px`);
	};

	private _pendingResizeWidth: number | null = null;

	public handleResizeEnd = (): void => {
		if (!this.resizingKey) return;

		if (this._pendingResizeWidth !== null) {
			this.colWidths = { ...this.colWidths, [this.resizingKey]: this._pendingResizeWidth };
			this.elementRef.style.removeProperty(columnWidthVar(this.resizingKey));
			this._pendingResizeWidth = null;
		}

		this.elementRef.dispatchEvent(
			new CustomEvent('ml:column-resize', {
				bubbles: true,
				composed: true,
				detail: { key: this.resizingKey, width: this.colWidths[this.resizingKey] }
			})
		);
		this.resizingKey = null;
	};

	/**
	 * Abandon an in-flight column resize without committing it.
	 *
	 * A `pointercancel` (touch scroll takeover, the OS stealing the pointer)
	 * or losing pointer capture never produces a `pointerup`, which left the
	 * grid stuck in its "resizing" state with a stray live width applied.
	 */
	public handleResizeCancel = (): void => {
		if (!this.resizingKey) return;

		this.elementRef.style.removeProperty(columnWidthVar(this.resizingKey));
		this._pendingResizeWidth = null;
		this.resizingKey = null;
	};

	/** Resize a column by `delta` px (keyboard path) and announce the new width. */
	public resizeColumnBy = (key: string, delta: number): void => {
		const col = this.columns.find((c) => c.key === key);
		if (!col || col.resizable === false) return;

		const minW = col.minWidth ?? 80;
		const width = Math.max(minW, (this.columnWidths[key] ?? 150) + delta);
		if (width === this.columnWidths[key]) return;

		this.colWidths = { ...this.colWidths, [key]: width };
		this.elementRef.dispatchEvent(
			new CustomEvent('ml:column-resize', {
				bubbles: true,
				composed: true,
				detail: { key, width }
			})
		);
	};

	/**
	 * Keyboard equivalents for the header's mouse-only interactions.
	 *
	 * Enter/Space sorts; Ctrl/Cmd + Arrow moves the column; Shift + Arrow
	 * resizes it. Drag-and-drop reordering, drag-to-resize and click-to-sort
	 * were otherwise unreachable without a mouse.
	 */
	public handleHeaderKeyDown = (col: DataGridColumn, event: KeyboardEvent): void => {
		if (event.shiftKey && !event.ctrlKey && !event.metaKey && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
			if (col.resizable === false) {
				return;
			}
			event.preventDefault();
			this.resizeColumnBy(col.key, event.key === 'ArrowLeft' ? -KEYBOARD_RESIZE_STEP : KEYBOARD_RESIZE_STEP);
			return;
		}

		if ((event.ctrlKey || event.metaKey) && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
			if (col.reorderable === false) {
				return;
			}
			event.preventDefault();
			// Moving the focused header in the DOM blurs it.
			this._refocusHeaderKey = col.key;
			this.moveColumn(col.key, event.key === 'ArrowLeft' ? -1 : 1);
			return;
		}

		if (col.sortable && (event.key === 'Enter' || event.key === ' ')) {
			event.preventDefault();
			this.handleSort(col);
		}
	};

	/** Move a column `delta` positions and announce the new order. */
	public moveColumn = (key: string, delta: number): void => {
		const base = this.colOrder.length ? this.colOrder : this.columns.map((col) => col.key);
		const order = [...base];
		const from = order.indexOf(key);
		const to = from + delta;

		if (from === -1 || to < 0 || to >= order.length) {
			return;
		}

		order.splice(from, 1);
		order.splice(to, 0, key);
		this.colOrder = order;

		this.elementRef.dispatchEvent(
			new CustomEvent('ml:column-reorder', {
				bubbles: true,
				composed: true,
				detail: { order: this.colOrder }
			})
		);
	};

	public handleDragStart = (key: string, e: DragEvent): void => {
		this.draggingKey = key;
		if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move';
	};

	public handleDragOver = (key: string, e: DragEvent): void => {
		e.preventDefault();
		if (this.dragOverKey !== key) this.dragOverKey = key;
	};

	public handleDragEnd = (): void => {
		this.draggingKey = null;
		this.dragOverKey = null;
	};

	public handleDrop = (targetKey: string): void => {
		if (!this.draggingKey || this.draggingKey === targetKey) {
			this.draggingKey = null;
			this.dragOverKey = null;
			return;
		}
		const base = this.colOrder.length ? this.colOrder : this.columns.map(c => c.key);
		const order = [...base];
		const fromIdx = order.indexOf(this.draggingKey);
		const toIdx = order.indexOf(targetKey);
		if (fromIdx !== -1 && toIdx !== -1) {
			order.splice(fromIdx, 1);
			order.splice(toIdx, 0, this.draggingKey);
		}
		this.colOrder = order;
		this.elementRef.dispatchEvent(
			new CustomEvent('ml:column-reorder', {
				bubbles: true,
				composed: true,
				detail: { order: this.colOrder }
			})
		);
		this.draggingKey = null;
		this.dragOverKey = null;
	};

	public goToPage = (page: number): void => {
		if (page < 1 || page > this.totalPages) return;
		// Selection indices are page-relative; clear on page change so the header
		// checkbox and ml:select don't report rows from the previous page.
		const hadSelection = this._core.changeDisplay(() => {
			this.currentPage = page;
		});
		this._core.scrollViewportToTop();
		this._core.invalidateScroller();
		this.elementRef.dispatchEvent(
			new CustomEvent('ml:page-change', {
				bubbles: true,
				composed: true,
				detail: { page: this.currentPage, pageSize: this.pageSize }
			})
		);
		if (hadSelection) this._core.emitSelect();
	};
}

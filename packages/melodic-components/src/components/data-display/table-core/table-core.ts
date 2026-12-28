import { VirtualScroller } from '../../../utils/virtual-scroll/index.js';
import { memoOn } from './memo.js';

/**
 * TableCore — shared internals for ml-table and ml-data-grid.
 *
 * Both components render the same data pipeline — sort → (grid only:
 * filter/page) → virtual window — with identical selection semantics and
 * event contracts (ml:sort, ml:select, ml:row-click). TableCore owns that
 * shared pipeline; each component instantiates one (composition, mirroring
 * how both already compose VirtualScroller) and delegates to it.
 *
 * Component-specific features stay in the components: ml-table keeps manual
 * sort and footer/header-actions slots; ml-data-grid keeps filtering,
 * pagination, column resize/reorder, and pinned columns.
 *
 * INTERNAL: not exported from the package root — implementation detail only.
 */

export type SortDirection = 'asc' | 'desc';

/** Minimal structural column contract shared by TableColumn and DataGridColumn. */
export interface TableCoreColumn {
	/** Property key to read from row data */
	key: string;

	/** Whether column is sortable */
	sortable?: boolean;

	/** Custom cell renderer — return a TemplateResult or string */
	render?: (value: unknown, row: Record<string, unknown>, index: number) => unknown;
}

/**
 * The component state TableCore reads and writes. Both components pass
 * themselves as the host: writes go through the framework's observed setters,
 * so state changes made by the core schedule re-renders exactly like the
 * component's own writes.
 */
export interface TableCoreHost {
	/** The custom element — event dispatch target and shadow-root owner */
	readonly elementRef: HTMLElement;

	/** Consumer-provided rows in original order (the ml:select index basis) */
	readonly rows: Record<string, unknown>[];

	/** Whether virtual scrolling is enabled */
	readonly virtual: boolean;

	/** Fixed row height in px for the current size variant */
	readonly rowHeight: number;

	/** Currently sorted column key ('' = unsorted) */
	sortKey: string;

	/** Current sort direction */
	sortDirection: SortDirection;

	/** Positional selection indices into the display (render-order) rows */
	selectedIndices: number[];

	/** First rendered row index (virtual window) */
	startIndex: number;

	/** One past the last rendered row index (virtual window) */
	endIndex: number;

	/** Row identity. When set, selection follows the record instead of the position. */
	readonly rowKey?: TableRowKey | null;

	/** Keys of the selected rows (only used when `rowKey` is set) */
	selectedKeys?: unknown[];
}

/**
 * Row identity for rendering: a property name to read from each row, or a
 * function returning a unique key.
 */
export type TableRowKey = string | ((row: Record<string, unknown>, index: number) => unknown);

/**
 * Key used by `repeat` for a rendered row.
 *
 * Without a `rowKey` rows are keyed by POSITION, so after a sort, filter or
 * page change the DOM of row N is reused for whatever record is now at N —
 * any state a custom cell holds (an input's text, focus, an open menu) leaks
 * onto a different record. With a `rowKey`, DOM follows the record.
 */
export function resolveRowKey(rowKey: TableRowKey | null | undefined, row: Record<string, unknown>, index: number): unknown {
	if (typeof rowKey === 'function') {
		return rowKey(row, index) ?? index;
	}
	if (typeof rowKey === 'string' && rowKey) {
		return row[rowKey] ?? index;
	}
	return index;
}

/** Whether selection is tracked by key (a usable `rowKey` is set). */
function isRowKey(rowKey: unknown): rowKey is TableRowKey {
	return typeof rowKey === 'function' || (typeof rowKey === 'string' && rowKey !== '');
}

/**
 * Key that identifies a row for selection. Unlike the `repeat` key, a row with
 * no key value does not fall back to its position (which could collide with a
 * real numeric key and select another record): the row object identifies itself.
 */
function selectionKeyOf(rowKey: TableRowKey, row: Record<string, unknown>, index: number): unknown {
	return (typeof rowKey === 'function' ? rowKey(row, index) : row[rowKey]) ?? row;
}

/** Values with no place in an ordering: null, undefined, NaN and invalid Dates. */
function isUnsortable(value: unknown): boolean {
	return value === null || value === undefined || (typeof value === 'number' && Number.isNaN(value)) || (value instanceof Date && Number.isNaN(value.getTime()));
}

/** Natural-order string comparison: "item 2" sorts before "item 10". */
const naturalCollator = new Intl.Collator(undefined, { numeric: true });

function compareValues(aVal: unknown, bVal: unknown): number {
	if (typeof aVal === 'number' && typeof bVal === 'number') return aVal - bVal;
	// Dates compare chronologically — as strings they sorted by weekday name.
	if (aVal instanceof Date && bVal instanceof Date) return aVal.getTime() - bVal.getTime();
	if (typeof aVal === 'bigint' && typeof bVal === 'bigint') return aVal < bVal ? -1 : aVal > bVal ? 1 : 0;
	return naturalCollator.compare(String(aVal), String(bVal));
}

export interface TableCoreOptions {
	/** Shadow-root selector for the scrollable viewport element */
	viewportSelector: string;

	/**
	 * Rows in final render order after the component's full pipeline
	 * (table: sortedRows; grid: processedRows = filter → sort → page).
	 */
	displayRows: () => Record<string, unknown>[];

	/**
	 * Whether the host's `rows` holds every record. When it does, a selected
	 * key that is no longer in `rows` belongs to a deleted record and is not
	 * reported; when it does not (one server page), the record is elsewhere.
	 */
	hasAllRows?: () => boolean;
}

/**
 * Default cell renderer: the column's render callback when present, otherwise
 * the raw value (blank for null/undefined).
 */
export function renderCell(column: TableCoreColumn, row: Record<string, unknown>, index: number): unknown {
	if (column.render) {
		return column.render(row[column.key], row, index);
	}
	return row[column.key] ?? '';
}

export class TableCore {
	private readonly _host: TableCoreHost;
	private readonly _options: TableCoreOptions;
	private readonly _scroller = new VirtualScroller();
	private _viewport: HTMLElement | null = null;

	/** Last known row object per selected key, for rows no longer in `rows`. */
	private readonly _rowsByKey = new Map<unknown, Record<string, unknown>>();

	/** True while the core itself writes `selectedIndices` from the keys. */
	private _syncingIndices = false;

	private readonly _keySetMemo = memoOn<Set<unknown>>();
	private readonly _displayIndicesMemo = memoOn<number[]>();
	private readonly _presentCountMemo = memoOn<number>();

	constructor(host: TableCoreHost, options: TableCoreOptions) {
		this._host = host;
		this._options = options;
	}

	// ── Sorting ───────────────────────────────────────────────────────────────────

	/**
	 * Sort rows by the host's current sortKey/sortDirection. Returns the input
	 * untouched when no sort key is active. Values that cannot be ordered
	 * (null, undefined, NaN, invalid Dates) sort last regardless of direction; numbers sort numerically, Dates chronologically,
	 * everything else by locale-aware natural-order string comparison.
	 */
	public sortRows(rows: Record<string, unknown>[]): Record<string, unknown>[] {
		const key = this._host.sortKey;
		if (!key) return rows;
		const dir = this._host.sortDirection === 'asc' ? 1 : -1;
		return [...rows].sort((a, b) => {
			const aVal = a[key];
			const bVal = b[key];
			// NaN must not reach the comparator: it compares equal to everything,
			// which left the numbers around it unsorted.
			if (isUnsortable(aVal)) return isUnsortable(bVal) ? 0 : 1;
			if (isUnsortable(bVal)) return -1;
			return compareValues(aVal, bVal) * dir;
		});
	}

	/**
	 * Header-click sort cycle: toggles direction on the active column, resets
	 * to ascending on a new column. Positional selection is cleared, because
	 * sorting reorders the rows under it (selection by `rowKey` is kept). Fires ml:sort, then — when a non-empty selection
	 * was cleared — ml:select, so consumers holding the previous selection
	 * stay in sync.
	 *
	 * @param beforeDispatch component hook applied after the sort state updates
	 *   and before events fire (the grid resets its page here).
	 */
	public handleSortClick(column: TableCoreColumn, beforeDispatch?: () => void): void {
		if (!column.sortable) return;
		const hadSelection = this.changeDisplay(() => {
			if (this._host.sortKey === column.key) {
				this._host.sortDirection = this._host.sortDirection === 'asc' ? 'desc' : 'asc';
			} else {
				this._host.sortKey = column.key;
				this._host.sortDirection = 'asc';
			}
			beforeDispatch?.();
		});
		this._scroller.invalidate();
		this._host.elementRef.dispatchEvent(
			new CustomEvent('ml:sort', {
				bubbles: true,
				composed: true,
				detail: { key: this._host.sortKey, direction: this._host.sortDirection }
			})
		);
		if (hadSelection) this.emitSelect();
	}

	// ── Selection ─────────────────────────────────────────────────────────────────

	/** Whether selection is tracked by `rowKey` rather than by position. */
	public get isKeyed(): boolean {
		return isRowKey(this._host.rowKey);
	}

	private get _keySet(): Set<unknown> {
		const keys = this._host.selectedKeys ?? [];
		return this._keySetMemo([keys], () => new Set(keys));
	}

	private keyOf(row: Record<string, unknown>, index: number): unknown {
		return selectionKeyOf(this._host.rowKey as TableRowKey, row, index);
	}

	/** Keyed mode: positions of the selected rows within the display rows. */
	private get _selectedDisplayIndices(): number[] {
		const display = this._options.displayRows();
		return this._displayIndicesMemo([display, this._keySet, this._host.rowKey], () => {
			const result: number[] = [];
			if (this._keySet.size > 0) {
				display.forEach((row, i) => {
					if (this._keySet.has(this.keyOf(row, i))) result.push(i);
				});
			}
			return result;
		});
	}

	/** Number of selected rows, including keyed selections on other pages. */
	public get selectedCount(): number {
		if (!this.isKeyed) return this._host.selectedIndices.length;
		if (!this._options.hasAllRows?.()) return this._keySet.size;
		return this._presentCountMemo([this._host.rows, this._keySet, this._host.rowKey], () => {
			if (this._keySet.size === 0) return 0;
			const present = new Set<unknown>();
			this._host.rows.forEach((row, i) => {
				const key = this.keyOf(row, i);
				if (this._keySet.has(key)) present.add(key);
			});
			return present.size;
		});
	}

	public get allSelected(): boolean {
		if (this.isKeyed) {
			const count = this._options.displayRows().length;
			return count > 0 && this._selectedDisplayIndices.length === count;
		}
		const total = this._options.displayRows().length;
		return total > 0 && this._host.selectedIndices.length === total;
	}

	public get someSelected(): boolean {
		const selected = this.isKeyed ? this._selectedDisplayIndices : this._host.selectedIndices;
		return selected.length > 0 && !this.allSelected;
	}

	public isRowSelected(index: number): boolean {
		if (this.isKeyed) {
			const row = this._options.displayRows()[index];
			return row !== undefined && this._keySet.has(this.keyOf(row, index));
		}
		return this._host.selectedIndices.includes(index);
	}

	public toggleSelectAll(): void {
		if (this.isKeyed) {
			// Only the rows on display change; selections on other pages or
			// outside the current filter are kept.
			const select = !this.allSelected;
			const keys = new Set(this._keySet);
			this._options.displayRows().forEach((row, i) => {
				const key = this.keyOf(row, i);
				if (select) {
					keys.add(key);
					this._rowsByKey.set(key, row);
				} else {
					keys.delete(key);
				}
			});
			this._host.selectedKeys = [...keys];
			this.emitSelect();
			return;
		}
		this._host.selectedIndices = this.allSelected
			? []
			: this._options.displayRows().map((_, i) => i);
		this.emitSelect();
	}

	public toggleSelectRow(index: number, event: Event): void {
		event.stopPropagation();
		if (this.isKeyed) {
			const row = this._options.displayRows()[index];
			if (row === undefined) return;
			const key = this.keyOf(row, index);
			const keys = new Set(this._keySet);
			if (!keys.delete(key)) {
				keys.add(key);
				this._rowsByKey.set(key, row);
			}
			this._host.selectedKeys = [...keys];
			this.emitSelect();
			return;
		}
		this._host.selectedIndices = this._host.selectedIndices.includes(index)
			? this._host.selectedIndices.filter(i => i !== index)
			: [...this._host.selectedIndices, index];
		this.emitSelect();
	}

	/**
	 * Clear the positional selection (the rows changed or reordered under it).
	 * Returns whether a non-empty selection was cleared so the caller can
	 * announce it via emitSelect() AFTER dispatching its own event.
	 * Selection by `rowKey` does not depend on position and is left alone.
	 */
	public clearSelection(): boolean {
		if (this.isKeyed) return false;
		const hadSelection = this._host.selectedIndices.length > 0;
		this._host.selectedIndices = [];
		return hadSelection;
	}

	/**
	 * Run a user-initiated change to what is displayed (sort, filter, page) and
	 * clear the positional selection. Returns whether there was one, read
	 * BEFORE the change: the hosts also clear it when those properties are
	 * written, which would otherwise hide it from the caller.
	 */
	public changeDisplay(change: () => void): boolean {
		const hadSelection = !this.isKeyed && this._host.selectedIndices.length > 0;
		change();
		this.clearSelection();
		return hadSelection;
	}

	/**
	 * Keyed mode: `selectedIndices` was written from outside. Select exactly
	 * those display rows. (Call from onPropertyChange.)
	 */
	public handleIndicesWrite(indices: unknown): void {
		if (this._syncingIndices || !this.isKeyed || !Array.isArray(indices)) return;
		const display = this._options.displayRows();
		this._host.selectedKeys = this.keysAt(display, indices as number[], this._host.rowKey as TableRowKey);
	}

	/**
	 * `rowKey` is about to change (call from onPropertyChange). Turning it on
	 * carries the positional selection over; turning it off leaves the
	 * mirrored positions. A new function is assumed to compute the same keys,
	 * because an inline arrow has a new identity on every parent render.
	 */
	public handleRowKeyChange(next: unknown): void {
		const current = this._host.rowKey;
		if (!isRowKey(next)) {
			this._host.selectedKeys = [];
		} else if (!isRowKey(current)) {
			if (this._host.selectedIndices.length > 0) {
				this._host.selectedKeys = this.keysAt(this._options.displayRows(), this._host.selectedIndices, next);
			}
		} else if (typeof current === 'string' && typeof next === 'string') {
			this._host.selectedKeys = [];
		}
	}

	private keysAt(display: Record<string, unknown>[], indices: number[], rowKey: TableRowKey): unknown[] {
		const keys = new Set<unknown>();
		for (const i of indices) {
			const row = display[i];
			if (row === undefined) continue;
			const key = selectionKeyOf(rowKey, row, i);
			keys.add(key);
			this._rowsByKey.set(key, row);
		}
		return [...keys];
	}

	/** Keyed mode: rows in `rows` for the selected keys, with their indices. */
	private selectedInRows(): Map<unknown, { row: Record<string, unknown>; index: number }> {
		const found = new Map<unknown, { row: Record<string, unknown>; index: number }>();
		if (this._keySet.size === 0) return found;
		this._host.rows.forEach((row, index) => {
			const key = this.keyOf(row, index);
			if (this._keySet.has(key) && !found.has(key)) found.set(key, { row, index });
		});
		return found;
	}

	/** Keyed `ml:select`: rows not in `rows` (another page) come from memory. */
	private emitKeyedSelect(): void {
		const found = this.selectedInRows();
		for (const [key, { row }] of found) this._rowsByKey.set(key, row);
		for (const key of this._rowsByKey.keys()) {
			if (!this._keySet.has(key)) this._rowsByKey.delete(key);
		}

		const selectedKeys = this._options.hasAllRows?.() ? [...this._keySet].filter((key) => found.has(key)) : [...this._keySet];
		const selectedRows = selectedKeys.map((key) => this._rowsByKey.get(key)).filter((row): row is Record<string, unknown> => row !== undefined);
		const selectedIndices = selectedKeys.map((key) => found.get(key)?.index).filter((i): i is number => i !== undefined);

		this._host.elementRef.dispatchEvent(
			new CustomEvent('ml:select', {
				bubbles: true,
				composed: true,
				detail: { selectedRows, selectedIndices, allSelected: this.allSelected, selectedKeys }
			})
		);
	}

	/**
	 * ml:select contract: internal selection state is display-order positional
	 * (it mirrors what is rendered); the public detail carries the selected row
	 * OBJECTS plus their indices in the consumer's original `rows` array, so
	 * selections survive re-sorting/filtering/paging on the consumer side.
	 * With a `rowKey` the detail also carries `selectedKeys`.
	 */
	public emitSelect(): void {
		if (this.isKeyed) {
			this.emitKeyedSelect();
			return;
		}
		const display = this._options.displayRows();
		const selectedRows = this._host.selectedIndices
			.map((i) => display[i])
			.filter((row): row is Record<string, unknown> => row !== undefined);

		const indexByRow = new Map<Record<string, unknown>, number>();
		this._host.rows.forEach((row, i) => {
			if (!indexByRow.has(row)) indexByRow.set(row, i);
		});
		const selectedIndices = selectedRows
			.map((row) => indexByRow.get(row))
			.filter((i): i is number => i !== undefined);

		this._host.elementRef.dispatchEvent(
			new CustomEvent('ml:select', {
				bubbles: true,
				composed: true,
				detail: { selectedRows, selectedIndices, allSelected: this.allSelected }
			})
		);
	}

	// ── Row click ─────────────────────────────────────────────────────────────────

	public emitRowClick(row: Record<string, unknown>, index: number): void {
		this._host.elementRef.dispatchEvent(
			new CustomEvent('ml:row-click', {
				bubbles: true,
				composed: true,
				detail: { row, index }
			})
		);
	}

	// ── Virtual scrolling ─────────────────────────────────────────────────────────

	/** Attach the VirtualScroller to the shadow viewport (idempotent). */
	public attachScroller(): void {
		if (this._viewport) return; // already attached
		const shadow = this._host.elementRef.shadowRoot;
		if (!shadow) return;
		this._viewport = shadow.querySelector(this._options.viewportSelector) as HTMLElement | null;
		if (!this._viewport) return;
		this._scroller.attach(this._viewport, {
			rowHeight: () => this._host.rowHeight,
			itemCount: () => this._options.displayRows().length,
			onUpdate: (start, end) => { this._host.startIndex = start; this._host.endIndex = end; },
			enabled: () => this._host.virtual,
		});
	}

	/** Tear down the scroller (call from onDisconnect). */
	public detach(): void {
		this._scroller.detach();
		this._viewport = null;
	}

	/** Recompute the virtual window (item count or row height changed). */
	public invalidateScroller(): void {
		this._scroller.invalidate();
	}

	/** Scroll the viewport back to the top (e.g. on page change). */
	public scrollViewportToTop(): void {
		if (this._viewport) this._viewport.scrollTop = 0;
	}

	/**
	 * Handle an external `rows` replacement (called from onPropertyChange,
	 * which fires BEFORE the new value commits). Positional selection is
	 * invalidated by a new dataset — reset silently (the consumer initiated
	 * the change); selection by `rowKey` is kept. The virtual window is recomputed on a microtask so it sees
	 * the committed rows, after the component's own post-commit adjustment
	 * (the grid clamps its page here) has run.
	 */
	public handleRowsChange(afterCommit?: () => void): void {
		if (this.isKeyed) {
			// Remember the outgoing row objects: the next page does not have them.
			for (const [key, { row }] of this.selectedInRows()) this._rowsByKey.set(key, row);
		} else {
			this._host.selectedIndices = [];
		}
		this.recomputeAfterCommit(afterCommit);
	}

	/**
	 * A property that decides which rows are displayed, or their order, is
	 * being written (call from onPropertyChange). A positional selection would
	 * end up on different records, so it is cleared — silently, like a `rows`
	 * replacement. Before the element is connected its initial properties are
	 * still being assigned, in any order, and nothing has moved yet.
	 */
	public handleDisplayChange(afterCommit?: () => void): void {
		if (this._host.elementRef.isConnected) this.clearSelection();
		this.recomputeAfterCommit(afterCommit);
	}

	/** Recompute the virtual window once the property being written has committed. */
	public recomputeAfterCommit(afterCommit?: () => void): void {
		queueMicrotask(() => {
			afterCommit?.();
			this._scroller.invalidate();
		});
	}

	/**
	 * Per-render window maintenance (call from onRender): attaches the
	 * scroller once the viewport exists, seeds an approximate end index while
	 * the viewport height is still unknown (virtual mode), and pins endIndex
	 * to the full row count in non-virtual mode.
	 */
	public syncRenderWindow(): void {
		this.attachScroller();
		this.syncSelectedIndices();
		const total = this._options.displayRows().length;
		if (this._host.virtual) {
			// Compute initial end index when viewport height not yet known
			if (this._viewport && this._viewport.clientHeight === 0 && total > 0) {
				const approxEnd = Math.min(total, Math.ceil(600 / this._host.rowHeight) + 6);
				if (approxEnd !== this._host.endIndex) {
					this._host.endIndex = approxEnd;
				}
			}
		} else if (this._host.endIndex !== total) {
			this._host.endIndex = total;
		}
	}

	/** Keyed mode: mirror the selected keys into the public `selectedIndices`. */
	private syncSelectedIndices(): void {
		if (!this.isKeyed) return;
		const next = this._selectedDisplayIndices;
		const current = this._host.selectedIndices;
		if (next === current || (next.length === current.length && next.every((value, i) => value === current[i]))) return;
		this._syncingIndices = true;
		try {
			this._host.selectedIndices = next;
		} finally {
			this._syncingIndices = false;
		}
	}

	// ── Render window ─────────────────────────────────────────────────────────────

	public get visibleRows(): Record<string, unknown>[] {
		const display = this._options.displayRows();
		if (!this._host.virtual) return display;
		return display.slice(this._host.startIndex, this._host.endIndex);
	}

	public get topSpacerHeight(): number {
		return this._host.virtual ? this._host.startIndex * this._host.rowHeight : 0;
	}

	public get bottomSpacerHeight(): number {
		if (!this._host.virtual) return 0;
		return Math.max(0, (this._options.displayRows().length - this._host.endIndex) * this._host.rowHeight);
	}
}

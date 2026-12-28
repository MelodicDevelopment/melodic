export interface VirtualScrollOptions {
	/** Returns the height of a single row in pixels (function because it can change with size variants) */
	rowHeight: () => number;
	/** Returns the total number of items (function because data can change) */
	itemCount: () => number;
	/** Called whenever the visible range changes */
	onUpdate: (startIndex: number, endIndex: number) => void;
	/** When returns false, shows all rows (default: always enabled) */
	enabled?: () => boolean;
	/** Overscan rows above/below visible area (default: 3) */
	buffer?: number;
}

export class VirtualScroller {
	private _viewport: HTMLElement | null = null;
	private _resizeObserver: ResizeObserver | null = null;
	private _options: VirtualScrollOptions | null = null;

	/** Attach to a scrollable viewport element and begin observing */
	public attach(viewport: HTMLElement, options: VirtualScrollOptions): void {
		this._viewport = viewport;
		this._options = options;

		// Recompute on resize. We deliberately read clientHeight inside _compute
		// (not entry.contentRect.height) so resize, scroll, and invalidate all use
		// the same height definition — contentRect excludes padding, clientHeight
		// includes it, and mixing them shifted the visible range by a row.
		this._resizeObserver = new ResizeObserver(() => {
			this._compute();
		});
		this._resizeObserver.observe(viewport);
		viewport.addEventListener('scroll', this._handleScroll);
	}

	/** Tear down observers and event listeners */
	public detach(): void {
		this._resizeObserver?.disconnect();
		this._resizeObserver = null;
		if (this._viewport) {
			this._viewport.removeEventListener('scroll', this._handleScroll);
		}
		this._viewport = null;
		this._options = null;
	}

	/** Call after item count or row height changes (e.g. after sort/filter/page change) */
	public invalidate(): void {
		this._compute();
	}

	private _handleScroll = (): void => {
		this._compute();
	};

	private _compute(): void {
		if (!this._viewport || !this._options) return;
		const { rowHeight, itemCount, onUpdate, enabled, buffer = 3 } = this._options;

		const count = itemCount();

		if (enabled && !enabled()) {
			onUpdate(0, count);
			return;
		}

		const viewportHeight = this._viewport.clientHeight;
		const scrollTop = this._viewport.scrollTop;
		const rowH = rowHeight();
		// Never start past the last screenful. When the item count shrinks while
		// scrolled, scrollTop still holds the old offset; an unclamped start kept
		// a top spacer sized for rows that no longer exist, which in turn kept
		// the viewport scrolled into it — an empty list that never recovered.
		const lastStart = Math.max(0, count - Math.ceil(viewportHeight / rowH) - buffer);
		const newStart = Math.min(lastStart, Math.max(0, Math.floor(scrollTop / rowH) - buffer));
		const newEnd = Math.min(count, Math.ceil((scrollTop + viewportHeight) / rowH) + buffer);
		onUpdate(newStart, newEnd);
	}
}

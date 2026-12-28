import { MelodicComponent } from '@melodicdev/core';
import type { IElementRef } from '@melodicdev/core';
import { paginationTemplate } from './pagination.template.js';
import { paginationStyles } from './pagination.styles.js';

export type PaginationPage = { type: 'page'; value: number } | { type: 'ellipsis' };

/**
 * ml-pagination - Page navigation controls
 *
 * @example
 * ```html
 * <ml-pagination page="1" total-pages="10"></ml-pagination>
 * <ml-pagination page="5" total-pages="20" siblings="2"></ml-pagination>
 * ```
 *
 * @fires ml:page-change - Emitted when page changes, detail: { page }
 */
@MelodicComponent({
	selector: 'ml-pagination',
	template: paginationTemplate,
	styles: paginationStyles,
	attributes: ['page', 'total-pages', 'siblings']
})
export class PaginationComponent implements IElementRef {
	public elementRef!: HTMLElement;

	// Attribute values are coerced to numbers declaratively by ComponentBase
	// (no per-call Number() boilerplate needed in the getters/handlers below).
	public static propertyTypes = {
		page: 'number',
		totalPages: 'number',
		siblings: 'number'
	} as const;

	/** Current active page (1-based) */
	public page = 1;

	/** Total number of pages */
	public totalPages = 1;

	/** Number of sibling pages to show around current */
	public siblings = 1;

	public get pages(): PaginationPage[] {
		const total = Math.max(1, this.totalPages);
		const current = Math.min(Math.max(1, this.page), total);
		const siblings = Math.max(0, this.siblings);

		const range = (start: number, end: number) =>
			Array.from({ length: end - start + 1 }, (_, i): PaginationPage => ({ type: 'page', value: start + i }));

		// A full layout is first + last + current + siblings on each side + one
		// hidden page behind each ellipsis (2*siblings + 5 slots). When the total
		// fits within that, an ellipsis would hide zero pages (or duplicate the
		// boundary pages), so just render every page.
		if (2 * siblings + 5 >= total) {
			return range(1, total);
		}

		const leftSibling = Math.max(current - siblings, 1);
		const rightSibling = Math.min(current + siblings, total);

		const showLeftEllipsis = leftSibling > 2;
		const showRightEllipsis = rightSibling < total - 1;

		if (!showLeftEllipsis && !showRightEllipsis) {
			return range(1, total);
		}

		if (!showLeftEllipsis && showRightEllipsis) {
			const leftRange = range(1, Math.max(rightSibling, 3 + siblings));
			return [...leftRange, { type: 'ellipsis' }, { type: 'page', value: total }];
		}

		if (showLeftEllipsis && !showRightEllipsis) {
			const rightRange = range(Math.min(leftSibling, total - 2 - siblings), total);
			return [{ type: 'page', value: 1 }, { type: 'ellipsis' }, ...rightRange];
		}

		return [
			{ type: 'page', value: 1 },
			{ type: 'ellipsis' },
			...range(leftSibling, rightSibling),
			{ type: 'ellipsis' },
			{ type: 'page', value: total }
		];
	}

	/**
	 * The page actually being displayed, clamped into `[1, totalPages]`.
	 *
	 * `pages` already clamps, so a `page` outside the range (a filter that
	 * shrank the result set while the user was on page 9) rendered a list where
	 * nothing matched `page` — no active styling and no `aria-current` at all.
	 */
	public get currentPage(): number {
		return Math.min(Math.max(1, Number(this.page) || 1), Math.max(1, this.totalPages));
	}

	public get hasPrevious(): boolean {
		return this.currentPage > 1;
	}

	public get hasNext(): boolean {
		return this.currentPage < this.totalPages;
	}

	public goToPage = (page: number): void => {
		if (page < 1 || page > this.totalPages || page === this.page) return;

		this.page = page;
		this.elementRef.dispatchEvent(
			new CustomEvent('ml:page-change', {
				bubbles: true,
				composed: true,
				detail: { page: this.page }
			})
		);
	};

	// Step from the page on display, not from an out-of-range `page`.
	public previous = (): void => {
		this.goToPage(this.currentPage - 1);
	};

	public next = (): void => {
		this.goToPage(this.currentPage + 1);
	};
}

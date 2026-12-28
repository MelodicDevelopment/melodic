import { describe, it, expect, afterEach } from 'vitest';
import { MelodicComponent, html } from '@melodicdev/core';
import '../../../src/components/data-display/data-grid/data-grid.component';
import { createComponent, shadowQuery, shadowQueryAll } from '../../helpers/component-test-utils';

const settle = (): Promise<void> => new Promise((r) => setTimeout(r, 5));
const cols = (...keys: string[]): any[] => keys.map((key) => ({ key, label: key, filterable: true }));
const rows = (n: number): any[] => Array.from({ length: n }, (_, i) => ({ a: i + 1, b: i % 2, c: i }));

@MelodicComponent({
	selector: 'test-total-parent',
	template: (c: any) => html`<ml-data-grid .serverSide=${true} .pageSize=${10} .rows=${c.rows} .columns=${c.columns} .totalRows=${c.total}></ml-data-grid>`
})
class TotalParent {
	public rows = rows(10);
	public columns = cols('a');
	public total = 45;
}
void TotalParent;

let el: any;
afterEach(() => el.remove());

describe('ml-data-grid server-side paging', () => {
	it('pages over total-rows and reports positions in the whole set', async () => {
		el = createComponent('ml-data-grid', { attributes: { 'server-side': '', 'total-rows': '45', 'page-size': '10' }, properties: { columns: cols('a'), rows: rows(10) } });
		await settle();
		expect(el.totalRows).toBe(45);
		expect(el.totalPages).toBe(5);
		expect(shadowQuery(el, '[aria-rowcount]')!.getAttribute('aria-rowcount')).toBe('46');
		const pages: number[] = [];
		el.addEventListener('ml:page-change', (e: CustomEvent) => pages.push(e.detail.page));
		el.goToPage(3);
		el.rows = rows(10);
		await settle();
		expect(pages).toEqual([3]);
		expect(el.currentPage).toBe(3);
		expect(shadowQueryAll(el, '[aria-rowindex]').map((r) => r.getAttribute('aria-rowindex'))).toContain('22');
	});

	it('accepts a total equal to the rows already loaded', async () => {
		el = createComponent('ml-data-grid', { properties: { serverSide: true, pageSize: 5, columns: cols('a'), rows: rows(5) } });
		await settle();
		el.setAttribute('total-rows', '5');
		el.rows = rows(2);
		await settle();
		expect(el.totalRows).toBe(5);
	});

	it('takes the total from a parent binding, first render and later', async () => {
		el = document.createElement('test-total-parent');
		document.body.appendChild(el);
		await settle();
		const grid = el.shadowRoot.querySelector('ml-data-grid');
		expect(grid.totalRows).toBe(45);
		el.total = 12;
		await settle();
		expect(grid.totalPages).toBe(2);
	});

	it('without a total: keeps currentPage when a new page of rows arrives, and reads rows.length', async () => {
		el = createComponent('ml-data-grid', { properties: { serverSide: true, pageSize: 10, columns: cols('a'), rows: rows(10), currentPage: 3 } });
		await settle();
		el.rows = rows(10);
		await settle();
		expect(el.currentPage).toBe(3);
		expect(el.totalRows).toBe(10);
	});

	it('client-side: totalRows stays the filtered count whatever is assigned', async () => {
		el = createComponent('ml-data-grid', { properties: { columns: cols('a', 'b'), rows: rows(10), totalRows: 99 } });
		await settle();
		expect(el.totalRows).toBe(10);
	});

	it('client-side: a larger page size moves an out-of-range page back', async () => {
		el = createComponent('ml-data-grid', { properties: { virtual: false, pageSize: 10, columns: cols('a'), rows: rows(100) } });
		el.goToPage(10);
		await settle();
		el.pageSize = 50;
		await settle();
		expect(el.currentPage).toBe(2);
		expect(shadowQueryAll(el, '.ml-data-grid__row').length).toBe(50);
	});
});

describe('ml-data-grid new columns array', () => {
	it('keeps the user order and places added columns', async () => {
		el = createComponent('ml-data-grid', { properties: { columns: cols('a', 'b', 'c'), rows: rows(3) } });
		await settle();
		el.moveColumn('c', -1);
		await settle();
		expect(el.orderedColumns.map((c: any) => c.key)).toEqual(['a', 'c', 'b']);
		el.columns = cols('a', 'b', 'c');
		await settle();
		expect(el.orderedColumns.map((c: any) => c.key)).toEqual(['a', 'c', 'b']);
		el.columns = cols('a', 'b', 'x', 'c');
		await settle();
		expect(el.orderedColumns.map((c: any) => c.key)).toEqual(['a', 'c', 'b', 'x']);
		el.columns = cols('c', 'b', 'a', 'x');
		await settle();
		expect(el.orderedColumns.map((c: any) => c.key)).toEqual(['c', 'b', 'a', 'x']);
	});

	it('applies a changed width and keeps a user width otherwise', async () => {
		el = createComponent('ml-data-grid', { properties: { columns: [{ key: 'a', label: 'a', width: 100 }], rows: rows(3) } });
		await settle();
		el.colWidths = { a: 222 };
		el.columns = [{ key: 'a', label: 'A', width: 100 }];
		await settle();
		expect(el.columnWidths.a).toBe(222);
		el.columns = [{ key: 'a', label: 'A', width: 300 }];
		await settle();
		expect(el.columnWidths.a).toBe(300);
	});

	it('drops the filter of a removed column', async () => {
		el = createComponent('ml-data-grid', { properties: { columns: cols('a', 'b'), rows: rows(10) } });
		await settle();
		el.filters = { b: '1' };
		await settle();
		expect(el.filteredRows).toHaveLength(5);
		el.columns = cols('a');
		await settle();
		expect(el.filteredRows).toHaveLength(10);
	});

	it('resolves the columns once per render, not once per cell', async () => {
		const readsPerRender = async (rowCount: number): Promise<number> => {
			el?.remove();
			let reads = 0;
			const columns = Array.from({ length: 10 }, (_, i) => ({ key: `k${i}`, label: 'x', get width() { reads++; return 100; }, get pinned() { reads++; return 'left'; } }));
			el = createComponent('ml-data-grid', { properties: { virtual: false, columns, rows: rows(rowCount) } });
			await settle();
			reads = 0;
			el.striped = !el.striped;
			await settle();
			return reads;
		};
		// A cell reads its own column a few times; it must not walk all ten.
		const perCell = ((await readsPerRender(20)) - (await readsPerRender(10))) / (10 * 10);
		expect(perCell).toBeLessThanOrEqual(5);
	});
});

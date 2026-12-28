import { describe, it, expect, afterEach } from 'vitest';
import '../../../src/components/data-display/table/table.component';
import '../../../src/components/data-display/data-grid/data-grid.component';
import { createComponent, shadowQueryAll } from '../../helpers/component-test-utils';

const settle = (): Promise<void> => new Promise((r) => setTimeout(r, 5));
const columns = [
	{ key: 'id', label: 'ID', sortable: true, filterable: true },
	{ key: 'name', label: 'Name', sortable: true, filterable: true }
];
const people = (from: number, to: number): Record<string, unknown>[] =>
	Array.from({ length: to - from + 1 }, (_, i) => ({ id: from + i, name: `Person ${from + i}` }));

describe.each(['ml-table', 'ml-data-grid'])('%s selection', (tag) => {
	let el: any;
	const selects: any[] = [];

	async function mount(properties: Record<string, unknown>): Promise<void> {
		selects.length = 0;
		el = createComponent(tag, { properties: { selectable: true, columns, ...properties } });
		el.addEventListener('ml:select', (e: CustomEvent) => selects.push(e.detail));
		await settle();
	}
	/** Toggle the checkbox of the nth displayed row. */
	async function toggle(n: number): Promise<void> {
		shadowQueryAll<HTMLInputElement>(el, 'input[type="checkbox"]')[n + 1].click();
		await settle();
	}
	const checked = (): boolean[] => shadowQueryAll<HTMLInputElement>(el, 'input[type="checkbox"]').slice(1).map((box) => box.checked);

	afterEach(() => el.remove());

	it('by index: clears when the sort is changed in code, silently', async () => {
		await mount({ rows: people(1, 3) });
		await toggle(2);
		selects.length = 0;
		el.sortKey = 'id';
		el.sortDirection = 'desc';
		await settle();
		expect(el.selectedIndices).toEqual([]);
		expect(checked()).toEqual([false, false, false]);
		expect(selects).toEqual([]);
	});

	it('by index: keeps a selection assigned before the element is connected', async () => {
		el = document.createElement(tag);
		Object.assign(el, { selectable: true, columns, rows: people(1, 3), selectedIndices: [1], sortKey: 'id' });
		document.body.appendChild(el);
		await settle();
		expect(el.selectedIndices).toEqual([1]);
	});

	it('by row-key: follows the record through a sort', async () => {
		await mount({ rows: people(1, 3), rowKey: 'id' });
		await toggle(2);
		expect(selects.at(-1)).toMatchObject({ selectedIndices: [2], selectedKeys: [3], allSelected: false });
		el.sortKey = 'id';
		el.sortDirection = 'desc';
		await settle();
		expect(checked()).toEqual([true, false, false]);
		expect(el.selectedIndices).toEqual([0]);
	});

	it('by row-key: survives row replacement and forgets nothing it cannot see', async () => {
		await mount({ rows: people(1, 3), rowKey: 'id' });
		await toggle(1);
		el.rows = people(1, 3).reverse();
		await settle();
		expect(el.selectedKeys).toEqual([2]);
		expect(checked()).toEqual([false, true, false]);

		el.rows = people(11, 13);
		await settle();
		expect(checked()).toEqual([false, false, false]);
		el.rows = people(1, 3);
		await settle();
		expect(checked()).toEqual([false, true, false]);
	});

	it('by row-key: selectedKeys and selectedIndices can both be written', async () => {
		await mount({ rows: people(1, 3), rowKey: 'id' });
		el.selectedKeys = [1, 3];
		await settle();
		expect(checked()).toEqual([true, false, true]);
		expect(el.selectedIndices).toEqual([0, 2]);
		el.selectedIndices = [1];
		await settle();
		expect(el.selectedKeys).toEqual([2]);
		el.selectedIndices = [];
		await settle();
		expect(checked()).toEqual([false, false, false]);
	});

	it('by row-key: rows without a key value are not confused with numeric keys', async () => {
		await mount({ rows: [{ name: 'draft' }, { id: 0, name: 'zero' }], rowKey: 'id' });
		await toggle(0);
		expect(checked()).toEqual([true, false]);
	});

	it('by row-key: an inline key function does not drop the selection', async () => {
		await mount({ rows: people(1, 3), rowKey: (row: any) => row.id });
		await toggle(0);
		el.rowKey = (row: any) => row.id;
		await settle();
		expect(checked()).toEqual([true, false, false]);
	});
});

describe('ml-data-grid selection across pages and filters', () => {
	let el: any;
	const selects: any[] = [];
	const boxes = (): HTMLInputElement[] => shadowQueryAll<HTMLInputElement>(el, 'input[type="checkbox"]');

	async function mount(properties: Record<string, unknown>): Promise<void> {
		selects.length = 0;
		el = createComponent('ml-data-grid', { properties: { selectable: true, columns, pageSize: 2, ...properties } });
		el.addEventListener('ml:select', (e: CustomEvent) => selects.push(e.detail));
		await settle();
	}
	afterEach(() => el.remove());

	it('by index: clears when page, filters or page size change in code', async () => {
		await mount({ rows: people(1, 6) });
		for (const change of [() => (el.currentPage = 2), () => (el.filters = { name: 'Person' }), () => (el.pageSize = 3)]) {
			boxes()[1].click();
			await settle();
			expect(el.selectedIndices).toEqual([0]);
			change();
			await settle();
			expect(el.selectedIndices).toEqual([]);
		}
	});

	it('by row-key: keeps selections on other pages and reports all of them', async () => {
		await mount({ rows: people(1, 6), rowKey: 'id' });
		boxes()[0].click();
		await settle();
		expect(selects.at(-1)).toMatchObject({ selectedKeys: [1, 2], allSelected: true });
		el.goToPage(2);
		await settle();
		expect(boxes().map((b) => b.checked)).toEqual([false, false, false]);
		boxes()[1].click();
		await settle();
		expect(selects.at(-1).selectedRows.map((r: any) => r.id)).toEqual([1, 2, 3]);
		expect(selects.at(-1).selectedIndices).toEqual([0, 1, 2]);
		el.goToPage(1);
		await settle();
		expect(boxes()[0].checked).toBe(true);
	});

	it('by row-key: server-side reports rows of pages no longer loaded', async () => {
		await mount({ rows: people(1, 2), rowKey: 'id', serverSide: true, totalRows: 6 });
		boxes()[1].click();
		await settle();
		el.rows = people(3, 4);
		await settle();
		boxes()[1].click();
		await settle();
		expect(selects.at(-1).selectedKeys).toEqual([1, 3]);
		expect(selects.at(-1).selectedRows.map((r: any) => r.name)).toEqual(['Person 1', 'Person 3']);
	});

	it('by row-key: does not report a record deleted from the data', async () => {
		await mount({ rows: people(1, 2), rowKey: 'id' });
		boxes()[0].click();
		await settle();
		el.rows = people(2, 4);
		await settle();
		boxes()[2].click();
		await settle();
		expect(selects.at(-1).selectedKeys).toEqual([2, 3]);
	});
});

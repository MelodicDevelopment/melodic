import { describe, it, expect, afterEach } from 'vitest';
import '../../../src/components/data-display/table/table.component';
import '../../../src/components/data-display/data-grid/data-grid.component';
import { TableCore } from '../../../src/components/data-display/table-core/table-core';
import { createComponent, shadowQuery, shadowQueryAll } from '../../helpers/component-test-utils';

const settle = (): Promise<void> => new Promise((r) => setTimeout(r, 5));
const columns = [{ key: 'id', label: 'ID', filterable: true }, { key: 'name', label: 'Name', filterable: true }];
const rows = Array.from({ length: 20 }, (_, i) => ({ id: i + 1, name: `Row ${i + 1}` }));

describe.each([['ml-table'], ['ml-data-grid']])('%s states', (tag) => {
	let el: any;
	const shown = (part: string): boolean => {
		const node = shadowQuery(el, `.${tag}__${part}`)!;
		return !node.classList.contains(`${tag}__state--hidden`);
	};
	afterEach(() => el.remove());

	it('shows nothing when empty unless opted in', async () => {
		el = createComponent(tag, { properties: { columns } });
		await settle();
		expect(shown('empty')).toBe(false);
		expect(shown('loading')).toBe(false);
	});

	it('shows empty-text only while there are no rows', async () => {
		el = createComponent(tag, { attributes: { 'empty-text': 'No members' }, properties: { columns } });
		await settle();
		expect(shown('empty')).toBe(true);
		expect(shadowQuery(el, `.${tag}__empty`)!.textContent).toContain('No members');
		el.rows = rows;
		await settle();
		expect(shown('empty')).toBe(false);
	});

	it('shows the empty slot, also after being attached again', async () => {
		el = document.createElement(tag);
		el.innerHTML = '<p slot="empty">Nothing</p>';
		document.body.appendChild(el);
		await settle();
		expect(shown('empty')).toBe(true);
		el.remove();
		await settle();
		document.body.appendChild(el);
		await settle();
		el.querySelector('p').remove();
		await settle();
		expect(shown('empty')).toBe(false);
	});

	it('loading marks the table busy, replaces the empty text and is a status', async () => {
		el = createComponent(tag, { attributes: { 'empty-text': 'None', loading: '' }, properties: { columns } });
		await settle();
		expect(shown('loading')).toBe(true);
		expect(shown('empty')).toBe(false);
		expect(shadowQuery(el, '[aria-busy="true"]')).not.toBeNull();
		expect(shadowQuery(el, `.${tag}__loading`)!.closest('[role="status"]')).not.toBeNull();
		el.rows = rows;
		await settle();
		expect(shadowQuery(el, `.${tag}__loading`)!.classList.contains(`${tag}__state--sr-only`)).toBe(true);
		el.loading = false;
		await settle();
		expect(shadowQuery(el, '[aria-busy="true"]')).toBeNull();
	});
});

describe('ml-table virtual', () => {
	it('reflects virtual to the attribute its height rule matches', async () => {
		const el: any = createComponent('ml-table', { properties: { columns, rows, virtual: true } });
		await settle();
		expect(el.hasAttribute('virtual')).toBe(true);
		el.virtual = false;
		await settle();
		expect(el.hasAttribute('virtual')).toBe(false);
		el.remove();
	});

	it('exposes the full row count and each row position', async () => {
		const el = createComponent('ml-table', { properties: { columns, rows, virtual: true } });
		await settle();
		expect(shadowQuery(el, 'table')!.getAttribute('aria-rowcount')).toBe('21');
		expect(shadowQuery(el, 'thead tr')!.getAttribute('aria-rowindex')).toBe('1');
		expect(shadowQueryAll(el, '.ml-table__row')[0]?.getAttribute('aria-rowindex')).toBe('2');
		el.remove();
	});
});

describe('sorting values with no order', () => {
	it('puts NaN and invalid dates last and sorts the rest', () => {
		const sort = (values: unknown[], direction: 'asc' | 'desc'): unknown[] => {
			const host: any = { elementRef: document.createElement('div'), rows: values.map((v) => ({ v })), sortKey: 'v', sortDirection: direction, selectedIndices: [], virtual: false };
			const core = new TableCore(host, { displayRows: () => host.rows } as never);
			return core.sortRows(host.rows).map((r: any) => r.v);
		};
		expect(sort([5, NaN, 1, 4, NaN, 2], 'asc')).toEqual([1, 2, 4, 5, NaN, NaN]);
		expect(sort([5, NaN, 1, 4, null, 2], 'desc').slice(0, 4)).toEqual([5, 4, 2, 1]);
		const bad = new Date('nope');
		const [d1, d2] = [new Date(1000), new Date(2000)];
		expect(sort([d2, bad, d1], 'asc')).toEqual([d1, d2, bad]);
	});
});

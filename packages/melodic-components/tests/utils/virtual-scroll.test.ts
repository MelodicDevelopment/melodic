import { describe, it, expect } from 'vitest';
import { VirtualScroller } from '../../src/utils/virtual-scroll/index';

describe('VirtualScroller window', () => {
	it('stays inside the list when the item count shrinks while scrolled', () => {
		let count = 1000;
		let range = { start: 0, end: 0 };
		const container = document.createElement('div');
		Object.defineProperty(container, 'clientHeight', { value: 400 });
		document.body.appendChild(container);

		const scroller = new VirtualScroller();
		scroller.attach(container, {
			itemCount: () => count,
			rowHeight: () => 40,
			onUpdate: (start, end) => {
				range = { start, end };
			}
		});
		container.scrollTop = 30000;
		scroller.invalidate();
		expect(range.start).toBeGreaterThan(700);

		count = 100;
		scroller.invalidate();
		expect(range.end).toBe(100);
		expect(range.end - range.start).toBeGreaterThanOrEqual(10);

		scroller.detach();
		container.remove();
	});
});

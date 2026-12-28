import { describe, it, expect, vi } from 'vitest';
import { html, MelodicComponent } from '../../src';
import { flush, mount, text } from '../../src/testing';

describe('render-loop guard and fake timers', () => {
	it('keeps counting per task after a test used fake timers', async () => {
		@MelodicComponent({ selector: 'guard-timers', template: (self: GuardTimers) => html`${self.value}` })
		class GuardTimers {
			public value = 0;
		}

		// The first render of the file arms the shared timer.
		vi.useFakeTimers();
		document.body.appendChild(document.createElement('guard-timers'));
		vi.useRealTimers();

		const error = vi.spyOn(console, 'error').mockImplementation(() => {});
		const el = await mount<GuardTimers>('guard-timers');
		for (let i = 1; i <= 40; i++) {
			el.component.value = i;
			await flush();
		}

		expect(text(el)).toBe('40');
		expect(error).not.toHaveBeenCalled();
		error.mockRestore();
	});
});

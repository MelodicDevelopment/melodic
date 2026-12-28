import { afterEach, describe, it, expect, vi } from 'vitest';
import { createFormControl, FormControl, html, isSignal, MelodicComponent, signal } from '../../src';
import { flush, mount, text, unmountAll } from '../../src/testing';
import { resetDevWarnings } from '../../src/devtools';

afterEach(async () => {
	vi.restoreAllMocks();
	resetDevWarnings();
	await unmountAll();
});

describe('observed attribute on a signal field', () => {
	it('writes the coerced value into the signal', async () => {
		@MelodicComponent({
			selector: 'attr-signal',
			attributes: ['count', 'open', 'label'],
			template: (self: AttrSignal) => html`${self.count()}|${self.open()}|${self.label()}`
		})
		class AttrSignal {
			public count = signal<number | null>(0);
			public open = signal(false);
			public label = signal('none');
		}

		const el = await mount<AttrSignal>('attr-signal', {}, { attributes: { count: '5', open: '', label: '12' } });
		expect(isSignal(el.component.count)).toBe(true);
		expect(el.component.count()).toBe(5);
		expect(el.component.open()).toBe(true);
		expect(el.component.label()).toBe('12');
		expect(text(el)).toBe('5|true|12');

		// The type is remembered once the attribute has been removed.
		el.removeAttribute('count');
		el.setAttribute('count', '7');
		el.removeAttribute('open');
		await flush();
		expect(text(el)).toBe('7|false|12');
	});

	it('honours a declared attribute type', async () => {
		@MelodicComponent({ selector: 'attr-signal-typed', attributes: { size: 'number' }, template: () => html`x` })
		class AttrSignalTyped {
			public size = signal<number | undefined>(undefined);
		}

		const el = await mount<AttrSignalTyped>('attr-signal-typed', {}, { attributes: { size: '3' } });
		expect(el.component.size()).toBe(3);
	});

	it('leaves a form control in place and warns', async () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
		@MelodicComponent({ selector: 'attr-control', attributes: ['field'], template: () => html`x` })
		class AttrControl {
			public field: FormControl<string> = createFormControl('a') as FormControl<string>;
		}

		const el = await mount<AttrControl>('attr-control', {}, { attributes: { field: 'b' } });
		expect(el.component.field).toBeInstanceOf(FormControl);
		expect(warn.mock.calls.flat().join(' ')).toContain('holds a form control');
	});
});

describe('fields named after a native property', () => {
	it('warns for signal and function fields', async () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
		@MelodicComponent({ selector: 'native-name-warning', template: () => html`x` })
		class NativeName {
			public title = signal('t');
			public hidden = (): boolean => false;
			public heading = signal('h');
		}
		void NativeName;

		await mount('native-name-warning');
		const messages = warn.mock.calls.map((call) => String(call[0]) + String(call[1] ?? ''));
		expect(messages.filter((message) => message.includes('native HTMLElement property'))).toHaveLength(2);
		expect(messages.some((message) => message.includes('"title"'))).toBe(true);
		expect(messages.some((message) => message.includes('"hidden"'))).toBe(true);
	});
});

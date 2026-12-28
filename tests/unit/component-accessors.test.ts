import { afterEach, describe, it, expect, vi } from 'vitest';
import { html, MelodicComponent } from '../../src';
import { flush, mount, text, unmountAll } from '../../src/testing';

afterEach(async () => {
	vi.restoreAllMocks();
	await unmountAll();
});

/**
 * In a browser a template clone is not upgraded until it is inserted, so a
 * parent's first `.prop=` bindings land on a plain element. happy-dom upgrades
 * earlier; writing from attachShadow (which runs before properties are
 * observed) reproduces the same state.
 */
function bindBeforeUpgrade(values: Record<string, unknown>): void {
	const original = HTMLElement.prototype.attachShadow;
	vi.spyOn(HTMLElement.prototype, 'attachShadow').mockImplementation(function (this: HTMLElement, init: ShadowRootInit) {
		Object.assign(this, values);
		return original.call(this, init);
	});
}

describe('getter/setter properties', () => {
	it('passes a value bound before the upgrade to the setter', async () => {
		@MelodicComponent({ selector: 'accessor-initial', template: (self: AccessorInitial) => html`${self.value}/${self.writes}/${self.plain}` })
		class AccessorInitial {
			private _value = 0;
			public writes = 0;
			public plain = 0;
			public get value(): number {
				return this._value;
			}
			public set value(next: number) {
				this._value = Math.max(0, next);
				this.writes++;
			}
		}

		bindBeforeUpgrade({ value: 7, plain: 3 });
		const el = await mount<AccessorInitial>('accessor-initial');

		expect(text(el)).toBe('7/1/3');
		expect((el as unknown as AccessorInitial).value).toBe(7);
	});

	it('does not call the setter when nothing was bound', async () => {
		const setter = vi.fn();
		@MelodicComponent({ selector: 'accessor-unbound', template: () => html`x` })
		class AccessorUnbound {
			public get value(): number {
				return 1;
			}
			public set value(next: number) {
				setter(next);
			}
		}
		void AccessorUnbound;

		await mount('accessor-unbound');
		expect(setter).not.toHaveBeenCalled();
	});

	it('renders when the same value is written after the backing field changed', async () => {
		const changes: unknown[][] = [];
		@MelodicComponent({ selector: 'accessor-stale', template: (self: AccessorStale) => html`${self.value}` })
		class AccessorStale {
			private _value = 0;
			public tick = 0;
			public get value(): number {
				return this._value;
			}
			public set value(next: number) {
				this._value = next;
			}
			public clear(): void {
				this._value = 0;
				this.tick++;
			}
			public onPropertyChange(name: string, previous: unknown, next: unknown): void {
				if (name === 'value') {
					changes.push([previous, next]);
				}
			}
		}

		const el = await mount<AccessorStale>('accessor-stale');
		const host = el as unknown as AccessorStale;
		host.value = 5;
		await flush();
		el.component.clear();
		await flush();
		expect(text(el)).toBe('0');

		host.value = 5;
		await flush();
		expect(text(el)).toBe('5');
		expect(changes).toEqual([
			[0, 5],
			[0, 5]
		]);
	});

	it('does not render again when a clamped value is rewritten', async () => {
		let renders = 0;
		@MelodicComponent({
			selector: 'accessor-clamped',
			template: (self: AccessorClamped) => {
				renders++;
				return html`${self.value}`;
			}
		})
		class AccessorClamped {
			private _value = 0;
			public get value(): number {
				return this._value;
			}
			public set value(next: number) {
				this._value = Math.max(0, next);
			}
		}

		const el = await mount<AccessorClamped>('accessor-clamped');
		const host = el as unknown as AccessorClamped;
		host.value = -5;
		await flush();
		const before = renders;
		host.value = -5;
		await flush();
		expect(renders).toBe(before);
	});
});

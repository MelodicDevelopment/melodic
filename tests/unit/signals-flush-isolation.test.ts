import { describe, it, expect } from 'vitest';
import { computed, effect, getActiveEffect, signal, type IEffectRef } from '../../src/signals';
import { getActiveComponent, html, MelodicComponent } from '../../src';
import { mount } from '../../src/testing';

describe('flush: a circular effect does not strand the others', () => {
	it('keeps an unrelated effect that reads a computed reactive', () => {
		const go = signal(false);
		const source = signal(0);
		const loop = signal(0);
		const derived = computed(() => source());
		const seen: number[] = [];

		effect(() => {
			if (go()) {
				loop.set(loop() + 1);
			}
		});
		effect(() => {
			// Queue the unrelated effect in the very pass that trips the guard.
			if (loop() === 100) {
				source.set(5);
			}
		});
		effect(() => {
			seen.push(derived());
		});

		expect(() => go.set(true)).toThrow(/Circular dependency detected in effect/);
		expect(seen).toEqual([0, 5]);

		source.set(6);
		expect(seen).toEqual([0, 5, 6]);
	});

	it('stops two effects that keep waking each other and reports once', () => {
		const on = signal(false);
		const a = signal(0);
		const b = signal(0);
		let runs = 0;

		effect(() => {
			runs++;
			if (on()) {
				b.set(a() + 1);
			}
		});
		effect(() => {
			runs++;
			if (on()) {
				a.set(b() + 1);
			}
		});

		expect(() => on.set(true)).toThrow(/Circular dependency detected in effect/);
		expect(runs).toBeLessThan(250);
	});
});

describe('flush: runs outside the writer\'s context', () => {
	it('does not subscribe the writing effect to what a subscriber reads', () => {
		const written = signal(0);
		const other = signal(0);
		let runs = 0;
		written.subscribe(() => {
			other();
		});

		effect(() => {
			runs++;
			written.set(1);
		});
		expect(runs).toBe(1);

		other.set(1);
		expect(runs).toBe(1);
	});

	it('restores the active effect afterwards, so later reads are still tracked', () => {
		const written = signal(0);
		const later = signal(0);
		let runs = 0;

		effect(() => {
			runs++;
			written.set(1);
			later();
		});
		later.set(1);

		expect(runs).toBe(2);
		expect(getActiveEffect()).toBeNull();
	});

	it('does not give the writing component ownership of what a subscriber creates', async () => {
		const trigger = signal(0);
		let derived: (() => number) | undefined;
		let ownerAfterWrite: unknown;
		trigger.subscribe(() => {
			derived ??= computed(() => trigger() * 2);
		});

		@MelodicComponent({ selector: 'flush-owner-test', template: () => html`x` })
		class FlushOwner {
			public onCreate(): void {
				trigger.set(1);
				ownerAfterWrite = getActiveComponent();
			}
		}
		void FlushOwner;

		const el = await mount('flush-owner-test');
		expect(ownerAfterWrite).toBe(el);
		await el.unmount();

		expect(derived!()).toBe(2);
	});
});

describe('effect: destroying itself while running', () => {
	it('runs the cleanup returned by that last run', () => {
		const value = signal(0);
		const cleaned: number[] = [];
		const ref: IEffectRef = effect(() => {
			const current = value();
			if (current === 1) {
				ref.destroy();
			}
			return () => cleaned.push(current);
		});

		value.set(1);

		expect(cleaned).toEqual([0, 1]);
		expect(ref.destroyed).toBe(true);
	});

	it('leaves no dependency behind', () => {
		const stop = signal(false);
		const late = signal(0);
		const ref: IEffectRef = effect(() => {
			if (stop()) {
				ref.destroy();
				late();
			}
		});

		stop.set(true);

		const dependents = Object.getOwnPropertySymbols(late)
			.map((key) => (late as unknown as Record<symbol, unknown>)[key])
			.find((value) => value instanceof Set) as Set<unknown>;
		expect(dependents.size).toBe(0);
	});
});

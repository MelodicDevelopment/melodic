import { afterEach, describe, it, expect, vi } from 'vitest';
import { html, MelodicComponent, signal, type ComponentErrorPhase } from '../../src';
import { flush, mount, text, unmountAll } from '../../src/testing';

afterEach(async () => {
	vi.restoreAllMocks();
	await unmountAll();
});

const attach = (selector: string): { element: HTMLElement; error: unknown } => {
	const element = document.createElement(selector);
	let error: unknown;
	try {
		document.body.appendChild(element);
	} catch (caught) {
		error = caught;
	}
	return { element, error };
};

describe('first render throws', () => {
	it('still runs onCreate and onConnect, and still reports the error', async () => {
		const calls: string[] = [];
		const user = signal<{ name: string } | null>(null);
		@MelodicComponent({ selector: 'first-render-throws', template: () => html`${user()!.name}` })
		class FirstRenderThrows {
			public onCreate(): void {
				calls.push('create');
				user.set({ name: 'Ada' });
			}
			public onConnect(): void {
				calls.push('connect');
			}
			public onDestroy(): void {
				calls.push('destroy');
			}
		}
		void FirstRenderThrows;

		const { element, error } = attach('first-render-throws');
		expect(error).toBeInstanceOf(TypeError);
		await flush();
		expect(text(element)).toBe('Ada');

		element.remove();
		await flush();
		expect(calls).toEqual(['create', 'connect', 'destroy']);
	});

	it('reports the render error, not the one a hook threw because of it', () => {
		const logged = vi.spyOn(console, 'error').mockImplementation(() => {});
		@MelodicComponent({
			selector: 'first-render-both-throw',
			template: () => {
				throw new Error('render');
			}
		})
		class BothThrow {
			public onCreate(): void {
				throw new Error('hook');
			}
		}
		void BothThrow;

		const { element, error } = attach('first-render-both-throw');
		expect((error as Error).message).toBe('render');
		expect(logged.mock.calls.flat().some((value) => value instanceof Error && value.message === 'hook')).toBe(true);
		element.remove();
	});
});

describe('onError', () => {
	it('returning true handles a render error and can drive a fallback', async () => {
		const phases: ComponentErrorPhase[] = [];
		const rendered = vi.fn();
		@MelodicComponent({
			selector: 'error-fallback',
			template: (self: ErrorFallback) =>
				self.failure
					? html`<p>Failed: ${self.failure}</p>`
					: html`${(() => {
							throw new Error('boom');
						})()}`
		})
		class ErrorFallback {
			public failure = '';
			public onRender = rendered;
			public onError(error: unknown, phase: ComponentErrorPhase): boolean {
				phases.push(phase);
				this.failure = (error as Error).message;
				return true;
			}
		}
		void ErrorFallback;

		const { element, error } = attach('error-fallback');
		expect(error).toBeUndefined();
		expect(rendered).not.toHaveBeenCalled();
		await flush();
		expect(text(element)).toBe('Failed: boom');
		expect(phases).toEqual(['render']);
		element.remove();
	});

	it('any other result observes the error and lets it through', () => {
		const seen: unknown[] = [];
		@MelodicComponent({ selector: 'error-observer', template: () => html`x` })
		class ErrorObserver {
			public onCreate(): void {
				throw new Error('create');
			}
			public onError(error: unknown, phase: ComponentErrorPhase): void {
				seen.push([(error as Error).message, phase]);
			}
		}
		void ErrorObserver;

		const { element, error } = attach('error-observer');
		expect((error as Error).message).toBe('create');
		expect(seen).toEqual([['create', 'onCreate']]);
		element.remove();
	});

	it('receives errors from every lifecycle hook', async () => {
		const phases: ComponentErrorPhase[] = [];
		const fail = (): void => {
			throw new Error('hook');
		};
		@MelodicComponent({ selector: 'error-all-hooks', attributes: ['size'], template: (self: ErrorAllHooks) => html`${self.value}` })
		class ErrorAllHooks {
			public value = 1;
			public size = '';
			public onInit(): void {
				fail();
			}
			public onCreate(): void {
				fail();
			}
			public onConnect(): void {
				fail();
			}
			public onRender(): void {
				fail();
			}
			public onDisconnect(): void {
				fail();
			}
			public onDestroy(): void {
				fail();
			}
			public onAttributeChange(): void {
				fail();
			}
			public onPropertyChange(): void {
				fail();
			}
			public onError(_error: unknown, phase: ComponentErrorPhase): boolean {
				phases.push(phase);
				return true;
			}
		}

		const el = await mount<ErrorAllHooks>('error-all-hooks');
		expect(phases).toEqual(['onInit', 'onRender', 'onCreate', 'onConnect']);

		phases.length = 0;
		el.component.value = 2;
		expect(phases).toEqual(['onPropertyChange']);
		await flush();
		// A handled onPropertyChange error does not cancel the write.
		expect(text(el)).toBe('2');

		phases.length = 0;
		el.setAttribute('size', 'lg');
		expect(phases).toEqual(['onPropertyChange', 'onAttributeChange']);

		await flush();
		phases.length = 0;
		await el.unmount();
		expect(phases).toEqual(['onDisconnect', 'onDestroy']);
	});

	it('does not subscribe the render to signals it reads', async () => {
		const other = signal(0);
		let renders = 0;
		@MelodicComponent({
			selector: 'error-untracked',
			template: () => {
				renders++;
				throw new Error('boom');
			}
		})
		class ErrorUntracked {
			public onError(): boolean {
				other();
				return true;
			}
		}
		void ErrorUntracked;

		await mount('error-untracked');
		const before = renders;
		other.set(1);
		await flush();
		expect(renders).toBe(before);
	});
});

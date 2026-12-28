import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RouterService } from '../../src/routing';

const wait = (ms: number = 5): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

describe('router: navigation AbortSignal', () => {
	let router: RouterService;

	beforeEach(() => {
		history.replaceState(null, '', '/');
		router = new RouterService();
	});

	afterEach(() => {
		router.destroy();
		vi.restoreAllMocks();
	});

	it('aborts a superseded resolver without logging a failure', async () => {
		const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
		let signal: AbortSignal | undefined;
		router.setRoutes([
			{
				path: 'slow',
				component: 'x-slow',
				resolve: {
					data: {
						resolve: (context) => {
							signal = context.signal;
							return new Promise((_, reject) => context.signal!.addEventListener('abort', () => reject(context.signal!.reason)));
						}
					}
				}
			},
			{ path: 'fast', component: 'x-fast' }
		]);

		const slow = router.navigate('/slow');
		await wait();
		expect(signal!.aborted).toBe(false);
		await router.navigate('/fast');

		expect(signal!.aborted).toBe(true);
		expect((signal!.reason as DOMException).name).toBe('AbortError');
		expect(await slow).toEqual({ success: false, error: 'Navigation superseded' });
		expect(error).not.toHaveBeenCalled();
	});

	it('aborts a superseded guard and asks no further guards', async () => {
		const second = vi.fn(() => true);
		let signal: AbortSignal | undefined;
		router.setRoutes([
			{
				path: 'slow',
				component: 'x-slow',
				canActivate: [
					{
						canActivate: async (context) => {
							signal = context.signal;
							await wait(20);
							return true;
						}
					},
					{ canActivate: second }
				]
			},
			{ path: 'fast', component: 'x-fast' }
		]);

		const slow = router.navigate('/slow');
		await wait();
		await router.navigate('/fast');
		await slow;

		expect(signal!.aborted).toBe(true);
		expect(second).not.toHaveBeenCalled();
	});

	it('does not abort a finished navigation or the guard that redirected', async () => {
		const signals: AbortSignal[] = [];
		const keep = (context: { signal?: AbortSignal }): void => void signals.push(context.signal!);
		router.setRoutes([
			{
				path: 'from',
				component: 'x-from',
				canActivate: [
					{
						canActivate: (context) => {
							keep(context);
							return '/to';
						}
					}
				]
			},
			{ path: 'to', component: 'x-to', resolve: { data: { resolve: keep } } },
			{ path: 'next', component: 'x-next' }
		]);

		await router.navigate('/from');
		await router.navigate('/next');

		expect(signals).toHaveLength(2);
		expect(signals.map((signal) => signal.aborted)).toEqual([false, false]);
	});
});

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RouterService } from '../../src/routing';
import type { IRoute } from '../../src/routing';

/**
 * happy-dom does not traverse history, so the session history is modelled here:
 * `history.go()` moves asynchronously and fires `popstate`, as browsers do.
 */
const nativeHistory = Object.getPrototypeOf(history) as History;
const wait = (ms: number = 5): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

describe('router: address bar and view stay together', () => {
	let entries: { state: unknown; url: string }[];
	let position: number;
	let deltas: number[];
	let router: RouterService;
	let originals: Pick<History, 'pushState' | 'replaceState' | 'go'>;

	const url = (): string => `${location.pathname}${location.search}${location.hash}`;
	const view = (): (string | undefined)[] => (router.committedRoute()?.matches ?? []).map((match) => match.route.component);
	const show = (entry: { state: unknown; url: string }): void => {
		nativeHistory.replaceState.call(history, entry.state, '', entry.url);
		window.dispatchEvent(new PopStateEvent('popstate', { state: entry.state }));
	};
	/** What the browser does for a click on `<a href="#hash">`. */
	const clickNativeHash = async (hash: string): Promise<void> => {
		entries.length = position + 1;
		entries.push({ state: null, url: `${location.pathname}${location.search}${hash}` });
		position++;
		show(entries[position]);
		await wait();
	};
	const start = async (routes: IRoute[]): Promise<void> => {
		router.setRoutes(routes);
		await router.initialNavigation();
	};

	beforeEach(() => {
		originals = { pushState: history.pushState, replaceState: history.replaceState, go: history.go };
		nativeHistory.replaceState.call(history, null, '', '/home');
		entries = [{ state: null, url: '/home' }];
		position = 0;
		deltas = [];
		history.pushState = (state: unknown, title: string, target?: string | URL | null): void => {
			nativeHistory.pushState.call(history, state, title, target);
			entries.length = position + 1;
			entries.push({ state, url: url() });
			position++;
		};
		history.replaceState = (state: unknown, title: string, target?: string | URL | null): void => {
			nativeHistory.replaceState.call(history, state, title, target);
			entries[position] = { state, url: url() };
		};
		history.go = (delta: number = 0): void => {
			deltas.push(delta);
			setTimeout(() => {
				if (delta !== 0 && entries[position + delta]) {
					position += delta;
					show(entries[position]);
				}
			}, 0);
		};
		router = new RouterService();
	});

	afterEach(() => {
		router.destroy();
		Object.assign(history, originals);
		vi.restoreAllMocks();
	});

	it('a guard redirect on back updates the URL even when its target is already showing', async () => {
		let signedIn = true;
		await start([
			{ path: 'home', component: 'x-home' },
			{ path: 'admin', component: 'x-admin', canActivate: [{ canActivate: () => signedIn || '/login' }] },
			{ path: 'login', component: 'x-login' }
		]);
		await router.navigate('/admin');
		signedIn = false;
		await router.navigate('/login');

		history.go(-1);
		await wait(20);

		expect(url()).toBe('/login');
		expect(view()).toEqual(['x-login']);
	});

	const slowHome: IRoute = { path: 'home', component: 'x-home', resolve: { data: { resolve: () => wait(40) } } };

	it('navigating to the showing page while a back is undecided restores its URL', async () => {
		await start([slowHome, { path: 'b', component: 'x-b' }]);
		await router.navigate('/b');
		history.go(-1);
		await wait(10);

		const result = await router.navigate('/b');
		await wait(60);

		expect(result.success).toBe(true);
		expect(url()).toBe('/b');
		expect(view()).toEqual(['x-b']);
	});

	it('a blocked navigation that superseded a back returns to the entry on screen', async () => {
		await start([slowHome, { path: 'b', component: 'x-b' }, { path: 'c', component: 'x-c', canActivate: [{ canActivate: () => false }] }]);
		await router.navigate('/b');
		history.go(-1);
		await wait(10);

		const result = await router.navigate('/c');
		await wait(60);

		expect(result.success).toBe(false);
		expect(url()).toBe('/b');
		expect(view()).toEqual(['x-b']);
		expect(position).toBe(1);
	});

	it('a second back that is blocked returns to the entry on screen, not to the undecided one', async () => {
		await start([
			{ path: 'home', component: 'x-home' },
			{ path: 'b', component: 'x-b', resolve: { data: { resolve: () => wait(40) } } },
			{ path: 'c', component: 'x-c' }
		]);
		await router.navigate('/b');
		await router.navigate('/c');
		router.getRoutes()[0].canActivate = [{ canActivate: () => false }];

		history.go(-1);
		await wait(10);
		history.go(-1);
		await wait(80);

		expect(url()).toBe('/c');
		expect(view()).toEqual(['x-c']);
	});

	it('forward to the page on screen cancels the undecided back', async () => {
		await start([slowHome, { path: 'b', component: 'x-b' }]);
		await router.navigate('/b');
		history.go(-1);
		await wait(10);
		history.go(1);
		await wait(80);

		expect(url()).toBe('/b');
		expect(view()).toEqual(['x-b']);
	});

	it('a blocked forward past a native #hash entry steps back instead of reloading', async () => {
		let dirty = false;
		await start([
			{ path: 'home', component: 'x-home', canDeactivate: [{ canDeactivate: () => !dirty }] },
			{ path: 'b', component: 'x-b' }
		]);
		await clickNativeHash('#section');
		await router.navigate('/b');
		history.go(-1);
		await wait(20);
		expect(url()).toBe('/home#section');

		dirty = true;
		deltas = [];
		history.go(1);
		await wait(20);

		expect(deltas).toEqual([1, -1]);
		expect(url()).toBe('/home#section');
		expect(view()).toEqual(['x-home']);

		// The correction was consumed: the next move is the user's again.
		dirty = false;
		history.go(1);
		await wait(20);
		expect(view()).toEqual(['x-b']);
	});

	it('retries a page whose resolver failed, replacing its entry', async () => {
		vi.spyOn(console, 'error').mockImplementation(() => undefined);
		let online = false;
		await start([
			{
				path: 'home',
				component: 'x-home',
				resolve: {
					data: {
						resolve: () => {
							if (!online) {
								throw new Error('offline');
							}
							return 'loaded';
						}
					}
				}
			}
		]);
		expect(view()).toEqual([]);

		online = true;
		const result = await router.navigate('/home');

		expect(result.success).toBe(true);
		expect(view()).toEqual(['x-home']);
		expect(router.getResolvedData()).toEqual({ data: 'loaded' });
		expect(entries).toHaveLength(1);
	});

	it('back from a #hash navigation restores the scroll position it left', async () => {
		await start([{ path: 'home', component: 'x-home' }]);
		const scrollY = vi.spyOn(window, 'scrollY', 'get').mockReturnValue(500);
		await router.navigate('/home#section');
		scrollY.mockReturnValue(900);
		const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);

		history.go(-1);
		await wait(60);

		expect(scrollTo).toHaveBeenLastCalledWith(0, 500);
	});

	it('tells guards which page is being left on back/forward', async () => {
		const seen: string[][] = [];
		await start([
			{ path: 'home', component: 'x-home' },
			{
				path: 'b',
				component: 'x-b',
				canDeactivate: [
					{
						canDeactivate: (context) => {
							seen.push([context.currentPath, context.targetPath]);
							return true;
						}
					}
				]
			}
		]);
		await router.navigate('/b');
		history.go(-1);
		await wait(20);

		expect(seen).toEqual([['/b', '/home']]);
	});
});

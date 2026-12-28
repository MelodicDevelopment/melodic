import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Injector } from '../../src/injection';
import { RouterLinkCore, RouterService } from '../../src/routing';
import { MelodicComponent } from '../../src/components';
import { html } from '../../src/template';

class UrlShell {}
MelodicComponent({ selector: 'url-shell', template: () => html`<router-outlet></router-outlet>` })(UrlShell);
class UrlChild {}
MelodicComponent({ selector: 'url-child', template: () => html`child` })(UrlChild);

const wait = (ms: number = 5): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

describe('router: URLs', () => {
	const router = Injector.get(RouterService);
	const url = (): string => `${location.pathname}${location.search}${location.hash}`;
	const view = (): (string | undefined)[] => (router.committedRoute()?.matches ?? []).map((match) => match.route.component);

	beforeEach(async () => {
		router.setRoutes([{ path: '**', component: 'x-any' }]);
		await router.navigate('/reset', { onSameUrlNavigation: 'reload' });
	});

	afterEach(() => vi.restoreAllMocks());

	it('resolves ?query and #hash targets against the current page', async () => {
		router.setRoutes([
			{ path: '', component: 'x-root' },
			{ path: 'docs', component: 'x-docs' }
		]);
		await router.navigate('/docs');

		await router.navigate('?page=2');
		expect([url(), ...view()]).toEqual(['/docs?page=2', 'x-docs']);
		expect(router.queryParams().get('page')).toBe('2');

		await router.navigate('#intro');
		expect([url(), ...view()]).toEqual(['/docs?page=2#intro', 'x-docs']);

		await router.navigate('');
		expect([url(), ...view()]).toEqual(['/', 'x-root']);
	});

	it.each(['/\\evil.com/x', '\\\\evil.com/x', '/\t/evil.com/x'])('refuses %j, which a browser reads as another origin', async (target) => {
		vi.spyOn(console, 'error').mockImplementation(() => undefined);
		const result = await router.navigate(target);
		expect(result.success).toBe(false);
		expect(url()).toBe('/reset');
	});

	it('resolves success: false, keeping the page, when the browser refuses the entry', async () => {
		vi.spyOn(console, 'error').mockImplementation(() => undefined);
		router.setRoutes([{ path: 'a/:id', component: 'x-a' }]);
		await router.navigate('/a/1');
		vi.spyOn(history, 'pushState').mockImplementation(() => {
			throw new Error('could not be cloned');
		});

		const result = await router.navigate('/a/2', { data: { fn: () => undefined } });

		expect(result).toEqual({ success: false, error: 'could not be cloned' });
		expect(router.getParam('id')).toBe('1');
	});

	it('a throwing events subscriber does not make navigate() reject', async () => {
		vi.spyOn(console, 'error').mockImplementation(() => undefined);
		const unsubscribe = router.events.subscribe(() => {
			throw new Error('progress bar');
		});
		try {
			expect((await router.navigate('/other')).success).toBe(true);
		} finally {
			unsubscribe();
		}
	});

	it('matches static segments however they are encoded', () => {
		router.setRoutes([
			{ path: 'café', component: 'x-cafe', children: [{ path: ':id', component: 'x-item' }] },
			{ path: 'my page', component: 'x-page' }
		]);
		for (const path of ['/café', '/caf%C3%A9', '/my page', '/my%20page', '/caf%C3%A9/a%2Fb']) {
			expect(router.matchPath(path).isExactMatch, path).toBe(true);
		}
		expect(router.matchPath('/caf%C3%A9/a%2Fb').params).toEqual({ id: 'a/b' });
	});

	it('treats a non-ASCII URL as the current one', async () => {
		router.setRoutes([{ path: 'café', component: 'x-cafe' }]);
		await router.navigate('/café');
		const push = vi.spyOn(history, 'pushState');
		await router.navigate('/café');
		expect(push).not.toHaveBeenCalled();
	});

	it('resolves a relative redirect under a pathless layout', async () => {
		router.setRoutes([
			{
				path: 'admin',
				component: 'x-admin',
				children: [{ path: '', component: 'x-layout', children: [{ path: 'old', redirectTo: 'new' }, { path: 'new', component: 'x-new' }] }]
			}
		]);
		await router.navigate('/admin/old');
		expect([url(), ...view()]).toEqual(['/admin/new', 'x-admin', 'x-layout', 'x-new']);
	});

	it('navigateByName keeps * and : in param values', async () => {
		router.setRoutes([{ path: 'file/:name/:rev', name: 'file', component: 'x-file' }]);
		await router.navigateByName('file', { name: 'a*b', rev: ':name' });
		expect(router.getParams()).toEqual({ name: 'a*b', rev: ':name' });
	});

	it('a router link puts the query before the hash', () => {
		const anchor = document.createElement('a');
		const link = new RouterLinkCore(anchor);
		link.setOptions({ href: '/docs?a=1#intro', queryParams: { q: '1' } });
		expect(anchor.getAttribute('href')).toBe('/docs?a=1&q=1#intro');
		link.destroy();
	});

	it('clears the nested outlet when the next route has no children', async () => {
		const outlet = document.createElement('router-outlet') as HTMLElement & { routes: unknown };
		outlet.routes = [
			{ path: 'reset', component: 'x-any' },
			{ path: 'a', component: 'url-shell', children: [{ path: 'c', component: 'url-child' }] },
			{ path: 'b', component: 'url-shell' }
		];
		document.body.appendChild(outlet);
		await wait();
		const child = (): Element | null | undefined =>
			outlet.shadowRoot?.querySelector('url-shell')?.shadowRoot?.querySelector('router-outlet')?.shadowRoot?.querySelector('url-child');

		await router.navigate('/a/c');
		await wait();
		expect(child()).toBeTruthy();

		await router.navigate('/b');
		await wait();
		expect(child()).toBeNull();

		await router.navigate('/a/c');
		await wait();
		expect(child()).toBeTruthy();
		outlet.remove();
	});
});

import { afterEach, describe, expect, it, vi } from 'vitest';
import { HttpClient } from '../../src/http';

type FetchInit = RequestInit & { headers: Record<string, string> };

function stubFetch(respond: (init: FetchInit, call: number) => Response | Promise<Response> = () => json('{}')): FetchInit[] {
	const calls: FetchInit[] = [];
	vi.stubGlobal('fetch', async (_url: string, init: FetchInit) => {
		calls.push(init);
		return respond(init, calls.length);
	});
	return calls;
}

const json = (body: string, status: number = 200): Response => new Response(body, { status, headers: { 'content-type': 'application/json' } });
const wait = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

describe('HttpClient request handling', () => {
	afterEach(() => vi.unstubAllGlobals());

	it.each(['/\\evil.com/x', ' https://evil.com/x', 'https:\\\\evil.com/x', '\t//evil.com/x', 'https://evil.com/x'])(
		'keeps default headers and credentials away from %j',
		async (url) => {
			const calls = stubFetch();
			await new HttpClient({ defaultHeaders: { Authorization: 'secret' }, credentials: 'include' }).get(url);
			expect(calls[0].headers).toEqual({});
			expect(calls[0].credentials).toBeUndefined();
		}
	);

	it.each(['/x', 'x', '?q=1', `${location.origin}/x`])('still sends defaults to %j', async (url) => {
		const calls = stubFetch();
		await new HttpClient({ defaultHeaders: { Authorization: 'secret' } }).get(url);
		expect(calls[0].headers.Authorization).toBe('secret');
	});

	it('overrides a header whatever its casing, on the request and in interceptors', async () => {
		const calls = stubFetch();
		const http = new HttpClient({ defaultHeaders: { Authorization: 'old' } });
		await http.get('/x', { headers: { authorization: 'new' } });
		expect(calls[0].headers).toEqual({ authorization: 'new' });

		http.interceptors.request({ intercept: async (config) => ({ ...config, headers: { ...config.headers, AUTHORIZATION: 'newest' } }) });
		await http.get('/x');
		expect(calls[1].headers).toEqual({ AUTHORIZATION: 'newest' });
	});

	it('removes Content-Type for FormData whatever its casing', async () => {
		const calls = stubFetch();
		await new HttpClient().post('/x', new FormData(), { headers: { 'Content-type': 'text/plain', Accept: 'a' } });
		expect(calls[0].headers).toEqual({ Accept: 'a' });
	});

	it('a shared retry does not inherit the timeout of the caller that came first', async () => {
		stubFetch(async (init, call) => {
			if (call === 1) {
				await wait(5);
				return json('{}', 401);
			}
			return new Promise((resolve, reject) => {
				init.signal?.addEventListener('abort', () => reject(init.signal!.reason));
				setTimeout(() => resolve(json('{"ok":true}')), 80);
			});
		});
		const http = new HttpClient();
		http.interceptors.response({
			intercept: async (response) => response,
			error: async (error, { retry, retryCount }) => {
				if (retryCount > 0) {
					throw error;
				}
				return retry();
			}
		});

		const impatient = http.get('/me', { timeout: 30 }).catch((error: Error) => error.name);
		const patient = http.get('/me');

		expect(await impatient).toBe('AbortError');
		expect((await patient).data).toEqual({ ok: true });
	});

	it('a retry keeps the legacy abortController', async () => {
		const calls = stubFetch((_init, call) => json('{}', call === 1 ? 500 : 200));
		const http = new HttpClient();
		http.interceptors.response({ intercept: async (response) => response, error: async (_error, { retry }) => retry() });
		const abortController = new AbortController();
		await http.post('/x', {}, { abortController });
		expect(calls.map((call) => call.signal)).toEqual([abortController.signal, abortController.signal]);
	});

	it('forwards cache, keepalive and redirect, and does not merge requests that differ in them', async () => {
		const calls = stubFetch();
		const http = new HttpClient();
		await Promise.all([http.get('/x'), http.get('/x', { cache: 'no-store' }), http.get('/x', { redirect: 'manual' })]);
		await http.post('/log', {}, { keepalive: true });
		expect(calls.map((call) => [call.cache, call.redirect, call.keepalive])).toEqual([
			[undefined, undefined, undefined],
			['no-store', undefined, undefined],
			[undefined, 'manual', undefined],
			[undefined, undefined, true]
		]);
	});
});

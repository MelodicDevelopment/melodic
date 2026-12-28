// @vitest-environment node
import { createServer } from 'node:http';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { gzipSync } from 'node:zlib';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { HttpClient } from '../../src/http/classes/http-client.class';
import type { IProgressEvent } from '../../src/http/interfaces/iprogress-event.interface';

/** Runs against a real server with the real `fetch`: a stub cannot show these. */
describe('HttpClient over a real connection', () => {
	let server: Server;
	let base: string;

	beforeAll(async () => {
		server = createServer((request, response) => {
			if (request.url === '/slow') {
				setTimeout(() => response.end('late'), 200);
				return;
			}
			if (request.url === '/gzip') {
				const body = gzipSync('a'.repeat(200_000));
				response.writeHead(200, { 'content-type': 'text/plain', 'content-encoding': 'gzip', 'content-length': body.length });
				response.end(body);
				return;
			}
			request.pipe(response);
		});
		await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
		base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
	});

	afterAll(() => void server.close());

	it.each([undefined, 'user left', new Error('user left')])('abort(%s) rejects a POST with AbortError', async (reason) => {
		const controller = new AbortController();
		const request = new HttpClient().post(`${base}/slow`, {}, { signal: controller.signal });
		setTimeout(() => controller.abort(reason), 10);
		await expect(request).rejects.toMatchObject({ name: 'AbortError', code: 'ABORTED' });
	});

	it('sends a ReadableStream body', async () => {
		const body = new ReadableStream({
			start(controller) {
				controller.enqueue(new TextEncoder().encode('streamed'));
				controller.close();
			}
		});
		expect((await new HttpClient().post<string>(`${base}/echo`, body)).data).toBe('streamed');
	});

	it('never reports more than 100% for a compressed response', async () => {
		const events: IProgressEvent[] = [];
		await new HttpClient().get(`${base}/gzip`, { onProgress: (event) => events.push(event) });
		expect(events.length).toBeGreaterThan(0);
		for (const event of events) {
			expect(event.percentage).toBeLessThanOrEqual(100);
			expect(event.loaded).toBeLessThanOrEqual(event.total);
		}
	});
});

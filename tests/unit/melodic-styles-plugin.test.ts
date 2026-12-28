// @vitest-environment node
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { melodicStylesPlugin } from '../../vite-plugin-melodic-styles';

interface PluginHooks {
	configResolved(config: unknown): void;
	transformIndexHtml: { handler(html: string): Promise<string> };
	closeBundle(): Promise<void>;
}

describe('melodicStylesPlugin', () => {
	let root: string;

	beforeEach(async () => {
		root = await mkdtemp(join(tmpdir(), 'melodic-styles-'));
		await mkdir(join(root, 'src/styles'), { recursive: true });
		await mkdir(join(root, 'dist'));
	});

	afterEach(async () => {
		vi.restoreAllMocks();
		await rm(root, { recursive: true, force: true });
	});

	async function build(css: string): Promise<{ css: string; files: string[] }> {
		await writeFile(join(root, 'src/styles/global.css'), css);
		const plugin = melodicStylesPlugin() as unknown as PluginHooks;
		plugin.configResolved({ root, build: { outDir: 'dist' }, publicDir: '', base: '/', command: 'build' });
		await writeFile(join(root, 'dist/index.html'), await plugin.transformIndexHtml.handler('<link rel="stylesheet" href="/src/styles/global.css" melodic-styles>'));
		await plugin.closeBundle();
		const href = /href="\/(assets\/global-[^"]+)"/.exec(await readFile(join(root, 'dist/index.html'), 'utf-8'))![1];
		return { css: await readFile(join(root, 'dist', href), 'utf-8'), files: await readdir(join(root, 'dist/assets')) };
	}

	it('inlines relative imports and ships the files relative URLs point at', async () => {
		await writeFile(join(root, 'src/styles/tokens.css'), ':root{--gap:4px}');
		await writeFile(join(root, 'src/bg.png'), Buffer.from([1, 2, 255]));
		const output = await build('@import "./tokens.css"; body { background: url(../bg.png) } i { background: url(/public.png) }');

		expect(output.css).toContain('--gap:4px');
		expect(output.css).not.toContain('@import');
		expect(output.css).toContain('url(/public.png)');
		const asset = /url\("?\.\/(bg-[^)"]+\.png)"?\)/.exec(output.css)?.[1];
		expect(output.files).toContain(asset);
		expect([...(await readFile(join(root, 'dist/assets', asset!)))]).toEqual([1, 2, 255]);
	});

	it('keeps the stylesheet when a reference cannot be resolved', async () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
		const output = await build('body { color: red; background: url(./missing.png) }');
		expect(output.css).toContain('color:red');
		expect(warn).toHaveBeenCalledOnce();
	});
});

/**
 * Compile-time checks for `ConfigDefinition` overrides; `tsc --noEmit` is the
 * runner. Nothing imports this file.
 */
import { defineConfig } from './define-config';

const shared = defineConfig({ base: { apiBaseURL: '/api', retries: 1, features: { analytics: true, logging: true } } });

// A nested object in an environment block may declare only some keys.
const nested = defineConfig({ base: { api: { url: 'x', timeout: 1 }, since: new Date(0) }, prod: { api: { url: 'y' } } });
export const timeout: number = nested.api.timeout;
export const since: Date = nested.since;

// An inherited key may be overridden in one environment only.
const child = defineConfig({
	extends: shared,
	base: { appName: 'Dashboard', features: { dashboard: true } },
	prod: { apiBaseURL: 'https://api.example.com', features: { analytics: false } }
});
export const appName: string = child.appName;
export const grandchild = defineConfig({ extends: child, base: {}, prod: { retries: 3 } });

// Explicit and pre-built overrides keep compiling.
type App = { name: string; api: { url: string; retries: number } };
const prebuilt: Partial<App> = { name: 'z' };
export const explicit = defineConfig<App>({ base: { name: 'a', api: { url: '', retries: 1 } }, prod: prebuilt });
export const nullable = defineConfig<{ x: string | null }>({ base: { x: null }, qa: { x: 'a' } });
export const untyped = defineConfig<Record<string, unknown>>({ base: { a: 1 }, dev: { b: 2 } });

// @ts-expect-error unknown key
defineConfig({ base: { name: 'a' }, prod: { nmae: 'b' } });
// @ts-expect-error unknown nested key
defineConfig({ base: { api: { url: 'a' } }, prod: { api: { ulr: 'b' } } });
// @ts-expect-error wrong type for an inherited key
defineConfig({ extends: shared, base: { page: 1 }, prod: { retries: 'b' } });
// @ts-expect-error unknown key next to inherited ones
defineConfig({ extends: shared, base: { page: 1 }, prod: { zzz: 'b' } });

import { describe, expect, it } from 'vitest';
import { defineConfig } from '../../src/config';

describe('defineConfig with class instances', () => {
	it('replaces a Date, Map, URL or class instance instead of merging its keys', () => {
		const until = new Date(5);
		const limits = new Map([['b', 2]]);
		const home = new URL('https://b.example');
		const config = defineConfig({
			extends: defineConfig({ base: { home: new URL('https://a.example') } }),
			base: { until: new Date(0), limits: new Map([['a', 1]]), home, nested: { keep: 1, change: 1 } },
			dev: { until, limits, nested: { change: 2 } }
		});

		expect(config.until).toBe(until);
		expect(config.limits).toBe(limits);
		expect(config.home).toBe(home);
		expect(config.nested).toEqual({ keep: 1, change: 2 });
	});
});

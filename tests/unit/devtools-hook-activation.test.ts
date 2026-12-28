import { afterEach, describe, expect, it } from 'vitest';
import { getHook, resetHook, setDevMode } from '../../src/devtools';
import { signal } from '../../src/signals';

describe('devtools hook activation', () => {
	afterEach(() => {
		setDevMode(null);
		resetHook();
	});

	it('is available when dev mode is turned on after signals already exist', () => {
		resetHook();
		setDevMode(false);
		signal(0);
		expect(getHook()).toBeNull();

		setDevMode(true);
		const hook = getHook();
		expect(hook).not.toBeNull();
		expect(getHook()).toBe(hook);
	});
});

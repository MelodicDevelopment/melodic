import { environment } from './environment';
import type { Environment } from './environment';

export interface ConfigDefinition<T extends Record<string, unknown>, TBase extends Record<string, unknown> = Record<string, unknown>> {
	extends?: TBase;
	base: T;
	dev?: Partial<T> | ConfigOverride<T, NoInference<TBase>>;
	qa?: Partial<T> | ConfigOverride<T, NoInference<TBase>>;
	prod?: Partial<T> | ConfigOverride<T, NoInference<TBase>>;
}

type PlainObject<T> = T extends (...args: never[]) => unknown
	? false
	: T extends readonly unknown[] | Date | RegExp | URL | Map<unknown, unknown> | Set<unknown>
		? false
		: T extends object
			? true
			: false;

/** `T` with every key of every nested object optional; arrays and class instances are replaced whole. */
type DeepPartial<T> = T extends unknown ? (PlainObject<T> extends true ? { [K in keyof T]?: DeepPartial<T[K]> } : T) : never;

/** The declared keys of a config: `defineConfig` results also carry a string index signature. */
type KnownKeys<T> = { [K in keyof T as string extends K ? never : number extends K ? never : K]: T[K] };

/** Stops the parent's type from being inferred from an override instead of from `extends`. */
type NoInference<T> = [T][T extends unknown ? 0 : never];

type OverrideValue<T, TBase, K> = K extends keyof T
	? K extends keyof TBase
		? DeepPartial<TBase[K]> | DeepPartial<T[K]> | DeepPartial<TBase[K] & T[K]>
		: DeepPartial<T[K]>
	: K extends keyof TBase
		? DeepPartial<TBase[K]>
		: never;

/**
 * What an environment block may override: any part of the config's own keys and,
 * with `extends`, of the inherited ones.
 */
export type ConfigOverride<T, TBase> = { [K in keyof T | keyof KnownKeys<TBase>]?: OverrideValue<T, KnownKeys<TBase>, K> };

/** Keys that would mutate the prototype chain when assigned via `result[key]`. */
const UNSAFE_MERGE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

/** Only plain objects merge key by key; a `Date`, `Map`, `URL` or class instance is one value. */
function isPlainObject(value: unknown): value is Record<string, unknown> {
	if (value === null || typeof value !== 'object') {
		return false;
	}

	const prototype: unknown = Object.getPrototypeOf(value);
	return prototype === null || prototype === Object.prototype;
}

function deepMerge<A extends Record<string, unknown>, B extends Record<string, unknown>>(target: A, source: B): A & B {
	const result = { ...target } as Record<string, unknown>;

	for (const key of Object.keys(source)) {
		// Prototype-pollution guard: JSON.parse-derived configs can carry an own
		// '__proto__' key; assigning it would poison Object.prototype.
		if (UNSAFE_MERGE_KEYS.has(key)) {
			continue;
		}

		const targetVal = result[key];
		const sourceVal = (source as Record<string, unknown>)[key];

		if (isPlainObject(sourceVal) && isPlainObject(targetVal)) {
			result[key] = deepMerge(targetVal, sourceVal);
		} else {
			result[key] = sourceVal;
		}
	}

	return result as A & B;
}

export function defineConfig<T extends Record<string, unknown>, TBase extends Record<string, unknown> = Record<string, unknown>>(
	definition: ConfigDefinition<T, TBase>
): TBase & T {
	const envOverrides = definition[environment as keyof Pick<ConfigDefinition<T, TBase>, Environment>];
	// Deep-merge env overrides (same strategy as `extends`): a nested object in
	// an env block overrides only the keys it declares instead of replacing the
	// whole nested object from base.
	const resolved = envOverrides ? deepMerge(definition.base, envOverrides as Record<string, unknown>) : { ...definition.base };

	if (definition.extends) {
		return deepMerge(definition.extends, resolved);
	}

	return resolved as TBase & T;
}

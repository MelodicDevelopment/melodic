import type { ActionEffect } from '../types/action-effect.type';
import type { Action } from '../types/action.type';

/**
 * Run one effect handler, turning a synchronous throw into a rejection so both
 * kinds of failure are reported the same way and sibling effects still run.
 */
export function runEffect(effect: ActionEffect, action: Action): Promise<Action | Action[] | void> {
	try {
		return Promise.resolve(effect.effect(action));
	} catch (error) {
		return Promise.reject(error);
	}
}

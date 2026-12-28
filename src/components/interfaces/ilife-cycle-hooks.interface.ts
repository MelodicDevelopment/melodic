import type { ComponentErrorPhase } from '../types/component-error-phase.type';

export interface OnInit {
	onInit: () => void;
}

export interface OnCreate {
	onCreate: () => void;
}

export interface OnConnect {
	onConnect: () => void;
}

export interface OnDisconnect {
	onDisconnect: () => void;
}

export interface OnRender {
	onRender: () => void;
}

export interface OnDestroy {
	onDestroy: () => void;
}

export interface OnAttributeChange {
	onAttributeChange: (attribute: string, oldVal: unknown, newVal: unknown) => void;
}

export interface OnPropertyChange {
	onPropertyChange: (property: string, oldVal: unknown, newVal: unknown) => void;
}

export interface OnError {
	/**
	 * Called when the template or a synchronous lifecycle hook throws. Return
	 * `true` to mark the error handled; anything else lets it propagate as if
	 * the hook were not there.
	 */
	onError(error: unknown, phase: ComponentErrorPhase): unknown;
}

export interface ILifeCycleHooks
	extends Partial<OnInit>,
		Partial<OnCreate>,
		Partial<OnConnect>,
		Partial<OnDisconnect>,
		Partial<OnRender>,
		Partial<OnDestroy>,
		Partial<OnAttributeChange>,
		Partial<OnPropertyChange>,
		Partial<OnError> {}

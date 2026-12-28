import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Injectable, Injector } from '../../src/injection';
import { effect, signal } from '../../src/signals';
import { ComponentStateBaseService, EffectsBase, SignalStoreService, createAction, createReducer, createState, onAction, props, provideRX } from '../../src/state';

interface ListState {
	list: number[];
}

const add = createAction('[List] Add', props<{ value: number }>());
const reducer = createReducer<ListState, 'list'>(onAction(add, (state, action) => [...state, action.payload.value]));
const ran: string[] = [];

@Injectable()
class ThrowingEffects extends EffectsBase {
	constructor() {
		super();
		this.addEffect([add], () => {
			throw new Error('sync failure');
		});
		this.addEffect([add], async () => void ran.push('sibling'));
	}
}

class LocalState extends ComponentStateBaseService<ListState> {
	constructor(debug: boolean = false) {
		super({ list: [] }, createReducer<ListState>(onAction(add, (state, action) => ({ list: [...state.list, action.payload.value] }))), debug);
		this.addEffect([add], () => {
			throw new Error('sync failure');
		});
		this.addEffect([add], async () => void ran.push('sibling'));
	}
}

describe('dispatch isolation', () => {
	let store: SignalStoreService<ListState>;

	beforeEach(() => {
		ran.length = 0;
		provideRX<ListState>(createState({ list: [] as number[] }), { list: reducer }, { list: ThrowingEffects })(Injector);
		store = Injector.get(SignalStoreService) as SignalStoreService<ListState>;
	});

	afterEach(() => vi.restoreAllMocks());

	it('dispatching from an effect() does not subscribe it to the reduced slice', () => {
		vi.spyOn(console, 'error').mockImplementation(() => undefined);
		const value = signal(1);
		const ref = effect(() => store.dispatch(add({ value: value() })));
		value.set(2);
		ref.destroy();
		expect(store.snapshotSlice('list')).toEqual([1, 2]);
	});

	it.each([
		['store', () => store.dispatch(add({ value: 1 }))],
		['component state', () => new LocalState().dispatch(add({ value: 1 }))]
	])('%s: an effect that throws synchronously is logged and its siblings run', async (_name, dispatch) => {
		const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
		expect(dispatch).not.toThrow();
		await Promise.resolve();
		await Promise.resolve();
		expect(ran).toEqual(['sibling']);
		expect(error).toHaveBeenCalledOnce();
	});
});

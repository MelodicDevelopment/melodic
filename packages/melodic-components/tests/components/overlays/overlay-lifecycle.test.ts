import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import '../../../src/components/overlays/dropdown/index';
import '../../../src/components/overlays/popover/index';
import { flush } from '../../helpers/component-test-utils';

/**
 * The Popover API as browsers implement it, which the synchronous stubs in the
 * other suites do not model: `:popover-open` changes at once, while the
 * `toggle` event is queued and coalesced.
 */
function installNativeLikePopover(el: HTMLElement): void {
	const popover = el as any;
	const nativeMatches = el.matches.bind(el);
	let open = false;
	let queued: { oldState: string } | null = null;

	const set = (next: boolean): void => {
		if (open === next) return;
		const oldState = open ? 'open' : 'closed';
		open = next;
		if (queued) return;
		queued = { oldState };
		setTimeout(() => {
			const event = Object.assign(new Event('toggle'), { oldState: queued!.oldState, newState: open ? 'open' : 'closed' });
			queued = null;
			el.dispatchEvent(event);
		}, 0);
	};

	popover.matches = (selector: string) => (selector === ':popover-open' ? open : nativeMatches(selector));
	popover.showPopover = () => set(true);
	popover.hidePopover = () => set(false);
	popover.togglePopover = () => set(!open);
}

const tick = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 5));

describe.each([
	['ml-dropdown', '.ml-dropdown__menu', '.ml-dropdown__trigger', '<ml-dropdown-item value="a">A</ml-dropdown-item>'],
	['ml-popover', '.ml-popover__content', '.ml-popover__trigger', '<p>Text</p>']
])('%s with asynchronous toggle events', (tag, panelSelector, triggerSelector, content) => {
	let host: HTMLElement & { component: { open(): void; close(): void; isOpen: boolean } };
	let events: string[];

	const panel = (): HTMLElement => host.shadowRoot!.querySelector(panelSelector) as HTMLElement;
	const isShowing = (): boolean => panel().matches(':popover-open');
	const press = (): void => {
		const wrapper = host.shadowRoot!.querySelector(triggerSelector)!;
		wrapper.dispatchEvent(new Event('pointerdown', { bubbles: true }));
		// Light dismiss runs on pointerup, before the click.
		(panel() as any).hidePopover();
		wrapper.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
	};

	beforeEach(async () => {
		vi.stubGlobal('ToggleEvent', class extends Event {});
		host = document.createElement(tag) as typeof host;
		host.innerHTML = `<button slot="trigger">Open</button>${content}`;
		document.body.appendChild(host);
		await flush();
		installNativeLikePopover(panel());
		events = [];
		host.addEventListener('ml:open', () => events.push('open'));
		host.addEventListener('ml:close', () => events.push('close'));
	});

	afterEach(() => {
		document.body.innerHTML = '';
		vi.unstubAllGlobals();
	});

	it('closes on the trigger click that light-dismissed it, and opens on the next', async () => {
		press();
		await tick();
		expect(isShowing()).toBe(true);

		press();
		await tick();
		expect(isShowing()).toBe(false);

		press();
		await tick();
		expect(isShowing()).toBe(true);
		expect(events).toEqual(['open', 'close', 'open']);
	});

	it('does not swallow a keyboard click after a press that was released elsewhere', async () => {
		host.component.open();
		await tick();
		const wrapper = host.shadowRoot!.querySelector(triggerSelector)!;
		wrapper.dispatchEvent(new Event('pointerdown', { bubbles: true }));
		host.component.close();
		await tick();

		wrapper.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 0 }));
		expect(isShowing()).toBe(true);
	});

	it('honours the last of back-to-back open() and close() calls', async () => {
		host.component.open();
		host.component.close();
		await tick();
		expect(isShowing()).toBe(false);
		expect(events).toEqual([]);

		host.component.open();
		await tick();
		host.component.close();
		host.component.open();
		await tick();
		expect(isShowing()).toBe(true);
		expect(host.component.isOpen).toBe(true);
		expect(events).toEqual(['open']);
	});

	it('reports closed when it leaves the DOM while open, and works after the move', async () => {
		host.component.open();
		await tick();
		const trigger = host.querySelector('button')!;
		expect(trigger.getAttribute('aria-expanded')).toBe('true');

		// The platform hides a popover that is removed, without an event.
		const section = document.createElement('section');
		document.body.appendChild(section);
		installNativeLikePopover(panel());
		section.appendChild(host);

		expect(host.component.isOpen).toBe(false);
		expect(trigger.getAttribute('aria-expanded')).toBe('false');

		host.component.open();
		await tick();
		expect(host.component.isOpen).toBe(true);
		expect(events).toEqual(['open', 'close', 'open']);
	});

	it('works when attached again after it was torn down', async () => {
		host.remove();
		await tick();
		document.body.appendChild(host);
		await flush();
		installNativeLikePopover(panel());

		host.component.open();
		await tick();
		expect(host.component.isOpen).toBe(true);
		expect(events).toEqual(['open']);
	});
});

describe('ml-popover manual', () => {
	afterEach(() => {
		document.body.innerHTML = '';
	});

	it('closes on Escape while focus is on the trigger (text-only content)', async () => {
		const host = document.createElement('ml-popover') as HTMLElement & { component: { isOpen: boolean } };
		host.setAttribute('manual', '');
		host.innerHTML = '<button slot="trigger">Open</button><p>Text</p>';
		document.body.appendChild(host);
		await flush();
		const panel = host.shadowRoot!.querySelector('.ml-popover__content') as any;
		panel.hidePopover = vi.fn();
		panel.dispatchEvent(Object.assign(new Event('toggle'), { newState: 'open' }));
		expect(host.component.isOpen).toBe(true);

		host.querySelector('button')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, composed: true, cancelable: true }));
		expect(panel.hidePopover).toHaveBeenCalledTimes(1);
	});
});

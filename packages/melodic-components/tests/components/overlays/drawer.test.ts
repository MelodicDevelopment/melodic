import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import '../../../src/components/overlays/drawer/index';
import { flush } from '../../helpers/component-test-utils';

interface StubAnimation {
	onfinish: (() => void) | null;
	cancel: () => void;
}

describe('ml-drawer lifecycle events', () => {
	let host: HTMLElement;
	let dialogEl: HTMLDialogElement;
	let panelEl: HTMLElement;
	let animations: StubAnimation[];
	let animateArgs: Array<{ keyframes: unknown; options: KeyframeAnimationOptions }>;

	beforeEach(async () => {
		host = document.createElement('ml-drawer');
		host.innerHTML = '<p>Content</p>';
		document.body.appendChild(host);
		await flush();
		await flush();

		dialogEl = host.shadowRoot?.querySelector('dialog') as HTMLDialogElement;
		panelEl = dialogEl.querySelector('.ml-drawer__panel') as HTMLElement;

		// happy-dom lacks the dialog modal + Web Animations APIs; stub them.
		(dialogEl as any).showModal = vi.fn(() => {
			(dialogEl as any).open = true;
		});
		(dialogEl as any).close = vi.fn(() => {
			(dialogEl as any).open = false;
			dialogEl.dispatchEvent(new Event('close'));
		});

		animations = [];
		animateArgs = [];
		(panelEl as any).getAnimations = () => [];
		(panelEl as any).animate = vi.fn((keyframes: unknown, options: KeyframeAnimationOptions) => {
			const anim: StubAnimation = { onfinish: null, cancel: vi.fn() };
			animations.push(anim);
			animateArgs.push({ keyframes, options });
			return anim;
		});
	});

	afterEach(() => {
		document.body.innerHTML = '';
	});

	function getDrawer(): { open: () => void; close: () => void } {
		// Methods live on the component instance, exposed via `.component`.
		return (host as unknown as { component: { open: () => void; close: () => void } }).component;
	}

	it('fires ml:open at start and ml:opened only after the animation finishes', () => {
		const openSpy = vi.fn();
		const openedSpy = vi.fn();
		host.addEventListener('ml:open', openSpy);
		host.addEventListener('ml:opened', openedSpy);

		getDrawer().open();

		expect(openSpy).toHaveBeenCalledTimes(1);
		expect(openedSpy).not.toHaveBeenCalled();

		animations[0].onfinish?.();

		expect(openedSpy).toHaveBeenCalledTimes(1);
	});

	it('fires ml:close at start and ml:closed after the animation finishes and the dialog closes', () => {
		const closeSpy = vi.fn();
		const closedSpy = vi.fn();
		host.addEventListener('ml:close', closeSpy);
		host.addEventListener('ml:closed', closedSpy);

		getDrawer().open();
		animations[0].onfinish?.();

		getDrawer().close();

		expect(closeSpy).toHaveBeenCalledTimes(1);
		expect(closedSpy).not.toHaveBeenCalled();
		expect((dialogEl as any).close).not.toHaveBeenCalled();

		animations[1].onfinish?.();

		expect((dialogEl as any).close).toHaveBeenCalledTimes(1);
		expect(closedSpy).toHaveBeenCalledTimes(1);
	});

	it('slides with a transform, not layout properties, and leaves no animation behind', () => {
		getDrawer().open();

		const frames = animateArgs[0].keyframes as Array<Record<string, string>>;
		expect(frames.map((frame) => Object.keys(frame))).toEqual([['transform'], ['transform']]);
		expect(frames[0].transform).toBe('translateX(100%)');
		expect(frames[1].transform).toBe('translateX(0)');

		animations[0].onfinish?.();
		expect(animations[0].cancel).toHaveBeenCalled();
	});

	it('slides in from the left for side="left"', async () => {
		host.setAttribute('side', 'left');
		await flush();
		getDrawer().open();
		const frames = animateArgs[0].keyframes as Array<Record<string, string>>;
		expect(frames[0].transform).toBe('translateX(-100%)');
	});

	it('open() during the close animation reopens instead of being swallowed', () => {
		const closedSpy = vi.fn();
		const openedSpy = vi.fn();
		host.addEventListener('ml:closed', closedSpy);
		host.addEventListener('ml:opened', openedSpy);

		getDrawer().open();
		animations[0].onfinish?.();
		expect(openedSpy).toHaveBeenCalledTimes(1);

		getDrawer().close(); // slide-out starts; dialog is still open
		getDrawer().open(); // changed their mind

		// A fresh slide-in was started without re-calling showModal().
		expect(animations).toHaveLength(3);
		expect((dialogEl as any).showModal).toHaveBeenCalledTimes(1);

		animations[2].onfinish?.();
		expect(openedSpy).toHaveBeenCalledTimes(2);
		expect((dialogEl as any).close).not.toHaveBeenCalled();
		expect(closedSpy).not.toHaveBeenCalled();
		expect((dialogEl as any).open).toBe(true);
	});

	it('skips the slide when the user prefers reduced motion', () => {
		const original = window.matchMedia;
		(window as any).matchMedia = (query: string) => ({ matches: query.includes('prefers-reduced-motion'), media: query, addEventListener() {}, removeEventListener() {} });
		try {
			getDrawer().open();
			expect(animateArgs[0].options.duration).toBe(0);
		} finally {
			(window as any).matchMedia = original;
		}
	});

	it('names the dialog from the label attribute, else from the slotted header', async () => {
		const header = document.createElement('div');
		header.slot = 'drawer-header';
		header.textContent = 'Settings';
		host.appendChild(header);
		await flush();
		await flush();
		(host as any).component.onRender();

		const named = dialogEl as HTMLDialogElement & { ariaLabelledByElements?: Element[] | null };
		const name = named.getAttribute('aria-label') ?? (named.ariaLabelledByElements ?? []).map((el) => el.textContent).join(' ');
		expect(name).toBe('Settings');

		host.setAttribute('label', 'Account settings');
		await flush();
		await flush();
		expect(dialogEl.getAttribute('aria-label')).toBe('Account settings');
	});

	it('animates with the token-derived timing (falls back to 300ms / spring easing)', () => {
		getDrawer().open();

		const { options } = animateArgs[0];
		expect(options.duration).toBe(300);
		expect(String(options.easing)).toContain('cubic-bezier');
	});
});

describe('ml-drawer dismissal and re-attachment', () => {
	let host: HTMLElement & { component: { open(): void; close(): void } };

	const dialog = (): any => host.shadowRoot!.querySelector('dialog');
	function stub(): void {
		const el = dialog();
		el.showModal = vi.fn(() => (el.open = true));
		el.close = vi.fn(() => (el.open = false));
		const panel = el.querySelector('.ml-drawer__panel');
		panel.getAnimations = () => [];
		panel.animate = () => {
			const animation = { onfinish: null as (() => void) | null, cancel: () => undefined };
			queueMicrotask(() => animation.onfinish?.());
			return animation;
		};
	}

	beforeEach(async () => {
		host = document.createElement('ml-drawer') as typeof host;
		host.innerHTML = '<input type="file" />';
		document.body.appendChild(host);
		await flush();
		stub();
		host.component.open();
		await flush();
	});

	afterEach(() => {
		document.body.innerHTML = '';
	});

	it('stays open when a press in the content is released on the backdrop', async () => {
		dialog().querySelector('.ml-drawer__body').dispatchEvent(new Event('pointerdown', { bubbles: true }));
		dialog().dispatchEvent(new Event('pointerup', { bubbles: true }));
		dialog().dispatchEvent(new MouseEvent('click', { bubbles: true }));
		await flush();
		expect(dialog().open).toBe(true);

		dialog().dispatchEvent(new Event('pointerdown', { bubbles: true }));
		dialog().dispatchEvent(new Event('pointerup', { bubbles: true }));
		dialog().dispatchEvent(new MouseEvent('click', { bubbles: true }));
		await flush();
		expect(dialog().open).toBe(false);
	});

	it('ignores the cancel event of a file input inside it', async () => {
		dialog().querySelector('.ml-drawer__body').dispatchEvent(new Event('cancel', { bubbles: true, cancelable: true }));
		await flush();
		expect(dialog().open).toBe(true);

		dialog().dispatchEvent(new Event('cancel', { cancelable: true }));
		await flush();
		expect(dialog().open).toBe(false);
	});

	it('closes when it leaves the DOM while open, and opens again after the move', async () => {
		const events: string[] = [];
		for (const type of ['ml:close', 'ml:closed']) host.addEventListener(type, () => events.push(type));
		const section = document.createElement('section');
		document.body.appendChild(section);

		section.appendChild(host);
		expect(dialog().open).toBe(false);
		expect(events).toEqual(['ml:close', 'ml:closed']);

		host.component.open();
		expect(dialog().open).toBe(true);
	});

	it('opens the dialog it renders after a teardown', async () => {
		host.remove();
		await flush();
		document.body.appendChild(host);
		await flush();
		stub();

		host.component.open();
		expect(dialog().showModal).toHaveBeenCalledTimes(1);
	});
});

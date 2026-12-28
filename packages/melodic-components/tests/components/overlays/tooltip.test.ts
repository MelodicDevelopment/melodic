import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import '../../../src/components/overlays/tooltip/index';
import '../../../src/components/forms/button/button.component';
import { flush } from '../../helpers/component-test-utils';

describe('ml-tooltip', () => {
	let host: HTMLElement;
	let trigger: HTMLButtonElement;
	let wrapper: HTMLElement;
	let content: HTMLElement;

	beforeEach(async () => {
		vi.useFakeTimers();
		host = document.createElement('ml-tooltip');
		host.setAttribute('content', 'Helpful text');
		host.innerHTML = '<button>Hover me</button>';
		document.body.appendChild(host);
		await vi.advanceTimersByTimeAsync(0);

		trigger = host.querySelector('button') as HTMLButtonElement;
		wrapper = host.shadowRoot?.querySelector('.ml-tooltip__trigger') as HTMLElement;
		content = host.shadowRoot?.querySelector('.ml-tooltip__content') as HTMLElement;
	});

	afterEach(() => {
		document.body.innerHTML = '';
		vi.useRealTimers();
	});

	async function showTooltip(): Promise<void> {
		wrapper.dispatchEvent(new Event('mouseenter'));
		await vi.advanceTimersByTimeAsync(250);
	}

	describe('aria wiring', () => {
		it('gives the tooltip content role="tooltip" and an id', () => {
			expect(content.getAttribute('role')).toBe('tooltip');
			expect(content.id).not.toBe('');
		});

		it('describes the slotted trigger with the tooltip content', () => {
			// An `aria-describedby` IDREF pointing INTO the tooltip's shadow root
			// resolves to nothing, so the tooltip looked correct in the DOM and
			// was never announced. Element references cross the boundary; where
			// they are unsupported (happy-dom) the text is carried instead.
			const reflected = trigger as HTMLElement & { ariaDescribedByElements?: Element[] | null };

			if ('ariaDescribedByElements' in reflected) {
				expect(reflected.ariaDescribedByElements).toContain(content);
			} else {
				expect(trigger.getAttribute('aria-description')).toBe(content.textContent?.trim());
			}
		});

		it('does not overwrite an existing aria-describedby on the trigger', async () => {
			document.body.innerHTML = '';
			const custom = document.createElement('ml-tooltip');
			custom.setAttribute('content', 'text');
			custom.innerHTML = '<button aria-describedby="mine">T</button>';
			document.body.appendChild(custom);
			await vi.advanceTimersByTimeAsync(0);

			const btn = custom.querySelector('button') as HTMLButtonElement;
			expect(btn.getAttribute('aria-describedby')).toBe('mine');
		});
	});

	describe('show/hide behavior', () => {
		it('shows after the delay on mouseenter', async () => {
			await showTooltip();
			expect(content.classList.contains('ml-tooltip__content--visible')).toBe(true);
			expect(content.getAttribute('aria-hidden')).toBe('false');
		});

		it('shows on focusin (keyboard focus on slotted light-DOM content)', async () => {
			wrapper.dispatchEvent(new Event('focusin'));
			await vi.advanceTimersByTimeAsync(250);

			expect(content.classList.contains('ml-tooltip__content--visible')).toBe(true);
		});

		it('hides on focusout', async () => {
			await showTooltip();

			wrapper.dispatchEvent(new Event('focusout'));
			await vi.advanceTimersByTimeAsync(150);

			expect(content.classList.contains('ml-tooltip__content--visible')).toBe(false);
		});

		it('dismisses immediately on Escape while visible (WCAG 1.4.13)', async () => {
			await showTooltip();
			expect(content.classList.contains('ml-tooltip__content--visible')).toBe(true);

			document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
			await vi.advanceTimersByTimeAsync(0);

			expect(content.classList.contains('ml-tooltip__content--visible')).toBe(false);
		});

		it('ignores Escape when not visible', async () => {
			expect(() => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))).not.toThrow();
			expect(content.classList.contains('ml-tooltip__content--visible')).toBe(false);
		});
	});

	describe('positioning', () => {
		it('starts autoUpdate while visible (repositions on window scroll) and stops on hide', async () => {
			await showTooltip();

			content.style.left = '';
			window.dispatchEvent(new Event('scroll'));
			// autoUpdate re-ran updatePosition, which re-sets left/top.
			expect(content.style.left).not.toBe('');

			wrapper.dispatchEvent(new Event('mouseleave'));
			await vi.advanceTimersByTimeAsync(150);

			content.style.left = '';
			window.dispatchEvent(new Event('scroll'));
			expect(content.style.left).toBe('');
		});
	});
});

describe('ml-tooltip description follows its content', () => {
	afterEach(() => {
		document.body.innerHTML = '';
	});

	it('carries the text on the trigger and updates it when content changes', async () => {
		const host = document.createElement('ml-tooltip');
		host.setAttribute('content', 'First');
		host.innerHTML = '<button>Hover me</button>';
		document.body.appendChild(host);
		await flush();
		await flush();

		const trigger = host.querySelector('button')!;
		expect(trigger.getAttribute('aria-description')).toBe('First');

		host.setAttribute('content', 'Second');
		await flush();
		await flush();
		expect(trigger.getAttribute('aria-description')).toBe('Second');
	});

	it('does not point an element reference into its own shadow root', async () => {
		const host = document.createElement('ml-tooltip');
		host.setAttribute('content', 'Tip');
		const trigger = document.createElement('button') as HTMLButtonElement & { ariaDescribedByElements?: Element[] | null };
		// Stand in for an engine with ARIA element reflection.
		trigger.ariaDescribedByElements = null;
		host.appendChild(trigger);
		document.body.appendChild(host);
		await flush();
		await flush();

		expect(trigger.ariaDescribedByElements).toBeNull();
		expect(trigger.getAttribute('aria-description')).toBe('Tip');
	});

	it('leaves a consumer-provided aria-describedby alone', async () => {
		const host = document.createElement('ml-tooltip');
		host.setAttribute('content', 'Tip');
		host.innerHTML = '<button aria-describedby="own">Hover me</button>';
		document.body.appendChild(host);
		await flush();
		await flush();

		const trigger = host.querySelector('button')!;
		expect(trigger.getAttribute('aria-describedby')).toBe('own');
		expect(trigger.hasAttribute('aria-description')).toBe(false);
	});
});

describe('ml-tooltip on composite triggers', () => {
	afterEach(() => {
		document.body.innerHTML = '';
	});

	async function mount(markup: string): Promise<HTMLElement> {
		const host = document.createElement('ml-tooltip');
		host.setAttribute('content', 'Tip');
		host.innerHTML = markup;
		document.body.appendChild(host);
		await flush();
		await flush();
		return host;
	}

	it('describes the button inside ml-button, not its host', async () => {
		const host = await mount('<ml-button>Save</ml-button>');
		const button = host.querySelector('ml-button')!;
		expect(button.shadowRoot!.querySelector('button')!.getAttribute('aria-description')).toBe('Tip');
		expect(button.hasAttribute('aria-description')).toBe(false);
	});

	it('leaves a description that something else put on the control', async () => {
		const host = await mount('<button aria-description="Name is required">x</button>');
		const button = host.querySelector('button')!;
		expect(button.getAttribute('aria-description')).toBe('Name is required');
		host.remove();
		expect(button.getAttribute('aria-description')).toBe('Name is required');
	});

	it('takes its description away when it leaves the DOM and restores it on return', async () => {
		const host = await mount('<button>x</button>');
		const button = host.querySelector('button')!;
		host.remove();
		expect(button.hasAttribute('aria-description')).toBe(false);
		await flush();
		document.body.appendChild(host);
		await flush();
		expect(button.getAttribute('aria-description')).toBe('Tip');
	});
});

describe('ml-tooltip timers', () => {
	let host: HTMLElement & { component: { isVisible: boolean } };
	const wrapper = (): HTMLElement => host.shadowRoot!.querySelector('.ml-tooltip__trigger') as HTMLElement;

	beforeEach(async () => {
		vi.useFakeTimers();
		host = document.createElement('ml-tooltip') as typeof host;
		host.innerHTML = '<button>x</button>';
		document.body.appendChild(host);
		await vi.advanceTimersByTimeAsync(0);
	});

	afterEach(() => {
		document.body.innerHTML = '';
		vi.useRealTimers();
	});

	it('does not show after hover and focus both ended before the delay', async () => {
		wrapper().dispatchEvent(new Event('mouseenter'));
		wrapper().dispatchEvent(new Event('focusin'));
		wrapper().dispatchEvent(new Event('mouseleave'));
		wrapper().dispatchEvent(new Event('focusout'));
		await vi.advanceTimersByTimeAsync(1000);
		expect(host.component.isVisible).toBe(false);
	});

	it('hides when removed while visible, on every removal', async () => {
		for (let cycle = 0; cycle < 2; cycle++) {
			wrapper().dispatchEvent(new Event('mouseenter'));
			await vi.advanceTimersByTimeAsync(250);
			expect(host.component.isVisible).toBe(true);
			host.remove();
			await vi.advanceTimersByTimeAsync(0);
			expect(host.component.isVisible).toBe(false);
			document.body.appendChild(host);
			await vi.advanceTimersByTimeAsync(0);
		}
	});
});

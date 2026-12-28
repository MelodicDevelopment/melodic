import type { UniqueID } from '../../../functions';
import type { IDialogConfig } from './dialog-config.interface';
import { devWarn } from '@melodicdev/core';
import { BackdropPress } from '../../../utils/overlay/index.js';

/** Registered-callback count at which the accumulation warning fires. */
const RUNAWAY_CALLBACK_COUNT = 20;

export class DialogRef<TResult = unknown, TData = unknown> {
	// Persistent: one registration fires on EVERY open/close cycle. An inline
	// <ml-dialog> keeps the same DialogRef across opens, so a caller that
	// registers a fresh closure before each open piles them up — hence the
	// returned unsubscribe function, and the dev warning below.
	private _afterOpenedCallbacks: (() => void)[] = [];
	private _afterClosedCallbacks: ((result: TResult | undefined) => void)[] = [];
	private _data: TData | undefined;
	private _disableClose = false;
	private _pendingResult: TResult | undefined;
	// Guards double-fire when both the programmatic close() fallback and the
	// dialog's native `close` event run for the same close cycle.
	private _closeNotified = false;
	// Tracks whether close() already dismissed descendant popovers this cycle,
	// so the native-close path doesn't dismiss them a second time.
	private _popoversDismissed = false;
	private readonly _backdropPress = new BackdropPress();
	private readonly _handleCancel = this.onCancel.bind(this);
	private readonly _handleBackdropClick = this.onBackdropClick.bind(this);
	private readonly _handleClose = this.onClose.bind(this);

	constructor(
		private readonly _dialogID: UniqueID,
		private readonly _dialogEl: HTMLDialogElement
	) {
		this._dialogEl.addEventListener('cancel', this._handleCancel);
		this._backdropPress.attach(this._dialogEl);
		this._dialogEl.addEventListener('click', this._handleBackdropClick);
		// Listen to the native close event so Escape-dismiss (cancel → close)
		// and any other native close path also fire afterClosed callbacks.
		this._dialogEl.addEventListener('close', this._handleClose);
	}

	public get dialogID(): UniqueID {
		return this._dialogID;
	}

	public get data(): TData | undefined {
		return this._data;
	}

	public get disableClose(): boolean {
		return this._disableClose;
	}

	public applyConfig(config: IDialogConfig<TData>): this {
		if (config.data !== undefined) {
			this._data = config.data;
		}

		if (config.disableClose !== undefined) {
			this._disableClose = config.disableClose;
			// Chrome lets a repeated Escape through with a `cancel` event that
			// cannot be prevented; `closedby="none"` turns close requests off.
			if (config.disableClose) {
				this._dialogEl.setAttribute('closedby', 'none');
			} else {
				this._dialogEl.removeAttribute('closedby');
			}
		}

		if (config.size && config.size !== 'auto') {
			this._dialogEl.classList.add(`ml-dialog--${config.size}`);
		}

		if (config.width) {
			this._dialogEl.style.maxWidth = config.width;
		}

		if (config.panelClass) {
			const classes = Array.isArray(config.panelClass) ? config.panelClass : [config.panelClass];
			this._dialogEl.classList.add(...classes);
		}

		return this;
	}

	public open(): void {
		this._closeNotified = false;
		this._popoversDismissed = false;
		this._pendingResult = undefined;
		this._dialogEl.showModal();
		this._afterOpenedCallbacks.forEach((callback) => callback());
		this._dialogEl.dispatchEvent(new CustomEvent('ml:open', { bubbles: true, composed: true }));
	}

	public close(result?: TResult): void {
		this._pendingResult = result;
		this._dismissDescendantPopovers(this._dialogEl);
		this._popoversDismissed = true;
		this._dialogEl.close();
		// The native `close` event may fire synchronously or on a queued task
		// depending on the environment; notifyClosed() is idempotent, so notify
		// here as well to guarantee synchronous afterClosed delivery.
		this.notifyClosed();
	}

	/**
	 * Run `callback` after this dialog opens — on every open, not just the next
	 * one. Multiple callbacks accumulate and run in registration order.
	 *
	 * Returns an unsubscribe function. Reach for it when the dialog is an
	 * inline `<ml-dialog>`, whose DialogRef is reused across opens: registering
	 * a new closure before each `open()` otherwise leaves every previous one
	 * attached, and they all run.
	 */
	public afterOpened(callback: () => void): () => void {
		this._afterOpenedCallbacks.push(callback);
		this.warnOnRunawayCallbacks('afterOpened', this._afterOpenedCallbacks.length);

		return () => {
			this._afterOpenedCallbacks = this._afterOpenedCallbacks.filter((entry) => entry !== callback);
		};
	}

	/**
	 * Run `callback` after this dialog closes — including native dismissals
	 * (Escape / backdrop) — on every close. See `afterOpened()`.
	 */
	public afterClosed(callback: (result: TResult | undefined) => void): () => void {
		this._afterClosedCallbacks.push(callback);
		this.warnOnRunawayCallbacks('afterClosed', this._afterClosedCallbacks.length);

		return () => {
			this._afterClosedCallbacks = this._afterClosedCallbacks.filter((entry) => entry !== callback);
		};
	}

	/**
	 * A handful of callbacks is normal; dozens means they are being registered
	 * inside the code that opens the dialog and never released — the failure
	 * this API's unsubscribe function exists to prevent.
	 */
	private warnOnRunawayCallbacks(method: string, count: number): void {
		if (count !== RUNAWAY_CALLBACK_COUNT) {
			return;
		}

		devWarn(
			`dialog-ref-callbacks:${method}`,
			`DialogRef.${method}() has ${count} registered callbacks on one dialog. ` +
				'They all run on every open/close. If you are registering inside the code that opens the dialog, ' +
				'call the unsubscribe function it returns (or register once, outside).'
		);
	}

	private onCancel(event: Event): void {
		if (this._disableClose && event.target === this._dialogEl) {
			event.preventDefault();
		}
	}

	private onBackdropClick(event: MouseEvent): void {
		if (this._backdropPress.isBackdropClick(event) && !this._disableClose) {
			this.close();
		}
	}

	private onClose(): void {
		// The native event is queued: after close() followed by open() it arrives
		// with the dialog showing again, and that close was already reported.
		if (this._dialogEl.open) return;

		this.notifyClosed();
	}

	private notifyClosed(): void {
		if (this._closeNotified) return;
		this._closeNotified = true;

		// Escape-dismiss skips close(), so make sure descendant popovers are
		// dismissed on this path too (hidePopover is safe post-close).
		if (!this._popoversDismissed) {
			this._dismissDescendantPopovers(this._dialogEl);
		}
		this._popoversDismissed = false;

		const result = this._pendingResult;
		this._pendingResult = undefined;
		this._afterClosedCallbacks.forEach((callback) => callback(result));
		this._dialogEl.dispatchEvent(new CustomEvent('ml:close', { bubbles: true, composed: true, detail: { result } }));
	}

	private _dismissDescendantPopovers(root: Element | ShadowRoot, seen = new Set<Element>()): void {
		root.querySelectorAll('*').forEach((el) => this._dismissPopover(el, seen));
	}

	private _dismissPopover(el: Element, seen: Set<Element>): void {
		if (seen.has(el)) return;
		seen.add(el);

		if (el.hasAttribute('popover')) {
			try {
				(el as HTMLElement).hidePopover();
			} catch {
				// Not currently in the top layer — safe to ignore
			}
		}
		if (el.shadowRoot) {
			this._dismissDescendantPopovers(el.shadowRoot, seen);
		}
		// The dialog's content is slotted: it is not a DOM descendant.
		if (el instanceof HTMLSlotElement) {
			for (const assigned of el.assignedElements()) {
				this._dismissPopover(assigned, seen);
				this._dismissDescendantPopovers(assigned, seen);
			}
		}
	}
}

/**
 * Tells a click on a `<dialog>`'s backdrop from the end of a drag.
 *
 * A press that starts in the content and is released on the backdrop (selecting
 * text in an input, for example) also ends in a `click` whose target is the
 * `<dialog>`, the common ancestor. Treating that as a backdrop click closed the
 * dialog and lost what the user had typed.
 */
export class BackdropPress {
	private _dialogEl: HTMLDialogElement | null = null;
	private _touchedContent = false;

	/** Follow presses on `dialogEl`. Replaces a previously attached element. */
	public attach(dialogEl: HTMLDialogElement): void {
		this.detach();
		this._dialogEl = dialogEl;
		dialogEl.addEventListener('pointerdown', this.handlePointerDown);
		dialogEl.addEventListener('pointerup', this.handlePointerUp);
	}

	public detach(): void {
		this._dialogEl?.removeEventListener('pointerdown', this.handlePointerDown);
		this._dialogEl?.removeEventListener('pointerup', this.handlePointerUp);
		this._dialogEl = null;
		this._touchedContent = false;
	}

	/** True when `event` is a click that both started and ended on the backdrop. */
	public isBackdropClick(event: Event): boolean {
		const touchedContent = this._touchedContent;
		this._touchedContent = false;
		return event.target === this._dialogEl && !touchedContent;
	}

	private readonly handlePointerDown = (event: Event): void => {
		this._touchedContent = event.target !== this._dialogEl;
	};

	private readonly handlePointerUp = (event: Event): void => {
		if (event.target !== this._dialogEl) {
			this._touchedContent = true;
		}
	};
}

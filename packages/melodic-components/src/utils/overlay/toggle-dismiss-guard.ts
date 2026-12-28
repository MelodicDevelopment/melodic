/**
 * Guard against the trigger click that just light-dismissed an open overlay
 * immediately reopening it (popover, dropdown).
 *
 * With the Popover API, clicking the trigger of an open light-dismiss overlay
 * hides it on `pointerup` and THEN runs the trigger's click handler, which
 * would toggle the overlay straight back open. The popover's `toggle` event is
 * no help: it arrives on a later task, after the click. Components therefore
 * record on the trigger's `pointerdown` whether the overlay was open
 * (`pressed()`) and ask `shouldSkipClick()` when the click arrives.
 *
 * `dismissed()` / `shouldSkipToggle()` remain for close paths that are known
 * synchronously; that guard self-clears on the next macrotask.
 */
export class ToggleDismissGuard {
	private _justDismissed = false;
	private _openAtPress = false;

	/** Record, on the trigger's `pointerdown`, whether the overlay is open. */
	public pressed(isOpen: boolean): void {
		this._openAtPress = isOpen;
	}

	/**
	 * True when `event` ends a press that began with the overlay open and has
	 * already closed it. Clicks without a pointer (keyboard, `el.click()`) have
	 * `detail` 0 and are never skipped. Consumes the recorded press.
	 */
	public shouldSkipClick(event: MouseEvent, isOpen: boolean): boolean {
		const skip = this._openAtPress && !isOpen && event.detail !== 0;
		this._openAtPress = false;
		return skip;
	}

	/** Record that the overlay just light-dismissed. */
	public dismissed(): void {
		this._justDismissed = true;
		setTimeout(() => {
			this._justDismissed = false;
		}, 0);
	}

	/**
	 * True when the current toggle should be swallowed (the trigger click that
	 * caused the dismissal). Consumes the guard.
	 */
	public shouldSkipToggle(): boolean {
		if (this._justDismissed) {
			this._justDismissed = false;
			return true;
		}
		return false;
	}
}

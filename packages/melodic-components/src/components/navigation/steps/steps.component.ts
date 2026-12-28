import { Injector, MelodicComponent, RouterService } from '@melodicdev/core';
import type { IElementRef, OnConnect, OnDisconnect, OnRender } from '@melodicdev/core';
import type { StepsVariant, StepsOrientation, StepsConnector, StepsColor, StepConfig, StepStatus } from './steps.types.js';
import { stepsTemplate } from './steps.template.js';
import { stepsStyles } from './steps.styles.js';
import { matchTabByRoute } from '../functions/match-by-route.function.js';
import { focusedEntryValue, hasModifier, isDisabledElement, resolveTabStop } from '../functions/tablist.function.js';

/**
 * ml-steps - Multi-step progress/wizard component
 *
 * @example Config array mode:
 * ```html
 * <ml-steps active="company" variant="circles" .steps=${stepConfigs}>
 *   <ml-step-panel value="details">Step 1 content</ml-step-panel>
 *   <ml-step-panel value="company">Step 2 content</ml-step-panel>
 * </ml-steps>
 * ```
 *
 * @example Slotted mode:
 * ```html
 * <ml-steps active="company" variant="numbered">
 *   <ml-step slot="step" value="details" label="Your details"></ml-step>
 *   <ml-step slot="step" value="company" label="Company"></ml-step>
 *   <ml-step-panel value="details">Content 1</ml-step-panel>
 *   <ml-step-panel value="company">Content 2</ml-step-panel>
 * </ml-steps>
 * ```
 *
 * @slot step - Step header elements (ml-step)
 * @slot default - Step panel content or router-outlet
 *
 * @fires ml:change - Emitted when active step changes
 */
@MelodicComponent({
	selector: 'ml-steps',
	template: stepsTemplate,
	styles: stepsStyles,
	attributes: ['active', 'variant', 'orientation', 'connector', 'color', 'compact', 'routed']
})
export class StepsComponent implements IElementRef, OnConnect, OnDisconnect, OnRender {
	public elementRef!: HTMLElement;

	/** Currently active step value */
	public active = '';

	/** Visual variant */
	public variant: StepsVariant = 'numbered';

	/** Layout orientation */
	public orientation: StepsOrientation = 'horizontal';

	/** Connector line style */
	public connector: StepsConnector = 'solid';

	/** Accent color */
	public color: StepsColor = 'primary';

	/** Compact dots mode */
	public compact = false;

	/** Enable router integration */
	public routed = false;

	/** Step configurations (alternative to slotted ml-step elements) */
	public steps: StepConfig[] = [];

	/** Internal tracking of slotted steps */
	private _slottedSteps: HTMLElement[] = [];

	/** Navigation event listener for routed mode */
	private readonly _handleNavigation = this.onNavigation.bind(this);

	/**
	 * Whether the NavigationEvent listener is currently attached.
	 *
	 * `routed` used to be read once, in onCreate, to decide whether to listen.
	 * Toggling it afterwards left the listener either missing (routed turned
	 * on) or leaked (turned off).
	 */
	private _routedListenerAttached = false;

	/** Path and entries the active step was last matched against. */
	private _routeKey: string | null = null;

	/** Attach or detach the routed-mode listener to match `routed`. */
	private syncRoutedListener(): void {
		if (this.routed === this._routedListenerAttached) {
			return;
		}

		if (this.routed) {
			window.addEventListener('NavigationEvent', this._handleNavigation);
			this._routedListenerAttached = true;
		} else {
			window.removeEventListener('NavigationEvent', this._handleNavigation);
			this._routedListenerAttached = false;
			this._routeKey = null;
		}
	}

	public onConnect(): void {
		// Listen for step click events from slotted ml-step elements
		this.elementRef.addEventListener('ml:step-click', this.handleSlottedStepClick as EventListener);

		this.syncRoutedListener();
		this.syncRouteIfChanged();
	}

	public onRender(): void {
		this.syncRoutedListener();
		this.syncRouteIfChanged();
		// Slotted <ml-step> elements are in the LIGHT dom, so this component's
		// own re-render never touches them. Without this, a programmatic
		// `active` / `variant` / `color` / `connector` / `orientation` /
		// `compact` change moved the panel but left every step header stale.
		this.updateSlottedStepStates();
		this.updatePanelVisibility();
	}

	public onDisconnect(): void {
		this.elementRef.removeEventListener('ml:step-click', this.handleSlottedStepClick as EventListener);

		if (this._routedListenerAttached) {
			window.removeEventListener('NavigationEvent', this._handleNavigation);
			this._routedListenerAttached = false;
		}
	}

	/** Handle step slot changes */
	public handleStepSlotChange = (event: Event): void => {
		const slot = event.target as HTMLSlotElement;
		this._slottedSteps = slot.assignedElements({ flatten: true }) as HTMLElement[];

		// The route decides first: steps slotted after the listener was attached
		// used to fall through to the first-step default below.
		this.syncRouteIfChanged();

		// Set initial value if not set
		if (!this.active && this._slottedSteps.length > 0) {
			const firstStep = this._slottedSteps.find((step) => !isDisabledElement(step));
			if (firstStep) {
				this.active = firstStep.getAttribute('value') || '';
			}
		}

		this.updateSlottedStepStates();
		this.updatePanelVisibility();
	};

	/** Handle step click (config mode) */
	public handleStepClick = (stepValue: string, href?: string): void => {
		const step = this.getStepByValue(stepValue);
		if (step?.disabled) return;

		if (this.routed && href) {
			// Route through the router pipeline (guards → resolvers → commit)
			// instead of a raw pushState + synthetic popstate, and only activate
			// the step when the navigation actually commits — a guard-blocked
			// navigation must not advance the wizard.
			void Injector.get<RouterService>(RouterService)
				.navigate(href)
				.then((result) => {
					if (result.success) {
						this.activateStep(stepValue);
					}
				});
			return;
		}

		this.activateStep(stepValue);
	};

	/** Apply the active step state and notify consumers. */
	private activateStep(stepValue: string): void {
		this.active = stepValue;
		this.updateSlottedStepStates();
		this.updatePanelVisibility();

		this.elementRef.dispatchEvent(
			new CustomEvent('ml:change', {
				bubbles: true,
				composed: true,
				detail: { value: stepValue }
			})
		);
	}

	/** Handle slotted step click event */
	private handleSlottedStepClick = (event: CustomEvent): void => {
		// ml:step-click is internal step→steps coordination; consumers get
		// ml:change. Stop it here so it never escapes the ml-steps host.
		event.stopPropagation();
		const { value, href } = event.detail;
		this.handleStepClick(value, href);
	};

	/** Value of the step in the tab order (see resolveTabStop) */
	public get tabStop(): string | null {
		return resolveTabStop(this.getAllSteps(), this.active);
	}

	/** Handle keyboard navigation */
	public handleKeyDown = (event: KeyboardEvent): void => {
		if (hasModifier(event)) return;

		const allSteps = this.getAllSteps();
		const enabledSteps = allSteps.filter((s) => !s.disabled);
		// Move from the focused step: it is not the active one when nothing is
		// active yet, or when a guard refused the last navigation.
		const from = focusedEntryValue(event) ?? this.active;
		const currentIndex = enabledSteps.findIndex((s) => s.value === from);

		let newIndex = currentIndex;
		const isVertical = this.orientation === 'vertical';

		switch (event.key) {
			case 'ArrowLeft':
				if (isVertical) return;
				event.preventDefault();
				newIndex = currentIndex > 0 ? currentIndex - 1 : enabledSteps.length - 1;
				break;
			case 'ArrowRight':
				if (isVertical) return;
				event.preventDefault();
				newIndex = currentIndex < enabledSteps.length - 1 ? currentIndex + 1 : 0;
				break;
			case 'ArrowUp':
				if (!isVertical) return;
				event.preventDefault();
				newIndex = currentIndex > 0 ? currentIndex - 1 : enabledSteps.length - 1;
				break;
			case 'ArrowDown':
				if (!isVertical) return;
				event.preventDefault();
				newIndex = currentIndex < enabledSteps.length - 1 ? currentIndex + 1 : 0;
				break;
			case 'Home':
				event.preventDefault();
				newIndex = 0;
				break;
			case 'End':
				event.preventDefault();
				newIndex = enabledSteps.length - 1;
				break;
			default:
				return;
		}

		if (newIndex !== currentIndex && enabledSteps[newIndex]) {
			const step = enabledSteps[newIndex];
			this.handleStepClick(step.value, step.href);
			this.focusStep(step.value);
		}
	};

	/** Get status for a step based on its position relative to active */
	public getStepStatus(stepValue: string): StepStatus {
		const allSteps = this.getAllSteps();
		const activeIndex = allSteps.findIndex((s) => s.value === this.active);
		const stepIndex = allSteps.findIndex((s) => s.value === stepValue);

		if (stepIndex < activeIndex) return 'completed';
		if (stepIndex === activeIndex) return 'current';
		return 'upcoming';
	}

	/** Get current step index (1-based, for compact label) */
	public getCurrentStepNumber(): number {
		const allSteps = this.getAllSteps();
		const index = allSteps.findIndex((s) => s.value === this.active);
		return index + 1;
	}

	/** Get total step count */
	public getTotalSteps(): number {
		return this.getAllSteps().length;
	}

	/** Get all steps (from config or slotted) */
	public getAllSteps(): StepConfig[] {
		if (this.steps.length > 0) {
			return this.steps;
		}

		return this._slottedSteps.map((el) => ({
			value: el.getAttribute('value') || '',
			label: el.getAttribute('label') || el.textContent || '',
			description: el.getAttribute('description') || undefined,
			icon: el.getAttribute('icon') || undefined,
			disabled: isDisabledElement(el),
			href: el.getAttribute('href') || undefined
		}));
	}

	/** Get step by value */
	private getStepByValue(value: string): StepConfig | undefined {
		return this.getAllSteps().find((s) => s.value === value);
	}

	/** Update attributes on slotted steps */
	private updateSlottedStepStates(): void {
		const allSteps = this.getAllSteps();
		// Status is a function of position relative to the active step, so
		// resolve the active index ONCE instead of scanning the list twice per
		// step (which made the sync O(n²)).
		const activeIndex = allSteps.findIndex((step) => step.value === this.active);

		const tabStop = resolveTabStop(allSteps, this.active);

		this._slottedSteps.forEach((step, index) => {
			const status: StepStatus = index < activeIndex ? 'completed' : index === activeIndex ? 'current' : 'upcoming';
			step.setAttribute('status', status);
			step.setAttribute('variant', this.variant);
			step.setAttribute('connector', this.connector);
			step.setAttribute('color', this.color);
			step.setAttribute('orientation', this.orientation);
			step.setAttribute('step-number', String(index + 1));
			step.toggleAttribute('first', index === 0);
			step.toggleAttribute('last', index === allSteps.length - 1);
			step.toggleAttribute('compact', this.compact);
			step.toggleAttribute('tab-stop', (step.getAttribute('value') || '') === tabStop);
		});
	}

	/** Update panel visibility */
	private updatePanelVisibility(): void {
		if (this.routed) return;

		const steps = this.getAllSteps();
		// Only this set's own panels, not those of a nested <ml-steps> (see tabs.component).
		const panels = Array.from(this.elementRef.querySelectorAll('ml-step-panel')).filter((panel) => panel.closest('ml-steps') === this.elementRef);
		panels.forEach((panel) => {
			const value = panel.getAttribute('value');
			const isActive = value === this.active;
		// `hidden`, not an inline `display` — an inline style beats every
			// stylesheet rule, so a consumer could not style a panel (an entry
			// animation, a different display mode) at all.
			(panel as HTMLElement).hidden = !isActive;

			// Name the panel after its step. ARIA id references cannot cross
			// shadow-root boundaries, so the association is made by accessible
			// name instead of aria-labelledby/aria-controls (see tabs.component).
			const label = steps.find((s) => s.value === value)?.label;
			if (label) {
				(panel as HTMLElement & { panelLabel?: string }).panelLabel = label;
			}
		});
	}

	/** Focus a specific step (config-mode shadow element or slotted ml-step) */
	private focusStep(value: string): void {
		const stepList = this.elementRef.shadowRoot?.querySelector('.ml-steps__list');
		const button = stepList?.querySelector(`[data-value="${value}"]`) as HTMLElement | null;
		if (button) {
			button.focus();
			return;
		}

		// Slotted mode: the focusable element lives inside the ml-step's shadow root.
		const host = this._slottedSteps.find((step) => step.getAttribute('value') === value);
		const slottedStep = host?.shadowRoot?.querySelector('.ml-step') as HTMLElement | null;
		slottedStep?.focus();
	}

	/**
	 * Match the route again when the path or the steps changed: steps assigned
	 * or slotted after connect were never matched. Compared by content, so a
	 * parent passing an equal array on each render does not undo a selection.
	 */
	private syncRouteIfChanged(): void {
		if (this.routed && this.routeKey() !== this._routeKey) {
			this.syncWithRoute();
		}
	}

	private routeKey(): string {
		return JSON.stringify([window.location.pathname, ...this.getAllSteps().map((step) => [step.value, step.href])]);
	}

	/** Sync active step with current route */
	private syncWithRoute(): void {
		this._routeKey = this.routeKey();
		const matchingStep = matchTabByRoute(this.getAllSteps(), window.location.pathname);
		if (matchingStep) {
			this.active = matchingStep.value;
			this.updateSlottedStepStates();
		}
	}

	/** Handle navigation events (routed mode) */
	private onNavigation(): void {
		this.syncWithRoute();
	}
}

import { html, classMap, repeat, when } from '@melodicdev/core';
import type { StepsComponent } from './steps.component.js';
import type { StepConfig } from './steps.types.js';

export function stepsTemplate(c: StepsComponent) {
	const hasSteps = c.steps.length > 0;
	const isCompact = c.compact;
	const tabStop = c.tabStop;

	return html`
		<div
			part="base"
			class=${classMap({
				'ml-steps': true,
				[`ml-steps--${c.variant}`]: true,
				[`ml-steps--${c.orientation}`]: true,
				'ml-steps--compact': isCompact
			})}
		>
			<div
				part="list"
				class="ml-steps__list"
				role="tablist"
				aria-orientation=${c.orientation}
				@keydown=${c.handleKeyDown}
			>
				${hasSteps
					? repeat(
							c.steps,
							// Key by value ALONE — encoding the active state in the key
							// destroys/recreates the focused step on selection change,
							// dropping keyboard focus to <body> (see tabs.template).
							(step) => step.value,
							(step, index) => renderConfigStep(c, step, index, step.value === tabStop)
						)
					: html`<slot name="step" @slotchange=${c.handleStepSlotChange}></slot>`}
			</div>

			${when(isCompact, () => html`
				<div part="compact-label" class="ml-steps__compact-label">
					Step ${c.getCurrentStepNumber()} of ${c.getTotalSteps()}
				</div>
			`)}

			<div part="panels" class="ml-steps__panels">
				<slot></slot>
			</div>
		</div>
	`;
}

function renderConfigStep(c: StepsComponent, step: StepConfig, index: number, isTabStop: boolean) {
	const allSteps = c.steps;
	const isFirst = index === 0;
	const isLast = index === allSteps.length - 1;
	const status = c.getStepStatus(step.value);
	const isBar = c.variant === 'bar';
	const isCompact = c.compact;

	return html`
		<div
			part="step"
			class=${classMap({
				'ml-step': true,
				[`ml-step--${status}`]: true,
				[`ml-step--${c.variant}`]: true,
				[`ml-step--${c.orientation}`]: true,
				[`ml-step--${c.color}`]: true,
				'ml-step--first': isFirst,
				'ml-step--last': isLast,
				'ml-step--disabled': !!step.disabled,
				'ml-step--compact': isCompact
			})}
			role="tab"
			data-value=${step.value}
			aria-label=${isCompact && !isBar ? step.label : undefined}
			aria-selected=${status === 'current'}
			aria-disabled=${step.disabled || false}
			tabindex=${isTabStop ? '0' : '-1'}
			@click=${() => c.handleStepClick(step.value, step.href)}
			@keydown=${(e: KeyboardEvent) => {
				// A role="tab" div must activate on Enter/Space; arrows are
				// handled by the tablist above. Without this the step was
				// focusable and un-activatable by keyboard.
				if (e.key !== 'Enter' && e.key !== ' ') return;
				e.preventDefault();
				c.handleStepClick(step.value, step.href);
			}}
		>
			${when(isBar, () => renderBarStep(c, step))}
			${when(!isBar && !isCompact, () => renderStandardStep(c, step, index, isFirst, isLast, status))}
			${when(!isBar && isCompact, () => renderCompactDot(c, status))}
		</div>
	`;
}

function renderBarStep(_c: StepsComponent, step: StepConfig) {
	return html`
		<div part="bar" class="ml-step__bar"></div>
		<div part="content" class="ml-step__content">
			<span part="label" class="ml-step__label">${step.label}</span>
			${when(!!step.description, () => html`<span part="description" class="ml-step__description">${step.description}</span>`)}
		</div>
	`;
}

function renderStandardStep(c: StepsComponent, step: StepConfig, index: number, isFirst: boolean, isLast: boolean, status: string) {
	return html`
		<div part="track" class="ml-step__track">
			<div part="connector-before" class="ml-step__connector-before ${isFirst ? 'ml-step__connector--hidden' : `ml-step__connector--${c.connector}`}"></div>
			<div part="indicator" class="ml-step__indicator">
				${renderConfigIndicator(c, step, index, status)}
			</div>
			<div part="connector-after" class="ml-step__connector-after ${isLast ? 'ml-step__connector--hidden' : `ml-step__connector--${c.connector}`}"></div>
		</div>
		<div part="content" class="ml-step__content">
			<span part="label" class="ml-step__label">${step.label}</span>
			${when(!!step.description, () => html`<span part="description" class="ml-step__description">${step.description}</span>`)}
		</div>
	`;
}

function renderCompactDot(_c: StepsComponent, _status: string) {
	return html`<div part="dot" class="ml-step__dot"></div>`;
}

function renderConfigIndicator(c: StepsComponent, step: StepConfig, index: number, status: string) {
	switch (c.variant) {
		case 'numbered':
			return html`
				<div part="indicator-inner" class="ml-step__indicator-inner ml-step__indicator-inner--numbered">
					${when(status === 'completed', () => html`<ml-icon icon="check" size="sm"></ml-icon>`)}
					${when(status !== 'completed', () => html`<span>${index + 1}</span>`)}
				</div>
			`;
		case 'circles':
			return html`
				<div part="indicator-inner" class="ml-step__indicator-inner ml-step__indicator-inner--circles">
					${when(status === 'completed', () => html`<ml-icon icon="check" size="sm"></ml-icon>`)}
					${when(status !== 'completed', () => html`<div part="indicator-dot" class="ml-step__indicator-dot"></div>`)}
				</div>
			`;
		case 'icons':
			return html`
				<div part="indicator-inner" class="ml-step__indicator-inner ml-step__indicator-inner--icons">
					<ml-icon icon=${step.icon || 'circle'} size="sm"></ml-icon>
				</div>
			`;
		default:
			return html``;
	}
}

import { TemplateResult } from '../classes/template-result.class';
import { CssResult } from '../classes/css-result.class';
import { SvgResult } from '../classes/svg-result.class';

export function html(strings: TemplateStringsArray, ...values: unknown[]): TemplateResult {
	return new TemplateResult(strings, values);
}

/**
 * Tag for component styles. Returns a `TemplateResult` (so it is accepted
 * everywhere it always was) whose text the style pipeline reads directly
 * instead of round-tripping the CSS through the HTML parser.
 */
export function css(strings: TemplateStringsArray, ...values: unknown[]): TemplateResult {
	return new CssResult(strings, values);
}

/**
 * Tag for a fragment that goes INSIDE an `<svg>` element.
 *
 * ```typescript
 * html`<svg viewBox="0 0 10 10">${points.map((p) => svg`<circle cx="${p.x}" cy="${p.y}" r="1" />`)}</svg>`
 * ```
 *
 * `html` parses such a fragment on its own, as HTML, which creates unknown HTML
 * elements the browser never draws. The `<svg>` element itself belongs in an
 * `html` template.
 */
export function svg(strings: TemplateStringsArray, ...values: unknown[]): TemplateResult {
	return new SvgResult(strings, values);
}

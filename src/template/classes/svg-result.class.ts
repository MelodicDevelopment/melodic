import { TemplateResult } from './template-result.class';

// One key string per literal, so comparing keys on every render allocates nothing.
const svgKeys = new WeakMap<TemplateStringsArray, string>();

/**
 * The result of an `svg` tagged template.
 *
 * Identical to an `html` result except that its markup is parsed as the
 * children of an `<svg>`, so the elements are real SVG elements. The key is
 * kept apart from that of an `html` template with the same text: the two are
 * different DOM and must never share a cached template or update each other.
 *
 * Internal: not exported from the package entry points.
 */
export class SvgResult extends TemplateResult {
	public override get templateKey(): string {
		let key = svgKeys.get(this.strings);
		if (key === undefined) {
			key = `svg:${super.templateKey}`;
			svgKeys.set(this.strings, key);
		}

		return key;
	}

	protected override get isSvg(): boolean {
		return true;
	}
}

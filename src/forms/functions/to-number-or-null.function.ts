/** Read an input's value as a number; empty or unparseable text is `null`. */
export function toNumberOrNull(value: unknown): number | null {
	if (value === null || value === undefined || (typeof value === 'string' && value.trim() === '')) {
		return null;
	}

	const parsed = Number(value);
	return Number.isNaN(parsed) ? null : parsed;
}

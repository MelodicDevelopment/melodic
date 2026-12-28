import type { IRouteMatch } from './iroute-match.interface';

export interface IGuardContext {
	route: IRouteMatch;
	matchedRoutes: IRouteMatch[];
	params: Record<string, string>;
	queryParams: URLSearchParams;
	targetPath: string;
	/** Pathname of the page being left. */
	currentPath: string;
	data?: Record<string, unknown>;
	/** Aborts when a newer navigation supersedes this one. The router always sets it. */
	signal?: AbortSignal;
}

import type { HttpMethod } from '../types/http-method.type';
import type { HttpRequestBody } from '../types/http-request-body.type';
import type { IProgressEvent } from './iprogress-event.interface';
import type { IRequestCancellation } from './irequest-cancellation.interface';

/** How a response body is decoded. */
export type HttpResponseType = 'json' | 'text' | 'blob' | 'arrayBuffer';

export interface IRequestConfig {
	url?: string;
	method?: HttpMethod;
	headers?: Record<string, string>;
	body?: HttpRequestBody;
	params?: Record<string, string | number | boolean | null | undefined | Array<string | number | boolean>>;
	/** Abort the request after this many milliseconds. */
	timeout?: number;
	deduplicate?: boolean;
	/**
	 * Decode the response body as this type instead of inferring it from the
	 * `content-type` header. Use `'blob'` or `'arrayBuffer'` for downloads
	 * whose content type is not on the built-in binary list (spreadsheets,
	 * archives, vendor types) — read as text, their bytes are corrupted.
	 */
	responseType?: HttpResponseType;
	onProgress?: (progress: IProgressEvent) => void;
	/**
	 * Caller-supplied abort signal (e.g. `AbortSignal.timeout(…)` or a
	 * controller's signal). Combined with `timeout` and `abortController`.
	 */
	signal?: AbortSignal;
	/** @deprecated Pass `signal` instead (`controller.signal`). Still honored. */
	abortController?: AbortController;
	credentials?: RequestCredentials;
	mode?: RequestMode;
	/** Forwarded to `fetch`: how the request uses the browser's HTTP cache. */
	cache?: RequestCache;
	/** Forwarded to `fetch`: let the request outlive the page (analytics on unload). */
	keepalive?: boolean;
	/** Forwarded to `fetch`: `'follow'` (default), `'error'` or `'manual'`. */
	redirect?: RequestRedirect;
	cancel?: IRequestCancellation;
	/** @internal Tracks retry attempts driven by response interceptor error handlers. */
	_retryCount?: number;
}

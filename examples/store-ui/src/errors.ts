import { Fetch } from "@monarcode/effetch";
import { TimeoutError } from "@monarcode/effetch/plugins";

import { StoreApiClient } from "./store.ts";

/**
 * The codec for a store call's errors, as a query's or a Command's
 * `error`. It names the client, for its error body, and the errors its
 * plugins add, once for every query.
 *
 * `redact` is on because a server-rendered page carries every query that
 * failed in its HTML, where anyone can read it: an error's URL goes as its
 * path, without the backend's host, and an `HttpError` sends only the body
 * fields `StoreApiError` declares, not the response's text.
 */
export const storeErrors = <S extends Fetch.ErrorCodecSource>(source: S) =>
	Fetch.errorCodec(source, {
		client: StoreApiClient,
		errors: [TimeoutError],
		redact: true,
	});

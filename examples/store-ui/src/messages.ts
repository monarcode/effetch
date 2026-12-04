import type { Fetch } from "@monarcode/effetch";
import type { TimeoutError } from "@monarcode/effetch/plugins";

import type { Cart, NothingToBuy, OutOfStock } from "./store.ts";

// What the pages say about each error. A plain function, with no view in
// it, so the tests check it on its own.

/** An error a store call fails with, as the pages receive it. */
export type StoreError =
	| Fetch.HttpError.With<{ readonly message: string }>
	| Fetch.NetworkError
	| Fetch.DecodeError
	| TimeoutError;

/**
 * What to say about an error the page doesn't handle itself. It reads the
 * error's tag, so it's exhaustive: a new kind of error fails to compile
 * here.
 */
export const describeError = (error: StoreError): string => {
	switch (error._tag) {
		case "HttpError":
			// `body` is what the store's error body declares, decoded again in
			// the browser. It's `undefined` when the body didn't match.
			return error.body === undefined
				? `The store answered with an error (${error.status}).`
				: `The store answered with an error (${error.status}): ${error.body.message}`;
		case "NetworkError":
			return "Couldn't reach the store. Check your connection.";
		case "TimeoutError":
			return "The store took too long to answer.";
		case "DecodeError":
			return "The store sent something this app doesn't understand.";
	}
};

/** What to say about a cart the store made. */
export const describeCart = (cart: Cart): string => {
	const [line] = cart.products;
	return `Cart ${cart.id}: ${line?.quantity} × ${line?.title}, $${cart.discountedTotal}`;
};

/** What to say about a purchase that failed: the workflow's own errors, then the rest. */
export const describeBuyError = (
	error: NothingToBuy | OutOfStock | StoreError,
): string => {
	switch (error._tag) {
		case "NothingToBuy":
			return "There's nothing to buy here.";
		case "OutOfStock":
			return `Only ${error.stock} ${error.product} left, not ${error.wanted}.`;
		default:
			return describeError(error);
	}
};

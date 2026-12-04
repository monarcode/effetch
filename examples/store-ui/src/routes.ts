import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import { Route } from "effect/ui";

// The app's URLs. Pages print links from them, and the root picks the page
// from them, so they have a file of their own.
export const AppRoute = Route.union({
	Home: Route.make("/"),
	// `?page=2`. A page number that isn't a whole number of at least 1 is
	// dropped from the URL, and the page is 1.
	Category: Route.make("/categories/:category", {
		params: { category: Schema.String },
		search: {
			page: Schema.Int.check(Schema.isGreaterThanOrEqualTo(1)).pipe(
				Schema.withDecodingDefaultKey(Effect.succeed(1)),
			),
		},
	}),
	Product: Route.make("/products/:id", { params: { id: Schema.String } }),
	NotFound: Route.make("/*"),
});

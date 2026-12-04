import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import { Command, Query } from "effect/ui";

import { storeErrors } from "./errors.ts";
import {
	buyCheapest,
	type CartApi,
	createCart,
	getProduct,
	listCategories,
	NothingToBuy,
	OutOfStock,
	ProductApi,
	productsInCategory,
} from "./store.ts";

// The data the pages read, as Effect UI queries, and the one thing they
// do, as a Command. Each takes its schemas from the endpoint: `output` for
// what it returns, `storeErrors` for how it fails. Its body is the call,
// on the endpoints the store's modules bind, captured when its layer is
// built.

/** How many products a page shows. */
export const perPage = 8;

export class ListCategories extends Query.Service<ListCategories>()(
	"store/ListCategories",
	{
		success: listCategories.output,
		error: storeErrors(listCategories),
		staleTime: "5 minutes",
	},
) {
	static readonly layer = this.toLayer(
		Effect.gen(function* () {
			const products = yield* ProductApi;
			return () => products.categories();
		}),
	);
}

export class ProductsInCategory extends Query.Service<ProductsInCategory>()(
	"store/ProductsInCategory",
	{
		// The query's args are the page's terms: a category and a page
		// number. The body turns them into the call's.
		args: { category: Schema.String, page: Schema.Int },
		success: productsInCategory.output,
		error: storeErrors(productsInCategory),
		staleTime: "1 minute",
	},
) {
	static readonly layer = this.toLayer(
		Effect.gen(function* () {
			const products = yield* ProductApi;
			return ({ category, page }) =>
				products.inCategory({
					params: { category },
					query: { limit: perPage, skip: (page - 1) * perPage },
				});
		}),
	);
}

export class GetProduct extends Query.Service<GetProduct>()(
	"store/GetProduct",
	{
		args: { id: Schema.String },
		success: getProduct.output,
		// `getProduct`'s 404 is a `ProductNotFound`, which reaches the
		// browser as that class.
		error: storeErrors(getProduct),
		staleTime: "1 minute",
	},
) {
	static readonly layer = this.toLayer(
		Effect.gen(function* () {
			const products = yield* ProductApi;
			return ({ id }) => products.get({ params: { id } });
		}),
	);
}

/**
 * Buys the cheapest product in a category: the store's `buyCheapest`
 * workflow. It fails with the workflow's own errors, or with what its
 * calls fail with. `inCategory` and `create` fail the same way, so one
 * codec covers both.
 */
export class BuyCheapest extends Command.Service<BuyCheapest>()(
	"store/BuyCheapest",
	{
		args: {
			category: Schema.String,
			quantity: Schema.Int.check(Schema.isGreaterThanOrEqualTo(1)),
		},
		success: createCart.output,
		error: Schema.Union([NothingToBuy, OutOfStock, storeErrors(createCart)]),
	},
) {
	static readonly layer = this.toLayer(
		Effect.gen(function* () {
			const services = yield* Effect.context<ProductApi | CartApi>();
			return ({ category, quantity }) =>
				buyCheapest(1, category, quantity).pipe(
					Effect.provideContext(services),
				);
		}),
	);
}

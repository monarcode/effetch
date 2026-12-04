import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import { Router } from "effect/ui";
import { HtmlLocator, HtmlPlay, ssr } from "effect/ui/html/testing";
import { TestHost } from "effect/ui/testing";

import { FetchTest } from "@monarcode/effetch/test";

import { App, renderBudget } from "./App.ts";
import { AppRoute } from "./routes.ts";
import {
	createCart,
	getProduct,
	listCategories,
	productsInCategory,
} from "./store.ts";

// The app as it runs: its real pages, queries and the store's modules and
// client, with only the HttpClient under them fake. `ssr` renders a URL on
// the server, then hydrates it in a fresh document, and fails when the two
// disagree or the browser fetches what the server shipped. A Play mounts
// the app and drives it as a user would.

const phone = {
	id: 1,
	title: "iPhone 9",
	category: "smartphones",
	price: 549,
	stock: 94,
};

/** What an entry provides, at `url`, with `handlers` as the backend. */
const AppAt = (url: string, ...handlers: ReadonlyArray<FetchTest.Handler>) =>
	Layer.mergeAll(
		Router.memory({ routes: AppRoute, url }),
		FetchTest.layer(handlers),
	).pipe(Layer.provideMerge(TestHost.layer()));

/**
 * Renders the app on the server, with the server entry's budget, then
 * hydrates it. `ssr` moves the test clock along, so the `retry` plugin's
 * waits pass.
 */
const render = ssr(App, Router.props(AppRoute), { budget: renderBudget });

/** The query results a server render shipped, as the page's HTML has them. */
const shipped = (state: Record<string, unknown>) =>
	JSON.stringify(state["~query"]);

describe("store-ui, rendered on the server", () => {
	it.effect("renders the categories", () =>
		Effect.gen(function* () {
			const result = yield* render;
			assert.include(result.html, "Smartphones");
			assert.include(result.html, 'href="/categories/smartphones"');
			assert.deepStrictEqual(result.misses, []);
		}).pipe(
			Effect.scoped,
			Effect.provide(
				AppAt(
					"/",
					FetchTest.respond(listCategories, () =>
						Effect.succeed([
							{ slug: "smartphones", name: "Smartphones" },
						]),
					),
				),
			),
		),
	);

	it.effect("renders a product, and hydrates it with no second call", () =>
		Effect.gen(function* () {
			const result = yield* render;
			assert.include(result.html, "iPhone 9");
			assert.include(result.container.textContent ?? "", "94 in stock");
			assert.lengthOf(yield* FetchTest.requests, 1);
		}).pipe(
			Effect.scoped,
			Effect.provide(
				AppAt(
					"/products/1",
					FetchTest.respond(getProduct, () => Effect.succeed(phone)),
				),
			),
		),
	);

	it.effect("ships a 404 as ProductNotFound, which the view tells apart", () =>
		Effect.gen(function* () {
			const result = yield* render;
			assert.include(
				result.container.textContent ?? "",
				"There's no product 9999.",
			);
			assert.include(shipped(result.state), '"_tag":"ProductNotFound"');
		}).pipe(
			Effect.scoped,
			Effect.provide(
				AppAt(
					"/products/9999",
					FetchTest.respond(getProduct, () =>
						Effect.succeed(
							FetchTest.reply(404, { message: "Product not found" }),
						),
					),
				),
			),
		),
	);

	it.effect("ships a failed query without the host or the raw body", () =>
		Effect.gen(function* () {
			const result = yield* render;
			const entry = shipped(result.state);
			// `redact`: the URL's path, and the fields `StoreApiError` declares.
			assert.include(entry, '"url":"/products/1"');
			assert.notInclude(entry, "dummyjson.com");
			assert.notInclude(entry, "db.ts");
			assert.include(
				result.container.textContent ?? "",
				"The store answered with an error (500): Down",
			);
		}).pipe(
			Effect.scoped,
			Effect.provide(
				AppAt(
					"/products/1",
					FetchTest.respond(getProduct, () =>
						Effect.succeed(
							FetchTest.reply(500, {
								message: "Down",
								stack: "at db.ts:12",
							}),
						),
					),
				),
			),
		),
	);

	it.effect("reads the page from the URL", () =>
		Effect.gen(function* () {
			const result = yield* render;
			assert.include(result.container.textContent ?? "", "Page 2 of 3");
			const [sent] = yield* FetchTest.requests;
			assert.deepStrictEqual(sent?.params, { category: "smartphones" });
			assert.deepStrictEqual(sent?.query, { limit: "8", skip: "8" });
		}).pipe(
			Effect.scoped,
			Effect.provide(
				AppAt(
					"/categories/smartphones?page=2",
					FetchTest.respond(productsInCategory, () =>
						Effect.succeed({ products: [phone], total: 20 }),
					),
				),
			),
		),
	);

	it.effect("says there's no such page past the last one", () =>
		Effect.gen(function* () {
			const result = yield* render;
			assert.include(
				result.container.textContent ?? "",
				"There's no such page.",
			);
		}).pipe(
			Effect.scoped,
			Effect.provide(
				AppAt(
					"/categories/smartphones?page=9",
					FetchTest.respond(productsInCategory, () =>
						Effect.succeed({ products: [], total: 20 }),
					),
				),
			),
		),
	);
});

describe("store-ui, buying the cheapest", () => {
	const buy = HtmlLocator.role("button", { name: "Buy the cheapest" });

	/** The category page, with `products` in the category. */
	const Category = (products: ReadonlyArray<typeof phone>) =>
		AppAt(
			"/categories/smartphones",
			FetchTest.respond(productsInCategory, () =>
				Effect.succeed({ products, total: products.length }),
			),
			FetchTest.respond(createCart, ({ body }) =>
				Effect.succeed({
					id: 51,
					products: body.products.map((line) => ({
						id: line.id,
						title: phone.title,
						quantity: line.quantity,
					})),
					discountedTotal: phone.price,
				}),
			),
		);

	it.effect("puts it in a new cart", () =>
		Effect.gen(function* () {
			const play = yield* HtmlPlay.make(App, Router.props(AppRoute));
			yield* play
				.expect(HtmlLocator.role("link", { name: "iPhone 9" }))
				.toExist();
			yield* play.click(buy);
			yield* play
				.expect(HtmlLocator.role("status"))
				.toHaveText("Cart 51: 1 × iPhone 9, $549");
		}).pipe(Effect.scoped, Effect.provide(Category([phone]))),
	);

	it.effect("says what's left when there isn't enough", () =>
		Effect.gen(function* () {
			const play = yield* HtmlPlay.make(App, Router.props(AppRoute));
			yield* play
				.expect(HtmlLocator.role("link", { name: "iPhone 9" }))
				.toExist();
			yield* play.click(buy);
			yield* play
				.expect(HtmlLocator.role("status"))
				.toHaveText("Only 0 iPhone 9 left, not 1.");
		}).pipe(
			Effect.scoped,
			Effect.provide(Category([{ ...phone, stock: 0 }])),
		),
	);

	it.effect("asks again for a quantity that isn't a whole number", () =>
		Effect.gen(function* () {
			const play = yield* HtmlPlay.make(App, Router.props(AppRoute));
			const quantity = HtmlLocator.role("spinbutton", { name: "Quantity" });
			yield* play
				.expect(HtmlLocator.role("link", { name: "iPhone 9" }))
				.toExist();
			yield* play.type(quantity, "1.5");
			yield* play.click(buy);
			yield* play
				.expect(HtmlLocator.role("status"))
				.toHaveText("Enter a whole number of at least 1.");
			assert.deepStrictEqual(
				(yield* FetchTest.requests).map((request) => request.method),
				["GET"],
			);
		}).pipe(Effect.scoped, Effect.provide(Category([phone]))),
	);

	it.effect("says when there's nothing to buy", () =>
		Effect.gen(function* () {
			const play = yield* HtmlPlay.make(App, Router.props(AppRoute));
			yield* play
				.expect(HtmlLocator.role("button", { name: "Buy the cheapest" }))
				.toExist();
			yield* play.click(buy);
			yield* play
				.expect(HtmlLocator.role("status"))
				.toHaveText("There's nothing to buy here.");
		}).pipe(Effect.scoped, Effect.provide(Category([]))),
	);
});

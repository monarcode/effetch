import * as Layer from "effect/Layer";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Schema from "effect/Schema";
import { Component, Head } from "effect/ui";
import { Html } from "effect/ui/html";

import { describeError } from "../messages.ts";
import { GetProduct } from "../queries.ts";
import { AppRoute } from "../routes.ts";
import { StoreLive } from "../store.ts";

/**
 * `/products/:id`: a product, or the page that says there's none. A 404 is
 * a `ProductNotFound`, which the view tells apart by its tag, in the
 * browser as on the server.
 */
const ProductPageNoDeps = Html.component({
	name: "ProductPage",
	props: Schema.Struct({ id: Schema.String }),
	model: Schema.Struct({}),
	message: Schema.Never,
	queries: {
		product: { query: GetProduct, args: ({ props }) => ({ id: props.id }) },
	},
}).make({
	init: () => ({}),
	update: ($) => $.model,
	head: ({ props, queries }) => [
		Head.title(
			AsyncResult.isSuccess(queries.product)
				? queries.product.value.title
				: `Product ${props.id}`,
		),
	],
	view: (h) =>
		AsyncResult.matchWithError(h.queries.product, {
			onInitial: () => h.p("Loading…"),
			onError: (error) =>
				error._tag === "ProductNotFound"
					? h.p
							.class("notice")
							.children(
								`There's no product ${h.props.id}. `,
								h.a
									.attr("href", AppRoute.Home.href())
									.children("Back to the store"),
							)
					: h.p.attr("role", "alert").children(describeError(error)),
			onDefect: () =>
				h.p.attr("role", "alert").children("Something went wrong."),
			onSuccess: ({ value: product }) =>
				h.article(
					h.h1(product.title),
					h.p.class("price").children(`$${product.price}`),
					h.p(`${product.stock} in stock`),
					h.a
						.attr(
							"href",
							AppRoute.Category.href({
								params: { category: product.category },
							}),
						)
						.children(`More in ${product.category}`),
				),
		}),
});

export const ProductPage = ProductPageNoDeps.pipe(
	Component.provide(GetProduct.layer.pipe(Layer.provide(StoreLive))),
);

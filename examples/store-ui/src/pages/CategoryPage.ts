import * as Layer from "effect/Layer";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Schema from "effect/Schema";
import { Command, Component, Head, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";

import { describeBuyError, describeCart, describeError } from "../messages.ts";
import { BuyCheapest, perPage, ProductsInCategory } from "../queries.ts";
import { AppRoute } from "../routes.ts";
import { StoreLive } from "../store.ts";

const CategoryRoute = AppRoute.subset(["Category"]);

export const CategoryPageMessage = UiSchema.TaggedEnum({
	ChangedQuantity: { value: Schema.String },
	SubmittedBuy: {},
	Bought: { summary: Schema.String },
	FailedToBuy: { reason: Schema.String },
});

/**
 * `/categories/:category?page=2`: a page of the category's products, and a
 * form that buys the cheapest of them. The page number lives in the URL,
 * so a link or a reload shows the same page.
 */
const CategoryPageNoDeps = Html.component({
	name: "CategoryPage",
	props: Schema.Struct({ route: CategoryRoute }),
	// The quantity field's text, so it can be emptied and typed again.
	model: Schema.Struct({ quantity: Schema.String, notice: Schema.String }),
	message: CategoryPageMessage,
	queries: {
		products: {
			query: ProductsInCategory,
			args: ({ props }) => ({
				category: props.route.params.category,
				page: props.route.search.page,
			}),
		},
	},
}).make({
	init: () => ({ quantity: "1", notice: "" }),
	update: {
		// The Command fails with the workflow's errors and the calls', typed,
		// and `Command.match` turns both outcomes into this page's messages.
		// The browser checks the field before the form submits, and this
		// checks it again, as a scripted submit skips the browser's check.
		ChangedQuantity: ($, { value }) => $.evolve({ quantity: () => value }),
		SubmittedBuy: ($) => {
			const quantity = Number($.model.quantity);
			if (!Number.isInteger(quantity) || quantity < 1) {
				return $.evolve({
					notice: () => "Enter a whole number of at least 1.",
				});
			}
			return $.evolve({ notice: () => "" }).run(
				BuyCheapest.make({
					category: $.props.route.params.category,
					quantity,
				}).pipe(
					Command.match({
						onSuccess: (cart) =>
							CategoryPageMessage.Bought({
								summary: describeCart(cart),
							}),
						onFailure: (error) =>
							CategoryPageMessage.FailedToBuy({
								reason: describeBuyError(error),
							}),
					}),
				),
			);
		},
		Bought: ($, { summary }) => $.evolve({ notice: () => summary }),
		FailedToBuy: ($, { reason }) => $.evolve({ notice: () => reason }),
	},
	head: ({ props }) => [Head.title(props.route.params.category)],
	view: (h, model) => {
		const { category } = h.props.route.params;
		const { page } = h.props.route.search;
		const buying = h.isRunning(BuyCheapest);
		const pageLink = (to: number, label: string) =>
			h.a
				.attr(
					"href",
					AppRoute.Category.href({
						params: { category },
						search: { page: to },
					}),
				)
				.children(label);
		return h.section(
			h.h1(category),
			// The browser checks the quantity is a whole number of at least 1
			// before the form submits.
			h.form
				.class("buy")
				.on("submit", CategoryPageMessage.SubmittedBuy())
				.children(
					h.label(
						"Quantity",
						h.input
							.attrs({
								type: "number",
								min: "1",
								step: "1",
								required: "",
							})
							.value(model.quantity)
							.on("input", ({ value }) =>
								CategoryPageMessage.ChangedQuantity({ value }),
							),
					),
					h.button
						.attr("type", "submit")
						.disabled(buying)
						.children(buying ? "Buying…" : "Buy the cheapest"),
					model.notice !== "" &&
						h.p.attr("role", "status").children(model.notice),
				),
			AsyncResult.matchWithError(h.queries.products, {
				onInitial: () => h.p("Loading…"),
				onError: (error) =>
					h.p.attr("role", "alert").children(describeError(error)),
				onDefect: () =>
					h.p.attr("role", "alert").children("Something went wrong."),
				onSuccess: ({ value: { products, total } }) => {
					const pages = Math.max(1, Math.ceil(total / perPage));
					if (page > pages) {
						return h.p
							.class("notice")
							.children(
								"There's no such page. ",
								h.a
									.attr("href", AppRoute.Home.href())
									.children("Back to the store"),
							);
					}
					return h.div(
						products.length === 0
							? h.p.class("notice").children("No products here.")
							: h.ul.class("products").children(
									products.map((product) =>
										h.li.key(String(product.id)).children(
											h.a
												.attr(
													"href",
													AppRoute.Product.href({
														params: { id: String(product.id) },
													}),
												)
												.children(product.title),
											h.span(`$${product.price}`),
										),
									),
								),
						h.nav
							.class("pages")
							.attr("aria-label", "Pages")
							.children(
								page > 1 && pageLink(page - 1, "Previous"),
								h.span(`Page ${page} of ${pages}`),
								page < pages && pageLink(page + 1, "Next"),
							),
					);
				},
			}),
		);
	},
});

export const CategoryPage = CategoryPageNoDeps.pipe(
	Component.provide(
		Layer.mergeAll(ProductsInCategory.layer, BuyCheapest.layer).pipe(
			Layer.provide(StoreLive),
		),
	),
);

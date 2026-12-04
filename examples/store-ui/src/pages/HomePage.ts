import * as Layer from "effect/Layer";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Schema from "effect/Schema";
import { Component, Head } from "effect/ui";
import { Html } from "effect/ui/html";

import { describeError } from "../messages.ts";
import { ListCategories } from "../queries.ts";
import { AppRoute } from "../routes.ts";
import { StoreLive } from "../store.ts";

/** `/`: the store's categories. */
const HomePageNoDeps = Html.component({
	name: "HomePage",
	model: Schema.Struct({}),
	message: Schema.Never,
	queries: { categories: { query: ListCategories, args: () => ({}) } },
}).make({
	init: () => ({}),
	update: ($) => $.model,
	head: () => [Head.title("Categories")],
	view: (h) =>
		h.section(
			h.h1("Categories"),
			AsyncResult.matchWithError(h.queries.categories, {
				onInitial: () => h.p("Loading…"),
				onError: (error) =>
					h.p.attr("role", "alert").children(describeError(error)),
				onDefect: () =>
					h.p.attr("role", "alert").children("Something went wrong."),
				onSuccess: ({ value: categories }) =>
					h.ul.class("categories").children(
						categories.map((category) =>
							h.li.key(category.slug).children(
								h.a
									.attr(
										"href",
										AppRoute.Category.href({
											params: { category: category.slug },
										}),
									)
									.children(category.name),
							),
						),
					),
			}),
		),
});

export const HomePage = HomePageNoDeps.pipe(
	Component.provide(ListCategories.layer.pipe(Layer.provide(StoreLive))),
);

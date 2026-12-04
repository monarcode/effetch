import * as Schema from "effect/Schema";
import { Head, Router, UiSchema } from "effect/ui";
import { Html, HtmlHead } from "effect/ui/html";

import { CategoryPage } from "./pages/CategoryPage.ts";
import { HomePage } from "./pages/HomePage.ts";
import { ProductPage } from "./pages/ProductPage.ts";
import { AppRoute } from "./routes.ts";

/**
 * How long a server render waits for the queries: what isn't loaded by
 * then renders its loading state, and the browser loads it after
 * hydration. Long enough for the store's `retry` plugin to try again.
 */
export const renderBudget = "2 seconds";

export const AppMessage = UiSchema.TaggedEnum({
	ChangedRoute: { route: AppRoute },
});

/**
 * The root: the header, and the page for the route. Each page provides the
 * layers its queries need, so the root only needs the platform's: the
 * Router and the `HttpClient`, which the entries provide.
 */
export const App = Html.component({
	name: "App",
	props: Schema.Struct({ route: AppRoute }),
	model: Schema.Struct({ route: AppRoute }),
	message: AppMessage,
}).make({
	init: ($) => ({ route: $.props.route }),
	update: { ChangedRoute: (_, { route }) => ({ route }) },
	subscriptions: ({ model }) => [
		Router.subscription(AppRoute, model.route, (route) =>
			AppMessage.ChangedRoute({ route }),
		),
	],
	head: () => [
		Head.titleTemplate((title) => `${title} · Effetch store`),
		HtmlHead.lang("en"),
	],
	view: (h, { route }) =>
		h.div(
			h.header(
				h.a
					.class("brand")
					.attr("href", AppRoute.Home.href())
					.children("Effetch store"),
			),
			h.main(
				// Each page is keyed by its path, so another category or product
				// mounts a fresh page. A new `?page=` keeps the category's page,
				// with new props.
				AppRoute.match(route, {
					Home: (route) => HomePage(h, { key: AppRoute.printPath(route) }),
					Category: (route) =>
						CategoryPage(h, {
							key: AppRoute.printPath(route),
							props: { route },
						}),
					Product: (route) =>
						ProductPage(h, {
							key: AppRoute.printPath(route),
							props: { id: route.params.id },
						}),
					NotFound: () =>
						h.p
							.class("notice")
							.children(
								"There's no page here. ",
								h.a
									.attr("href", AppRoute.Home.href())
									.children("Back to the store"),
							),
				}),
			),
		),
});

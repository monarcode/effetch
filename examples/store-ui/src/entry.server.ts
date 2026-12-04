import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Layer from "effect/Layer";
import { layerHttp } from "effect/ui/html/HtmlServerHttp";

import { document } from "virtual:effect/ui/document";

import { App, renderBudget } from "./App.ts";
import { AppRoute } from "./routes.ts";

// The server entry: renders each page, with its queries' results, and
// ships them in the page for the browser to hydrate. A query that fails
// ships its error, encoded with the query's `error`: `storeErrors`, with
// `redact` on, as anyone can read the page.
//
// The store's client calls DummyJSON by its full URL, so the server needs
// no more than the platform's HttpClient. An API with a relative `baseUrl`
// would need one that adds the server's origin.
export default layerHttp(App, {
	routes: AppRoute,
	document,
	budget: renderBudget,
	base: import.meta.env.BASE_URL,
}).pipe(Layer.provide(FetchHttpClient.layer));

// No pages are prerendered: each request renders its own.
export const prerender: ReadonlyArray<string> = [];

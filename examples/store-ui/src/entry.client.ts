import * as Effect from "effect/Effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Layer from "effect/Layer";
import { Router } from "effect/ui";
import { BrowserRouter, HtmlHydrate } from "effect/ui/html";

import { App } from "./App.ts";
import { AppRoute } from "./routes.ts";

// The browser entry: adopts the page the server rendered, its queries'
// results included, typed errors and all, so nothing is fetched again.
const state = JSON.parse(document.getElementById("state")?.textContent ?? "{}");

const Main = HtmlHydrate.hydrate(
	App,
	Router.props(AppRoute),
	document.getElementById("app")!,
	state,
).pipe(
	Layer.provide([
		BrowserRouter.layer({ routes: AppRoute, base: import.meta.env.BASE_URL }),
		FetchHttpClient.layer,
	]),
);

Layer.launch(Main).pipe(Effect.runFork);

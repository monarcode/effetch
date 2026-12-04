import * as Layer from "effect/Layer";

import { StoreApiClient } from "../../store/infrastructure/http/store-api-client.ts";
import { CartModuleLive } from "../../store/modules/cart/cart.layer.ts";
import { ProductModuleLive } from "../../store/modules/products/products.layer.ts";

// The store example's modules, client and endpoints. The app adds screens,
// and the queries those screens read. A query ships its result, or its
// error, from the server to the browser, so it needs the call's schemas:
// the endpoints' `output`, and the client for `Fetch.errorCodec`. That's
// more than the modules' `public.ts` files export, so this file reads them
// from the modules' contracts and the infrastructure.

export {
	buyCheapest,
	CartApi,
	NothingToBuy,
	OutOfStock,
} from "../../store/modules/cart/public.ts";
export type { Cart } from "../../store/modules/cart/public.ts";
export { createCart } from "../../store/modules/cart/contract/cart.ts";
export {
	ProductApi,
	ProductNotFound,
} from "../../store/modules/products/public.ts";
export type {
	Category,
	Product,
	ProductPage,
} from "../../store/modules/products/public.ts";
export {
	getProduct,
	listCategories,
	productsInCategory,
} from "../../store/modules/products/contract/products.ts";
export { StoreApiClient };

/**
 * The store's modules on its client. They need an `HttpClient`, which the
 * app's entries provide: the platform's, in the browser and on the server,
 * or `FetchTest`'s, in the tests.
 *
 * The client reads its base URL from `STORE_API_URL`, which can fail with a
 * `ConfigError`. That's a mistake in the setup, not something a page can
 * show, so it's a defect here: a page's layers can't fail. Only the server
 * reads `STORE_API_URL`, from its environment: Vite doesn't pass it to the
 * browser, which calls DummyJSON. So leave it unset for this app, or the
 * two call different backends.
 */
export const StoreLive = Layer.mergeAll(ProductModuleLive, CartModuleLive).pipe(
	Layer.provide(StoreApiClient.layer),
	Layer.orDie,
);

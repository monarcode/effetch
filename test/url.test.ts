import { describe, expect, it } from "vitest";

import {
	errorUrl,
	hasQueryOrFragment,
	isAbsoluteUrl,
	joinUrl,
	urlPath,
} from "../src/internal/url.js";

describe("isAbsoluteUrl", () => {
	it("is true for http and https URLs", () => {
		expect(isAbsoluteUrl("http://a.test/x")).toBe(true);
		expect(isAbsoluteUrl("https://a.test/x")).toBe(true);
		expect(isAbsoluteUrl("HTTPS://a.test")).toBe(true);
	});

	it("is false for everything else", () => {
		expect(isAbsoluteUrl("/x")).toBe(false);
		expect(isAbsoluteUrl("x")).toBe(false);
		expect(isAbsoluteUrl("//a.test/x")).toBe(false);
		expect(isAbsoluteUrl("ftp://a.test/x")).toBe(false);
		expect(isAbsoluteUrl("https:/a.test")).toBe(false);
		expect(isAbsoluteUrl("httpx://a.test")).toBe(false);
		expect(isAbsoluteUrl("/redirect?to=https://a.test")).toBe(false);
	});
});

describe("joinUrl", () => {
	it("joins with exactly one slash", () => {
		expect(joinUrl("https://a.test", "/x")).toBe("https://a.test/x");
		expect(joinUrl("https://a.test/", "/x")).toBe("https://a.test/x");
		expect(joinUrl("https://a.test", "x")).toBe("https://a.test/x");
		expect(joinUrl("https://a.test/", "x")).toBe("https://a.test/x");
		expect(joinUrl("https://a.test///", "///x")).toBe("https://a.test/x");
	});

	it("keeps a base path", () => {
		expect(joinUrl("https://a.test/api/v1", "/todos/1")).toBe(
			"https://a.test/api/v1/todos/1",
		);
		expect(joinUrl("https://a.test/api/v1/", "todos")).toBe(
			"https://a.test/api/v1/todos",
		);
	});

	it("keeps a trailing slash on the path", () => {
		expect(joinUrl("https://a.test", "/x/")).toBe("https://a.test/x/");
	});

	it("joins the root path", () => {
		expect(joinUrl("https://a.test", "/")).toBe("https://a.test/");
		expect(joinUrl("https://a.test", "")).toBe("https://a.test/");
	});

	it("returns the path when there is no base", () => {
		expect(joinUrl(undefined, "/x")).toBe("/x");
		expect(joinUrl(undefined, "https://a.test/x")).toBe("https://a.test/x");
		expect(joinUrl(undefined, "//a.test/x")).toBe("//a.test/x");
	});

	it("does not prepend the base to an absolute URL", () => {
		expect(joinUrl("https://a.test", "https://b.test/x")).toBe(
			"https://b.test/x",
		);
		expect(joinUrl("https://a.test", "http://b.test:3000/x")).toBe(
			"http://b.test:3000/x",
		);
	});

	it("keeps a protocol-relative path under the base", () => {
		expect(joinUrl("https://a.test", "//evil.test/x")).toBe(
			"https://a.test/evil.test/x",
		);
	});

	it("does not rewrite the scheme's slashes in the base", () => {
		expect(joinUrl("http://localhost:3000", "/x")).toBe(
			"http://localhost:3000/x",
		);
	});
});

describe("errorUrl", () => {
	it("drops the query string and the fragment", () => {
		expect(errorUrl("https://a.test/x?api_key=SECRET")).toBe(
			"https://a.test/x",
		);
		expect(errorUrl("https://a.test/x#frag")).toBe("https://a.test/x");
		expect(errorUrl("https://a.test/x?a=1#frag")).toBe("https://a.test/x");
		expect(errorUrl("https://a.test/x#frag?a=1")).toBe("https://a.test/x");
	});

	it("leaves a URL without either alone", () => {
		expect(errorUrl("https://a.test/x")).toBe("https://a.test/x");
		expect(errorUrl("/relative/x")).toBe("/relative/x");
		expect(errorUrl("")).toBe("");
	});
});

describe("hasQueryOrFragment", () => {
	it("detects a query string or a fragment", () => {
		expect(hasQueryOrFragment("https://a.test/v1?key=K")).toBe(true);
		expect(hasQueryOrFragment("https://a.test/v1#frag")).toBe(true);
		expect(hasQueryOrFragment("https://a.test/v1")).toBe(false);
		expect(hasQueryOrFragment("https://a.test:3000/v1/")).toBe(false);
	});
});

describe("urlPath", () => {
	it("drops the scheme and host", () => {
		expect(urlPath("https://api.test/todos/1")).toBe("/todos/1");
		expect(urlPath("http://orders.internal:8080/v2/orders")).toBe(
			"/v2/orders",
		);
		expect(urlPath("HTTPS://API.TEST/x")).toBe("/x");
		expect(urlPath("http://[::1]:3000/x")).toBe("/x");
		expect(urlPath("https://user:pass@api.test/x")).toBe("/x");
		expect(urlPath("//api.test/x")).toBe("/x");
	});

	it("drops the host from URLs a URL parser would still read", () => {
		expect(urlPath(" https://api.test/x")).toBe("/x");
		expect(urlPath("\thttps://api.test/x")).toBe("/x");
		expect(urlPath("https:/api.test/x")).toBe("/x");
		expect(urlPath("https:api.test/x")).toBe("/x");
		expect(urlPath("http:\\\\api.test\\x")).toBe("\\x");
		expect(urlPath("\\\\api.test/x")).toBe("/x");
		expect(urlPath("localhost:3000/x")).toBe("/x");
	});

	it("gives / for a URL with no path", () => {
		expect(urlPath("https://api.test")).toBe("/");
		expect(urlPath("https://api.test?key=secret")).toBe("/");
	});

	it("drops the query string and fragment", () => {
		expect(urlPath("https://api.test/x?key=secret#top")).toBe("/x");
		expect(urlPath("/x?key=secret")).toBe("/x");
	});

	it("keeps a URL that has no host as it is", () => {
		expect(urlPath("/api/todos/1")).toBe("/api/todos/1");
		expect(urlPath("todos/1")).toBe("todos/1");
		expect(urlPath("")).toBe("");
	});
});

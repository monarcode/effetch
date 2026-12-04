import path from "node:path";

import { plugin as effectUi } from "effect/ui/html/HtmlServerVite";

import { defineConfig } from "vite";

const source = (file: string) =>
	path.resolve(import.meta.dirname, "../../src", file);

export default defineConfig({
	// Renders each page on the server in `vite dev`, from the server entry.
	plugins: [effectUi({ entry: "/src/entry.server.ts" })],
	resolve: {
		// Effetch from the repository's `src`, as the tests use it, so the app
		// never runs a stale build.
		alias: [
			{ find: /^@monarcode\/effetch$/, replacement: source("index.ts") },
			{
				find: /^@monarcode\/effetch\/plugins$/,
				replacement: source("plugins/index.ts"),
			},
		],
	},
});

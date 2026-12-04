import path from "node:path";

import { defineConfig } from "vitest/config";

const source = (file: string) =>
	path.resolve(import.meta.dirname, "../../src", file);

// The app's tests, run from the repository's root with
// `pnpm run test:ui`. They're apart from `pnpm test`, which CI also runs on
// Effect versions before 4.2, where there's no Effect UI.
export default defineConfig({
	root: import.meta.dirname,
	resolve: {
		alias: [
			{ find: /^@monarcode\/effetch$/, replacement: source("index.ts") },
			{
				find: /^@monarcode\/effetch\/plugins$/,
				replacement: source("plugins/index.ts"),
			},
			{
				find: /^@monarcode\/effetch\/test$/,
				replacement: source("test/index.ts"),
			},
		],
	},
	test: {
		include: ["src/**/*.test.ts"],
		environment: "happy-dom",
	},
});

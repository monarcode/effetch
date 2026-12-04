import path from "node:path";

import { configDefaults, defineConfig } from "vitest/config";

const source = (file: string) => path.resolve(import.meta.dirname, "src", file);

export default defineConfig({
	resolve: {
		// The package's own entry points, from `src`, as `tsconfig.json`'s
		// `paths` has them, so the tests never run a stale `dist`.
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
		include: ["test/**/*.test.ts", "examples/**/*.test.ts"],
		// `store-ui` uses Effect UI, which needs Effect 4.2, and CI runs these
		// tests on older versions too. `pnpm run test:ui` runs its tests.
		exclude: [...configDefaults.exclude, "examples/store-ui/**"],
		typecheck: {
			enabled: true,
			include: ["test/**/*.test-d.ts"],
			tsconfig: "./tsconfig.json",
		},
	},
});

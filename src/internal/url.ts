const absoluteUrl = /^https?:\/\//i;

/**
 * True for `http://` and `https://` URLs only. Protocol-relative (`//host`)
 * and other schemes are treated as paths, so a request can't switch host or
 * protocol by accident.
 */
export const isAbsoluteUrl = (path: string): boolean => absoluteUrl.test(path);

/**
 * Joins `base` and `path` with exactly one `/`. An absolute `path` (see
 * `isAbsoluteUrl`) is returned unchanged, as is any `path` when there's no
 * `base`. Uses string operations, not `new URL()`, for React Native.
 */
export const joinUrl = (base: string | undefined, path: string): string =>
	base === undefined || isAbsoluteUrl(path)
		? path
		: base.replace(/\/+$/, "") + "/" + path.replace(/^\/+/, "");

/**
 * `url` without its query string or fragment, so secrets such as
 * `?api_key=…` never reach error messages or logs.
 */
export const errorUrl = (url: string): string => url.split(/[?#]/, 1)[0] ?? "";

/**
 * What comes before a URL's path, as a URL parser reads it: leading spaces
 * and control characters, then a scheme followed by any run of `/` and `\`
 * (`https://`, `https:/`, `http:\\`) or a run of two or more of them
 * (`//`), then the host, up to the next `/`, `\`, `?` or `#`. Its scheme
 * is any scheme, so a scheme-less `localhost:3000/x` counts too.
 */
const origin =
	// A URL parser skips leading control characters, so this does too.
	// oxlint-disable-next-line no-control-regex
	/^[\u0000-\u0020]*(?:[a-z][a-z\d+.-]*:[/\\]*|[/\\]{2,})[^/\\?#]*/i;

/**
 * `url` as its path: without its scheme and host, as `user:pass@` and a
 * port go with the host, and without its query string or fragment. A URL
 * with no path gives `/`, and one that has no host, such as `/todos/1`, is
 * returned without its query string. Used by `Fetch.errorCodec`'s `redact`,
 * so the address of a backend the server calls stays on the server. It
 * reads more URLs as having a host than a browser would, so it errs on the
 * side of leaving the host out.
 */
export const urlPath = (url: string): string => {
	const bare = errorUrl(url);
	const path = bare.replace(origin, "");
	return path === "" && bare !== "" ? "/" : path;
};

/** True if `url` contains a query string or a fragment. */
export const hasQueryOrFragment = (url: string): boolean => /[?#]/.test(url);

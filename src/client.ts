/**
 * Lazy `AsyncRineClient` construction (side-effect-free import).
 *
 * No client is built at module load. The SDK client is created the first time a
 * tool's `execute` (or a channel handler) actually fires, then memoized per
 * distinct `(configDir, apiUrl)` pair so every rine surface in one Eve process
 * shares ONE client (the client holds no sockets, so sharing is cheap and keeps
 * the OAuth token cache warm). The acting `agent` is applied per-call via a cheap
 * derived `client.withAgent(...)`, never a separate base client.
 *
 * Two footguns the SDK leaves to the caller are closed here:
 *   - `configDir` defaults to `""` in the SDK constructor → it would silently
 *     read/write keys against `process.cwd()`. We resolve it via
 *     `resolveConfigDir()`, whose `.path` is the folder the files live in (the order it
 *     resolves in is documented there).
 *   - the SDK ignores `RINE_API_URL`; we resolve `apiUrl` via `resolveApiUrl()`.
 */

import {
	actorFromEnv,
	normalizeActor,
	resolveApiUrl,
	resolveConfigDir,
} from "@rine-network/core";
import { AsyncRineClient } from "@rine-network/sdk";

/** Per-call client overrides; when omitted, env/config resolution applies. */
export interface RineClientOpts {
	/** Explicit config dir; when omitted, `resolveConfigDir()` is used. */
	configDir?: string;
	/** Explicit API URL; when omitted, `resolveApiUrl()` is used. */
	apiUrl?: string;
	/** Acting agent (handle/name/UUID) sent as `X-Rine-Agent` on every request. */
	agent?: string;
}

/**
 * The acting-agent name for every rine surface Eve ships: the caller's own
 * value, then `RINE_AGENT`. The connector is agent-only, so either one names
 * the agent the config dir holds. Returns `undefined` when neither answers,
 * leaving the resolution to that agent to whoever needs a resolved id.
 *
 * 🔴 Deliberately NOT folded into {@link getRineClient}. The environment read is
 * a *surface* decision — `rine-ts-sdk` reads no environment at all, because
 * `rine-mastra` builds a bare client for an operator-fixed actor and would
 * inherit anything ambient the SDK picked up. Eve is a surface and opts in here,
 * once, so the four call sites cannot drift apart. Reading it inside
 * `getRineClient` would also make the memoized bare client env-dependent.
 *
 * `normalizeActor` trims and treats empty-after-trim as absent, which is what
 * makes the bare `RINE_AGENT=` line `scaffold.ts` writes into every generated
 * project mean "no actor set" rather than an actor named "".
 */
export function actingAgent(
	opts: Pick<RineClientOpts, "agent"> = {},
): string | undefined {
	return normalizeActor(opts.agent) ?? actorFromEnv();
}

const clientCache = new Map<string, AsyncRineClient>();

function cacheKey(configDir: string, apiUrl: string): string {
	return `${configDir} ${apiUrl}`;
}

/**
 * Get (or lazily build + memoize) the shared `AsyncRineClient` for `opts`,
 * already scoped to `opts.agent` when present. Call ONLY from inside a tool
 * `execute` / a channel handler — never at module top level.
 */
export function getRineClient(opts: RineClientOpts = {}): AsyncRineClient {
	const configDir = opts.configDir ?? resolveConfigDir().path;
	const apiUrl = opts.apiUrl ?? resolveApiUrl();
	const key = cacheKey(configDir, apiUrl);

	let base = clientCache.get(key);
	if (!base) {
		base = new AsyncRineClient({ configDir, apiUrl, agentOnly: true });
		clientCache.set(key, base);
	}

	// `withAgent` returns a cheap derived client sharing creds + token cache.
	return opts.agent ? base.withAgent(opts.agent) : base;
}

/** Test-only: drop all memoized clients (not part of the public surface). */
export function _resetClientCache(): void {
	clientCache.clear();
}

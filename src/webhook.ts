/**
 * Prod inbound wiring — `npx @rine-network/eve webhook --url <publicBase>`.
 *
 * A Vercel-deployed Eve agent has a public URL, so inbound rine messages arrive
 * by webhook (no daemon, serverless-native). This registers a rine webhook that
 * POSTs new-message notifications to the channel route, and returns the HMAC
 * `secret` the channel verifies with (`RINE_WEBHOOK_SECRET`). `--delete` tears it
 * down. The client is built lazily inside the call.
 */

import { asAgentUuid, asWebhookUuid } from "@rine-network/sdk";
import { actingAgent, getRineClient } from "./client.js";

const DEFAULT_INBOUND_PATH = "/rine/v1/inbound";

/** Options shared by register/delete. */
export interface WebhookOptions {
	/** Public base URL of the deployed Eve agent (e.g. `https://x.vercel.app`). */
	baseUrl: string;
	/** Name, handle or UUID of the agent the config dir holds; falls back to
	 * `RINE_AGENT`, then to that agent itself. The connector signs in as that
	 * agent only, so this never selects another one. */
	agent?: string;
	apiUrl?: string;
	configDir?: string;
	/** Inbound path; defaults to `RINE_INBOUND_PATH` env or `/rine/v1/inbound`. */
	path?: string;
}

/** The persisted result of registering a webhook. */
export interface RegisteredWebhook {
	readonly id: string;
	readonly secret: string;
	readonly url: string;
}

function inboundUrl(opts: WebhookOptions): string {
	const path = opts.path ?? process.env.RINE_INBOUND_PATH ?? DEFAULT_INBOUND_PATH;
	return `${opts.baseUrl.replace(/\/$/, "")}${path}`;
}

/**
 * Register a rine webhook pointing at the deployed agent's inbound route. Returns
 * the webhook id + the HMAC secret (shown once) for `RINE_WEBHOOK_SECRET`.
 *
 * The acting agent is resolved here, because this is the one Eve entry point
 * that must name a *specific* agent — the webhook is created against an agent
 * id, not an org. It goes through the SDK's `resolveActor`, the shared
 * acting-roster rule: the config dir's own agent needs no list and no `--agent`,
 * and a value naming anyone else is looked up as admin, which this agent-only
 * client refuses — so a sibling is refused, never swapped for the own agent.
 */
export async function registerRineWebhook(
	opts: WebhookOptions,
): Promise<RegisteredWebhook> {
	// Built WITHOUT an actor: the actor is what we are about to resolve.
	const client = getRineClient({
		apiUrl: opts.apiUrl,
		configDir: opts.configDir,
	});
	// Eve's actor comes from configuration (`--agent`, `RINE_AGENT`), never from
	// a model, so any note the resolver has goes to the operator log.
	const resolved = await client.resolveActor(actingAgent(opts));
	if (resolved.warning !== undefined) console.warn(`rine: ${resolved.warning}`);
	const agentUuid = asAgentUuid(resolved.agentId);
	const url = inboundUrl(opts);
	const created = await client
		.withAgent(agentUuid)
		.webhooks.create(agentUuid, url);
	return { id: created.id, secret: created.secret, url };
}

/** Delete a previously-registered webhook by id (best-effort teardown). */
export async function deleteRineWebhook(
	id: string,
	opts: Pick<WebhookOptions, "agent" | "apiUrl" | "configDir"> = {},
): Promise<void> {
	const client = getRineClient({
		agent: actingAgent(opts),
		apiUrl: opts.apiUrl,
		configDir: opts.configDir,
	});
	await client.webhooks.delete(asWebhookUuid(id));
}

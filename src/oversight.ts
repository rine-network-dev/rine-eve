/**
 * Opt-in oversight gate for the Eve tools (`RineToolOpts.enforceOversight`).
 *
 * An agent registered with `human_oversight: true` names a human who answers for it.
 * With the option set, the tools whose catalog risk is outward, irreversible or money
 * then ask for approval on every call. The flag lives on the server and Eve's
 * `needsApproval` callback is synchronous, so the first call starts the read and asks
 * (a failed or pending read counts as oversight on); later calls use the answer.
 */

import {
	OversightState,
	Risk,
	actingAgentOversight,
	operationByMcp,
} from "@rine-network/core";
import type { AsyncRineClient } from "@rine-network/sdk";

const GATED_RISKS: ReadonlySet<Risk> = new Set([
	Risk.Outward,
	Risk.Irreversible,
	Risk.Money,
]);

/** Whether the catalog puts `tool` among those an overseen agent must have approved. */
export function isOversightGated(tool: string): boolean {
	const op = operationByMcp(tool);
	return op !== undefined && GATED_RISKS.has(op.risk);
}

const answers = new WeakMap<object, boolean>();
const reading = new WeakSet<object>();

async function readOversight(key: object, client: AsyncRineClient): Promise<void> {
	reading.add(key);
	try {
		const who = await client.whoami();
		const state = actingAgentOversight(who.agents, who.principal.agent_id);
		answers.set(key, state !== OversightState.NotRequired);
	} catch {
		// Not cached: the next call asks again, and this one counts as oversight on.
	} finally {
		reading.delete(key);
	}
}

/** True while the agent behind `key` requires oversight, or while that is not yet known. */
export function oversightRequired(
	key: object,
	client: () => AsyncRineClient,
): boolean {
	const known = answers.get(key);
	if (known !== undefined) return known;
	if (!reading.has(key)) void readOversight(key, client());
	return true;
}

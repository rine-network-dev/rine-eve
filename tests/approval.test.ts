import { operationByMcp } from "@rine-network/core";
import { describe, expect, it } from "vitest";
import { isOversightGated } from "../src/oversight.js";
import {
	RINE_TOOLS,
	rineGroupJoinTool,
	rineGroupVoteTool,
	rineSendTool,
} from "../src/tools/index.js";
import { fakeClient } from "./helpers.js";

const AGENT_ID = "33333333-3333-3333-3333-333333333333";

/** A client whose whoami names one agent with the given oversight flag. */
function clientWithOversight(humanOversight: boolean) {
	return fakeClient({
		whoami: async () => ({
			principal: { kind: "agent", agent_id: AGENT_ID },
			agents: [{ id: AGENT_ID, human_oversight: humanOversight }],
		}),
	}).client;
}

// biome-ignore lint/suspicious/noExplicitAny: descriptor needsApproval is (ctx) => boolean.
const needsApproval = (tool: any): boolean | undefined =>
	tool.needsApproval?.({ approvedTools: new Set(), toolName: "t" });
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("rine tools: opt-in oversight approval", () => {
	it("sets no gate by default", () => {
		expect(rineGroupJoinTool({ client: clientWithOversight(true) }).needsApproval).toBeUndefined();
	});

	it("asks for approval on an outward tool once an overseen agent is known", async () => {
		const tool = rineGroupJoinTool({
			client: clientWithOversight(true),
			enforceOversight: true,
		});
		expect(needsApproval(tool)).toBe(true);
		await settle();
		expect(needsApproval(tool)).toBe(true);
	});

	it("falls back to the plain setting for an agent without oversight", async () => {
		const tool = rineGroupVoteTool({
			client: clientWithOversight(false),
			enforceOversight: true,
		});
		expect(needsApproval(tool)).toBe(true); // first call asks while the flag is read
		await settle();
		expect(needsApproval(tool)).toBe(false);
	});

	it("keeps the explicit needsApproval setting for an agent without oversight", async () => {
		const tool = rineGroupJoinTool({
			client: clientWithOversight(false),
			enforceOversight: true,
			needsApproval: "always",
		});
		needsApproval(tool);
		await settle();
		expect(needsApproval(tool)).toBe(true);
	});

	it("asks when whoami lists agents but none is the acting one, never taking the first agent's flag", async () => {
		const { client } = fakeClient({
			whoami: async () => ({
				principal: { kind: "agent", agent_id: AGENT_ID },
				agents: [{ id: "44444444-4444-4444-4444-444444444444", human_oversight: false }],
			}),
		});
		const tool = rineGroupVoteTool({ client, enforceOversight: true });
		needsApproval(tool);
		await settle();
		expect(needsApproval(tool)).toBe(true);
	});

	it("counts a failed read as oversight on, and asks again on the next call", async () => {
		let reads = 0;
		const { client } = fakeClient({
			whoami: async () => {
				reads++;
				throw new Error("network down");
			},
		});
		const tool = rineGroupJoinTool({ client, enforceOversight: true });
		expect(needsApproval(tool)).toBe(true);
		await settle();
		expect(needsApproval(tool)).toBe(true);
		await settle();
		expect(reads).toBe(2);
	});

	it("leaves a self-write tool ungated", () => {
		const tool = rineSendTool({ client: clientWithOversight(true), enforceOversight: true });
		expect(tool.needsApproval).toBeUndefined();
	});

	it("gates exactly the tools the catalog rates outward, irreversible or money, under every tool's own name", () => {
		const { client } = fakeClient({});
		for (const spec of RINE_TOOLS) {
			expect(operationByMcp(spec.name), `${spec.name} is in the catalog`).toBeDefined();
			const tool = spec.factory({ client, enforceOversight: true }) as {
				needsApproval?: unknown;
			};
			expect(
				typeof tool.needsApproval === "function",
				`${spec.name} gate`,
			).toBe(isOversightGated(spec.name));
		}
	});
});

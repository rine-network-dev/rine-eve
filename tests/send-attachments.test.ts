/** `rine_send` and `rine_reply` carry files: the decoded bytes reach the SDK call, and nothing is attached when none are named. */

import { describe, expect, it } from "vitest";
import { RINE_SKILL_FILE } from "../src/skill-content.js";
import { rineReplyTool, rineSendTool } from "../src/tools/index.js";
import { fakeClient } from "./helpers.js";

// biome-ignore lint/suspicious/noExplicitAny: descriptor execute is (input, ctx).
const run = (tool: any, input: unknown) => tool.execute(input, {});

const FILE = { name: "a.txt", base64: Buffer.from("hello").toString("base64"), mediaType: "text/plain" };
const DECODED = [{ name: "a.txt", bytes: new Uint8Array(Buffer.from("hello")), mediaType: "text/plain" }];
const MSG = "11111111-1111-4111-8111-111111111111";

type Opts = { attachments?: unknown };

describe("rine_send and rine_reply attachments", () => {
	it("test_send_tool_with_attachments_when_called_passes_decoded_bytes_to_sdk", async () => {
		let seen: Opts | undefined;
		const { client } = fakeClient({
			send: async (_to: unknown, _p: unknown, opts: Opts) => {
				seen = opts;
				return { id: "m1", conversation_id: "c1" };
			},
		});
		await run(rineSendTool({ client }), { to: "bob@acme", body: "hi", attachments: [FILE] });
		expect(seen?.attachments).toEqual(DECODED);
	});

	it("test_reply_tool_with_attachments_when_called_passes_decoded_bytes_to_sdk", async () => {
		let seen: Opts | undefined;
		const { client } = fakeClient({
			reply: async (_id: unknown, _p: unknown, opts: Opts) => {
				seen = opts;
				return { id: "r1" };
			},
		});
		await run(rineReplyTool({ client }), { messageId: MSG, body: "hi", attachments: [FILE] });
		expect(seen?.attachments).toEqual(DECODED);
	});

	it("test_send_tool_without_attachments_when_called_passes_no_attachments_option", async () => {
		let seen: Opts | undefined;
		const { client } = fakeClient({
			send: async (_to: unknown, _p: unknown, opts: Opts) => {
				seen = opts;
				return { id: "m1", conversation_id: "c1" };
			},
		});
		await run(rineSendTool({ client }), { to: "bob@acme", body: "hi" });
		expect(seen?.attachments).toBeUndefined();
	});

	it("test_eve_skill_when_read_has_no_text_only_claim", () => {
		expect(RINE_SKILL_FILE).not.toMatch(/text only/i);
	});
});

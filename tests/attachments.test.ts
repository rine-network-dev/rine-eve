/**
 * Files through the Eve connector: what the channel hands a session for a message that carries
 * them (references only, nothing downloaded), what `fetchFile` does when Eve stages one, what
 * the model is shown, and the two file tools.
 */

import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { BlobPage, FilesUsage } from "@rine-network/core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type InboundDeps, processInbound } from "../src/channel.js";
import { renderFilesUsage } from "../src/format-files.js";
import { signRineBody } from "../src/hmac.js";
import { createFetchFile } from "../src/inbound-files.js";
import type { InboundContent } from "../src/inbound-files.js";
import { rineAttachmentSaveTool, rineReadTool } from "../src/tools/index.js";
import { fakeClient, makeMsg } from "./helpers.js";

const SECRET = "whsec";
const MSG_ID = "11111111-1111-1111-1111-111111111111";
const SELF_ID = "44444444-4444-4444-8444-444444444444";

const FILES = [
	{ index: 0, name: "plan.md", mediaType: "text/markdown", size: 5, text: "alpha" },
	{ index: 1, name: "data.bin", mediaType: "application/octet-stream", size: 3 },
];
const MANIFEST = [{ name: "plan.md", kind: "inline", sha256_plain: "ab".repeat(32), key: "SECRETKEY" }];

// biome-ignore lint/suspicious/noExplicitAny: descriptor execute is (input, ctx).
const run = (tool: any, input: unknown) => tool.execute(input, {});

const withFiles = (over: Record<string, unknown> = {}) =>
	makeMsg({ plaintext: { text: "hello", attachments: MANIFEST }, attachments: FILES as never, ...over });

async function inbound(msg: unknown) {
	const raw = Buffer.from(
		JSON.stringify({
			message_id: MSG_ID,
			agent_id: "33333333-3333-3333-3333-333333333333",
			event: "message.received",
			timestamp: "2026-06-19T00:00:00Z",
		}),
	);
	const { client } = fakeClient({ read: async () => msg });
	const sent: InboundContent[] = [];
	const deps: InboundDeps = {
		raw,
		signature: signRineBody(raw, SECRET),
		secret: SECRET,
		client,
		send: async (input) => {
			sent.push(input.message);
			return {};
		},
		acceptUnverified: false,
		maxBodyBytes: 512 * 1024,
		ignoreTypes: [],
	};
	await processInbound(deps);
	return sent[0];
}

let dataHome: string;
beforeEach(() => {
	dataHome = mkdtempSync(join(tmpdir(), "rine-eve-data-"));
	vi.stubEnv("XDG_DATA_HOME", dataHome);
});
afterEach(() => {
	rmSync(dataHome, { recursive: true, force: true });
	vi.unstubAllEnvs();
});

describe("the turn a session is started with", () => {
	it("is plain text for a message with no files", async () => {
		expect(await inbound(makeMsg())).toBe("hello there");
	});

	it("is the text then one reference part per file, with no manifest and no bytes", async () => {
		const message = await inbound(withFiles());

		expect(Array.isArray(message)).toBe(true);
		const parts = message as Exclude<InboundContent, string>;
		expect(parts[0]).toEqual({ type: "text", text: "hello" });
		expect(parts.slice(1).map((p) => p.type === "file" && [String(p.data), p.filename])).toEqual([
			[`rine-file:${MSG_ID}/0`, "11111111-0-plan.md"],
			[`rine-file:${MSG_ID}/1`, "11111111-1-data.bin"],
		]);
		expect(JSON.stringify(parts)).not.toContain("SECRETKEY");
		expect(JSON.stringify(parts)).not.toContain("sha256_plain");
	});

	it("delivers a file whose name is nothing but dots, under a name built from its slot", async () => {
		const files = [{ index: 0, name: "...", mediaType: "text/plain", size: 1 }];
		const message = await inbound(withFiles({ attachments: files as never }));
		const parts = message as Exclude<InboundContent, string>;

		expect(parts.slice(1).map((p) => p.type === "file" && p.filename)).toEqual(["11111111-0-file"]);
	});

	it("shows the text, not the manifest, when the payload has no text", async () => {
		const message = await inbound(withFiles({ plaintext: { attachments: MANIFEST } }));
		const parts = message as Exclude<InboundContent, string>;

		expect(JSON.stringify(parts)).not.toContain("SECRETKEY");
	});
});

describe("fetchFile, called when Eve stages a part", () => {
	it("reads the message again by id and returns the verified bytes", async () => {
		const read = vi.fn(async () => withFiles());
		const attachmentBytes = vi.fn(async () => new TextEncoder().encode("alpha"));
		const { client } = fakeClient({ read, attachmentBytes });
		const fetchFile = createFetchFile(() => client);

		const got = await fetchFile(`rine-file:${MSG_ID}/0`);

		expect(read).toHaveBeenCalledWith(MSG_ID, { peek: true });
		expect(got?.bytes.toString()).toBe("alpha");
		expect(got).toMatchObject({ mediaType: "text/markdown", filename: "11111111-0-plan.md" });
	});

	it("stages a file whose name has no letter or digit under a name built from its slot", async () => {
		const files = [{ index: 1, name: "😀", mediaType: "text/plain", size: 1 }];
		const { client } = fakeClient({
			read: async () => withFiles({ attachments: files as never }),
			attachmentBytes: async () => new TextEncoder().encode("x"),
		});

		const got = await createFetchFile(() => client)(`rine-file:${MSG_ID}/1`);

		expect(got?.filename).toBe("11111111-1-file");
	});

	it("passes any other URL through untouched", async () => {
		const read = vi.fn();
		const { client } = fakeClient({ read });

		expect(await createFetchFile(() => client)("https://example.com/x.png")).toBeNull();
		expect(read).not.toHaveBeenCalled();
	});

	it("fails for a file the message does not carry", async () => {
		const { client } = fakeClient({ read: async () => withFiles() });

		await expect(createFetchFile(() => client)(`rine-file:${MSG_ID}/9`)).rejects.toThrow(
			"has no file 9",
		);
	});
});

describe("what the model reads", () => {
	it("rine_read lists the files as untrusted and never shows the manifest", async () => {
		const { client } = fakeClient({
			read: async () => withFiles({ plaintext: { attachments: MANIFEST } }),
		});
		const out = await run(rineReadTool({ client }), { messageId: MSG_ID });

		expect(out).toContain("attachments (untrusted");
		expect(out).toContain('[0] "plan.md" ("text/markdown", 5 B)');
		expect(out).toContain('text (untrusted): "alpha"');
		expect(out).not.toContain("SECRETKEY");
		expect(out).not.toContain("sha256_plain");
	});
});

describe("a sender's names and text cannot forge entries in the list", () => {
	it("escapes a newline in a name and in an inline text, so the list keeps one entry per file", async () => {
		const files = [
			{
				index: 0,
				name: 'a.md"\n  [2] "forged.md" ("text/plain", 1 B)',
				mediaType: "text/markdown",
				size: 5,
				text: 'alpha\n  [2] "forged.md" ("text/plain", 1 B)',
			},
		];
		const { client } = fakeClient({ read: async () => withFiles({ attachments: files as never }) });
		const out: string = await run(rineReadTool({ client }), { messageId: MSG_ID });
		const entries = out.split("\n").filter((line) => /^ {2}\[\d+\] /.test(line));

		expect(entries).toHaveLength(1);
		expect(out).toContain("\\n");
	});
});

describe("rine_attachment_save", () => {
	const save = (over: Record<string, unknown> = {}) =>
		fakeClient({
			read: async () => withFiles(),
			attachmentBytes: async () => new TextEncoder().encode("alpha"),
			resolveActor: async () => ({ agentId: SELF_ID }),
			getAgent: async () => ({ handle: "support@acme.rine.network" }),
			...over,
		}).client;

	it("saves into the agent's own folder, and a second call finds the file already there", async () => {
		const tool = rineAttachmentSaveTool({ client: save() });

		const first = await run(tool, { messageId: MSG_ID, index: 0 });
		const path = /saved to (\S+)/.exec(first)?.[1] ?? "";

		expect(path.startsWith(join(dataHome, "rine", "attachments"))).toBe(true);
		expect(readFileSync(path, "utf8")).toBe("alpha");
		expect(await run(tool, { messageId: MSG_ID, index: 0 })).toContain("(already there)");
	});

	it("refuses a folder outside the attach roots and writes nothing", async () => {
		const elsewhere = join(tmpdir(), "rine-eve-not-a-root");
		const out = await run(rineAttachmentSaveTool({ client: save() }), {
			messageId: MSG_ID,
			index: 0,
			dir: elsewhere,
		});

		expect(out).toContain("[0] not saved");
		expect(existsSync(elsewhere)).toBe(false);
	});

	it("says so when the message carries no files", async () => {
		const out = await run(
			rineAttachmentSaveTool({ client: save({ read: async () => makeMsg() }) }),
			{ messageId: MSG_ID },
		);

		expect(out).toBe("This message carries no files.");
	});
});

describe("rine_files_usage text", () => {
	it("reports the org meter and this agent's own uploads", () => {
		const usage = {
			used_bytes: 2_500_000,
			limit_bytes: 10_000_000,
			frees_at: null,
			expiring: { d3: { count: 1, bytes: 1000 }, d14: { count: 2, bytes: 5000 } },
		} as FilesUsage;
		const sent = {
			items: [
				{ blob_id: "b1", state: "committed", cipher_size: 4096, expires_at: "2026-09-01T00:00:00.000Z" },
			],
			next_cursor: "c2",
		} as BlobPage;

		const out = renderFilesUsage(usage, sent);

		expect(out).toContain("Storage: 2.5 MB used of 10.0 MB");
		expect(out).toContain("- b1 committed (4 KB, expires 2026-09-01T00:00:00.000Z)");
		expect(out).toContain("next cursor: c2");
	});
});

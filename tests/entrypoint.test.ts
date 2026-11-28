// entrypoint-smoke: bin:@rine-network/eve:rine-eve
//
// The shipped `rine-eve` binary run as a process: a bare call prints the usage and exits 0, and
// `init`, the first command of the README quickstart, scaffolds a project from the built dist.
// `onboard`, `webhook` and `relay` need a server and are not driven here; `onboard` shares its
// flow with rine-mastra's smoke (rine-mastra/tests/entrypoint.test.ts).
// scripts/check-entrypoint-smoke.py requires this declaration for every bin.
import { execFile } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const run = promisify(execFile);
const BIN = fileURLToPath(new URL("../bin/cli.js", import.meta.url));

let workdir: string;

beforeAll(() => {
	workdir = mkdtempSync(join(tmpdir(), "rine-eve-entrypoint-"));
});

afterAll(() => rmSync(workdir, { recursive: true, force: true }));

function eve(...args: string[]) {
	return run(process.execPath, [BIN, ...args], {
		cwd: workdir,
		env: { PATH: process.env.PATH ?? "" },
	});
}

describe("rine-eve binary", () => {
	it("with no arguments prints the usage and exits 0", async () => {
		const { stdout, stderr } = await eve();
		expect(stdout).toContain("Usage: npx @rine-network/eve <command>");
		expect(stderr).toBe("");
	});

	it("init with no flags scaffolds the channel, tools and skill and exits 0", async () => {
		const { stdout, stderr } = await eve("init");
		expect(stdout).toContain("wrote");
		expect(existsSync(join(workdir, "agent", "channels", "rine.ts"))).toBe(true);
		expect(stderr).toBe("");
	});
});

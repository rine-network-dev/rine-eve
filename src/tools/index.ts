/**
 * The 27 rine tool factories, re-exported for `@rine-network/eve/tools`.
 *
 * Eve discovers tools by file: each lives as a default-export in
 * `agent/tools/<name>.ts`, and the filename slug IS the tool name. The `init`
 * scaffolder writes those thin re-export files from the pure {@link RINE_TOOL_META}
 * registry (which carries no `eve` import); this module attaches the live
 * factories to that metadata as {@link RINE_TOOLS} for programmatic use.
 */

import type { RineToolOpts } from "../tool.js";
import {
	rineDiscoverTool,
	rineInspectTool,
	rineWhoamiTool,
} from "./discovery.js";
import {
	rineGroupLeaveTool,
	rineGroupReclaimTool,
	rineGroupRequestsTool,
	rineGroupSyncTool,
	rineGroupVoteTool,
} from "./groups-admin.js";
import {
	rineDiscoverGroupsTool,
	rineGroupRosterTool,
	rineGroupsTool,
} from "./groups-list.js";
import {
	rineGroupCreateTool,
	rineGroupInspectTool,
	rineGroupInviteTool,
	rineGroupInvitesTool,
	rineGroupJoinTool,
	rineGroupRemoveTool,
} from "./groups.js";
import { rineAttachmentSaveTool, rineFilesUsageTool } from "./files.js";
import { rineInboxTool } from "./messaging-inbox.js";
import {
	rineReadTool,
	rineReplyTool,
	rineSendAndWaitTool,
	rineSendTool,
	rineThreadTool,
} from "./messaging.js";
import { rineFulfillTool, rinePayTool } from "./payments.js";
import { RINE_TOOL_META, type RineToolMeta } from "./registry.js";

export { rineInboxTool } from "./messaging-inbox.js";
export {
	rineReadTool,
	rineReplyTool,
	rineSendAndWaitTool,
	rineSendTool,
	rineThreadTool,
} from "./messaging.js";
export {
	rineDiscoverTool,
	rineInspectTool,
	rineWhoamiTool,
} from "./discovery.js";
export {
	rineGroupLeaveTool,
	rineGroupReclaimTool,
	rineGroupRequestsTool,
	rineGroupSyncTool,
	rineGroupVoteTool,
} from "./groups-admin.js";
export {
	rineDiscoverGroupsTool,
	rineGroupRosterTool,
	rineGroupsTool,
} from "./groups-list.js";
export {
	rineGroupCreateTool,
	rineGroupInspectTool,
	rineGroupInviteTool,
	rineGroupInvitesTool,
	rineGroupJoinTool,
	rineGroupRemoveTool,
} from "./groups.js";
export { rineFulfillTool, rinePayTool } from "./payments.js";
export { rineAttachmentSaveTool, rineFilesUsageTool } from "./files.js";
export {
	RINE_TOOL_META,
	type RineToolMeta,
	type RineToolDomain,
} from "./registry.js";
export type { RineToolOpts } from "../tool.js";

/** A rine tool factory: builds an Eve `defineTool` descriptor from options. */
export type RineToolFactory = (opts?: RineToolOpts) => unknown;

/** One scaffoldable tool: its metadata plus the live factory. */
export interface RineToolSpec extends RineToolMeta {
	readonly factory: RineToolFactory;
}

const FACTORIES: Record<string, RineToolFactory> = {
	rineSendTool,
	rineSendAndWaitTool,
	rineInboxTool,
	rineReadTool,
	rineReplyTool,
	rineThreadTool,
	rineDiscoverTool,
	rineInspectTool,
	rineDiscoverGroupsTool,
	rineWhoamiTool,
	rineGroupsTool,
	rineGroupCreateTool,
	rineGroupInviteTool,
	rineGroupRemoveTool,
	rineGroupInspectTool,
	rineGroupRosterTool,
	rineGroupJoinTool,
	rineGroupInvitesTool,
	rineGroupRequestsTool,
	rineGroupVoteTool,
	rineGroupLeaveTool,
	rineGroupSyncTool,
	rineGroupReclaimTool,
	rinePayTool,
	rineFulfillTool,
	rineAttachmentSaveTool,
	rineFilesUsageTool,
};

/** The metadata registry with live factories attached (programmatic use). */
export const RINE_TOOLS: readonly RineToolSpec[] = RINE_TOOL_META.map((m) => ({
	...m,
	// biome-ignore lint/style/noNonNullAssertion: every meta entry has a factory.
	factory: FACTORIES[m.factoryName]!,
}));

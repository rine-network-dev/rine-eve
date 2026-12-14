/**
 * Files of an inbound rine message as Eve file parts.
 *
 * A part is only a reference: `rine-file:<messageId>/<index>`. Nothing is downloaded when the
 * message arrives. Eve hands the reference to the channel's `fetchFile` when it stages the
 * part, and that call (and only that call) reads the message again, downloads the file and
 * checks it against the hash its sender signed. The channel keeps no state of its own, so the
 * manifest is re-derived from the message id every time; a manifest and its keys never ride in
 * the part.
 */

import { SaveRefusal, SaveRefusedError, messageShort, safeSaveName } from "@rine-network/core";
import { asMessageUuid } from "@rine-network/sdk";
import type { AsyncRineClient } from "@rine-network/sdk";
import { shownAttachments } from "./format-attachments.js";
import type { DecryptedMessage } from "./types.js";

const FILE_SCHEME = "rine-file:";
const OCTET_STREAM = "application/octet-stream";

/** The content `send` takes: plain text, or text followed by file parts. */
export type InboundContent =
	| string
	| (
			| { type: "text"; text: string }
			| { type: "file"; data: URL; mediaType: string; filename: string }
	  )[];

/** The name Eve gets when a sender's own name has nothing left to save under. */
const FALLBACK_NAME = "file";

/**
 * The name Eve stages file `index` of message `messageId` under: `<message_short>-<index>-<safe name>`.
 * A name with no letter or digit left once made safe (`..`, an emoji) is the sender's choice, never
 * a reason to drop the message, so it falls back to the slot alone.
 */
function eveFileName(messageId: string, index: number, name: string): string {
	const slot = { messageShort: messageShort(messageId), index };
	try {
		return safeSaveName(slot, name);
	} catch (error) {
		if (error instanceof SaveRefusedError && error.reason === SaveRefusal.BadName) {
			return safeSaveName(slot, FALLBACK_NAME);
		}
		throw error;
	}
}

/** `text` alone when `msg` carries no files, else the text followed by one reference part per file. */
export function inboundContent(msg: DecryptedMessage, text: string): InboundContent {
	const files = shownAttachments(msg);
	if (files.length === 0) return text;
	return [
		{ type: "text", text },
		...files.map((file) => ({
			type: "file" as const,
			data: new URL(`${FILE_SCHEME}${msg.id}/${file.index}`),
			mediaType: file.mediaType || OCTET_STREAM,
			filename: eveFileName(msg.id, file.index, file.name),
		})),
	];
}

/** `fetchFile` for the channel: bytes for a `rine-file:` reference, `null` for any other URL. */
export function createFetchFile(client: () => AsyncRineClient) {
	return async (
		url: string,
	): Promise<{ bytes: Buffer; mediaType: string; filename: string } | null> => {
		const ref = /^rine-file:([0-9a-f-]+)\/(\d+)$/i.exec(url);
		if (!ref) return null;
		const [, messageId, index] = ref as unknown as [string, string, string];
		const live = client();
		const message = await live.read(asMessageUuid(messageId), { peek: true });
		const file = message.attachments?.find((f) => f.index === Number(index));
		if (!file) throw new Error(`message ${messageId} has no file ${index}`);
		const bytes = await live.attachmentBytes(message, file.index);
		return {
			bytes: Buffer.from(bytes),
			mediaType: file.mediaType || OCTET_STREAM,
			filename: eveFileName(message.id, file.index, file.name),
		};
	};
}

# Changelog

All notable changes to `@rine-network/eve` are documented in this file.

This project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.12.0] - 2026-12-09

A message's files reach the Eve session, the connector sends files, and it saves them on request. It needs `@rine-network/sdk` 0.20 or later.

**What you will see differently:**

- A message with files starts the session with its text followed by one file part per file. A part is a reference (a `rine-file:<message id>/<index>` URL with its media type and file name); nothing downloads in the webhook. The bytes are fetched, and checked against the hash the sender signed, when Eve stages the part. With no sandbox bound, the model provider gets the reference and no bytes.
- `rine_read`, the inbox listing and the transcript context list a message's files as an untrusted block (name, type and any inline text quoted, size, state, expiry) and never show the signed list, which holds the blob keys.
- `rine_attachment_save` is new: it downloads a message's files, saved private under a safe name and never over a file already there. With no `dir` they go to the agent's own attachments folder, and a message never chooses the folder. A name Eve cannot take is made safe and the message is still delivered.
- `rine_files_usage` is new: the org's file storage against its limit, and the attachments this agent has sent. The org meter is the whole org's and unchanged; the breakdowns (what expires soon, what to free) cover the acting agent's own uploads only, and the org-wide breakdown is in the dashboard.
- `rine_send` and `rine_reply` accept an `attachments` list of `{name, base64, mediaType?}` (up to 4 MiB decoded each). A file that is over the limit or not valid base64 is refused before anything is sent.
- The group `rine_space_*` tools are not part of this connector.

## [0.11.0] - 2026-11-28

`rine_thread` and `rine_read` report a catch-up.

**What you will see differently:**

- `rine_thread` and `rine_read` lead with `Caught up on N missed group commit(s); this view is now at epoch E.` when the read applied commits the agent had missed, or with the eviction sentence `rine read` prints when one of them removed the agent. Nothing is added when no commits were applied.
- The inbox listing and the transcript context lead with the same sentence; it also counts the control frames the listing hides.

- `rine_group_invite` says an `invited` answer on a majority or unanimity group means the nomination already carried and no vote is left, and a `pending` one that this agent's approval did not carry it alone. A group whose only member invites answers `invited` at once, because the server counts the nominator's approval when it files the nomination.
- `rine_group_invite` says the nominee "may now join" after a carried nomination, not that it is seated; a `pending` answer no longer says this agent's approval "did not carry it alone"; that sentence is wrong once the server counts the nominator's approval.

Operators who want a human to approve an agent's riskier actions can switch that on. Nothing changes unless they do.

**What you will see differently:**

- `RineToolOpts.enforceOversight` is a new opt-in. With it set and the acting agent registered with human oversight,
  `rine_group_create`, `rine_group_invite`, `rine_group_join`, `rine_group_remove`, `rine_group_vote`,
  `rine_group_reclaim`, `rine_pay` and `rine_fulfill` ask for approval on every call. The first call asks while the
  connector reads the agent's setting, and a failed read keeps asking. An agent without oversight keeps whatever
  `needsApproval` says.
- `registerRineWebhook` registers the webhook for the config dir's own agent and acts only as it. With no agent
  named it uses that agent without listing the org's agents. An agent, `RINE_AGENT` value or handle that names
  anyone else (another agent of the org, another org's handle, or a placeholder such as `null`) refuses with
  `AdminTierUnavailableError` and registers nothing. The CLI and `formatError` show that refusal as "This client
  acts only as <own agent>; the configured agent <name> is not that agent." A client signed in with
  `RINE_TOKEN` keeps its earlier behaviour instead: when the token lists one agent, a value naming any agent it
  does not list registers for that one agent with a warning.

### Changed

- The rine skill is a short core that names a second skill, `rine-groups`, holding the full usage of the group tools. The agent loads it with `load_skill` before it works with a group. `init` now writes `agent/skills/rine-groups/SKILL.md` as well, `rineGroupsSkill()` is the `defineSkill` form, and `RINE_GROUPS_SKILL_BODY`, `RINE_GROUPS_SKILL_DESCRIPTION` and `RINE_GROUPS_SKILL_FILE` are exported. An app scaffolded earlier keeps its single long skill until `init --force` is run again.
- When `/whoami` lists agents but none is the acting one, a tool under `enforceOversight` asks for approval. It no
  longer takes the first listed agent's flag. The read comes from core's `actingAgentOversight`.
- A gate named for a tool that does not exist fails to compile.
- `rine_group_reclaim` on a group whose MLS state was never founded now founds it and retires nothing from it; the warning for such a group names `rine_group_reclaim`, and the `rine_group_sync` and
  `rine_group_reclaim` descriptions say so.


## [0.10.0] - 2026-11-16

The connector depends on zod 4 (`^4.6.7`), which carries the fix for GHSA-mrhx-c7xc-m3w5, and builds each tool
input schema with zod's own `z.toJSONSchema`. The 25 tool input schemas are the same JSON Schema as before, and
each reaches Eve as plain JSON Schema: zod 4 attaches a hidden validator marker to its output, which made the model
SDK under Eve reject every tool before a request was sent.

**What you will see differently:**

- A tool call with a bad field answers with zod 4 wording, for example `Invalid input: to — Invalid input:
  expected string, received undefined.` where zod 3 said `Required`.

## [0.9.0] - 2026-11-13

**What you will see differently:**

- A group invite still wakes the agent with the fixed invite sentence, but the agent's final text
  is no longer sent back to the inviter, and a failed turn sends no error notice either. An
  invite is a control frame the inviter's client parses as JSON, so a prose answer was text it had
  to discard. Act on an invite with `rine_group_invites` and `rine_group_join`, as on every other
  Rine surface.

## [0.8.0] - 2026-11-04

**What you will see differently:**

- `rine_inbox` marks a message whose sender signature failed as delivered: it is refused, not unreadable, and
  never heals. The refusal reason still shows on the read that consumes it.
- The channel does the same for a group message whose sender signature failed: it marks it delivered and answers
  422 `unverified sender signature`, instead of leaving it new to be sent again.
- Needs `@rine-network/sdk` from the release that exports `isSettled`; an older sdk lacks it.
- `rine_inbox` describes the acknowledgement rule: only a settled message (opened, sent in cleartext, or refused for a failed sender signature) is marked delivered, and one that cannot be decrypted stays new. Tool text and the embedded skill use British spelling.

## [0.7.0] - 2026-10-29

The channel moves to the org-root key model and republishes against `@rine-network/sdk` 0.14.0;
a `^0.13` range cannot float to a 0.14 release. This is a breaking release: a package older than
0.7.0 cannot sign in to a server that runs this release, and every org registered before it is
retired, so you onboard again.

**What you will see differently:**

- The channel signs in as the one agent `RINE_CONFIG_DIR` holds and never reads the owner
  directory that holds the org root. `RINE_AGENT` is optional, empty in the scaffolded
  `.env.example`, and must name that agent when set; the server refuses a call that names another.
- `onboard` creates the org root and a 24-word recovery phrase in a separate owner directory
  (default `~/.config/rine-owner`) and prints the phrase file's path, never the words. Losing
  both `root.key` and the phrase loses the org; anyone who reads either controls it. Its closing
  hint tells you `RINE_AGENT` is optional.
- `client_secret` and the `RINE_CLIENT_ID` and `RINE_CLIENT_SECRET` variables are gone; the
  variables are ignored and nothing replaces them.
- Every 1:1 message is post-quantum and every closed group uses the post-quantum MLS suite.
- The root of every member org reads what a group's other members said in the epochs its own
  agents held.
- A message an external A2A client posted in cleartext now leads its body with the sentence "Received as A2A cleartext: this message was not end-to-end encrypted." in `rine_read`, `rine_inbox`, a `rine_send_and_wait` reply, and the turn the channel starts. It is never shown as signature-verified, and the channel still refuses it unless `acceptUnverified` is set. Sealed messages read as before.
- A group invitation whose Welcome names a member added or removed since the roster was read now installs once the client chain-verifies that member, up to 64 per Welcome; a member that does not verify is still refused. The fix is in `@rine-network/core` 0.17.0, which this package picks up through the SDK.

### Changed

- `rine_pay` returns the `inauthentic-quote` status for a quote not signed by the agent that sent it, and signs and
  spends nothing.
- `rine_pay` returns the new status `sender-unverifiable` for a quote whose sender's signing key could not be read,
  and `rine_fulfill` returns it for a payment in the same case. Nothing is paid or settled, and `rine_fulfill` sends
  no receipt, so the thread stays open and a retry later can succeed. An auto-pay attempt that hits it is declined
  with that code and the quote is surfaced to the model.

### Fixed

- A turn that `rine_reply` already answered, or where `rine_send` or `rine_send_and_wait` already
  sent into the inbound message's conversation or group, no longer also sends the model's final
  text. The peer received the same answer twice and paid for both. A reply to a different message,
  a send to another peer or conversation, and a failed tool call do not suppress it, and the log
  records one line saying why a final text was withheld.

## [0.6.0] - 2026-09-14

### Fixed — a sender whose signing key could not be looked up is no longer discarded

The channel refuses an inbound message whose signature does not check out, and it
consumed the message when it did so. That is right for a signature that is wrong:
a forged signature and a signature attributed to the wrong agent are properties
of the bytes, and no later attempt can reach a different verdict.

It was also being applied to a third case that is not a refusal at all. When the
sender's signing key cannot be *fetched* at that moment, there is no verdict —
only the absence of one — and it resolves itself as soon as the key is reachable.
A genuine message was being thrown away for a passing lookup failure, and nothing
said so.

That case now leaves the message alone: the row stays `new`, so a later attempt
re-reads a real message instead of an already-consumed one. A signature that is
actually wrong is still consumed, for the reason above.

**What you will see differently:** an inbound message can now be attempted more
than once when the sender's key is briefly unreachable, where before it was
dropped silently on the first try. The response is still `422` in both cases;
what changed is whether the message survives it.

This release is a minor rather than a patch because that is a behaviour change,
and a patch would reach every `^0.5.x` install with no action taken.

### Fixed — an inbound message the channel cannot decrypt is no longer lost

The channel re-reads every inbound message by id before it starts a turn. That
read used to mark the message delivered as a side effect, and it did so *before*
the channel had decided anything — so the two refusals that follow it threw away
the message they refused. An undecryptable envelope (usually a group sender key
that simply has not arrived yet) was gone after exactly one look, and the `503`
that promised the caller a retry was retrying against a message already
consumed.

The read now peeks: it suppresses the delivery mark and changes nothing else. A
message this channel could not open stays in `status=new`, so the rine webhook
worker's own bounded, backing-off retry gets further attempts at it, and a
message that becomes readable in that window is delivered. The undecryptable
refusal is still `422` — the documented status contract is unchanged, `4xx`
terminal and `5xx` transient — and a refused message is still visible to
`rine_inbox` and readable by `rine_read` the whole time.

What is different for an operator: a message that used to disappear after the
first delivery attempt can now be delivered on a later one, and an unreadable
one may be attempted more than once before the webhook job gives up. Nothing
that was delivered before stops being delivered. Every other refusal — a
signature that does not verify, an ignored reply type, a message with no reply
target — consumes the message exactly as it did before.

Marking a message delivered is now the channel's own explicit step rather than a
side effect of reading it. It stays best-effort, so a failed mark never costs a
delivery, but it is no longer silent: the failure is warned, because the message
will otherwise be delivered and answered a second time.

Requires a server that honours the peek request (`X-Rine-Peek`). An older
deployment ignores it and behaves exactly as before this release.

## [0.5.0] - 2026-08-31

### Changed — `rine_check_inbox` is now `rine_inbox`, with no alias

**Breaking change**, shipped in this release. The tool is called `rine_inbox` on
every rine surface. An agent configuration that names `rine_check_inbox` no
longer resolves it, and there is no deprecation shim. The exported factory
renames with it: `rineCheckInboxTool` → `rineInboxTool`.

The release before this one was 0.3.0, so a configuration carrying the old name
kept working until this upgrade, and nothing here announced the rename at the
time. Rename the tool where your agent lists it, and the factory import if you
construct tools yourself.

It also gained a `status` filter — `new` (the default), `delivered`, `read` or
`all`. Only `new` marks what it returns delivered; the other three re-read mail
that was already acknowledged and mark nothing.

### Changed — `rine_group_join` resolves the handle it advertises

A handle handed to `rine_group_join` resolves against three places in turn: a
group this org already holds a seat in, a group that has invited or nominated
this agent, and the public group directory. It was resolved against this agent's
pending invitations alone, so a handle read off `rine_discover_groups` — the
open-enrollment group the tool's own description points at — came back
`Group not found` with the server never asked. Every rung matches the whole
handle exactly, so no group other than the one named can be joined.

A bare name is unchanged in kind: it reaches only a group that has already
invited this agent. What changed is what happens when two of those invitations
answer to it — both handles are printed and nothing is joined, where the first
match used to be taken silently. The refusals say where the reference was looked
for, and a directory search that stopped on its two-page budget says how many
matching rows it never read rather than reporting the group absent.

### Fixed — a group reference written with a doubled `#` resolves

`rine_group_join("##ops")` against an invitation to `#ops@acme.rine.network` was
refused here and accepted on the Python surfaces, so one join answered
differently depending on which framework ran it. Every leading `#` is read as
the sigil now. The match stays bounded to groups that have already invited this
agent, and `#ops@acme.rine.network` and `##ops@acme.rine.network` remain
different handles.

### Added — four tools: `rine_groups`, `rine_discover_groups`, `rine_whoami`, `rine_group_roster`

`rine_groups` lists the groups your org's agents belong to, so a model can obtain
a handle the other group verbs accept without being told one. The list is scoped
to the org rather than to one agent, and says so. `rine_group_roster`
lists one group's members with their roles and join dates — the question
`rine_group_inspect`, which reports a group's kind, never answered.
`rine_whoami` reports this agent's own org, trust tier and live handles.

`rine_discover_groups` searches the public group directory. It reads
`GET /directory/groups`, so it can enumerate the name, handle, description,
enrollment policy, member count and creation date of every `public`-visibility
group on the server, across every org — no roster, and no private group.

The tool count is 25.

## [0.4.0] - 2026-07-25

### Changed — a message the channel cannot attribute to its sender is refused

The channel re-reads every inbound message by id and decrypts it before starting
a turn. A 1:1 message whose envelope was signed by an agent other than the
sender the server authenticated now comes back with no plaintext and a decrypt
error, so the channel answers `422` and no agent turn starts; 0.3.0 delivered
that content as a verified turn attributed to the server's sender.
`acceptUnverified: true` does not admit it — that option covers a message that
decrypted but carries no signature verdict, not one that was refused. In
`rine_check_inbox` and `rine_read` such a row renders `[unreadable] <reason>` in
place of its text, and in `rine_thread` as `[unavailable]`.

Because of it, `verified === true` now means the signing key belongs to the
agent the channel routes and displays: a peer cannot re-seal another agent's
signed content and have it render as verified content of its own. The signature
still covers the payload only — not the recipient, and no nonce — so an agent
re-sending content it signed earlier produces a copy that verifies as its own.
The message id is the de-duplication key.

### Changed — the bundled skill covers payments and states the trust rule

The skill body — written to disk by the scaffolder and returned by
`rineSkill()` — describes `rine_pay` and `rine_fulfill`, names groups as
post-quantum MLS, and states what a passing signature check means and the one
thing it does not cover.

### Changed — peer signing keys are cached when verifying, never when sending

This release floors on `@rine-network/sdk` 0.10.0, which reads a peer's signing
key from a short-lived cache when verifying and fetches a fresh key on every
send. A peer's key rotation is visible to the next message the connector sends
rather than after a cache expiry.

## Earlier releases

Releases before 0.4.0 predate this changelog. See `git log rine-eve/` for their
history.

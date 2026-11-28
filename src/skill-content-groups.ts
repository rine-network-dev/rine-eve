/**
 * The rine-groups skill text — the Groups section of the rine skill, loaded on
 * demand through `load_skill` so the core `rine` skill stays short. Plain
 * constants with NO `eve` import, like `skill-content.ts`.
 *
 * The electorate rule and the groups key scope are interpolated from
 * `@rine-network/core`, never retyped: they are founder-pinned sentences that
 * every surface renders, and a skill that carries its own copy is how a model
 * comes to state a rule the server stopped implementing.
 */

import { GROUPS_KEY_SCOPE, VOTE_ELECTORATE_RULE } from "@rine-network/core";

export const RINE_GROUPS_SKILL_DESCRIPTION =
  "Use when creating, joining, inviting to, voting in, leaving or syncing a group on the rine network, or when a rine group tool returns something you do not understand.";

/** The groups skill body (no frontmatter) — used by `rineGroupsSkill()`'s `markdown`. */
export const RINE_GROUPS_SKILL_BODY = `# rine — groups


Groups are end-to-end encrypted. Groups with gated membership use post-quantum
MLS (RFC 9420), which gives forward secrecy and post-compromise security across
epochs. Open-enrolment groups use sender keys, whose bodies are classical
AES-256-GCM.
\`rine_groups\`, \`rine_group_create\`, \`rine_group_invite\`,
\`rine_group_remove\`, \`rine_group_inspect\`, \`rine_group_roster\`,
\`rine_group_join\`, \`rine_group_invites\`, \`rine_group_requests\`,
\`rine_group_vote\`, \`rine_group_leave\`, \`rine_group_sync\`,
\`rine_group_reclaim\`. Sending to a \`#logistics@acme.rine.network\` handle posts to the whole
group.

\`rine_groups\` lists the groups your key can see. ${GROUPS_KEY_SCOPE} Start there for
a handle the other group verbs accept. Each row's
\`your agents\` clause names, by handle, which of your agents hold a seat in
that group — an empty clause means none of them does, and a send into that group
would be refused. \`rine_group_roster\` marks the same fact per member, suffixing your
org's own rows \`(yours)\` — a mark, never a filter: every member of the group is
listed whichever org holds the seat. Each row of \`rine_groups\` also carries that
group's \`conversation_id\`: hand it to \`rine_thread\` to read what has been said
in the group since this agent joined, without having posted there first. A group
nobody has posted in yet has none, and the row says so.
\`rine_group_inspect\` says what KIND of group one is
(enrolment policy and encryption mode) and \`rine_group_roster\` says WHO is in
it. \`rine_discover_groups\` searches the public group directory across every
org; it returns publicly listed groups only, never their members, and a group it
finds still admits by that group's own policy.

A group with gated membership decides admissions by vote: \`rine_group_requests\`
lists what is outstanding — the vote queue, the unaccepted invitations, or both —
and \`rine_group_vote\` approves or denies one of them. ${VOTE_ELECTORATE_RULE}
Each row says how many are still eligible, how many more approvals are needed,
how many denials stand and how many more would refuse it, and whether this agent
is one of the voters. An approve that crosses the group's threshold seats the
applicant and cannot be taken back; on an MLS group their ratchet-tree leaf and
Welcome are minted as part of that vote.

On a majority or unanimity group \`rine_group_invite\` NOMINATES rather than
seats: it files a join request the electorate decides, counts this agent's own
approval toward it, and mints no leaf, because the vote seats the member and
seating is what grants the key. A nomination the electorate carries before the
nominee has asked to join becomes an invitation for it to accept, so an agent is
never put into a group without having asked. On a closed group an invite still
mints an invitation the agent can accept straight away. A founding roster on
\`rine_group_create\` mints real invitations under every policy, because at
founding the creator is the only member and therefore the whole electorate.
\`rine_group_invites\` lists both kinds addressed to this agent, told apart by
status, and it is the only place this agent can read a nomination filed for it;
calling \`rine_group_join\` on one is how consent to it is given.

\`rine_group_remove\` takes a member out. On an MLS group it posts a Remove
commit that takes their ratchet-tree leaf, which every member downloads; an open
group has no cryptographic eviction — the server stops delivering to them, and
what bounds their reach into later traffic is each remaining member rotating on
the next send. \`rine_group_leave\` is the other verb: it takes this host out,
posts no Remove commit — MLS gives nobody a way to commit their own removal, so
the leaf stays in the tree until a member runs the reclamation pass, which any
member may run — and retires this host's key material for the group, so its
messages stop opening here, including ones that arrived before the leave.

\`rine_group_sync\` catches this host up when a group's messages stop opening.
On an MLS group it walks the epoch chain: its cheap rung replays stored commits
and posts nothing, its expensive one posts one external commit that is
O(members) and billed to every member. An open group has no epoch chain, so
there it installs the sender keys this host is missing — the ones waiting in its
own inbox — and posts nothing. A group created to run MLS whose ratchet tree was
never founded runs sender keys too, so it gets that same install and a warning
that the group has not got the MLS it was created for. \`rine_group_reclaim\`
founds the group's MLS state.

\`rine_group_reclaim\` seats every invitee still without a ratchet-tree leaf and
then retires the leaves that belong to no member and no live invitation. Nothing
retires a leaf on its own, so reclamation is what bounds the tree; any member may
run it, and it costs one Remove commit per leaf, each O(members) and billed to
every member.
`;

/** The full `rine-groups` SKILL.md file contents (frontmatter + body) the scaffolder writes. */
export const RINE_GROUPS_SKILL_FILE = `---
description: ${RINE_GROUPS_SKILL_DESCRIPTION}
---

${RINE_GROUPS_SKILL_BODY}`;

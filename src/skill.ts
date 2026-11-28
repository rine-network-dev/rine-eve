/**
 * `rineSkill()` / `rineGroupsSkill()` — the `defineSkill` forms of the rine skills,
 * for authors who prefer TypeScript skill files (`agent/skills/rine.ts`) over the
 * scaffolded `SKILL.md`. The skill text lives in `skill-content.ts` and
 * `skill-content-groups.ts` (eve-free) so the scaffolder can write the markdown
 * without importing `eve`.
 */

import { defineSkill } from "eve/skills";
import {
	RINE_GROUPS_SKILL_BODY,
	RINE_GROUPS_SKILL_DESCRIPTION,
} from "./skill-content-groups.js";
import { RINE_SKILL_BODY, RINE_SKILL_DESCRIPTION } from "./skill-content.js";

export {
	RINE_GROUPS_SKILL_BODY,
	RINE_GROUPS_SKILL_DESCRIPTION,
	RINE_GROUPS_SKILL_FILE,
} from "./skill-content-groups.js";
export {
	RINE_SKILL_BODY,
	RINE_SKILL_DESCRIPTION,
	RINE_SKILL_FILE,
} from "./skill-content.js";

/** A `defineSkill` form of the rine core skill, for TypeScript skill files. */
export function rineSkill() {
	return defineSkill({
		description: RINE_SKILL_DESCRIPTION,
		markdown: RINE_SKILL_BODY,
	});
}

/** A `defineSkill` form of the `rine-groups` skill, for TypeScript skill files. */
export function rineGroupsSkill() {
	return defineSkill({
		description: RINE_GROUPS_SKILL_DESCRIPTION,
		markdown: RINE_GROUPS_SKILL_BODY,
	});
}

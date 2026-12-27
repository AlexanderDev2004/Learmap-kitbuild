import { Schema } from "effect";

import { NonEmpty } from "./validation-schemas";

export type StudyGroupKey = "experiment" | "control";

/**
 * Per-study-group segmentation design on an assignment: each group builds the
 * concept map through the configuration mapped to it. A missing group keeps
 * the legacy behavior (experiment builds the map, control writes a summary).
 */
export type GroupConfigMap = Partial<Record<StudyGroupKey, string>>;

export const GroupConfigMapSchema = Schema.Struct({
	experiment: Schema.optionalWith(NonEmpty("Experiment configuration ID"), { nullable: true }),
	control: Schema.optionalWith(NonEmpty("Control configuration ID"), { nullable: true }),
});

/** Normalize stored JSON so malformed or empty mappings read as null. */
export function readGroupConfigMap(value: unknown): GroupConfigMap | null {
	if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
	const record = value as Record<string, unknown>;
	const map: GroupConfigMap = {};
	for (const group of ["experiment", "control"] as const) {
		const configId = record[group];
		if (typeof configId === "string" && configId.length > 0) {
			map[group] = configId;
		}
	}
	return map.experiment || map.control ? map : null;
}

/** The configuration an assignment maps to one study group, if any. */
export function groupConfigForStudyGroup(
	groupConfigIds: unknown,
	studyGroup: StudyGroupKey | string | null | undefined,
): string | null {
	if (studyGroup !== "experiment" && studyGroup !== "control") return null;
	return readGroupConfigMap(groupConfigIds)?.[studyGroup] ?? null;
}

/** A mapped configuration that still exists on the goal map. */
export function liveGroupConfigForStudyGroup(
	groupConfigIds: unknown,
	studyGroup: StudyGroupKey | string | null | undefined,
	liveConfigIds: readonly string[],
): string | null {
	const configId = groupConfigForStudyGroup(groupConfigIds, studyGroup);
	return configId && liveConfigIds.includes(configId) ? configId : null;
}

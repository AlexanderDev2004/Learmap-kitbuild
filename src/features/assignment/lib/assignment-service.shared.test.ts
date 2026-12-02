import { describe, expect, it } from "vite-plus/test";

import {
	type OfferedConfig,
	legacySegmentModelForConfigs,
	offerFromLegacyModel,
	validateAssignmentOffer,
} from "./assignment-service.shared";

const paragraph: OfferedConfig = { id: "cfg-paragraph", segmentType: "paragraph" };
const depth: OfferedConfig = { id: "cfg-depth", segmentType: "depth-topic" };
const empty: OfferedConfig = { id: "cfg-empty", segmentType: null };

describe("offerFromLegacyModel", () => {
	it("pins the configuration of a single legacy model", () => {
		expect(offerFromLegacyModel("paragraph", [paragraph, depth])).toEqual({
			configIds: ["cfg-paragraph"],
			policy: "pinned",
			allowFullMap: false,
		});
		expect(offerFromLegacyModel("depth-topic", [paragraph, depth])).toEqual({
			configIds: ["cfg-depth"],
			policy: "pinned",
			allowFullMap: false,
		});
	});

	it("offers every configuration to the student for 'both'", () => {
		expect(offerFromLegacyModel("both", [paragraph, depth])).toEqual({
			configIds: ["cfg-paragraph", "cfg-depth"],
			policy: "student-choice",
			allowFullMap: false,
		});
	});

	it("keeps 'none' as Full only", () => {
		expect(offerFromLegacyModel("none", [paragraph])).toEqual({
			configIds: [],
			policy: "pinned",
			allowFullMap: true,
		});
	});

	it("keeps Full available when the legacy model has no configuration", () => {
		expect(offerFromLegacyModel("paragraph", [])).toEqual({
			configIds: [],
			policy: "pinned",
			allowFullMap: true,
		});
		expect(offerFromLegacyModel("both", [])).toEqual({
			configIds: [],
			policy: "student-choice",
			allowFullMap: true,
		});
	});
});

describe("legacySegmentModelForConfigs", () => {
	it("uses the model of the single design it offers", () => {
		expect(legacySegmentModelForConfigs([paragraph], false)).toBe("paragraph");
		expect(legacySegmentModelForConfigs([depth], false)).toBe("depth-topic");
	});

	it("stays on the model when several configurations share it", () => {
		expect(
			legacySegmentModelForConfigs(
				[paragraph, { id: "cfg-paragraph-2", segmentType: "paragraph" }],
				false,
			),
		).toBe("paragraph");
	});

	it("falls back to 'both' for mixed or unknown designs", () => {
		expect(legacySegmentModelForConfigs([paragraph, depth], false)).toBe("both");
		expect(legacySegmentModelForConfigs([empty], false)).toBe("both");
	});

	it("reports 'none' when only Full is offered", () => {
		expect(legacySegmentModelForConfigs([], true)).toBe("none");
		expect(legacySegmentModelForConfigs([], false)).toBe("both");
	});
});

describe("validateAssignmentOffer", () => {
	const offered = [paragraph, depth];

	it("accepts an offer drawn from the map", () => {
		expect(
			validateAssignmentOffer(
				{ configIds: ["cfg-paragraph"], policy: "pinned", allowFullMap: false },
				offered,
			),
		).toBeNull();
		expect(
			validateAssignmentOffer(
				{
					configIds: ["cfg-paragraph", "cfg-depth"],
					policy: "student-choice",
					allowFullMap: true,
				},
				offered,
			),
		).toBeNull();
	});

	it("rejects a configuration that belongs to another map", () => {
		expect(
			validateAssignmentOffer(
				{ configIds: ["cfg-foreign"], policy: "pinned", allowFullMap: false },
				offered,
			),
		).toContain("does not belong");
	});

	it("rejects an offer that leaves the learner nothing", () => {
		expect(
			validateAssignmentOffer(
				{ configIds: [], policy: "pinned", allowFullMap: false },
				offered,
			),
		).toContain("at least one");
	});

	it("rejects several configurations when the teacher pins", () => {
		expect(
			validateAssignmentOffer(
				{
					configIds: ["cfg-paragraph", "cfg-depth"],
					policy: "pinned",
					allowFullMap: false,
				},
				offered,
			),
		).toContain("exactly one");
	});
});

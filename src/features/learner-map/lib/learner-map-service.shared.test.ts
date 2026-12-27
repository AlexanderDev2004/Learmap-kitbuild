import { describe, expect, it } from "vite-plus/test";

import {
	effectiveSegmentationOffer,
	mapStudyGroupToCondition,
	readCompletedTreatmentCounts,
	readCompletedTreatmentScores,
	recordCompletedAttempt,
	recordCompletedScore,
	type SegmentationOffer,
	resolveLearnerSegmentation,
	saveContentMatchesCondition,
} from "./learner-map-service.shared";

const offer = (overrides: Partial<SegmentationOffer> = {}): SegmentationOffer => ({
	allowedConfigIds: ["cfg-a", "cfg-b"],
	configPolicy: "student-choice",
	allowFullMap: true,
	...overrides,
});

describe("resolveLearnerSegmentation", () => {
	it("waits for the pre-test before offering anything", () => {
		expect(
			resolveLearnerSegmentation({
				offer: offer(),
				offeredConfigIds: ["cfg-a", "cfg-b"],
				stored: { selection: null, configId: null },
				preTestRequired: true,
			}),
		).toEqual({ status: "pre-test-required", selection: null, configId: null });
	});

	it("sends a pinned assignment straight to its configuration", () => {
		expect(
			resolveLearnerSegmentation({
				offer: offer({
					allowedConfigIds: ["cfg-a"],
					configPolicy: "pinned",
					allowFullMap: false,
				}),
				offeredConfigIds: ["cfg-a"],
				stored: { selection: null, configId: null },
				preTestRequired: false,
			}),
		).toEqual({ status: "ready", selection: "pinned", configId: "cfg-a" });
	});

	it("asks a pinned assignment with Full as a real choice", () => {
		expect(
			resolveLearnerSegmentation({
				offer: offer({
					allowedConfigIds: ["cfg-a"],
					configPolicy: "pinned",
					allowFullMap: true,
				}),
				offeredConfigIds: ["cfg-a"],
				stored: { selection: null, configId: null },
				preTestRequired: false,
			}),
		).toEqual({ status: "choice-required", selection: null, configId: null });
	});

	it("honors a stored Full on a pinned assignment when Full is allowed", () => {
		expect(
			resolveLearnerSegmentation({
				offer: offer({
					allowedConfigIds: ["cfg-a"],
					configPolicy: "pinned",
					allowFullMap: true,
				}),
				offeredConfigIds: ["cfg-a"],
				stored: { selection: "full", configId: null },
				preTestRequired: false,
			}),
		).toEqual({ status: "ready", selection: "full", configId: null });
	});

	it("opens Full for a pinned assignment that offers no configuration", () => {
		expect(
			resolveLearnerSegmentation({
				offer: offer({ allowedConfigIds: [], configPolicy: "pinned", allowFullMap: true }),
				offeredConfigIds: [],
				stored: { selection: null, configId: null },
				preTestRequired: false,
			}),
		).toEqual({ status: "ready", selection: "full", configId: null });
	});

	it("asks a student-choice assignment with real options", () => {
		expect(
			resolveLearnerSegmentation({
				offer: offer(),
				offeredConfigIds: ["cfg-a", "cfg-b"],
				stored: { selection: null, configId: null },
				preTestRequired: false,
			}),
		).toEqual({ status: "choice-required", selection: null, configId: null });
	});

	it("skips a chooser with only one possible option", () => {
		expect(
			resolveLearnerSegmentation({
				offer: offer({ allowedConfigIds: ["cfg-a"], allowFullMap: false }),
				offeredConfigIds: ["cfg-a"],
				stored: { selection: null, configId: null },
				preTestRequired: false,
			}),
		).toEqual({ status: "ready", selection: "chosen", configId: "cfg-a" });
		expect(
			resolveLearnerSegmentation({
				offer: offer({ allowedConfigIds: [], allowFullMap: true }),
				offeredConfigIds: [],
				stored: { selection: null, configId: null },
				preTestRequired: false,
			}),
		).toEqual({ status: "ready", selection: "full", configId: null });
	});

	it("reuses the stored choice instead of asking again", () => {
		expect(
			resolveLearnerSegmentation({
				offer: offer(),
				offeredConfigIds: ["cfg-a", "cfg-b"],
				stored: { selection: "chosen", configId: "cfg-b" },
				preTestRequired: false,
			}),
		).toEqual({ status: "ready", selection: "chosen", configId: "cfg-b" });
		expect(
			resolveLearnerSegmentation({
				offer: offer(),
				offeredConfigIds: ["cfg-a", "cfg-b"],
				stored: { selection: "full", configId: null },
				preTestRequired: false,
			}),
		).toEqual({ status: "ready", selection: "full", configId: null });
	});

	it("ignores a stored configuration the assignment no longer offers", () => {
		expect(
			resolveLearnerSegmentation({
				offer: offer(),
				offeredConfigIds: ["cfg-a", "cfg-b"],
				stored: { selection: "chosen", configId: "cfg-foreign" },
				preTestRequired: false,
			}),
		).toEqual({ status: "choice-required", selection: null, configId: null });
		expect(
			resolveLearnerSegmentation({
				offer: offer({
					allowedConfigIds: ["cfg-a"],
					configPolicy: "pinned",
					allowFullMap: false,
				}),
				offeredConfigIds: ["cfg-a"],
				stored: { selection: "chosen", configId: "cfg-foreign" },
				preTestRequired: false,
			}),
		).toEqual({ status: "ready", selection: "pinned", configId: "cfg-a" });
	});

	it("uses the configuration mapped to the learner's study group without asking", () => {
		expect(
			resolveLearnerSegmentation({
				offer: offer(),
				offeredConfigIds: ["cfg-a", "cfg-b"],
				stored: { selection: null, configId: null },
				preTestRequired: false,
				groupConfigId: "cfg-b",
			}),
		).toEqual({ status: "ready", selection: "pinned", configId: "cfg-b" });
	});

	it("ignores a stored choice that differs from the group's mapped configuration", () => {
		expect(
			resolveLearnerSegmentation({
				offer: offer(),
				offeredConfigIds: ["cfg-a", "cfg-b"],
				stored: { selection: "chosen", configId: "cfg-a" },
				preTestRequired: false,
				groupConfigId: "cfg-b",
			}),
		).toEqual({ status: "ready", selection: "pinned", configId: "cfg-b" });
	});

	it("still waits for the pre-test before opening a mapped configuration", () => {
		expect(
			resolveLearnerSegmentation({
				offer: offer(),
				offeredConfigIds: ["cfg-a", "cfg-b"],
				stored: { selection: null, configId: null },
				preTestRequired: true,
				groupConfigId: "cfg-b",
			}),
		).toEqual({ status: "pre-test-required", selection: null, configId: null });
	});

	it("ignores a mapped configuration that no longer exists on the map", () => {
		expect(
			resolveLearnerSegmentation({
				offer: offer(),
				offeredConfigIds: ["cfg-a", "cfg-b"],
				stored: { selection: null, configId: null },
				preTestRequired: false,
				groupConfigId: "cfg-deleted",
			}),
		).toEqual({ status: "choice-required", selection: null, configId: null });
	});

	it("falls back to Full when the offer has no usable option", () => {
		expect(
			resolveLearnerSegmentation({
				offer: offer({
					allowedConfigIds: [],
					configPolicy: "student-choice",
					allowFullMap: false,
				}),
				offeredConfigIds: [],
				stored: { selection: null, configId: null },
				preTestRequired: false,
			}),
		).toEqual({ status: "ready", selection: "full", configId: null });
	});
});

describe("effectiveSegmentationOffer", () => {
	it("offers every live configuration when the assignment names none", () => {
		expect(
			effectiveSegmentationOffer(
				{ allowedConfigIds: [], configPolicy: "pinned", allowFullMap: true },
				["cfg-a", "cfg-b"],
			),
		).toEqual({
			allowedConfigIds: ["cfg-a", "cfg-b"],
			configPolicy: "student-choice",
			allowFullMap: true,
		});
	});

	it("lists the pinned design first and offers the rest of the map", () => {
		expect(
			effectiveSegmentationOffer(
				{
					allowedConfigIds: ["cfg-b"],
					configPolicy: "pinned",
					allowFullMap: false,
				},
				["cfg-a", "cfg-b"],
			),
		).toEqual({
			allowedConfigIds: ["cfg-b", "cfg-a"],
			configPolicy: "student-choice",
			allowFullMap: false,
		});
	});

	it("turns a pinned single-configuration map with Full into a choice", () => {
		expect(
			effectiveSegmentationOffer(
				{
					allowedConfigIds: ["cfg-a"],
					configPolicy: "pinned",
					allowFullMap: true,
				},
				["cfg-a"],
			),
		).toEqual({
			allowedConfigIds: ["cfg-a"],
			configPolicy: "student-choice",
			allowFullMap: true,
		});
	});

	it("keeps an explicit student-choice subset exactly as picked", () => {
		const subset: SegmentationOffer = {
			allowedConfigIds: ["cfg-a"],
			configPolicy: "student-choice",
			allowFullMap: false,
		};
		expect(effectiveSegmentationOffer(subset, ["cfg-a", "cfg-b"])).toBe(subset);
	});

	it("leaves a map with fewer than two configurations alone", () => {
		const offer: SegmentationOffer = {
			allowedConfigIds: [],
			configPolicy: "pinned",
			allowFullMap: true,
		};
		expect(effectiveSegmentationOffer(offer, ["cfg-a"])).toBe(offer);
	});
});

describe("recordCompletedAttempt", () => {
	it("counts each submitted configuration and keeps the others", () => {
		expect(
			recordCompletedAttempt(
				{ "cfg-a": 1 },
				{ segmentConfigId: "cfg-b", configSelection: "chosen" },
			),
		).toEqual({ "cfg-a": 1, "cfg-b": 1 });
		expect(
			recordCompletedAttempt(
				{ "cfg-a": 1 },
				{ segmentConfigId: "cfg-a", configSelection: "pinned" },
			),
		).toEqual({ "cfg-a": 2 });
	});

	it("counts Full under its own key", () => {
		expect(
			recordCompletedAttempt(
				{ "cfg-a": 2 },
				{ segmentConfigId: null, configSelection: "full" },
			),
		).toEqual({ "cfg-a": 2, full: 1 });
	});

	it("leaves the counts unchanged when the attempt had no treatment", () => {
		expect(
			recordCompletedAttempt(
				{ "cfg-a": 1, full: 1 },
				{ segmentConfigId: null, configSelection: null },
			),
		).toEqual({ "cfg-a": 1, full: 1 });
	});
});

describe("recordCompletedScore", () => {
	it("stores the latest score per treatment, including Full", () => {
		expect(
			recordCompletedScore(
				{ "cfg-a": 0.2 },
				{ segmentConfigId: "cfg-a", configSelection: "chosen" },
				0.75,
			),
		).toEqual({ "cfg-a": 0.75 });
		expect(
			recordCompletedScore(
				{ "cfg-a": 0.75 },
				{ segmentConfigId: null, configSelection: "full" },
				0.4,
			),
		).toEqual({ "cfg-a": 0.75, full: 0.4 });
	});

	it("ignores a missing treatment or score", () => {
		expect(
			recordCompletedScore(
				{ "cfg-a": 0.5 },
				{ segmentConfigId: null, configSelection: null },
				0.9,
			),
		).toEqual({ "cfg-a": 0.5 });
		expect(
			recordCompletedScore(
				{ "cfg-a": 0.5 },
				{ segmentConfigId: "cfg-a", configSelection: "chosen" },
				null,
			),
		).toEqual({ "cfg-a": 0.5 });
	});
});

describe("readCompletedTreatmentScores", () => {
	it("keeps finite non-negative scores and drops malformed entries", () => {
		expect(
			readCompletedTreatmentScores({
				"cfg-a": 0.31,
				"cfg-b": -0.2,
				"cfg-c": "0.5",
				full: Number.NaN,
			}),
		).toEqual({ "cfg-a": 0.31 });
		expect(readCompletedTreatmentScores(null)).toEqual({});
	});
});

describe("readCompletedTreatmentCounts", () => {
	it("drops malformed entries and non-positive counts", () => {
		expect(
			readCompletedTreatmentCounts({
				"cfg-a": 2,
				"cfg-b": 0,
				"cfg-c": "3",
				full: Number.NaN,
			}),
		).toEqual({ "cfg-a": 2 });
		expect(readCompletedTreatmentCounts(null)).toEqual({});
		expect(readCompletedTreatmentCounts(["cfg-a"])).toEqual({});
	});
});

describe("mapStudyGroupToCondition", () => {
	it("should map 'experiment' to 'concept_map'", () => {
		expect(mapStudyGroupToCondition("experiment")).toBe("concept_map");
	});

	it("should map 'control' to 'summarizing'", () => {
		expect(mapStudyGroupToCondition("control")).toBe("summarizing");
	});

	it("should map null to no condition", () => {
		expect(mapStudyGroupToCondition(null)).toBeNull();
	});

	it("maps both groups to the concept map when the assignment maps them to configurations", () => {
		const groupConfigIds = { experiment: "cfg-depth", control: "cfg-paragraph" };
		expect(mapStudyGroupToCondition("experiment", groupConfigIds)).toBe("concept_map");
		expect(mapStudyGroupToCondition("control", groupConfigIds)).toBe("concept_map");
	});

	it("keeps the legacy control summary when no mapping exists", () => {
		expect(mapStudyGroupToCondition("control", null)).toBe("summarizing");
		expect(mapStudyGroupToCondition("control", { experiment: "cfg-depth" })).toBe(
			"summarizing",
		);
	});
});

describe("saveContentMatchesCondition", () => {
	it("refuses an unassigned learner even without content fields", () => {
		expect(saveContentMatchesCondition(null, {})).toBe(false);
		expect(saveContentMatchesCondition(null, { nodes: "[]" })).toBe(false);
	});

	it("lets experiment save map fields but not a summary", () => {
		expect(saveContentMatchesCondition("concept_map", { nodes: "[]", edges: "[]" })).toBe(true);
		expect(saveContentMatchesCondition("concept_map", { controlText: "summary" })).toBe(false);
	});

	it("lets control save a summary but not map fields", () => {
		expect(saveContentMatchesCondition("summarizing", { controlText: "summary" })).toBe(true);
		expect(saveContentMatchesCondition("summarizing", { nodes: "[]" })).toBe(false);
	});

	it("refuses a save that mixes both treatments", () => {
		expect(
			saveContentMatchesCondition("concept_map", {
				nodes: "[]",
				controlText: "summary",
			}),
		).toBe(false);
		expect(
			saveContentMatchesCondition("summarizing", {
				nodes: "[]",
				controlText: "summary",
			}),
		).toBe(false);
	});

	it("allows an assigned learner to save without content fields", () => {
		expect(saveContentMatchesCondition("concept_map", {})).toBe(true);
		expect(saveContentMatchesCondition("summarizing", {})).toBe(true);
	});
});

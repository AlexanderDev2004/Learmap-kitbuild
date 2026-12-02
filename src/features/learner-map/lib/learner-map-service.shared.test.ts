import { describe, expect, it } from "vite-plus/test";

import {
	mapStudyGroupToCondition,
	type SegmentationOffer,
	resolveLearnerSegmentation,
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

	it("keeps a pinned assignment pinned even if the attempt stored Full", () => {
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
		).toEqual({ status: "ready", selection: "pinned", configId: "cfg-a" });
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

describe("mapStudyGroupToCondition", () => {
	it("should map 'experiment' to 'concept_map'", () => {
		expect(mapStudyGroupToCondition("experiment")).toBe("concept_map");
	});

	it("should map 'control' to 'summarizing'", () => {
		expect(mapStudyGroupToCondition("control")).toBe("summarizing");
	});

	it("should map null to 'summarizing'", () => {
		expect(mapStudyGroupToCondition(null)).toBe("summarizing");
	});
});

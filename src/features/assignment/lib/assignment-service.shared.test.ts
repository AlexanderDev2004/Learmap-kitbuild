import { describe, expect, it } from "vite-plus/test";

import { validateAssignmentOffer } from "./assignment-service.shared";

const offeredConfigIds = ["cfg-paragraph", "cfg-depth"];

describe("validateAssignmentOffer", () => {
	it("accepts an offer drawn from the map", () => {
		expect(
			validateAssignmentOffer(
				{ configIds: ["cfg-paragraph"], policy: "pinned", allowFullMap: false },
				offeredConfigIds,
			),
		).toBeNull();
		expect(
			validateAssignmentOffer(
				{
					configIds: ["cfg-paragraph", "cfg-depth"],
					policy: "student-choice",
					allowFullMap: true,
				},
				offeredConfigIds,
			),
		).toBeNull();
	});

	it("accepts a Full-only offer", () => {
		expect(
			validateAssignmentOffer(
				{ configIds: [], policy: "pinned", allowFullMap: true },
				offeredConfigIds,
			),
		).toBeNull();
	});

	it("rejects a configuration that belongs to another map", () => {
		expect(
			validateAssignmentOffer(
				{ configIds: ["cfg-foreign"], policy: "pinned", allowFullMap: false },
				offeredConfigIds,
			),
		).toContain("does not belong");
	});

	it("rejects an offer that leaves the learner nothing", () => {
		expect(
			validateAssignmentOffer(
				{ configIds: [], policy: "pinned", allowFullMap: false },
				offeredConfigIds,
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
				offeredConfigIds,
			),
		).toContain("exactly one");
	});
});

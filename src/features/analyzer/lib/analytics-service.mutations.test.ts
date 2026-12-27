import { Effect } from "effect";
import Papa from "papaparse";
import { describe, expect, it } from "vite-plus/test";

import { exportAnalyticsData } from "./analytics-service.mutations";

const mockAnalytics = {
	assignment: { title: "Test Assignment" },
	goalMap: { id: "gm-1", title: "Test Goal Map" },
	learners: [
		{
			userId: "u1",
			userName: "Alice",
			userEmail: "alice@kitbuild.mail",
			studentId: "STD-001",
			learnerMapId: "lm-1",
			studyGroup: "experiment" as const,
			condition: "concept_map" as const,
			status: "submitted" as const,
			attempt: 1,
			score: 80,
			correct: 4,
			missing: 1,
			excessive: 0,
			totalGoalPropositions: 5,
			submittedAt: Date.now(),
			mapBuildDurationSeconds: 640,
			preTestRaw: 3,
			preTestTotal: 5,
			preTestScore: 60,
			preTestDurationSeconds: 120,
			postTestRaw: 5,
			postTestTotal: 5,
			postTestScore: 100,
			postTestDurationSeconds: 90,
			delayedPostTestRaw: 4,
			delayedPostTestTotal: 5,
			delayedPostTestScore: 80,
			delayedPostTestDurationSeconds: 75,
			questionnaireMean: 4.2,
			questionnaireLikertCount: 7,
			tamMean: 4,
			tamPuMean: 4.5,
			tamPeouMean: 3.5,
			segmentConfigId: "cfg-paragraph",
			segmentConfigName: "Segmentasi Paragraf",
			configSelection: "chosen" as const,
			configChosenAt: Date.now(),
			segmentsVisited: 4,
			segmentTimeSeconds: 300,
		},
		{
			userId: "u2",
			userName: "Bob",
			userEmail: "bob@kitbuild.mail",
			learnerMapId: "lm-2",
			studyGroup: "control" as const,
			condition: "summarizing" as const,
			status: "submitted" as const,
			attempt: 1,
			score: 60,
			correct: 3,
			missing: 2,
			excessive: 1,
			totalGoalPropositions: 5,
			submittedAt: Date.now(),
			mapBuildDurationSeconds: null,
			preTestRaw: null,
			preTestTotal: null,
			preTestScore: null,
			preTestDurationSeconds: null,
			postTestRaw: null,
			postTestTotal: null,
			postTestScore: null,
			postTestDurationSeconds: null,
			segmentConfigId: null,
			segmentConfigName: null,
			configSelection: null,
			configChosenAt: null,
			segmentsVisited: 0,
			segmentTimeSeconds: null,
		},
	],
	notStartedLearners: [
		{
			userId: "u3",
			userName: "Carol",
			userEmail: "carol@kitbuild.mail",
			studyGroup: "experiment" as const,
		},
	],
	summary: {
		totalLearners: 2,
		submittedCount: 2,
		draftCount: 0,
		avgScore: 70,
		medianScore: 70,
		highestScore: 80,
		lowestScore: 60,
	},
};

describe("exportAnalyticsData", () => {
	it("should export as CSV with correct headers and rows", () => {
		const result = Effect.runSync(
			exportAnalyticsData({ analytics: mockAnalytics, format: "csv" }),
		);
		expect(result.contentType).toBe("text/csv");
		expect(result.filename).toMatch(/^KB-Analytics-[^.]+.csv$/);
		expect(result.data).toContain("u1");
		expect(result.data).toContain("Alice");
		expect(result.data).toContain("alice@kitbuild.mail");
		expect(result.data).toContain("experiment");
		expect(result.data).toContain("concept_map");
		expect(result.data).toContain("u2");
		expect(result.data).toContain("Bob");
		expect(result.data).toContain("summarizing");
		expect(result.data).toContain("Test Assignment");
		// Pre/post test columns carry the measured scores.
		expect(result.data).toContain("60");
		expect(result.data).toContain("100");
		// Build duration column: 640s for Alice, empty for Bob (no edits tracked).
		expect(result.data).toContain("MapBuildDurationSeconds");
		expect(result.data).toContain(",640,");
		// Targeted students who never started still get a row.
		expect(result.data).toContain("u3");
		expect(result.data).toContain("not_started");
		// Header row: UserID first, segment-usage columns last (Papa uses CRLF).
		const header = result.data.split(/\r?\n/)[0];
		expect(header.startsWith("UserID,UserEmail,UserName")).toBe(true);
		expect(header).toContain("StudentID");
		expect(header).toContain("SubmittedAt");
		expect(header).toContain("ConfigChosenAt");
		expect(header).toContain("DelayedPostTestScore");
		expect(header).toContain("TAMPuMean");
		expect(header).toContain("TAMPeouMean");
		expect(
			header.endsWith(
				"SegmentConfigID,SegmentConfigName,ConfigSelection,SegmentsVisited,SegmentTimeSeconds",
			),
		).toBe(true);
		// Segment treatment and logged usage travel with each learner row.
		expect(result.data).toContain(",cfg-paragraph,Segmentasi Paragraf,chosen,4,300");
		// A legacy attempt without a recorded design is labelled, not dropped.
		expect(result.data).toContain("Unrecorded (legacy)");
		// Every row lines up with the header, including targeted non-starters.
		const rows = Papa.parse<string[]>(result.data.trim(), { skipEmptyLines: true }).data;
		const width = rows[0]?.length ?? 0;
		expect(rows.every((row) => row.length === width)).toBe(true);
		const carol = rows.find((row) => row[0] === "u3");
		expect(carol?.[6]).toBe("concept_map");
		expect(carol?.[8]).toBe("not_started");
	});

	it("exports one pre/post gain row per student", () => {
		const alice = mockAnalytics.learners[0];
		const analytics = {
			...mockAnalytics,
			learners: [
				// A later draft attempt without test scores must not replace the
				// submitted map score or blank the student's test scores.
				{
					...alice,
					learnerMapId: "lm-1b",
					attempt: 2,
					status: "draft" as const,
					score: 95,
					preTestScore: null,
					postTestScore: null,
				},
				alice,
				{ ...mockAnalytics.learners[1], preTestScore: 100, postTestScore: 90 },
			],
		};
		const result = Effect.runSync(exportAnalyticsData({ analytics, format: "prepost" }));
		expect(result.filename).toMatch(/^KB-PrePost-Gain-[^.]+\.csv$/);
		const rows = Papa.parse<string[]>(result.data.trim(), { skipEmptyLines: true }).data;
		const [header, ...body] = rows;
		const col = (row: string[] | undefined, name: string) => row?.[header.indexOf(name)];
		expect(body.map((row) => row[0])).toEqual(["u1", "u2", "u3"]);

		const aliceRow = body[0];
		expect(col(aliceRow, "Segmentation")).toBe("Segmentasi Paragraf");
		expect(col(aliceRow, "Attempts")).toBe("2");
		expect(col(aliceRow, "FinalMapScore")).toBe("80");
		expect(col(aliceRow, "PreTestScore")).toBe("60");
		expect(col(aliceRow, "PostTestScore")).toBe("100");
		expect(col(aliceRow, "Gain")).toBe("40");
		expect(col(aliceRow, "NormalizedGain")).toBe("1");
		expect(col(aliceRow, "DelayedGain")).toBe("20");

		// A perfect pre-test leaves no room to gain, so normalized gain is blank.
		const bobRow = body[1];
		expect(col(bobRow, "Gain")).toBe("-10");
		expect(col(bobRow, "NormalizedGain")).toBe("");
		expect(col(bobRow, "Segmentation")).toBe("Summarizing");

		expect(col(body[2], "Status")).toBe("not_started");
		expect(rows.every((row) => row.length === header.length)).toBe(true);
	});

	it("normalizes before rounding and never reports a draft as a final score", () => {
		const analytics = {
			...mockAnalytics,
			learners: [
				{
					...mockAnalytics.learners[0],
					status: "draft",
					preTestScore: 90,
					postTestScore: 93.333333,
				},
				{
					...mockAnalytics.learners[1],
					status: "graded",
					preTestScore: 0,
					postTestScore: 90,
				},
			],
		};
		const result = Effect.runSync(exportAnalyticsData({ analytics, format: "prepost" }));
		const rows = Papa.parse<Record<string, string>>(result.data, { header: true }).data;
		expect(rows[0]).toMatchObject({
			Gain: "3.33",
			NormalizedGain: "0.3333",
			FinalMapScore: "",
			ParticipantCompleteness: "missing_map",
		});
		expect(rows[1]).toMatchObject({ FinalMapScore: "60", ParticipantCompleteness: "complete" });
		expect(rows[2].ParticipantCompleteness).toBe("not_started");
	});

	it("exports an anonymous dataset without direct identifiers", () => {
		const result = Effect.runSync(
			exportAnalyticsData({ analytics: mockAnalytics, format: "anonymous" }),
		);
		expect(result.filename).toMatch(/^KB-Anonymous-Research-[^.]+\.csv$/);
		expect(result.data).toContain("ParticipantCode");
		expect(result.data).not.toContain("UserName");
		expect(result.data).not.toContain("UserEmail");
		expect(result.data).not.toContain("StudentID");
		expect(result.data).not.toContain("UserID");
		expect(result.data).not.toContain("Alice");
		expect(result.data).not.toContain("alice@kitbuild.mail");
		expect(result.data).not.toContain("STD-001");
		expect(result.data).not.toContain("u1");
		const rows = Papa.parse<Record<string, string>>(result.data, { header: true }).data;
		expect(rows).toHaveLength(3);
		expect(rows.map((row) => row.ParticipantCode)).toEqual(["P001", "P002", "P003"]);
		expect(rows.find((row) => row.ParticipantCode === "P001")).toMatchObject({
			StudyGroup: "control",
			Segmentation: "Summarizing",
			PreTestScore: "",
			ParticipantCompleteness: "missing_pre_test; missing_post_test",
		});
		expect(rows.find((row) => row.ParticipantCode === "P002")).toMatchObject({
			StudyGroup: "experiment",
			Segmentation: "",
			ParticipantCompleteness: "not_started",
		});
		expect(rows.find((row) => row.ParticipantCode === "P003")).toMatchObject({
			StudyGroup: "experiment",
			Segmentation: "Segmentasi Paragraf",
			PreTestScore: "60",
			PostTestScore: "100",
			Gain: "40",
			NormalizedGain: "1",
			ParticipantCompleteness: "complete",
		});
	});

	it("should export as JSON with all sections", () => {
		const result = Effect.runSync(
			exportAnalyticsData({ analytics: mockAnalytics, format: "json" }),
		);
		expect(result.contentType).toBe("application/json");
		expect(result.filename).toMatch(/^KB-Analytics-[^.]+.json$/);
		const parsed = JSON.parse(result.data);
		expect(parsed.assignment.title).toBe("Test Assignment");
		expect(parsed.goalMap.title).toBe("Test Goal Map");
		expect(parsed.learners).toHaveLength(2);
		expect(parsed.notStartedLearners).toHaveLength(1);
		expect(parsed.summary.avgScore).toBe(70);
		expect(parsed.exportedAt).toBeDefined();
	});

	it("should handle single learner", () => {
		const single = {
			...mockAnalytics,
			learners: [mockAnalytics.learners[0]],
			summary: { ...mockAnalytics.summary, totalLearners: 1 },
		};
		const result = Effect.runSync(exportAnalyticsData({ analytics: single, format: "json" }));
		const parsed = JSON.parse(result.data);
		expect(parsed.learners).toHaveLength(1);
	});

	it("should handle empty learners array", () => {
		const empty = {
			...mockAnalytics,
			learners: [],
			summary: { ...mockAnalytics.summary, totalLearners: 0, submittedCount: 0 },
		};
		const csvResult = Effect.runSync(exportAnalyticsData({ analytics: empty, format: "csv" }));
		expect(csvResult.data).toBeDefined();

		const jsonResult = Effect.runSync(
			exportAnalyticsData({ analytics: empty, format: "json" }),
		);
		const parsed = JSON.parse(jsonResult.data);
		expect(parsed.learners).toEqual([]);
	});
});

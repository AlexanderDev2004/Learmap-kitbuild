import { describe, expect, it } from "vite-plus/test";

import type { AssignmentAnalytics, LearnerAnalytics } from "./analytics-service.shared";
import { buildSheetRows, SHEET_COLUMNS, sheetRowsToCsv } from "./sheet-analytics";

const learner = (overrides: Partial<LearnerAnalytics>): LearnerAnalytics => ({
	userId: "u1",
	userName: "Alice",
	userEmail: "alice@kitbuild.mail",
	studentId: "244206020041",
	learnerMapId: "lm-1",
	status: "submitted",
	score: 71.43,
	attempt: 1,
	submittedAt: 1700000100000,
	mapBuildDurationSeconds: 420,
	correct: 10,
	missing: 3,
	excessive: 1,
	totalGoalPropositions: 13,
	preTestRaw: 5,
	preTestTotal: 8,
	preTestScore: 62.5,
	preTestDurationSeconds: 180,
	postTestRaw: 7,
	postTestTotal: 8,
	postTestScore: 87.5,
	postTestDurationSeconds: 240,
	delayedPostTestRaw: 6,
	delayedPostTestTotal: 8,
	delayedPostTestScore: 75,
	delayedPostTestDurationSeconds: 200,
	questionnaireMean: 4.2,
	questionnaireLikertCount: 7,
	tamMean: 4,
	tamPuMean: 4.33,
	tamPeouMean: 3.67,
	segmentConfigId: "cfg-paragraph",
	segmentConfigName: "Segmentasi Paragraf",
	configSelection: "chosen",
	configChosenAt: 1700000000000,
	segmentsVisited: 4,
	segmentTimeSeconds: 300,
	...overrides,
});

const analytics: AssignmentAnalytics = {
	assignment: {
		id: "a1",
		title: "Rantai Makanan",
		goalMapId: "gm1",
		totalSubmissions: 2,
		createdAt: 1,
		dueAt: null,
	},
	goalMap: { id: "gm1", title: "Rantai Makanan", nodes: [], edges: [], direction: "bi" },
	learners: [
		learner({ learnerMapId: "lm-1", attempt: 1 }),
		learner({
			learnerMapId: "lm-2",
			attempt: 2,
			segmentConfigId: "cfg-depth",
			segmentConfigName: "Segmentasi Kedalaman",
			score: 85,
			preTestScore: 62.5,
			postTestScore: 87.5,
		}),
	],
	notStartedLearners: [
		{
			userId: "u2",
			userName: "Bob",
			userEmail: "bob@kitbuild.mail",
			studentId: "244206020042",
			studyGroup: "control",
		},
	],
	summary: {
		totalLearners: 1,
		submittedCount: 1,
		draftCount: 0,
		avgScore: 78,
		medianScore: 78,
		highestScore: 85,
		lowestScore: 71.43,
	},
};

describe("buildSheetRows", () => {
	it("keeps each attempt separate and labels its configuration", () => {
		const rows = buildSheetRows(analytics);
		expect(rows).toHaveLength(3);
		expect(rows[0]).toMatchObject({
			studentName: "Alice",
			configuration: "Segmentasi Paragraf",
			configSelection: "chosen",
			configChosenAt: "2023-11-14T22:13:20.000Z",
			attempt: 1,
			learnerMapId: "lm-1",
			submittedAt: "2023-11-14T22:15:00.000Z",
			preTest: "5/8",
			postTest: "7/8",
			delayedTest: "6/8",
			prePostDelta: 25,
		});
		expect(rows[1]).toMatchObject({
			configuration: "Segmentasi Kedalaman",
			attempt: 2,
			mapScore: 85,
		});
	});

	it("adds targeted students who never started", () => {
		const rows = buildSheetRows(analytics);
		expect(rows[2]).toMatchObject({
			studentName: "Bob",
			studyGroup: "control",
			condition: "summarizing",
			status: "not_started",
			notes: "Not started",
			mapScore: null,
		});
	});

	it("exports a header and one row per attempt, including non-starters", () => {
		const csv = sheetRowsToCsv(buildSheetRows(analytics));
		const lines = csv.split("\n");
		expect(lines).toHaveLength(4);
		expect(lines[0]).toContain("Student ID");
		expect(lines[0]).toContain("TAM PU Mean");
		expect(lines[0]).toContain("Config Selection");
		expect(lines[0]).toContain("Attempt ID");
		expect(lines[0]).toContain("Submitted At");
		expect(lines[1]).toContain("Segmentasi Paragraf");
		expect(lines[1]).toContain("lm-1");
		expect(lines[3]).toContain("Bob");
		expect(lines[0]?.split(",")).toHaveLength(SHEET_COLUMNS.length);
	});
});

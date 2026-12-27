import { describe, expect, it } from "vite-plus/test";

import type { AssignmentAnalytics, LearnerAnalytics } from "./analytics-service.shared";
import { researchParticipants, summarizeResearchDashboard } from "./research-dashboard";

const baseLearner = (overrides: Partial<LearnerAnalytics>): LearnerAnalytics => ({
	userId: "u1",
	userName: "Alice",
	userEmail: "alice@kitbuild.mail",
	studentId: "STD-001",
	learnerMapId: "lm-1",
	studyGroup: "control",
	condition: "concept_map",
	status: "submitted",
	score: 70,
	attempt: 1,
	submittedAt: 1000,
	mapBuildDurationSeconds: 100,
	correct: 7,
	missing: 2,
	excessive: 1,
	totalGoalPropositions: 10,
	preTestRaw: 2,
	preTestTotal: 5,
	preTestScore: 40,
	preTestDurationSeconds: 50,
	postTestRaw: 4,
	postTestTotal: 5,
	postTestScore: 80,
	postTestDurationSeconds: 60,
	delayedPostTestRaw: null,
	delayedPostTestTotal: null,
	delayedPostTestScore: null,
	delayedPostTestDurationSeconds: null,
	questionnaireMean: null,
	questionnaireLikertCount: null,
	tamMean: null,
	tamPuMean: null,
	tamPeouMean: null,
	segmentConfigId: "cfg-topic",
	segmentConfigName: "Segmentasi Topik",
	configSelection: "pinned",
	configChosenAt: 900,
	segmentsVisited: 4,
	segmentTimeSeconds: 30,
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
		requiredTests: ["pre_test", "post_test"],
	},
	goalMap: { id: "gm1", title: "Rantai Makanan", nodes: [], edges: [], direction: "bi" },
	learners: [
		baseLearner({}),
		baseLearner({
			userId: "u2",
			userName: "Budi",
			userEmail: "budi@kitbuild.mail",
			studentId: "STD-002",
			learnerMapId: "lm-2",
			studyGroup: "experiment",
			segmentConfigId: "cfg-depth",
			segmentConfigName: "Segmentasi Kedalaman",
			score: 85,
			preTestRaw: 3,
			preTestScore: 60,
			preTestDurationSeconds: 70,
			postTestRaw: 4,
			postTestScore: 90,
			postTestDurationSeconds: 80,
			mapBuildDurationSeconds: 200,
			segmentTimeSeconds: 40,
		}),
	],
	notStartedLearners: [
		{
			userId: "u3",
			userName: "Citra",
			userEmail: "citra@kitbuild.mail",
			studentId: "STD-003",
			studyGroup: "experiment",
			hasParticipation: true,
			condition: "concept_map",
			segmentConfigId: "cfg-depth",
			segmentConfigName: "Segmentasi Kedalaman",
			preTestRaw: 2,
			preTestTotal: 4,
			preTestScore: 50,
			preTestDurationSeconds: 50,
		},
	],
	summary: {
		totalLearners: 2,
		submittedCount: 2,
		draftCount: 0,
		avgScore: 77.5,
		medianScore: 77.5,
		highestScore: 85,
		lowestScore: 70,
	},
};

describe("summarizeResearchDashboard", () => {
	it("compares control and experiment participants without losing pre-test-only students", () => {
		const dashboard = summarizeResearchDashboard(analytics);
		expect(dashboard.totalParticipants).toBe(3);
		expect(dashboard.complete).toBe(2);
		expect(dashboard.incomplete).toBe(1);
		expect(dashboard.notStarted).toBe(0);
		expect(dashboard.groups.map((group) => [group.key, group.participants])).toEqual([
			["control", 1],
			["experiment", 2],
		]);
		const control = dashboard.groups[0];
		const experiment = dashboard.groups[1];
		expect(control).toMatchObject({
			avgPreTest: 40,
			avgPostTest: 80,
			avgGain: 40,
			avgNormalizedGain: 0.6667,
			avgMapScore: 70,
			complete: 1,
		});
		expect(experiment).toMatchObject({
			avgPreTest: 55,
			avgPostTest: 90,
			postTestCount: 1,
			avgGain: 30,
			avgNormalizedGain: 0.75,
			avgMapScore: 85,
			complete: 1,
			incomplete: 1,
		});
		expect(dashboard.prePostData).toEqual([
			{
				group: "control",
				label: "Control",
				preTest: 40,
				postTest: 80,
				preTestCount: 1,
				postTestCount: 1,
			},
			{
				group: "experiment",
				label: "Experiment",
				preTest: 55,
				postTest: 90,
				preTestCount: 2,
				postTestCount: 1,
			},
		]);
		expect(dashboard.gainDistribution.find((row) => row.key === "20-39")).toMatchObject({
			experiment: 1,
			control: 0,
		});
		expect(dashboard.gainDistribution.find((row) => row.key === "40-59")).toMatchObject({
			control: 1,
			experiment: 0,
		});
		expect(
			dashboard.normalizedGainDistribution.find((row) => row.key === "medium"),
		).toMatchObject({
			control: 1,
			experiment: 0,
		});
		expect(
			dashboard.normalizedGainDistribution.find((row) => row.key === "high"),
		).toMatchObject({
			control: 0,
			experiment: 1,
		});
		expect(dashboard.segmentationStats).toMatchObject([
			{
				label: "Segmentasi Kedalaman",
				participants: 1,
				avgMapScore: 85,
				avgMapBuildDurationSeconds: 200,
			},
			{
				label: "Segmentasi Topik",
				participants: 1,
				avgMapScore: 70,
				avgMapBuildDurationSeconds: 100,
			},
		]);
		expect(dashboard.durationData[0]).toMatchObject({
			label: "Control",
			preTest: 50,
			mapBuild: 100,
			postTest: 60,
			segmentTime: 30,
		});
		expect(dashboard.durationData[1]).toMatchObject({
			label: "Experiment",
			preTest: 60,
			mapBuild: 200,
			postTest: 80,
			segmentTime: 40,
		});
	});

	it("does not expose names or emails in the participant research model", () => {
		const participants = researchParticipants(analytics);
		expect(participants).toHaveLength(3);
		expect(participants[2]).toMatchObject({
			group: "experiment",
			segmentation: "Segmentasi Kedalaman",
			preTestScore: 50,
			hasFinalMap: false,
			completenessCategory: "incomplete",
		});
		expect(JSON.stringify(participants)).not.toContain("alice@kitbuild.mail");
	});
});

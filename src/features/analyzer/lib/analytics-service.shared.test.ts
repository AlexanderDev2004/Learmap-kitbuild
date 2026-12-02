import { describe, expect, it } from "vite-plus/test";

import {
	configurationLabel,
	type LearnerAnalytics,
	latestDiagnosisByLearnerMap,
	scoreToPercent,
	summarizeLearnersByConfiguration,
} from "./analytics-service.shared";

const learner = (overrides: Partial<LearnerAnalytics>): LearnerAnalytics => ({
	userId: "u1",
	userName: "Alice",
	userEmail: "alice@kitbuild.mail",
	learnerMapId: "lm-1",
	status: "submitted",
	score: 80,
	attempt: 1,
	submittedAt: 1,
	mapBuildDurationSeconds: 60,
	correct: 4,
	missing: 1,
	excessive: 0,
	totalGoalPropositions: 5,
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
	segmentsVisited: 0,
	segmentTimeSeconds: null,
	...overrides,
});

describe("configurationLabel", () => {
	it("names the configuration an attempt worked through", () => {
		expect(
			configurationLabel({
				segmentConfigId: "cfg-a",
				segmentConfigName: "Segmentasi Paragraf",
				configSelection: "chosen",
			}),
		).toBe("Segmentasi Paragraf");
	});

	it("labels Full and legacy attempts explicitly", () => {
		expect(
			configurationLabel({
				segmentConfigId: null,
				segmentConfigName: "Full",
				configSelection: "full",
			}),
		).toBe("Full");
		expect(
			configurationLabel({
				segmentConfigId: null,
				segmentConfigName: null,
				configSelection: null,
			}),
		).toBe("Unrecorded (legacy)");
	});
});

describe("summarizeLearnersByConfiguration", () => {
	it("keeps designs in separate rows instead of pooling them", () => {
		const rows = summarizeLearnersByConfiguration([
			learner({
				learnerMapId: "lm-p1",
				segmentConfigId: "cfg-paragraph",
				segmentConfigName: "Segmentasi Paragraf",
				configSelection: "chosen",
				score: 80,
				segmentsVisited: 4,
				segmentTimeSeconds: 300,
			}),
			learner({
				learnerMapId: "lm-p2",
				segmentConfigId: "cfg-paragraph",
				segmentConfigName: "Segmentasi Paragraf",
				configSelection: "chosen",
				score: 60,
				segmentsVisited: 4,
				segmentTimeSeconds: 120,
			}),
			learner({
				learnerMapId: "lm-d1",
				segmentConfigId: "cfg-depth",
				segmentConfigName: "Segmentasi Kedalaman",
				configSelection: "chosen",
				score: 100,
				segmentsVisited: 3,
				segmentTimeSeconds: 90,
			}),
		]);

		const paragraph = rows.find((row) => row.configId === "cfg-paragraph");
		expect(paragraph).toMatchObject({
			label: "Segmentasi Paragraf",
			learners: 2,
			submitted: 2,
			avgScore: 70,
			segmentsVisited: 8,
			segmentTimeSeconds: 420,
		});
		const depth = rows.find((row) => row.configId === "cfg-depth");
		expect(depth).toMatchObject({ learners: 1, avgScore: 100 });
	});

	it("reports Full and legacy attempts in their own rows", () => {
		const rows = summarizeLearnersByConfiguration([
			learner({
				learnerMapId: "lm-full",
				configSelection: "full",
				segmentConfigName: "Full",
				score: 50,
			}),
			learner({ learnerMapId: "lm-legacy", score: null, status: "draft" }),
		]);

		expect(rows.find((row) => row.key === "full")).toMatchObject({
			label: "Full",
			learners: 1,
			avgScore: 50,
		});
		expect(rows.find((row) => row.key === "unrecorded")).toMatchObject({
			label: "Unrecorded (legacy)",
			learners: 1,
			submitted: 0,
			avgScore: null,
		});
	});

	it("averages only the learners that have a score", () => {
		const rows = summarizeLearnersByConfiguration([
			learner({
				learnerMapId: "lm-1",
				segmentConfigId: "cfg-a",
				segmentConfigName: "A",
				score: 80,
			}),
			learner({
				learnerMapId: "lm-2",
				segmentConfigId: "cfg-a",
				segmentConfigName: "A",
				score: null,
			}),
		]);
		expect(rows[0]?.avgScore).toBe(80);
	});
});

describe("scoreToPercent", () => {
	it("converts a comparator ratio to the percentage analytics reports", () => {
		expect(scoreToPercent(0.92)).toBe(92);
		expect(scoreToPercent(1)).toBe(100);
		expect(scoreToPercent(0)).toBe(0);
		expect(scoreToPercent(0.9166)).toBe(91.66);
		expect(scoreToPercent(null)).toBeNull();
	});
});

describe("latestDiagnosisByLearnerMap", () => {
	it("keeps one diagnosis per learner map so a re-grade cannot duplicate the learner", () => {
		const latest = latestDiagnosisByLearnerMap([
			{
				learnerMapId: "lm-1",
				score: 40,
				perLink: "oldest",
				createdAt: new Date("2026-01-01T00:00:00Z"),
			},
			{
				learnerMapId: "lm-2",
				score: 55,
				perLink: null,
				createdAt: new Date("2026-01-05T00:00:00Z"),
			},
			{
				learnerMapId: "lm-1",
				score: 90,
				perLink: "newest",
				createdAt: new Date("2026-03-01T00:00:00Z"),
			},
			{
				learnerMapId: "lm-1",
				score: 70,
				perLink: "middle",
				createdAt: new Date("2026-02-01T00:00:00Z"),
			},
		]);

		expect(latest.size).toBe(2);
		expect(latest.get("lm-1")).toMatchObject({ score: 90, perLink: "newest" });
		expect(latest.get("lm-2")).toMatchObject({ score: 55, perLink: null });
	});
});

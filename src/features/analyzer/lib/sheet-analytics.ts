import type { AssignmentAnalytics, LearnerAnalytics } from "./analytics-service.shared";
import { conditionForStudyGroup, configurationLabel } from "./analytics-service.shared";

export type SheetColumnKey =
	| "studentName"
	| "studentId"
	| "email"
	| "studyGroup"
	| "condition"
	| "configuration"
	| "configSelection"
	| "configChosenAt"
	| "attempt"
	| "status"
	| "submittedAt"
	| "learnerMapId"
	| "mapScore"
	| "correct"
	| "missing"
	| "excessive"
	| "totalGoal"
	| "mapBuildDurationSeconds"
	| "segmentsVisited"
	| "segmentTimeSeconds"
	| "preTest"
	| "preTestScore"
	| "preTestDurationSeconds"
	| "postTest"
	| "postTestScore"
	| "postTestDurationSeconds"
	| "delayedTest"
	| "delayedTestScore"
	| "delayedTestDurationSeconds"
	| "prePostDelta"
	| "questionnaireMean"
	| "tamMean"
	| "tamPuMean"
	| "tamPeouMean"
	| "notes";

export type SheetRow = Record<SheetColumnKey, string | number | null>;

export type SheetColumn = {
	key: SheetColumnKey;
	label: string;
	numeric?: boolean;
};

export const SHEET_COLUMNS: SheetColumn[] = [
	{ key: "studentName", label: "Student Name" },
	{ key: "studentId", label: "Student ID" },
	{ key: "email", label: "Email" },
	{ key: "studyGroup", label: "Study Group" },
	{ key: "condition", label: "Condition" },
	{ key: "configuration", label: "Configuration" },
	{ key: "configSelection", label: "Config Selection" },
	{ key: "configChosenAt", label: "Config Chosen At" },
	{ key: "attempt", label: "Attempt", numeric: true },
	{ key: "status", label: "Status" },
	{ key: "submittedAt", label: "Submitted At" },
	{ key: "learnerMapId", label: "Attempt ID" },
	{ key: "mapScore", label: "Map Score (%)", numeric: true },
	{ key: "correct", label: "Correct", numeric: true },
	{ key: "missing", label: "Missing", numeric: true },
	{ key: "excessive", label: "Excessive", numeric: true },
	{ key: "totalGoal", label: "Total Goal Propositions", numeric: true },
	{ key: "mapBuildDurationSeconds", label: "Build Duration (s)", numeric: true },
	{ key: "segmentsVisited", label: "Segment Visits", numeric: true },
	{ key: "segmentTimeSeconds", label: "Segment Time (s)", numeric: true },
	{ key: "preTest", label: "Pre-Test" },
	{ key: "preTestScore", label: "Pre-Test Score (%)", numeric: true },
	{ key: "preTestDurationSeconds", label: "Pre-Test Duration (s)", numeric: true },
	{ key: "postTest", label: "Post-Test" },
	{ key: "postTestScore", label: "Post-Test Score (%)", numeric: true },
	{ key: "postTestDurationSeconds", label: "Post-Test Duration (s)", numeric: true },
	{ key: "delayedTest", label: "Delayed Test" },
	{ key: "delayedTestScore", label: "Delayed Score (%)", numeric: true },
	{ key: "delayedTestDurationSeconds", label: "Delayed Duration (s)", numeric: true },
	{ key: "prePostDelta", label: "Delta Pre→Post (pp)", numeric: true },
	{ key: "questionnaireMean", label: "Questionnaire Mean", numeric: true },
	{ key: "tamMean", label: "TAM Mean", numeric: true },
	{ key: "tamPuMean", label: "TAM PU Mean", numeric: true },
	{ key: "tamPeouMean", label: "TAM PEoU Mean", numeric: true },
	{ key: "notes", label: "Notes" },
];

function formatRaw(raw: number | null, total: number | null): string {
	if (raw === null) return "";
	return total ? `${raw}/${total}` : String(raw);
}

function round(value: number | null, digits = 2): number | null {
	if (value === null || !Number.isFinite(value)) return null;
	const factor = 10 ** digits;
	return Math.round(value * factor) / factor;
}

function formatTimestamp(value: number | null): string {
	if (value === null) return "";
	const date = new Date(value);
	return Number.isNaN(date.getTime()) ? "" : date.toISOString();
}

function learnerToRow(learner: LearnerAnalytics): SheetRow {
	const delta =
		learner.preTestScore !== null && learner.postTestScore !== null
			? round(learner.postTestScore - learner.preTestScore)
			: null;
	const notes: string[] = [];
	if (learner.status === "draft") notes.push("Draft map");
	if (learner.preTestRaw === null) notes.push("Missing pre-test");
	if (learner.postTestRaw === null) notes.push("Missing post-test");
	if (learner.score === null) notes.push("No map diagnosis");
	return {
		studentName: learner.userName,
		studentId: learner.studentId ?? "",
		email: learner.userEmail,
		studyGroup: learner.studyGroup ?? "",
		condition: learner.condition ?? "",
		configuration: configurationLabel(learner),
		configSelection: learner.configSelection ?? "",
		configChosenAt: formatTimestamp(learner.configChosenAt),
		attempt: learner.attempt,
		status: learner.status,
		submittedAt: formatTimestamp(learner.submittedAt),
		learnerMapId: learner.learnerMapId,
		mapScore: round(learner.score),
		correct: learner.correct,
		missing: learner.missing,
		excessive: learner.excessive,
		totalGoal: learner.totalGoalPropositions,
		mapBuildDurationSeconds: learner.mapBuildDurationSeconds,
		segmentsVisited: learner.segmentsVisited,
		segmentTimeSeconds: learner.segmentTimeSeconds,
		preTest: formatRaw(learner.preTestRaw, learner.preTestTotal),
		preTestScore: round(learner.preTestScore),
		preTestDurationSeconds: learner.preTestDurationSeconds,
		postTest: formatRaw(learner.postTestRaw, learner.postTestTotal),
		postTestScore: round(learner.postTestScore),
		postTestDurationSeconds: learner.postTestDurationSeconds,
		delayedTest: formatRaw(learner.delayedPostTestRaw, learner.delayedPostTestTotal),
		delayedTestScore: round(learner.delayedPostTestScore),
		delayedTestDurationSeconds: learner.delayedPostTestDurationSeconds,
		prePostDelta: delta,
		questionnaireMean: round(learner.questionnaireMean),
		tamMean: round(learner.tamMean),
		tamPuMean: round(learner.tamPuMean),
		tamPeouMean: round(learner.tamPeouMean),
		notes: notes.length > 0 ? notes.join("; ") : "Complete",
	};
}

export function buildSheetRows(data: AssignmentAnalytics): SheetRow[] {
	const rows = data.learners.map(learnerToRow);
	for (const learner of data.notStartedLearners ?? []) {
		rows.push({
			studentName: learner.userName,
			studentId: learner.studentId ?? "",
			email: learner.userEmail,
			studyGroup: learner.studyGroup ?? "",
			condition: conditionForStudyGroup(learner.studyGroup),
			configuration: "",
			configSelection: "",
			configChosenAt: "",
			attempt: "",
			status: "not_started",
			submittedAt: "",
			learnerMapId: "",
			mapScore: null,
			correct: null,
			missing: null,
			excessive: null,
			totalGoal: null,
			mapBuildDurationSeconds: null,
			segmentsVisited: null,
			segmentTimeSeconds: null,
			preTest: "",
			preTestScore: null,
			preTestDurationSeconds: null,
			postTest: "",
			postTestScore: null,
			postTestDurationSeconds: null,
			delayedTest: "",
			delayedTestScore: null,
			delayedTestDurationSeconds: null,
			prePostDelta: null,
			questionnaireMean: null,
			tamMean: null,
			tamPuMean: null,
			tamPeouMean: null,
			notes: "Not started",
		});
	}
	return rows;
}

export function formatSheetCell(value: string | number | null, numeric?: boolean): string {
	if (value === null || value === undefined || value === "") return "—";
	if (typeof value === "number") {
		if (!Number.isFinite(value)) return "—";
		if (numeric) {
			return Number.isInteger(value) ? String(value) : value.toFixed(2);
		}
	}
	return String(value);
}

function escapeCsvCell(cell: string): string {
	if (cell.includes(",") || cell.includes('"') || cell.includes("\n")) {
		return `"${cell.replace(/"/g, '""')}"`;
	}
	return cell;
}

export function sheetRowsToCsv(rows: readonly SheetRow[]): string {
	const header = SHEET_COLUMNS.map((column) => escapeCsvCell(column.label)).join(",");
	const lines = rows.map((row) =>
		SHEET_COLUMNS.map((column) => escapeCsvCell(String(row[column.key] ?? ""))).join(","),
	);
	return [header, ...lines].join("\n");
}

import type { AssignmentAnalytics } from "./analytics-service.shared";
import {
	analyticsRows,
	conditionForStudyGroup,
	configurationLabel,
} from "./analytics-service.shared";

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
	| "completeness"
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
	{ key: "completeness", label: "Participant Completeness" },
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

function formatRaw(raw: number | null | undefined, total: number | null | undefined): string {
	if (raw == null) return "";
	return total ? `${raw}/${total}` : String(raw);
}

function round(value: number | null | undefined, digits = 2): number | null {
	if (value == null || !Number.isFinite(value)) return null;
	const factor = 10 ** digits;
	return Math.round(value * factor) / factor;
}

function formatTimestamp(value: number | null): string {
	if (value === null) return "";
	const date = new Date(value);
	return Number.isNaN(date.getTime()) ? "" : date.toISOString();
}

export function buildSheetRows(data: AssignmentAnalytics): SheetRow[] {
	return analyticsRows(data).map(({ learner, map, pre, post, delayed, status, completeness }) => {
		const delta =
			pre.preTestScore != null && post.postTestScore != null
				? round(post.postTestScore - pre.preTestScore)
				: null;
		const notes: string[] = [];
		if (status === "draft") notes.push("Draft map");
		if (map && map.score === null) notes.push("No map diagnosis");
		if (completeness !== "complete")
			notes.push(
				completeness === "not_started" ? "Not started" : completeness.replaceAll("_", " "),
			);
		return {
			studentName: learner.userName,
			studentId: learner.studentId ?? "",
			email: learner.userEmail,
			studyGroup: learner.studyGroup ?? "",
			condition: learner.condition ?? conditionForStudyGroup(learner.studyGroup),
			configuration: map ? configurationLabel(map) : (learner.segmentConfigName ?? ""),
			configSelection: map?.configSelection ?? "",
			configChosenAt: formatTimestamp(map?.configChosenAt ?? null),
			attempt: map?.attempt ?? "",
			status,
			completeness,
			submittedAt: formatTimestamp(map?.submittedAt ?? null),
			learnerMapId: map?.learnerMapId ?? "",
			mapScore: status === "draft" ? null : round(map?.score),
			correct: map?.correct ?? null,
			missing: map?.missing ?? null,
			excessive: map?.excessive ?? null,
			totalGoal: map?.totalGoalPropositions ?? null,
			mapBuildDurationSeconds: map?.mapBuildDurationSeconds ?? null,
			segmentsVisited: map?.segmentsVisited ?? null,
			segmentTimeSeconds: map?.segmentTimeSeconds ?? null,
			preTest: formatRaw(pre.preTestRaw, pre.preTestTotal),
			preTestScore: round(pre.preTestScore),
			preTestDurationSeconds: pre.preTestDurationSeconds ?? null,
			postTest: formatRaw(post.postTestRaw, post.postTestTotal),
			postTestScore: round(post.postTestScore),
			postTestDurationSeconds: post.postTestDurationSeconds ?? null,
			delayedTest: formatRaw(delayed.delayedPostTestRaw, delayed.delayedPostTestTotal),
			delayedTestScore: round(delayed.delayedPostTestScore),
			delayedTestDurationSeconds: delayed.delayedPostTestDurationSeconds ?? null,
			prePostDelta: delta,
			questionnaireMean: round(learner.questionnaireMean),
			tamMean: round(learner.tamMean),
			tamPuMean: round(learner.tamPuMean),
			tamPeouMean: round(learner.tamPeouMean),
			notes: notes.length > 0 ? notes.join("; ") : "Complete",
		};
	});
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

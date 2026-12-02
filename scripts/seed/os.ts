/**
 * OS Frame-Pen demo seed — the end-to-end fixture for the segmentation flow.
 *
 * Creates a complete "Sistem Operasi" activity on top of the base seed:
 *   - Topic + reading text (4 paragraphs) + goal map with 14 concepts and
 *     15 propositions (OS, kernel, processes, memory, file system).
 *   - ONE kit over that goal map.
 *   - TWO segment configurations built from frame boxes (the Frame/Pen tool):
 *       Gmap 1 - Segmentasi 1  → frames by reading/function groups
 *       Gmap 1 - Segmentasi 2  → frames by kernel/process/memory/I/O layers
 *     Every segment stores frameBounds, so the frames appear in the goal-map
 *     editor immediately and can still be dragged/resized by the teacher.
 *   - Pre-Test / Post-Test (5 MCQ about OS).
 *   - ONE assignment with student-choice: Full Kit-Build + both configurations.
 *   - Four student accounts in cohort "OS — Kelas Uji":
 *       os01 → chose Segmentasi 1, submitted
 *       os02 → chose Segmentasi 2, submitted
 *       os03 → chose Full Kit-Build, submitted
 *       os04 → pre-test done, no learner map (use this one to try the chooser)
 *
 * Run AFTER `db:seed` (idempotent — safe to re-run):
 *   pnpm run db:seed:os
 */
import { and, eq, inArray, isNull } from "drizzle-orm";
import { Effect, Layer, Logger } from "effect";

import { compareMaps, type Edge, type Node } from "@/features/learner-map/lib/comparator";
import { Auth } from "@/lib/auth";
import { RateLimiter } from "@/lib/rate-limiter";
import { randomString } from "@/lib/utils";
import { Database, DatabaseLive } from "@/server/db/client";
import {
	assignments,
	assignmentTargets,
	diagnoses,
	formProgress,
	formResponses,
	forms,
	goalMaps,
	kits,
	learnerMaps,
	mapSegments,
	questions,
	segmentConfigs,
	texts,
	topics,
} from "@/server/db/schema/app-schema";
import { cohortMembers, cohorts, user } from "@/server/db/schema/auth-schema";

const TEACHER_EMAIL = "alex@kitbuild.mail";
const TOPIC_TITLE = "Goal Maps for Sistem Operasi";
const MATERIAL_TITLE = "Sistem Operasi";
const COHORT_NAME = "OS — Kelas Uji";
const STUDENT_PASSWORD = "osdemo12345";
const CONFIG_ONE = "Gmap 1 - Segmentasi 1";
const CONFIG_TWO = "Gmap 1 - Segmentasi 2";
const ASSIGNMENT_TITLE = "Sistem Operasi — Pilih Full atau Konfigurasi";

const READING_TEXT = `## Sistem Operasi

Sistem operasi adalah perangkat lunak sistem yang mengelola perangkat keras dan menyediakan layanan bagi program aplikasi. Kernel adalah inti sistem operasi yang berjalan dengan hak istimewa dan mengatur akses ke CPU, memori, serta perangkat I/O. Shell dan system call menjadi antarmuka bagi pengguna dan program untuk meminta layanan kernel.

Program yang sedang berjalan disebut proses. Setiap proses memiliki ruang alamat sendiri dan minimal satu thread. Scheduler memilih proses atau thread yang siap dijalankan, sedangkan sinkronisasi mengatur akses bersama ke sumber daya dan mencegah deadlock.

Manajemen memori membagi memori fisik kepada proses-proses yang aktif. Virtual memory memberi setiap proses ruang alamat logis yang lebih besar daripada RAM, dan paging memindahkan halaman antara memori fisik dan penyimpanan ketika diperlukan.

File system menyimpan serta mengatur berkas dan direktori. Device driver menjadi jembatan antara kernel dan perangkat keras, sementara system call meneruskan permintaan program ke kernel dengan aman.`;

type Concept = { id: string; label: string; x: number; y: number };

const CONCEPTS: Concept[] = [
	{ id: "os", label: "Sistem Operasi", x: 620, y: 100 },
	{ id: "kernel", label: "Kernel", x: 300, y: 180 },
	{ id: "system-call", label: "System Call", x: 620, y: 180 },
	{ id: "shell", label: "Shell", x: 940, y: 180 },
	{ id: "proses", label: "Proses", x: 80, y: 390 },
	{ id: "thread", label: "Thread", x: 300, y: 390 },
	{ id: "scheduler", label: "Scheduler", x: 520, y: 390 },
	{ id: "sinkronisasi", label: "Sinkronisasi", x: 860, y: 390 },
	{ id: "deadlock", label: "Deadlock", x: 1080, y: 390 },
	{ id: "memori", label: "Manajemen Memori", x: 160, y: 620 },
	{ id: "virtual-memory", label: "Virtual Memory", x: 380, y: 620 },
	{ id: "paging", label: "Paging", x: 600, y: 620 },
	{ id: "file-system", label: "File System", x: 960, y: 620 },
	{ id: "device-driver", label: "Device Driver", x: 1180, y: 620 },
];

type Proposition = { id: string; source: string; target: string; link: string };

const PROPOSITIONS: Proposition[] = [
	{ id: "p1", source: "os", target: "kernel", link: "memiliki" },
	{ id: "p2", source: "os", target: "proses", link: "menjalankan" },
	{ id: "p3", source: "proses", target: "thread", link: "memiliki" },
	{ id: "p4", source: "scheduler", target: "proses", link: "menjadwalkan" },
	{ id: "p5", source: "proses", target: "memori", link: "memakai" },
	{ id: "p6", source: "memori", target: "virtual-memory", link: "menggunakan" },
	{ id: "p7", source: "virtual-memory", target: "paging", link: "memakai" },
	{ id: "p8", source: "os", target: "file-system", link: "menyediakan" },
	{ id: "p9", source: "file-system", target: "device-driver", link: "mengakses" },
	{ id: "p10", source: "proses", target: "system-call", link: "meminta" },
	{ id: "p11", source: "system-call", target: "kernel", link: "masuk ke" },
	{ id: "p12", source: "sinkronisasi", target: "deadlock", link: "mencegah" },
	{ id: "p13", source: "thread", target: "scheduler", link: "dijadwalkan" },
	{ id: "p14", source: "shell", target: "system-call", link: "memanggil" },
	{ id: "p15", source: "kernel", target: "device-driver", link: "mengendalikan" },
];

type SegmentDef = {
	configKey: "one" | "two";
	name: string;
	color: string;
	conceptIds: string[];
};

const SEGMENTS: SegmentDef[] = [
	{
		configKey: "one",
		name: "G1 · Frame 1 — Dasar OS",
		color: "#dc2626",
		conceptIds: ["os", "kernel", "system-call", "shell"],
	},
	{
		configKey: "one",
		name: "G1 · Frame 2 — Eksekusi Proses",
		color: "#d97706",
		conceptIds: ["proses", "thread", "scheduler"],
	},
	{
		configKey: "one",
		name: "G1 · Frame 3 — Manajemen Memori",
		color: "#0284c7",
		conceptIds: ["memori", "virtual-memory", "paging"],
	},
	{
		configKey: "one",
		name: "G1 · Frame 4 — Sinkronisasi & I/O",
		color: "#16a34a",
		conceptIds: ["sinkronisasi", "deadlock", "file-system", "device-driver"],
	},
	{
		configKey: "two",
		name: "G2 · Frame 1 — Kernel & Antarmuka",
		color: "#dc2626",
		conceptIds: ["os", "kernel", "system-call", "shell"],
	},
	{
		configKey: "two",
		name: "G2 · Frame 2 — Proses & Konkurensi",
		color: "#d97706",
		conceptIds: ["proses", "thread", "scheduler", "sinkronisasi", "deadlock"],
	},
	{
		configKey: "two",
		name: "G2 · Frame 3 — Manajemen Memori",
		color: "#0284c7",
		conceptIds: ["memori", "virtual-memory", "paging"],
	},
	{
		configKey: "two",
		name: "G2 · Frame 4 — File & Device",
		color: "#16a34a",
		conceptIds: ["file-system", "device-driver"],
	},
];

// A frame drawn with the Pen/Frame tool is stored as a rectangle around its
// concepts. These boxes are computed so the seed opens with visible frames;
// the teacher can still move or resize them in the editor afterwards.
const NODE_W = 220;
const NODE_H = 90;
const FRAME_PAD = 34;
const LABEL_STRIP = 24;

function frameBoundsFor(conceptIds: string[]) {
	const points = conceptIds.map((id) => CONCEPTS.find((concept) => concept.id === id));
	const xs = points.map((point) => point?.x ?? 0);
	const ys = points.map((point) => point?.y ?? 0);
	const x = Math.min(...xs) - FRAME_PAD;
	const y = Math.min(...ys) - FRAME_PAD - LABEL_STRIP;
	return {
		x,
		y,
		w: Math.max(...xs) + NODE_W + FRAME_PAD - x,
		h: Math.max(...ys) + NODE_H + FRAME_PAD + LABEL_STRIP - y,
	};
}

function buildGoalMap() {
	const connectorId = (propositionId: string) => `c-${propositionId}`;
	const connectorPosition = (proposition: Proposition, index: number) => {
		const source = CONCEPTS.find((concept) => concept.id === proposition.source);
		const target = CONCEPTS.find((concept) => concept.id === proposition.target);
		const x = ((source?.x ?? 0) + (target?.x ?? 0)) / 2 + ((index % 3) - 1) * 34;
		const y = ((source?.y ?? 0) + (target?.y ?? 0)) / 2 + (index % 2 === 0 ? -24 : 24);
		return { x: Math.round(x), y: Math.round(y) };
	};

	const nodes = [
		...CONCEPTS.map((concept) => ({
			id: concept.id,
			type: "text" as const,
			position: { x: concept.x, y: concept.y },
			data: { label: concept.label },
		})),
		...PROPOSITIONS.map((proposition, index) => ({
			id: connectorId(proposition.id),
			type: "connector" as const,
			position: connectorPosition(proposition, index),
			data: { label: proposition.link },
		})),
	];
	const edges = PROPOSITIONS.flatMap((proposition) => [
		{
			id: `${proposition.id}-in`,
			source: proposition.source,
			target: connectorId(proposition.id),
		},
		{
			id: `${proposition.id}-out`,
			source: connectorId(proposition.id),
			target: proposition.target,
		},
	]);
	return { nodes, edges, connectorId };
}

type SeedQuestion = {
	questionText: string;
	options: Array<{ id: string; text: string }>;
	correctOptionId: string;
};

function mcq(
	index: number,
	questionText: string,
	texts_: [string, string, string, string],
	correctIndex: number,
): SeedQuestion {
	const options = texts_.map((text, optionIndex) => ({
		id: `os${index}_opt${optionIndex}`,
		text,
	}));
	return {
		questionText,
		options,
		correctOptionId: `os${index}_opt${correctIndex}`,
	};
}

const OS_QUESTIONS: SeedQuestion[] = [
	mcq(
		1,
		"Apa fungsi utama sistem operasi?",
		[
			"Mengelola perangkat keras dan menyediakan layanan bagi program",
			"Mengompilasi seluruh kode sumber aplikasi",
			"Mendesain antarmuka grafis setiap aplikasi",
			"Menghitung pajak penjualan",
		],
		0,
	),
	mcq(
		2,
		"Bagian sistem operasi yang berjalan dengan hak istimewa dan mengatur akses perangkat adalah?",
		["Shell", "Kernel", "File manager", "Desktop environment"],
		1,
	),
	mcq(
		3,
		"Program yang sedang dieksekusi disebut?",
		["Berkas", "Direktori", "Proses", "Paket"],
		2,
	),
	mcq(
		4,
		"Mekanisme yang memberi ruang alamat logis lebih besar daripada RAM adalah?",
		["Virtual memory", "Paging table", "Device driver", "Boot loader"],
		0,
	),
	mcq(
		5,
		"Komponen yang menjadi jembatan antara kernel dan perangkat keras adalah?",
		["Scheduler", "System call", "Device driver", "Shell"],
		2,
	),
];

function ensureUser(input: {
	email: string;
	password: string;
	name: string;
	role: "admin" | "teacher" | "student";
	studentId?: string;
	studyGroup?: "experiment" | "control";
}) {
	return Effect.gen(function* () {
		const db = yield* Database;
		const authService = yield* Auth;
		const existing = yield* db.select().from(user).where(eq(user.email, input.email)).limit(1);
		let userId: string;
		if (existing[0]) {
			userId = existing[0].id;
		} else {
			const signup = yield* Effect.tryPromise({
				try: () =>
					authService.api.signUpEmail({
						body: {
							email: input.email,
							password: input.password,
							name: input.name,
							studyGroup: input.studyGroup ?? "experiment",
						},
					}),
				catch: (error) => {
					console.error(`Failed to create user ${input.email}:`, error);
					return { user: null };
				},
			});
			if (!signup.user) {
				return yield* Effect.fail(new Error(`Gagal membuat user ${input.email}`));
			}
			userId = signup.user.id;
			yield* Effect.log(`  Created user: ${input.email}`);
		}

		yield* db
			.update(user)
			.set({
				role: input.role,
				name: input.name,
				...(input.studentId ? { studentId: input.studentId } : {}),
				...(input.studyGroup ? { studyGroup: input.studyGroup } : {}),
				...(existing[0]?.deletedAt ? { deletedAt: null } : {}),
			})
			.where(eq(user.id, userId));
		return userId;
	});
}

function ensureCohort(name: string) {
	return Effect.gen(function* () {
		const db = yield* Database;
		const existing = yield* db.select().from(cohorts).where(eq(cohorts.name, name)).limit(1);
		if (existing[0]) return existing[0].id;
		const cohortId = randomString();
		yield* db.insert(cohorts).values({ id: cohortId, name, description: `${name} cohort` });
		yield* Effect.log(`  Created cohort: ${name}`);
		return cohortId;
	});
}

function ensureMembership(cohortId: string, userId: string) {
	return Effect.gen(function* () {
		const db = yield* Database;
		const existing = yield* db
			.select()
			.from(cohortMembers)
			.where(and(eq(cohortMembers.cohortId, cohortId), eq(cohortMembers.userId, userId)))
			.limit(1);
		if (existing[0]) return;
		yield* db.insert(cohortMembers).values({
			id: randomString(),
			cohortId,
			userId,
			role: "member",
		});
	});
}

function upsertMcqForm(input: {
	title: string;
	description: string;
	type: "pre_test" | "post_test";
	teacherId: string;
	questions_: SeedQuestion[];
}) {
	return Effect.gen(function* () {
		const db = yield* Database;
		const existing = yield* db
			.select()
			.from(forms)
			.where(eq(forms.title, input.title))
			.limit(1);
		let formId: string;
		if (existing[0]) {
			formId = existing[0].id;
			yield* db
				.update(forms)
				.set({
					description: input.description,
					type: input.type,
					audience: "all",
					status: "published",
					createdBy: input.teacherId,
				})
				.where(eq(forms.id, formId));
		} else {
			formId = randomString();
			yield* db.insert(forms).values({
				id: formId,
				title: input.title,
				description: input.description,
				type: input.type,
				audience: "all",
				status: "published",
				createdBy: input.teacherId,
			});
		}

		const existingQuestions = yield* db
			.select()
			.from(questions)
			.where(eq(questions.formId, formId));

		for (const [index, question] of input.questions_.entries()) {
			const values = {
				formId,
				type: "mcq" as const,
				questionText: question.questionText,
				options: {
					type: "mcq",
					options: question.options,
					correctOptionIds: [question.correctOptionId],
					shuffle: true,
				},
				orderIndex: index,
				required: false,
			};
			const existingQuestion = existingQuestions[index];
			if (existingQuestion) {
				yield* db
					.update(questions)
					.set(values)
					.where(eq(questions.id, existingQuestion.id));
			} else {
				yield* db.insert(questions).values({ id: randomString(), ...values });
			}
		}
		if (existingQuestions.length > input.questions_.length) {
			const stale = existingQuestions.slice(input.questions_.length);
			yield* db.delete(questions).where(
				inArray(
					questions.id,
					stale.map((question) => question.id),
				),
			);
		}
		return formId;
	});
}

function seedPreTestProgress(formId: string, userIds: string[]) {
	return Effect.gen(function* () {
		const db = yield* Database;
		const questionRows = yield* db.select().from(questions).where(eq(questions.formId, formId));
		const sorted = questionRows.sort((a, b) => a.orderIndex - b.orderIndex);

		for (const [userIndex, userId] of userIds.entries()) {
			const existingResponse = yield* db
				.select()
				.from(formResponses)
				.where(and(eq(formResponses.formId, formId), eq(formResponses.userId, userId)))
				.limit(1);
			const submittedAt = new Date(Date.now() - (userIndex + 2) * 60 * 60 * 1000);

			if (!existingResponse[0]) {
				const answers: Record<string, string> = {};
				const pattern = [1, 1, 0, 1, 1];
				for (const [index, row] of sorted.entries()) {
					const parsed = row.options as {
						options?: Array<{ id: string }>;
						correctOptionIds?: string[];
					} | null;
					const options = parsed?.options ?? [];
					const correctIds = parsed?.correctOptionIds ?? [];
					if (options.length === 0) continue;
					const wantCorrect = pattern[index % pattern.length] === 1;
					answers[row.id] = wantCorrect
						? (correctIds[0] ?? options[0]?.id ?? "")
						: (options.find((option) => !correctIds.includes(option.id))?.id ??
							options[0]?.id ??
							"");
				}
				yield* db.insert(formResponses).values({
					id: randomString(),
					formId,
					userId,
					answers,
					submittedAt,
					timeSpentSeconds: 300,
				});
			}

			const existingProgress = yield* db
				.select()
				.from(formProgress)
				.where(and(eq(formProgress.formId, formId), eq(formProgress.userId, userId)))
				.limit(1);
			if (!existingProgress[0]) {
				yield* db.insert(formProgress).values({
					id: randomString(),
					formId,
					userId,
					status: "completed",
					completedAt: submittedAt,
				});
			}
		}
	});
}

function seedLearnerMap(input: {
	assignmentId: string;
	goalMapId: string;
	kitId: string;
	userId: string;
	configId: string | null;
	selection: "chosen" | "full";
	propositionIds: string[];
	submittedAt: Date;
	goalNodes: Node[];
	goalEdges: Edge[];
	connectorId: (propositionId: string) => string;
}) {
	return Effect.gen(function* () {
		const db = yield* Database;
		const existing = yield* db
			.select()
			.from(learnerMaps)
			.where(
				and(
					eq(learnerMaps.assignmentId, input.assignmentId),
					eq(learnerMaps.userId, input.userId),
				),
			)
			.limit(1);
		if (existing[0]) {
			yield* Effect.log(`  Learner map exists: ${input.userId}`);
			return;
		}

		const propositionById = new Map(
			PROPOSITIONS.map((proposition) => [proposition.id, proposition]),
		);
		const learnerEdges: Edge[] = input.propositionIds.flatMap((propositionId) => {
			const proposition = propositionById.get(propositionId);
			if (!proposition) return [];
			const connectorId = input.connectorId(propositionId);
			return [
				{
					id: `${propositionId}-learn-in`,
					source: proposition.source,
					target: connectorId,
				},
				{
					id: `${propositionId}-learn-out`,
					source: connectorId,
					target: proposition.target,
				},
			];
		});

		const learnerMapId = randomString();
		const firstInteractionAt = new Date(input.submittedAt.getTime() - 45 * 60 * 1000);
		yield* db.insert(learnerMaps).values({
			id: learnerMapId,
			assignmentId: input.assignmentId,
			goalMapId: input.goalMapId,
			kitId: input.kitId,
			userId: input.userId,
			nodes: input.goalNodes,
			edges: learnerEdges,
			status: "submitted",
			attempt: 1,
			firstInteractionAt,
			segmentConfigId: input.configId,
			configSelection: input.selection,
			configChosenAt: new Date(firstInteractionAt.getTime() - 10 * 60 * 1000),
			submittedAt: input.submittedAt,
		});

		const result = compareMaps(input.goalNodes, input.goalEdges, input.goalNodes, learnerEdges);
		yield* db.insert(diagnoses).values({
			id: randomString(),
			goalMapId: input.goalMapId,
			learnerMapId,
			summary: `Score: ${Math.round(result.score * 100)}% (${result.correct.length}/${result.totalGoalPropositions} correct propositions)`,
			perLink: {
				correct: result.correct,
				missing: result.missing,
				excessive: result.excessive,
			},
			score: result.score,
			rubricVersion: "1.0",
		});
		yield* Effect.log(
			`  Learner map ${input.userId}: ${Math.round(result.score * 100)}% (${input.selection})`,
		);
	});
}

const program = Effect.gen(function* () {
	const db = yield* Database;
	const goalMapData = buildGoalMap();
	const goalNodes = goalMapData.nodes as unknown as Node[];
	const goalEdges = goalMapData.edges as unknown as Edge[];

	yield* Effect.log("--- Seed OS Frame-Pen demo ---");

	// 1. Teacher and test students ------------------------------------------------
	const teacherId = yield* ensureUser({
		email: TEACHER_EMAIL,
		password: "alex12345",
		name: "Alex",
		role: "teacher",
	});

	const studentDefs = [
		{ email: "os01@kitbuild.mail", name: "OS 01", studentId: "OS-01" },
		{ email: "os02@kitbuild.mail", name: "OS 02", studentId: "OS-02" },
		{ email: "os03@kitbuild.mail", name: "OS 03", studentId: "OS-03" },
		{ email: "os04@kitbuild.mail", name: "OS 04", studentId: "OS-04" },
	];
	const studentIds: string[] = [];
	for (const student of studentDefs) {
		studentIds.push(
			yield* ensureUser({
				email: student.email,
				password: STUDENT_PASSWORD,
				name: student.name,
				role: "student",
				studentId: student.studentId,
				studyGroup: "experiment",
			}),
		);
	}

	const cohortId = yield* ensureCohort(COHORT_NAME);
	for (const userId of studentIds) {
		yield* ensureMembership(cohortId, userId);
	}

	// 2. Topic, text, and the full OS goal map ------------------------------------
	const existingTopic = yield* db
		.select()
		.from(topics)
		.where(eq(topics.title, TOPIC_TITLE))
		.limit(1);
	let topicId: string;
	if (existingTopic[0]) {
		topicId = existingTopic[0].id;
	} else {
		topicId = randomString();
		yield* db.insert(topics).values({
			id: topicId,
			title: TOPIC_TITLE,
			description: "Sistem operasi: kernel, proses, memori, dan file system.",
		});
		yield* Effect.log(`  Created topic: ${TOPIC_TITLE}`);
	}

	const existingText = yield* db
		.select()
		.from(texts)
		.where(eq(texts.title, MATERIAL_TITLE))
		.limit(1);
	let textId: string;
	if (existingText[0]) {
		textId = existingText[0].id;
		yield* db.update(texts).set({ content: READING_TEXT }).where(eq(texts.id, textId));
	} else {
		textId = randomString();
		yield* db
			.insert(texts)
			.values({ id: textId, title: MATERIAL_TITLE, content: READING_TEXT });
	}

	const existingGoalMap = yield* db
		.select()
		.from(goalMaps)
		.where(eq(goalMaps.title, MATERIAL_TITLE))
		.limit(1);
	let goalMapId: string;
	if (existingGoalMap[0]) {
		goalMapId = existingGoalMap[0].id;
		yield* db
			.update(goalMaps)
			.set({
				description: "Goal map Sistem Operasi untuk uji segmentasi berbasis frame.",
				nodes: goalMapData.nodes,
				edges: goalMapData.edges,
				textId,
				topicId,
				teacherId,
			})
			.where(eq(goalMaps.id, goalMapId));
		yield* Effect.log("  Updated goal map: Sistem Operasi");
	} else {
		goalMapId = randomString();
		yield* db.insert(goalMaps).values({
			id: goalMapId,
			teacherId,
			title: MATERIAL_TITLE,
			description: "Goal map Sistem Operasi untuk uji segmentasi berbasis frame.",
			nodes: goalMapData.nodes,
			edges: goalMapData.edges,
			direction: "bi",
			type: "teacher",
			textId,
			topicId,
		});
		yield* Effect.log("  Created goal map: Sistem Operasi");
	}

	// 3. Two frame-based segment configurations -----------------------------------
	const configDefs = [
		{ key: "one" as const, name: CONFIG_ONE },
		{ key: "two" as const, name: CONFIG_TWO },
	];
	const configIdByKey = new Map<"one" | "two", string>();
	for (const [index, config] of configDefs.entries()) {
		const existingConfig = yield* db
			.select({ id: segmentConfigs.id })
			.from(segmentConfigs)
			.where(
				and(
					eq(segmentConfigs.goalMapId, goalMapId),
					eq(segmentConfigs.name, config.name),
					isNull(segmentConfigs.deletedAt),
				),
			)
			.limit(1);
		let configId = existingConfig[0]?.id;
		if (!configId) {
			configId = randomString();
			yield* db.insert(segmentConfigs).values({
				id: configId,
				goalMapId,
				name: config.name,
				orderIndex: index,
			});
		}
		configIdByKey.set(config.key, configId);
	}

	const existingSegments = yield* db
		.select()
		.from(mapSegments)
		.where(eq(mapSegments.goalMapId, goalMapId));
	for (const [index, segment] of SEGMENTS.entries()) {
		const configId = configIdByKey.get(segment.configKey);
		if (!configId) throw new Error(`Missing configuration for segment ${segment.name}`);
		const values = {
			goalMapId,
			configId,
			name: segment.name,
			orderIndex: index,
			color: segment.color,
			nodeIds: segment.conceptIds,
			frameBounds: frameBoundsFor(segment.conceptIds),
			deletedAt: null,
		};
		const existing = existingSegments.find((row) => row.name === segment.name);
		if (existing) {
			yield* db.update(mapSegments).set(values).where(eq(mapSegments.id, existing.id));
		} else {
			yield* db.insert(mapSegments).values({ id: randomString(), ...values });
		}
	}
	yield* Effect.log("  Frames ready: 2 configurations x 4 segments");

	// 4. One kit over the goal map ------------------------------------------------
	const kitName = "OS Kit — Frame Pen";
	const kitNodes = goalMapData.nodes.filter(
		(node) => node.type === "text" || node.type === "connector",
	);
	const existingKit = yield* db.select().from(kits).where(eq(kits.name, kitName)).limit(1);
	let kitId: string;
	if (existingKit[0]) {
		kitId = existingKit[0].id;
		yield* db
			.update(kits)
			.set({
				layout: "preset",
				enabled: true,
				goalMapId,
				teacherId,
				textId,
				nodes: kitNodes,
				edges: [],
			})
			.where(eq(kits.id, kitId));
	} else {
		kitId = randomString();
		yield* db.insert(kits).values({
			id: kitId,
			kitId: randomString(),
			name: kitName,
			layout: "preset",
			enabled: true,
			goalMapId,
			teacherId,
			textId,
			nodes: kitNodes,
			edges: [],
		});
	}
	yield* Effect.log(`  Kit ready: ${kitName}`);

	// 5. Tests --------------------------------------------------------------------
	const preTestFormId = yield* upsertMcqForm({
		title: "Sistem Operasi Pre-Test (Frame Pen)",
		description: "5 soal pilihan ganda tentang bacaan Sistem Operasi.",
		type: "pre_test",
		teacherId,
		questions_: OS_QUESTIONS,
	});
	const postTestFormId = yield* upsertMcqForm({
		title: "Sistem Operasi Post-Test (Frame Pen)",
		description: "5 soal pilihan ganda tentang bacaan Sistem Operasi — sama dengan pre-test.",
		type: "post_test",
		teacherId,
		questions_: OS_QUESTIONS,
	});
	yield* seedPreTestProgress(preTestFormId, studentIds);
	yield* Effect.log("  Pre-Test / Post-Test ready; all students passed the pre-test gate");

	// 6. One student-choice assignment: Full, or one of the two configurations ----
	const existingAssignment = yield* db
		.select()
		.from(assignments)
		.where(eq(assignments.title, ASSIGNMENT_TITLE))
		.limit(1);
	const assignmentValues = {
		goalMapId,
		kitId,
		title: ASSIGNMENT_TITLE,
		description:
			"Guru menyiapkan dua konfigurasi frame: Segmentasi 1 (per fungsi baca) dan Segmentasi 2 (per lapisan OS). Setelah pre-test, siswa memilih Full Kit-Build atau salah satu konfigurasi.",
		readingMaterial: READING_TEXT,
		timeLimitMinutes: 45,
		startDate: new Date(Date.now() - 2 * 60 * 60 * 1000),
		dueAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
		preTestFormId,
		postTestFormId,
		allowedConfigIds: [configIdByKey.get("one") as string, configIdByKey.get("two") as string],
		configPolicy: "student-choice" as const,
		allowFullMap: true,
		createdBy: teacherId,
	};
	let assignmentId: string;
	if (existingAssignment[0]) {
		assignmentId = existingAssignment[0].id;
		yield* db.update(assignments).set(assignmentValues).where(eq(assignments.id, assignmentId));
	} else {
		assignmentId = randomString();
		yield* db.insert(assignments).values({ id: assignmentId, ...assignmentValues });
	}
	yield* db.delete(assignmentTargets).where(eq(assignmentTargets.assignmentId, assignmentId));
	yield* db.insert(assignmentTargets).values({
		id: randomString(),
		assignmentId,
		cohortId,
		userId: null,
	});
	yield* Effect.log(`  Assignment ready: ${ASSIGNMENT_TITLE}`);

	// 7. Three submitted attempts + one untouched student for the chooser --------
	const submittedAt = new Date(Date.now() - 3 * 60 * 60 * 1000);
	const learnerDefs = [
		{
			userId: studentIds[0] as string,
			configId: configIdByKey.get("one") as string,
			selection: "chosen" as const,
			propositionIds: [
				"p1",
				"p2",
				"p3",
				"p4",
				"p5",
				"p6",
				"p8",
				"p10",
				"p11",
				"p12",
				"p14",
				"p15",
			],
		},
		{
			userId: studentIds[1] as string,
			configId: configIdByKey.get("two") as string,
			selection: "chosen" as const,
			propositionIds: [
				"p1",
				"p2",
				"p3",
				"p5",
				"p6",
				"p7",
				"p8",
				"p9",
				"p10",
				"p11",
				"p13",
				"p14",
			],
		},
		{
			userId: studentIds[2] as string,
			configId: null,
			selection: "full" as const,
			propositionIds: PROPOSITIONS.map((proposition) => proposition.id),
		},
	];
	for (const learner of learnerDefs) {
		yield* seedLearnerMap({
			assignmentId,
			goalMapId,
			kitId,
			userId: learner.userId,
			configId: learner.configId,
			selection: learner.selection,
			propositionIds: learner.propositionIds,
			submittedAt,
			goalNodes,
			goalEdges,
			connectorId: goalMapData.connectorId,
		});
	}

	yield* Effect.log(
		"--- Seed OS Frame-Pen selesai ---\n" +
			"  Teacher: alex@kitbuild.mail / alex12345\n" +
			"  Students: os01..os04@kitbuild.mail / osdemo12345\n" +
			"    os01 → Segmentasi 1 (submitted)\n" +
			"    os02 → Segmentasi 2 (submitted)\n" +
			"    os03 → Full Kit-Build (submitted)\n" +
			"    os04 → belum memilih (pakai untuk mencoba chooser)\n" +
			`  Goal map: ${MATERIAL_TITLE}\n` +
			`  Configurations: ${CONFIG_ONE}, ${CONFIG_TWO}\n` +
			`  Assignment: ${ASSIGNMENT_TITLE}`,
	);
}).pipe(
	Effect.provide(
		Layer.mergeAll(
			Layer.provideMerge(Auth.Default, DatabaseLive),
			RateLimiter.Default,
			Logger.pretty,
		),
	),
);

void Effect.runPromise(program);

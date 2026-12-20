/**
 * Siklus Karbon seed — dataset uji coba topik bebas.
 *
 * Creates a complete "Siklus Karbon" activity on top of the base seed:
 *   - Topic + reading text (4 paragraphs)
 *   - Goal map "Siklus Karbon" with 12 concepts and 13 propositions
 *     (25 map nodes, 26 edges)
 *   - ONE kit over that goal map (Full Kit-Build, tanpa segmentasi)
 *   - Forms: Pre-Test (8 MCQ), Post-Test (8 MCQ), dan Kuesioner Persepsi
 *     (8 Likert + 1 pertanyaan terbuka)
 *   - ONE assignment wiring the kit and all three forms
 *
 * Idempotent (safe to re-run). Run AFTER `db:seed`:
 *   pnpm run db:seed:karbon
 */
import { and, eq, inArray, isNull } from "drizzle-orm";
import { Effect, Layer, Logger } from "effect";

import { Auth } from "@/lib/auth";
import { RateLimiter } from "@/lib/rate-limiter";
import { randomString } from "@/lib/utils";
import { Database, DatabaseLive } from "@/server/db/client";
import {
	assignments,
	assignmentTargets,
	forms,
	goalMaps,
	kits,
	questions,
	texts,
	topics,
} from "@/server/db/schema/app-schema";
import { cohortMembers, cohorts, user } from "@/server/db/schema/auth-schema";

const TEACHER_EMAIL = "admin@kitbuild.mail";
const TOPIC_TITLE = "Siklus Karbon";
const GOAL_MAP_TITLE = "Siklus Karbon";
const KIT_NAME = "Siklus Karbon Kit — Uji Coba";
const ASSIGNMENT_TITLE = "Siklus Karbon — Kit-Build (Uji Coba)";

const DESCRIPTION =
	"Siklus karbon: perpindahan karbon antara atmosfer, biosfer, litosfer, dan hidrosfer melalui fotosintesis, respirasi, dekomposisi, dan aktivitas manusia.";

const READING_TEXT = `## Siklus Karbon

Karbon adalah unsur yang menjadi dasar bagi semua makhluk hidup. Siklus karbon adalah perpindahan karbon antara atmosfer, biosfer, litosfer, dan hidrosfer. Di atmosfer, karbon sebagian besar berada dalam bentuk karbon dioksida (CO2). Lautan juga menyimpan karbon dalam jumlah besar sebagai karbon dioksida terlarut.

Tumbuhan menyerap karbon dioksida dari atmosfer melalui stomata dan mengolahnya menjadi glukosa melalui fotosintesis dengan bantuan energi matahari. Hewan memperoleh karbon dengan memakan tumbuhan atau hewan lain. Melalui respirasi, hewan dan tumbuhan mengubah glukosa menjadi energi dan melepaskan kembali karbon dioksida ke atmosfer.

Sisa-sisa makhluk hidup mengalami dekomposisi oleh bakteri dan jamur. Sebagian karbon masuk ke tanah sebagai bahan organik yang menyuburkan tanah. Dalam waktu yang sangat lama, sisa organisme yang terkubur tanpa oksigen membentuk bahan bakar fosil seperti batu bara, minyak bumi, dan gas alam.

Aktivitas manusia, terutama pembakaran bahan bakar fosil dan penebangan hutan, melepaskan karbon dioksida dalam jumlah besar ke atmosfer. Karbon dioksida juga larut ke lautan dan dimanfaatkan organisme laut untuk membentuk cangkang karbonat. Dengan demikian, siklus karbon menjaga keseimbangan karbon di Bumi.`;

type SeedQuestion =
	| {
			type: "mcq";
			questionText: string;
			options: Array<{ id: string; text: string }>;
			correctOptionId: string;
	  }
	| { type: "likert"; questionText: string; scaleSize: number; labels: Record<string, string> }
	| { type: "text"; questionText: string; placeholder?: string };

type Concept = { id: string; label: string; x: number; y: number };
type Proposition = { id: string; source: string; target: string; link: string };

const CONCEPTS: Concept[] = [
	{ id: "siklus-karbon", label: "Siklus Karbon", x: 80, y: 140 },
	{ id: "atmosfer", label: "Atmosfer", x: 420, y: 140 },
	{ id: "karbon-dioksida", label: "Karbon Dioksida", x: 760, y: 140 },
	{ id: "lautan", label: "Lautan", x: 1100, y: 140 },
	{ id: "tumbuhan", label: "Tumbuhan", x: 420, y: 380 },
	{ id: "fotosintesis", label: "Fotosintesis", x: 760, y: 380 },
	{ id: "glukosa", label: "Glukosa", x: 1100, y: 380 },
	{ id: "hewan", label: "Hewan", x: 1100, y: 620 },
	{ id: "respirasi", label: "Respirasi", x: 760, y: 620 },
	{ id: "dekomposisi", label: "Dekomposisi", x: 420, y: 620 },
	{ id: "tanah", label: "Tanah", x: 80, y: 620 },
	{ id: "bahan-bakar-fosil", label: "Bahan Bakar Fosil", x: 420, y: 860 },
];

const PROPOSITIONS: Proposition[] = [
	{ id: "p1", source: "siklus-karbon", target: "atmosfer", link: "melibatkan" },
	{ id: "p2", source: "atmosfer", target: "karbon-dioksida", link: "mengandung" },
	{ id: "p3", source: "karbon-dioksida", target: "tumbuhan", link: "diserap oleh" },
	{ id: "p4", source: "tumbuhan", target: "fotosintesis", link: "melakukan" },
	{ id: "p5", source: "fotosintesis", target: "glukosa", link: "menghasilkan" },
	{ id: "p6", source: "glukosa", target: "hewan", link: "dikonsumsi oleh" },
	{ id: "p7", source: "hewan", target: "respirasi", link: "melakukan" },
	{ id: "p8", source: "respirasi", target: "karbon-dioksida", link: "melepaskan" },
	{ id: "p9", source: "tumbuhan", target: "dekomposisi", link: "terurai melalui" },
	{ id: "p10", source: "dekomposisi", target: "tanah", link: "menyuburkan" },
	{ id: "p11", source: "dekomposisi", target: "bahan-bakar-fosil", link: "membentuk" },
	{ id: "p12", source: "bahan-bakar-fosil", target: "karbon-dioksida", link: "melepaskan" },
	{ id: "p13", source: "karbon-dioksida", target: "lautan", link: "larut ke" },
];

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
	return { nodes, edges };
}

function mcq(
	questionIndex: number,
	questionText: string,
	texts_: [string, string, string, string],
	correctIndex: number,
): SeedQuestion {
	const options = texts_.map((text, idx) => ({
		id: `karbon${questionIndex}_opt${idx}`,
		text,
	}));
	return {
		type: "mcq",
		questionText,
		options,
		correctOptionId: `karbon${questionIndex}_opt${correctIndex}`,
	};
}

function likert(questionText: string): SeedQuestion {
	return {
		type: "likert",
		questionText,
		scaleSize: 5,
		labels: {
			"1": "Sangat Tidak Setuju",
			"2": "Tidak Setuju",
			"3": "Netral",
			"4": "Setuju",
			"5": "Sangat Setuju",
		},
	};
}

const KARBON_QUESTIONS: SeedQuestion[] = [
	mcq(
		0,
		"Bentuk utama karbon yang berada di atmosfer adalah ...",
		["Karbon dioksida", "Glukosa", "Karbonat", "Metana cair"],
		0,
	),
	mcq(
		1,
		"Proses yang menyerap karbon dioksida dari atmosfer adalah ...",
		["Respirasi", "Fotosintesis", "Dekomposisi", "Pembakaran"],
		1,
	),
	mcq(
		2,
		"Organisme yang melakukan fotosintesis untuk menyerap karbon dioksida adalah ...",
		["Hewan", "Jamur", "Tumbuhan", "Bakteri pengurai"],
		2,
	),
	mcq(
		3,
		"Hasil fotosintesis yang menjadi sumber karbon bagi hewan adalah ...",
		["Glukosa", "Oksigen", "Nitrogen", "Karbonat"],
		0,
	),
	mcq(
		4,
		"Proses yang melepaskan karbon dioksida kembali ke atmosfer dari makhluk hidup adalah ...",
		["Fotosintesis", "Dekomposisi", "Respirasi", "Sedimentasi"],
		2,
	),
	mcq(
		5,
		"Bahan bakar fosil terbentuk dari ...",
		[
			"Sisa makhluk hidup yang terurai lalu terkubur sangat lama",
			"Karbon dioksida yang larut di lautan",
			"Glukosa yang dihasilkan tumbuhan setiap hari",
			"Batuan karbonat di dasar laut",
		],
		0,
	),
	mcq(
		6,
		"Aktivitas manusia yang meningkatkan jumlah karbon dioksida di atmosfer adalah ...",
		["Menanam pohon", "Pembakaran bahan bakar fosil", "Membuat kompos", "Menjaga hutan"],
		1,
	),
	mcq(
		7,
		"Karbon dioksida yang larut ke lautan dimanfaatkan organisme laut untuk membentuk ...",
		["Cangkang karbonat", "Bahan bakar fosil", "Glukosa", "Tanah humus"],
		0,
	),
];

const QUESTIONNAIRE_QUESTIONS: SeedQuestion[] = [
	likert("Aktivitas Kit-Build membantu saya memahami materi tentang siklus karbon."),
	likert(
		"Menyusun kembali peta konsep membantu saya melihat hubungan antar konsep dalam siklus karbon.",
	),
	likert("Saya merasa lebih aktif belajar saat menyusun kembali peta konsep."),
	likert("Peta konsep memudahkan saya memahami alur perpindahan karbon di alam."),
	likert("Kegiatan Kit-Build meningkatkan minat saya mempelajari materi sains."),
	likert(
		"Saya dapat mengingat konsep-konsep penting tentang siklus karbon setelah menyusun peta konsep.",
	),
	likert("Saya ingin belajar materi lain dengan metode Kit-Build."),
	likert("Secara keseluruhan, pengalaman Kit-Build ini menyenangkan."),
	{
		type: "text",
		questionText:
			"Menurutmu, apa manfaat terbesar yang kamu rasakan saat menyusun kembali peta konsep Siklus Karbon? Jelaskan.",
		placeholder: "Tulis pendapatmu di sini...",
	},
];

function upsertForm(input: {
	title: string;
	description: string;
	type: "pre_test" | "post_test" | "questionnaire";
	teacherId: string;
	questions_: SeedQuestion[];
}) {
	return Effect.gen(function* () {
		const db = yield* Database;
		const existing = yield* db
			.select()
			.from(forms)
			.where(and(eq(forms.title, input.title), isNull(forms.deletedAt)))
			.limit(1);
		const formValues = {
			title: input.title,
			description: input.description,
			type: input.type,
			audience: "all" as const,
			status: "published" as const,
			createdBy: input.teacherId,
		};
		let formId: string;
		if (existing[0]) {
			formId = existing[0].id;
			yield* db.update(forms).set(formValues).where(eq(forms.id, formId));
		} else {
			formId = randomString();
			yield* db.insert(forms).values({ id: formId, ...formValues });
		}

		const existingQuestions = yield* db
			.select()
			.from(questions)
			.where(eq(questions.formId, formId));
		existingQuestions.sort((a, b) => a.orderIndex - b.orderIndex);

		for (const [index, q] of input.questions_.entries()) {
			const values = {
				formId,
				type: q.type,
				questionText: q.questionText,
				options:
					q.type === "mcq"
						? {
								type: "mcq",
								options: q.options,
								correctOptionIds: [q.correctOptionId],
								shuffle: true,
							}
						: q.type === "likert"
							? { type: "likert", scaleSize: q.scaleSize, labels: q.labels }
							: { type: "text", placeholder: q.placeholder },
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
					stale.map((q) => q.id),
				),
			);
		}
		return formId;
	});
}

const program = Effect.gen(function* () {
	const db = yield* Database;
	const goalMapData = buildGoalMap();

	yield* Effect.log("--- Seed Siklus Karbon (Uji Coba) ---");

	// 1. Owner (admin) -----------------------------------------------------------
	const admin = yield* db.select().from(user).where(eq(user.email, TEACHER_EMAIL)).limit(1);
	if (!admin[0]) {
		return yield* Effect.fail(
			new Error(`User ${TEACHER_EMAIL} tidak ditemukan - jalankan db:seed dulu`),
		);
	}
	const teacherId = admin[0].id;

	// 2. Topic -----------------------------------------------------------------
	let topicId: string;
	const existingTopic = (yield* db
		.select()
		.from(topics)
		.where(and(eq(topics.title, TOPIC_TITLE), isNull(topics.deletedAt)))
		.limit(1))[0];
	if (existingTopic) {
		topicId = existingTopic.id;
		yield* db
			.update(topics)
			.set({ description: DESCRIPTION, deletedAt: null })
			.where(eq(topics.id, topicId));
	} else {
		topicId = randomString();
		yield* db
			.insert(topics)
			.values({ id: topicId, title: TOPIC_TITLE, description: DESCRIPTION });
		yield* Effect.log(`  Created topic: ${TOPIC_TITLE}`);
	}

	// 3. Reading text ------------------------------------------------------------
	let text = (yield* db
		.select()
		.from(texts)
		.where(and(eq(texts.title, GOAL_MAP_TITLE), isNull(texts.deletedAt)))
		.limit(1))[0];
	let textId: string;
	if (text) {
		textId = text.id;
		yield* db
			.update(texts)
			.set({ content: READING_TEXT, deletedAt: null })
			.where(eq(texts.id, textId));
	} else {
		textId = randomString();
		yield* db
			.insert(texts)
			.values({ id: textId, title: GOAL_MAP_TITLE, content: READING_TEXT });
		yield* Effect.log("  Created reading text");
	}

	// 4. Goal map + kit ----------------------------------------------------------
	const existingGoalMap = (yield* db
		.select()
		.from(goalMaps)
		.where(and(eq(goalMaps.title, GOAL_MAP_TITLE), isNull(goalMaps.deletedAt)))
		.limit(1))[0];
	const goalMapValues = {
		teacherId,
		title: GOAL_MAP_TITLE,
		description: DESCRIPTION,
		nodes: goalMapData.nodes,
		edges: goalMapData.edges,
		direction: "bi" as const,
		type: "teacher" as const,
		textId,
		topicId,
		deletedAt: null,
	};
	let goalMapId: string;
	if (existingGoalMap) {
		goalMapId = existingGoalMap.id;
		yield* db.update(goalMaps).set(goalMapValues).where(eq(goalMaps.id, goalMapId));
		yield* Effect.log(
			`  Updated goal map: ${GOAL_MAP_TITLE} (${CONCEPTS.length} konsep, ${PROPOSITIONS.length} proposisi)`,
		);
	} else {
		goalMapId = randomString();
		yield* db.insert(goalMaps).values({ id: goalMapId, ...goalMapValues });
		yield* Effect.log(
			`  Created goal map: ${GOAL_MAP_TITLE} (${CONCEPTS.length} konsep, ${PROPOSITIONS.length} proposisi)`,
		);
	}

	const existingKit = (yield* db
		.select()
		.from(kits)
		.where(and(eq(kits.name, KIT_NAME), isNull(kits.deletedAt)))
		.limit(1))[0];
	const kitValues = {
		name: KIT_NAME,
		layout: "preset" as const,
		enabled: true,
		goalMapId,
		teacherId,
		textId,
		nodes: goalMapData.nodes,
		edges: [],
		deletedAt: null,
	};
	let kitId: string;
	if (existingKit) {
		kitId = existingKit.id;
		yield* db.update(kits).set(kitValues).where(eq(kits.id, kitId));
	} else {
		kitId = randomString();
		yield* db.insert(kits).values({ id: kitId, kitId: randomString(), ...kitValues });
	}
	yield* Effect.log(`  Kit ready: ${KIT_NAME} (${goalMapData.nodes.length} node)`);

	// 5. Forms -------------------------------------------------------------------
	const preTestFormId = yield* upsertForm({
		title: "Siklus Karbon Pre-Test",
		description:
			"8 soal pilihan ganda tentang bacaan Siklus Karbon (4 opsi) untuk mengukur pengetahuan awal.",
		type: "pre_test",
		teacherId,
		questions_: KARBON_QUESTIONS,
	});
	const postTestFormId = yield* upsertForm({
		title: "Siklus Karbon Post-Test",
		description:
			"8 soal pilihan ganda tentang bacaan Siklus Karbon (4 opsi) — sama dengan pre-test untuk mengukur peningkatan pemahaman.",
		type: "post_test",
		teacherId,
		questions_: KARBON_QUESTIONS,
	});
	const questionnaireFormId = yield* upsertForm({
		title: "Kuesioner Persepsi Siklus Karbon",
		description:
			"Kuesioner persepsi terhadap aktivitas Kit-Build Siklus Karbon (8 pernyataan skala Likert 1–5 + 1 pertanyaan terbuka).",
		type: "questionnaire",
		teacherId,
		questions_: QUESTIONNAIRE_QUESTIONS,
	});
	yield* Effect.log("  Forms ready: Pre-Test, Post-Test, Kuesioner Persepsi");

	// 6. Assignment --------------------------------------------------------------
	const startDate = new Date(Date.now() - 60 * 60 * 1000);
	const dueAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
	const existingAssignment = (yield* db
		.select()
		.from(assignments)
		.where(and(eq(assignments.title, ASSIGNMENT_TITLE), isNull(assignments.deletedAt)))
		.limit(1))[0];
	const assignmentValues = {
		goalMapId,
		kitId,
		title: ASSIGNMENT_TITLE,
		description:
			"KIT BUILD SIKLUS KARBON (UJI COBA): peta konsep dengan 12 konsep dan 13 proposisi. Kerjakan Pre-Test, susun kembali peta konsep secara keseluruhan (Full Kit-Build tanpa segmen), lalu kerjakan Post-Test dan Kuesioner Persepsi.",
		readingMaterial: READING_TEXT,
		timeLimitMinutes: 60,
		startDate,
		dueAt,
		preTestFormId,
		postTestFormId,
		delayedPostTestFormId: null,
		delayedPostTestDelayDays: null,
		tamFormId: null,
		questionnaireFormId,
		allowedConfigIds: [] as string[],
		configPolicy: "pinned" as const,
		allowFullMap: true,
		createdBy: teacherId,
		deletedAt: null,
	};
	let assignmentId: string;
	if (existingAssignment) {
		assignmentId = existingAssignment.id;
		yield* db.update(assignments).set(assignmentValues).where(eq(assignments.id, assignmentId));
	} else {
		assignmentId = randomString();
		yield* db.insert(assignments).values({ id: assignmentId, ...assignmentValues });
	}

	const demoEmails = ["tanaka@kitbuild.mail", "sari@kitbuild.mail", "rudi@kitbuild.mail"];
	const demoCohortNames = ["2A Marketing Management", "2B Marketing Management"];
	yield* db
		.update(user)
		.set({ deletedAt: null })
		.where(and(inArray(user.email, demoEmails), eq(user.role, "student")));
	const demoCohortRows = yield* db
		.select()
		.from(cohorts)
		.where(inArray(cohorts.name, demoCohortNames));
	const demoStudents = yield* db.select().from(user).where(inArray(user.email, demoEmails));
	for (const student of demoStudents) {
		for (const cohort of demoCohortRows) {
			const membership = (yield* db
				.select()
				.from(cohortMembers)
				.where(
					and(
						eq(cohortMembers.cohortId, cohort.id),
						eq(cohortMembers.userId, student.id),
					),
				)
				.limit(1))[0];
			if (membership) {
				yield* db
					.update(cohortMembers)
					.set({ deletedAt: null })
					.where(eq(cohortMembers.id, membership.id));
			} else {
				yield* db.insert(cohortMembers).values({
					id: randomString(),
					cohortId: cohort.id,
					userId: student.id,
				});
			}
		}
	}

	const targetRows: Array<{ cohortId: string | null; userId: string | null }> = [
		...demoCohortRows.map((cohort) => ({ cohortId: cohort.id, userId: null })),
		...demoStudents.map((student) => ({ cohortId: null, userId: student.id })),
	];
	yield* db
		.update(assignmentTargets)
		.set({ deletedAt: null })
		.where(eq(assignmentTargets.assignmentId, assignmentId));
	for (const target of targetRows) {
		const existingTarget = (yield* db
			.select()
			.from(assignmentTargets)
			.where(
				and(
					eq(assignmentTargets.assignmentId, assignmentId),
					target.cohortId
						? eq(assignmentTargets.cohortId, target.cohortId)
						: eq(assignmentTargets.userId, target.userId as string),
				),
			)
			.limit(1))[0];
		if (!existingTarget) {
			yield* db.insert(assignmentTargets).values({
				id: randomString(),
				assignmentId,
				cohortId: target.cohortId,
				userId: target.userId,
			});
		}
	}
	yield* Effect.log(`  Assignment ready: ${ASSIGNMENT_TITLE} (${targetRows.length} target)`);
	yield* Effect.log("--- Seed Siklus Karbon selesai ---");
});

export function seedSiklusKarbon() {
	return program.pipe(
		Effect.provide(
			Layer.mergeAll(
				Layer.provideMerge(Auth.Default, DatabaseLive),
				RateLimiter.Default,
				Logger.pretty,
			),
		),
	);
}

if (process.argv[1]) {
	const { pathToFileURL } = await import("node:url");
	if (import.meta.url === pathToFileURL(process.argv[1]).href) {
		void Effect.runPromise(seedSiklusKarbon());
	}
}

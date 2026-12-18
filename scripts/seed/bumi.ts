/**
 * Bumi seed — aktivitas Kit-Build TANPA SEGMENTASI.
 *
 * Creates/updates the "Bumi" activity on top of the base seed:
 *   - Reading text about Bumi (sejarah, struktur, sistem, dan gerak Bumi)
 *   - Goal map "Bumi" with 49 concepts and 48 propositions (97 nodes,
 *     96 edges) laid out as a horizontal concept tree
 *   - NO segmentation: existing segment configurations/segments for this
 *     goal map are removed and the assignment offers the Full map only
 *   - ONE kit over that goal map (students rebuild the whole map)
 *   - Forms: Pre-Test (14 MCQ), Post-Test (14 MCQ), and Kuesioner Persepsi
 *     (8 Likert + 1 open question)
 *   - ONE assignment wiring all three forms, without segmentation
 *
 * The existing Goal Map titled "Bumi" is reused (same id, teacher, topic, and
 * reading text). If it does not exist yet, it is created for admin@kitbuild.mail.
 *
 * Idempotent (safe to re-run). Run AFTER `db:seed`:
 *   pnpm run db:seed:bumi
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
	learnerMaps,
	mapSegments,
	questions,
	segmentConfigs,
	texts,
	topics,
} from "@/server/db/schema/app-schema";
import { cohortMembers, cohorts, user } from "@/server/db/schema/auth-schema";

const GOAL_MAP_TITLE = "Bumi";
const TOPIC_TITLE = "Bumi";
const FALLBACK_TEACHER_EMAIL = "admin@kitbuild.mail";
const KIT_NAME = "Bumi Kit — Tanpa Segmentasi";
const ASSIGNMENT_TITLE = "Bumi — Kit-Build Tanpa Segmentasi";

const DESCRIPTION =
	"Goal map Bumi utuh tanpa segmentasi: sejarah pembentukan, struktur lapisan Bumi, sistem atmosfer-hidrosfer-biosfer, dan gerak Bumi.";

const READING_TEXT = `## Bumi

Bumi adalah planet ketiga dari Matahari dan satu-satunya planet yang diketahui memiliki kehidupan. Bumi terbentuk sekitar 4,54 miliar tahun yang lalu melalui proses akresi dari nebula matahari, yaitu awan gas dan debu yang juga membentuk Matahari dan planet-planet lain. Usia Bumi ditaksir sekitar sepertiga usia alam semesta.

Pada masa awal pembentukannya, Bumi mengalami vulkanisme ekstrem dan sering bertabrakan dengan benda langit lain. Pelepasan gas vulkanik diduga menciptakan atmosfer awal yang hampir tidak mengandung oksigen dan beracun bagi sebagian besar makhluk hidup masa kini. Sebuah tabrakan besar dipercaya menyebabkan kemiringan sumbu Bumi dan menghasilkan Bulan. Seiring waktu, Bumi mendingin dan membentuk kerak padat yang memungkinkan cairan tercipta di permukaannya.

Kehidupan pertama muncul antara 2,8 dan 2,5 miliar tahun yang lalu dalam bentuk mikroorganisme. Sekitar 2 miliar tahun yang lalu, organisme fotosintesis muncul dan mulai memperkaya atmosfer dengan oksigen. Oksigen yang melimpah kemudian membentuk lapisan ozon yang melindungi kehidupan dari radiasi ultraviolet. Sebagian besar kehidupan masih berukuran kecil dan mikroskopis hingga makhluk multiseluler kompleks mulai muncul sekitar 580 juta tahun yang lalu. Pada periode Kambrium, terjadi letusan Kambrium, yaitu diversifikasi filum secara besar-besaran dan sangat cepat. Evolusi dan peristiwa kepunahan terus berlangsung hingga sekarang.

Secara struktur, Bumi terdiri atas beberapa lapisan. Kerak Bumi adalah lapisan terluar yang tersusun dari batuan. Kerak bersama bagian atas mantel membentuk litosfer yang terpecah menjadi lempeng-lempeng tektonik. Pergerakan lempeng tektonik membentuk benua dan samudra, serta menyebabkan gunung berapi dan gempa bumi. Batuan di kerak mengalami pelapukan dan membentuk tanah. Di bawah kerak terdapat mantel yang tebal, lalu inti luar yang bersifat cair, dan inti dalam yang bersifat padat. Pergerakan fluida di inti luar menghasilkan medan magnet Bumi yang melindungi atmosfer dari angin matahari.

Bumi juga merupakan sistem yang saling terhubung antara atmosfer (lapisan udara), hidrosfer (lapisan air), dan biosfer (seluruh kehidupan). Gas vulkanik yang dilepaskan pada masa awal membentuk atmosfer awal. Fotosintesis menghasilkan oksigen yang memperkaya atmosfer dan membentuk lapisan ozon. Air di hidrosfer bergerak melalui siklus air yang digerakkan oleh energi matahari. Biosfer saling berinteraksi dengan atmosfer, hidrosfer, dan litosfer, termasuk membentuk ekosistem dan tanah.

Sebagai planet, Bumi mengalami gerak rotasi dan revolusi. Rotasi Bumi pada porosnya menyebabkan pergantian siang dan malam, sedangkan revolusi Bumi mengelilingi Matahari menyebabkan perubahan musim. Gravitasi Bumi menjaga Bulan tetap berada pada orbitnya sebagai satelit alami dan menyebabkan pasang surut air laut. Dengan demikian, Bumi adalah planet dinamis yang terus berubah sejak terbentuk hingga sekarang.`;

type SeedQuestion =
	| {
			type: "mcq";
			questionText: string;
			options: Array<{ id: string; text: string }>;
			correctOptionId: string;
	  }
	| { type: "likert"; questionText: string; scaleSize: number; labels: Record<string, string> }
	| { type: "text"; questionText: string; placeholder?: string };

type Concept = {
	id: string;
	label: string;
	color: string;
};

type Proposition = {
	id: string;
	source: string;
	target: string;
	link: string;
};

// ---------------------------------------------------------------------------
// Concept map: 49 concepts + 48 propositions (tree rooted at "bumi")
// ---------------------------------------------------------------------------

const CONCEPTS: Concept[] = [
	// Root
	{ id: "bumi", label: "Bumi", color: "amber" },

	// Sejarah Bumi (orange)
	{ id: "sejarah-bumi", label: "Sejarah Bumi", color: "orange" },
	{ id: "usia-bumi", label: "Usia Bumi", color: "orange" },
	{ id: "usia-454", label: "4,54 Miliar Tahun", color: "orange" },
	{ id: "pembentukan-bumi", label: "Pembentukan Bumi", color: "orange" },
	{ id: "akresi", label: "Akresi", color: "orange" },
	{ id: "nebula-matahari", label: "Nebula Matahari", color: "orange" },
	{ id: "bulan", label: "Bulan", color: "orange" },
	{ id: "tabrakan-besar", label: "Tabrakan Besar", color: "orange" },
	{ id: "satelit-alam", label: "Satelit Alami", color: "orange" },
	{ id: "kehidupan", label: "Kehidupan", color: "orange" },
	{ id: "mikroorganisme", label: "Mikroorganisme", color: "orange" },
	{ id: "multiseluler", label: "Makhluk Multiseluler", color: "orange" },
	{ id: "letusan-kambrium", label: "Letusan Kambrium", color: "orange" },
	{ id: "keanekaragaman-hayati", label: "Keanekaragaman Hayati", color: "orange" },
	{ id: "evolusi", label: "Evolusi", color: "orange" },
	{ id: "kepunahan", label: "Kepunahan", color: "orange" },

	// Struktur Bumi (red)
	{ id: "struktur-bumi", label: "Struktur Bumi", color: "red" },
	{ id: "kerak-bumi", label: "Kerak Bumi", color: "red" },
	{ id: "litosfer", label: "Litosfer", color: "red" },
	{ id: "lempeng-tektonik", label: "Tektonik Lempeng", color: "red" },
	{ id: "benua-samudra", label: "Benua & Samudra", color: "red" },
	{ id: "gunung-berapi", label: "Gunung Berapi", color: "red" },
	{ id: "gempa-bumi", label: "Gempa Bumi", color: "red" },
	{ id: "batuan", label: "Batuan", color: "red" },
	{ id: "tanah", label: "Tanah", color: "red" },
	{ id: "mantel", label: "Mantel", color: "red" },
	{ id: "inti-luar", label: "Inti Luar", color: "red" },
	{ id: "inti-dalam", label: "Inti Dalam", color: "red" },
	{ id: "medan-magnet", label: "Medan Magnet", color: "red" },

	// Sistem Bumi (sky)
	{ id: "sistem-bumi", label: "Sistem Bumi", color: "sky" },
	{ id: "atmosfer", label: "Atmosfer", color: "sky" },
	{ id: "gas-vulkanik", label: "Gas Vulkanik", color: "sky" },
	{ id: "atmosfer-awal", label: "Atmosfer Awal", color: "sky" },
	{ id: "oksigen", label: "Oksigen", color: "sky" },
	{ id: "fotosintesis", label: "Fotosintesis", color: "sky" },
	{ id: "lapisan-ozon", label: "Lapisan Ozon", color: "sky" },
	{ id: "hidrosfer", label: "Hidrosfer", color: "sky" },
	{ id: "siklus-air", label: "Siklus Air", color: "sky" },
	{ id: "energi-matahari", label: "Energi Matahari", color: "sky" },
	{ id: "biosfer", label: "Biosfer", color: "sky" },
	{ id: "ekosistem", label: "Ekosistem", color: "sky" },

	// Gerak Bumi (purple)
	{ id: "gerak-bumi", label: "Gerak Bumi", color: "purple" },
	{ id: "rotasi-bumi", label: "Rotasi Bumi", color: "purple" },
	{ id: "siang-malam", label: "Siang & Malam", color: "purple" },
	{ id: "revolusi-bumi", label: "Revolusi Bumi", color: "purple" },
	{ id: "perubahan-musim", label: "Perubahan Musim", color: "purple" },
	{ id: "gravitasi-bumi", label: "Gravitasi Bumi", color: "purple" },
	{ id: "pasang-surut", label: "Pasang Surut", color: "purple" },
];

const PROPOSITIONS: Proposition[] = [
	// Root -> branches
	{ id: "p1", source: "bumi", target: "sejarah-bumi", link: "memiliki" },
	{ id: "p2", source: "bumi", target: "struktur-bumi", link: "memiliki" },
	{ id: "p3", source: "bumi", target: "sistem-bumi", link: "memiliki" },
	{ id: "p4", source: "bumi", target: "gerak-bumi", link: "mengalami" },

	// Sejarah Bumi
	{ id: "p5", source: "sejarah-bumi", target: "usia-bumi", link: "mencakup" },
	{ id: "p6", source: "usia-bumi", target: "usia-454", link: "sekitar" },
	{ id: "p7", source: "sejarah-bumi", target: "pembentukan-bumi", link: "dimulai dari" },
	{ id: "p8", source: "pembentukan-bumi", target: "akresi", link: "melalui" },
	{ id: "p9", source: "akresi", target: "nebula-matahari", link: "berasal dari" },
	{ id: "p10", source: "sejarah-bumi", target: "bulan", link: "mencakup" },
	{ id: "p11", source: "bulan", target: "tabrakan-besar", link: "terbentuk dari" },
	{ id: "p12", source: "bulan", target: "satelit-alam", link: "merupakan" },
	{ id: "p13", source: "sejarah-bumi", target: "kehidupan", link: "mencakup" },
	{ id: "p14", source: "kehidupan", target: "mikroorganisme", link: "berawal dari" },
	{ id: "p15", source: "mikroorganisme", target: "multiseluler", link: "berkembang menjadi" },
	{ id: "p16", source: "kehidupan", target: "letusan-kambrium", link: "mengalami" },
	{
		id: "p17",
		source: "letusan-kambrium",
		target: "keanekaragaman-hayati",
		link: "meningkatkan",
	},
	{ id: "p18", source: "kehidupan", target: "evolusi", link: "mengalami" },
	{ id: "p19", source: "kehidupan", target: "kepunahan", link: "mengalami" },

	// Struktur Bumi
	{ id: "p20", source: "struktur-bumi", target: "kerak-bumi", link: "terdiri dari" },
	{ id: "p21", source: "struktur-bumi", target: "mantel", link: "terdiri dari" },
	{ id: "p22", source: "struktur-bumi", target: "inti-luar", link: "terdiri dari" },
	{ id: "p23", source: "struktur-bumi", target: "inti-dalam", link: "terdiri dari" },
	{ id: "p24", source: "kerak-bumi", target: "litosfer", link: "membentuk" },
	{ id: "p25", source: "litosfer", target: "lempeng-tektonik", link: "terpecah menjadi" },
	{ id: "p26", source: "lempeng-tektonik", target: "benua-samudra", link: "membentuk" },
	{ id: "p27", source: "lempeng-tektonik", target: "gunung-berapi", link: "menyebabkan" },
	{ id: "p28", source: "lempeng-tektonik", target: "gempa-bumi", link: "menyebabkan" },
	{ id: "p29", source: "kerak-bumi", target: "batuan", link: "tersusun dari" },
	{ id: "p30", source: "batuan", target: "tanah", link: "melapuk menjadi" },
	{ id: "p31", source: "inti-luar", target: "medan-magnet", link: "menghasilkan" },

	// Sistem Bumi
	{ id: "p32", source: "sistem-bumi", target: "atmosfer", link: "terdiri dari" },
	{ id: "p33", source: "sistem-bumi", target: "hidrosfer", link: "terdiri dari" },
	{ id: "p34", source: "sistem-bumi", target: "biosfer", link: "terdiri dari" },
	{ id: "p35", source: "atmosfer", target: "gas-vulkanik", link: "mengandung" },
	{ id: "p36", source: "gas-vulkanik", target: "atmosfer-awal", link: "membentuk" },
	{ id: "p37", source: "atmosfer", target: "oksigen", link: "diperkaya oleh" },
	{ id: "p38", source: "oksigen", target: "fotosintesis", link: "dihasilkan oleh" },
	{ id: "p39", source: "oksigen", target: "lapisan-ozon", link: "membentuk" },
	{ id: "p40", source: "hidrosfer", target: "siklus-air", link: "mengalami" },
	{ id: "p41", source: "siklus-air", target: "energi-matahari", link: "digerakkan oleh" },
	{ id: "p42", source: "biosfer", target: "ekosistem", link: "terdiri atas" },

	// Gerak Bumi
	{ id: "p43", source: "gerak-bumi", target: "rotasi-bumi", link: "meliputi" },
	{ id: "p44", source: "rotasi-bumi", target: "siang-malam", link: "menyebabkan" },
	{ id: "p45", source: "gerak-bumi", target: "revolusi-bumi", link: "meliputi" },
	{ id: "p46", source: "revolusi-bumi", target: "perubahan-musim", link: "menyebabkan" },
	{ id: "p47", source: "gerak-bumi", target: "gravitasi-bumi", link: "dipengaruhi oleh" },
	{ id: "p48", source: "gravitasi-bumi", target: "pasang-surut", link: "menyebabkan" },
];

// ---------------------------------------------------------------------------
// Layout: tidy horizontal tree (root on the left, leaves stacked on the right)
// ---------------------------------------------------------------------------

const X_START = 60;
const COLUMN_GAP = 520;
const LEAF_SPACING = 150;
const NODE_WIDTH = 210;
const NODE_CENTER_Y = 28;
const CONNECTOR_WIDTH = 170;
const CONNECTOR_HEIGHT = 44;

function buildGoalMap() {
	const conceptById = new Map(CONCEPTS.map((concept) => [concept.id, concept]));
	const childrenByParent = new Map<string, Proposition[]>();
	for (const proposition of PROPOSITIONS) {
		const siblings = childrenByParent.get(proposition.source) ?? [];
		siblings.push(proposition);
		childrenByParent.set(proposition.source, siblings);
	}

	const depthById = new Map<string, number>();
	const yById = new Map<string, number>();
	let nextLeafSlot = 0;

	function place(id: string, depth: number): number {
		if (!conceptById.has(id)) {
			throw new Error(`Unknown concept id in propositions: ${id}`);
		}
		depthById.set(id, depth);
		const children = childrenByParent.get(id) ?? [];
		if (children.length === 0) {
			const y = nextLeafSlot * LEAF_SPACING;
			nextLeafSlot += 1;
			yById.set(id, y);
			return y;
		}
		const childYs = children.map((proposition) => place(proposition.target, depth + 1));
		const y = childYs.reduce((sum, value) => sum + value, 0) / childYs.length;
		yById.set(id, y);
		return y;
	}

	place("bumi", 0);

	const positionOf = (id: string) => {
		const depth = depthById.get(id);
		const y = yById.get(id);
		if (depth === undefined || y === undefined) {
			throw new Error(`Concept is not connected to the tree: ${id}`);
		}
		return { x: X_START + depth * COLUMN_GAP, y: Math.round(y) };
	};

	const conceptNodes = CONCEPTS.map((concept) => ({
		id: concept.id,
		type: "text" as const,
		position: positionOf(concept.id),
		data: { label: concept.label, color: concept.color },
	}));

	const placedConnectors: Array<{ x: number; y: number }> = [];
	function placeConnector(baseX: number, baseY: number): number {
		const shifts = [0, -50, 50, -100, 100, -150, 150];
		for (const shift of shifts) {
			const y = baseY + shift;
			const overlaps = placedConnectors.some(
				(connector) =>
					Math.abs(connector.x - baseX) < CONNECTOR_WIDTH + 16 &&
					Math.abs(connector.y - y) < CONNECTOR_HEIGHT + 8,
			);
			if (!overlaps) {
				placedConnectors.push({ x: baseX, y });
				return y;
			}
		}
		const y = baseY;
		placedConnectors.push({ x: baseX, y });
		return y;
	}

	const connectorNodes = PROPOSITIONS.map((proposition) => {
		const sourcePosition = positionOf(proposition.source);
		const targetPosition = positionOf(proposition.target);
		const sourceDepth = depthById.get(proposition.source) ?? 0;
		const baseX =
			X_START +
			sourceDepth * COLUMN_GAP +
			NODE_WIDTH +
			(COLUMN_GAP - NODE_WIDTH - CONNECTOR_WIDTH) / 2;
		const sourceCenterY = sourcePosition.y + NODE_CENTER_Y;
		const targetCenterY = targetPosition.y + NODE_CENTER_Y;
		const baseY = Math.round((sourceCenterY + targetCenterY) / 2 - CONNECTOR_HEIGHT / 2);
		const y = placeConnector(baseX, baseY);
		return {
			id: `link-${proposition.id}`,
			type: "connector" as const,
			position: { x: Math.round(baseX), y: Math.round(y) },
			data: { label: proposition.link },
		};
	});

	const edges = PROPOSITIONS.flatMap((proposition) => [
		{
			id: `${proposition.id}-in`,
			source: proposition.source,
			target: `link-${proposition.id}`,
		},
		{
			id: `${proposition.id}-out`,
			source: `link-${proposition.id}`,
			target: proposition.target,
		},
	]);

	return {
		nodes: [...conceptNodes, ...connectorNodes],
		edges,
	};
}

// ---------------------------------------------------------------------------
// Forms: Pre-Test, Post-Test, Kuesioner Persepsi
// ---------------------------------------------------------------------------

function mcq(
	questionIndex: number,
	questionText: string,
	texts_: [string, string, string, string],
	correctIndex: number,
): SeedQuestion {
	const options = texts_.map((text, idx) => ({
		id: `bumi${questionIndex}_opt${idx}`,
		text,
	}));
	return {
		type: "mcq",
		questionText,
		options,
		correctOptionId: `bumi${questionIndex}_opt${correctIndex}`,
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

const BUMI_QUESTIONS: SeedQuestion[] = [
	mcq(
		0,
		"Usia Bumi diperkirakan sekitar ...",
		["4,54 miliar tahun", "4,54 juta tahun", "13,8 miliar tahun", "580 juta tahun"],
		0,
	),
	mcq(
		1,
		"Bumi terbentuk melalui proses ... dari nebula matahari.",
		["Fotosintesis", "Akresi", "Subduksi", "Erosi"],
		1,
	),
	mcq(
		2,
		"Benda langit yang diduga terbentuk akibat tabrakan besar dengan Bumi adalah ...",
		["Matahari", "Merkurius", "Bulan", "Mars"],
		2,
	),
	mcq(
		3,
		"Lapisan Bumi yang berwujud padat dan berada paling dalam adalah ...",
		["Kerak Bumi", "Mantel", "Inti Luar", "Inti Dalam"],
		3,
	),
	mcq(
		4,
		"Lapisan Bumi yang bersifat cair dan berperan dalam menghasilkan medan magnet adalah ...",
		["Inti Luar", "Inti Dalam", "Kerak Bumi", "Litosfer"],
		0,
	),
	mcq(
		5,
		"Lempeng tektonik merupakan bagian dari lapisan ... yang terpecah menjadi lempeng-lempeng.",
		["Atmosfer", "Hidrosfer", "Litosfer", "Biosfer"],
		2,
	),
	mcq(
		6,
		"Kehidupan pertama di Bumi diperkirakan muncul antara ...",
		[
			"4,6 dan 4,0 miliar tahun lalu",
			"2,8 dan 2,5 miliar tahun lalu",
			"580 dan 500 juta tahun lalu",
			"65 dan 50 juta tahun lalu",
		],
		1,
	),
	mcq(
		7,
		"Gas yang dihasilkan oleh fotosintesis dan mulai memperkaya atmosfer Bumi sekitar 2 miliar tahun lalu adalah ...",
		["Karbon dioksida", "Nitrogen", "Oksigen", "Metana"],
		2,
	),
	mcq(
		8,
		"Peristiwa diversifikasi filum secara cepat pada periode Kambrium disebut ...",
		["Letusan Kambrium", "Zaman Es", "Kepunahan Massal", "Revolusi Bumi"],
		0,
	),
	mcq(
		9,
		"Siklus air di Bumi digerakkan oleh energi ...",
		["Panas Bumi", "Matahari", "Angin", "Bulan"],
		1,
	),
	mcq(
		10,
		"Lapisan yang terbentuk dari oksigen dan melindungi Bumi dari radiasi ultraviolet adalah ...",
		["Lapisan Ozon", "Litosfer", "Mantel", "Inti Luar"],
		0,
	),
	mcq(
		11,
		"Rotasi Bumi menyebabkan terjadinya ...",
		["Perubahan musim", "Siang dan malam", "Pasang surut air laut", "Gerhana Matahari"],
		1,
	),
	mcq(
		12,
		"Gerakan Bumi mengelilingi Matahari yang menyebabkan perubahan musim disebut ...",
		["Rotasi Bumi", "Revolusi Bumi", "Presesi", "Pasang Surut"],
		1,
	),
	mcq(
		13,
		"Lapisan Bumi yang tersusun dari batuan dan mengalami pelapukan menjadi tanah adalah ...",
		["Kerak Bumi", "Inti Luar", "Mantel", "Atmosfer"],
		0,
	),
];

const QUESTIONNAIRE_QUESTIONS: SeedQuestion[] = [
	likert("Aktivitas Kit-Build membantu saya memahami materi tentang Bumi."),
	likert(
		"Menyusun kembali peta konsep membantu saya melihat hubungan antar konsep tentang Bumi.",
	),
	likert(
		"Peta konsep yang utuh tanpa pembagian segmen membuat saya memahami materi secara menyeluruh.",
	),
	likert("Saya merasa lebih aktif belajar saat menyusun kembali peta konsep."),
	likert("Kegiatan Kit-Build meningkatkan minat saya mempelajari ilmu kebumian."),
	likert("Saya dapat mengingat konsep-konsep penting tentang Bumi setelah menyusun peta konsep."),
	likert("Saya ingin belajar materi lain dengan metode Kit-Build."),
	likert("Secara keseluruhan, pengalaman Kit-Build ini menyenangkan."),
	{
		type: "text",
		questionText:
			"Menurutmu, apa manfaat terbesar yang kamu rasakan saat menyusun kembali peta konsep Bumi? Jelaskan.",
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

// ---------------------------------------------------------------------------
// Seed program
// ---------------------------------------------------------------------------

const program = Effect.gen(function* () {
	const db = yield* Database;
	const goalMapData = buildGoalMap();

	yield* Effect.log("--- Seed Bumi (Tanpa Segmentasi) ---");

	// 1. Reuse the existing "Bumi" goal map (or fall back to admin) -------------
	const existingGoalMap = yield* db
		.select()
		.from(goalMaps)
		.where(and(eq(goalMaps.title, GOAL_MAP_TITLE), isNull(goalMaps.deletedAt)))
		.limit(1);

	let teacherId = existingGoalMap[0]?.teacherId;
	if (!teacherId) {
		const admin = yield* db
			.select()
			.from(user)
			.where(eq(user.email, FALLBACK_TEACHER_EMAIL))
			.limit(1);
		if (!admin[0]) {
			return yield* Effect.fail(
				new Error(
					`Goal map "${GOAL_MAP_TITLE}" dan user ${FALLBACK_TEACHER_EMAIL} tidak ditemukan - jalankan db:seed dulu`,
				),
			);
		}
		teacherId = admin[0].id;
	}

	// 2. Topic -----------------------------------------------------------------
	let topicId = existingGoalMap[0]?.topicId ?? null;
	if (topicId) {
		const topicRow = yield* db
			.select({ id: topics.id })
			.from(topics)
			.where(eq(topics.id, topicId))
			.limit(1);
		if (!topicRow[0]) topicId = null;
	}
	if (!topicId) {
		const existingTopic = yield* db
			.select()
			.from(topics)
			.where(eq(topics.title, TOPIC_TITLE))
			.limit(1);
		if (existingTopic[0]) {
			topicId = existingTopic[0].id;
		} else {
			topicId = randomString();
			yield* db.insert(topics).values({
				id: topicId,
				title: TOPIC_TITLE,
				description: DESCRIPTION,
			});
			yield* Effect.log(`  Created topic: ${TOPIC_TITLE}`);
		}
	}

	// 3. Reading text ------------------------------------------------------------
	let textId = existingGoalMap[0]?.textId ?? null;
	if (textId) {
		const textRow = yield* db
			.select({ id: texts.id })
			.from(texts)
			.where(eq(texts.id, textId))
			.limit(1);
		if (textRow[0]) {
			yield* db.update(texts).set({ content: READING_TEXT }).where(eq(texts.id, textId));
		} else {
			textId = null;
		}
	}
	if (!textId) {
		const existingText = yield* db
			.select()
			.from(texts)
			.where(eq(texts.title, GOAL_MAP_TITLE))
			.limit(1);
		if (existingText[0]) {
			textId = existingText[0].id;
			yield* db.update(texts).set({ content: READING_TEXT }).where(eq(texts.id, textId));
		} else {
			textId = randomString();
			yield* db.insert(texts).values({
				id: textId,
				title: GOAL_MAP_TITLE,
				content: READING_TEXT,
			});
		}
	}

	// 4. Goal map with many nodes ------------------------------------------------
	let goalMapId: string;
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
	if (existingGoalMap[0]) {
		goalMapId = existingGoalMap[0].id;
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

	// 5. Tanpa segmentasi: hapus konfigurasi & segmen lama untuk peta ini -------
	yield* db
		.update(learnerMaps)
		.set({ segmentConfigId: null, configSelection: null, configChosenAt: null })
		.where(eq(learnerMaps.goalMapId, goalMapId));
	yield* db.delete(mapSegments).where(eq(mapSegments.goalMapId, goalMapId));
	yield* db.delete(segmentConfigs).where(eq(segmentConfigs.goalMapId, goalMapId));
	yield* Effect.log("  Segmentation cleared: peta Bumi tanpa segmentasi");

	// 6. Kit ---------------------------------------------------------------------
	const existingKit = yield* db.select().from(kits).where(eq(kits.name, KIT_NAME)).limit(1);
	const kitNodes = goalMapData.nodes;
	let kitId: string;
	const kitValues = {
		name: KIT_NAME,
		layout: "preset" as const,
		enabled: true,
		goalMapId,
		teacherId,
		textId,
		nodes: kitNodes,
		edges: [],
	};
	if (existingKit[0]) {
		kitId = existingKit[0].id;
		yield* db.update(kits).set(kitValues).where(eq(kits.id, kitId));
	} else {
		kitId = randomString();
		yield* db.insert(kits).values({
			id: kitId,
			kitId: randomString(),
			...kitValues,
		});
	}
	yield* Effect.log(`  Kit ready: ${KIT_NAME} (${kitNodes.length} node)`);

	// 7. Forms ---------------------------------------------------------------------
	const preTestFormId = yield* upsertForm({
		title: "Bumi Pre-Test",
		description:
			"14 soal pilihan ganda tentang bacaan Bumi (4 opsi) untuk mengukur pengetahuan awal.",
		type: "pre_test",
		teacherId,
		questions_: BUMI_QUESTIONS,
	});
	const postTestFormId = yield* upsertForm({
		title: "Bumi Post-Test",
		description:
			"14 soal pilihan ganda tentang bacaan Bumi (4 opsi) — sama dengan pre-test untuk mengukur peningkatan pemahaman.",
		type: "post_test",
		teacherId,
		questions_: BUMI_QUESTIONS,
	});
	const questionnaireFormId = yield* upsertForm({
		title: "Kuesioner Persepsi Bumi",
		description:
			"Kuesioner persepsi terhadap aktivitas Kit-Build Bumi (8 pernyataan skala Likert 1–5 + 1 pertanyaan terbuka).",
		type: "questionnaire",
		teacherId,
		questions_: QUESTIONNAIRE_QUESTIONS,
	});
	yield* Effect.log("  Forms ready: Pre-Test, Post-Test, Kuesioner Persepsi");

	// 8. Assignment (Full map only, no segmentation) -------------------------------
	const startDate = new Date(Date.now() - 60 * 60 * 1000);
	const dueAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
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
			"KIT BUILD BUMI (TANPA SEGMENTASI): peta konsep Bumi utuh dengan 49 konsep dan 48 proposisi. Kerjakan Pre-Test, susun kembali peta konsep secara keseluruhan (Full Kit-Build tanpa segmen), lalu kerjakan Post-Test dan Kuesioner Persepsi.",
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
	};
	let assignmentId: string;
	if (existingAssignment[0]) {
		assignmentId = existingAssignment[0].id;
		yield* db.update(assignments).set(assignmentValues).where(eq(assignments.id, assignmentId));
	} else {
		assignmentId = randomString();
		yield* db.insert(assignments).values({ id: assignmentId, ...assignmentValues });
	}

	// Demo students may have been soft-deleted by earlier E2E/admin runs.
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
			const membership = yield* db
				.select()
				.from(cohortMembers)
				.where(
					and(
						eq(cohortMembers.cohortId, cohort.id),
						eq(cohortMembers.userId, student.id),
					),
				)
				.limit(1);
			if (membership[0]) {
				yield* db
					.update(cohortMembers)
					.set({ deletedAt: null })
					.where(eq(cohortMembers.id, membership[0].id));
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
	if (targetRows.length === 0) {
		const students = yield* db
			.select()
			.from(user)
			.where(and(eq(user.role, "student"), isNull(user.deletedAt)));
		for (const student of students) {
			targetRows.push({ cohortId: null, userId: student.id });
		}
		yield* Effect.log(
			`  Cohorts/demo students not found - targeting ${students.length} student user(s) directly`,
		);
	}
	yield* db.delete(assignmentTargets).where(eq(assignmentTargets.assignmentId, assignmentId));
	for (const target of targetRows) {
		yield* db.insert(assignmentTargets).values({
			id: randomString(),
			assignmentId,
			cohortId: target.cohortId,
			userId: target.userId,
		});
	}
	yield* Effect.log(`  Assignment ready: ${ASSIGNMENT_TITLE} (${targetRows.length} target)`);

	yield* Effect.log("--- Seed Bumi selesai ---");
});

/**
 * The Bumi seed as a reusable Effect (self-provided layers), so
 * `scripts/seed/index.ts` can compose it into the main `db:seed` program.
 */
export function seedBumi() {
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

// Allow direct execution (`pnpm run db:seed:bumi`) while staying importable
// from index.ts without double-running.
if (process.argv[1]) {
	const { pathToFileURL } = await import("node:url");
	if (import.meta.url === pathToFileURL(process.argv[1]).href) {
		void Effect.runPromise(seedBumi());
	}
}

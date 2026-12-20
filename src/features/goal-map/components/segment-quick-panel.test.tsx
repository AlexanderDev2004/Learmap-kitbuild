import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { describe, expect, it, vi } from "vite-plus/test";

import { SegmentQuickPanel } from "@/features/goal-map/components/segment-quick-panel";
import type {
	MapSegmentOutput,
	SegmentConfigOutput,
} from "@/features/goal-map/lib/map-segment-service";
import type { Node } from "@/features/learner-map/lib/comparator";

type PanelProps = ComponentProps<typeof SegmentQuickPanel>;

const config: SegmentConfigOutput = {
	id: "config-1",
	goalMapId: "map-1",
	name: "Gmap 1 - Segmentasi 1",
	orderIndex: 0,
	segmentCount: 0,
	usedByAssignments: [],
};

const nodes: Node[] = [
	{ id: "konsep-1", type: "text", position: { x: 0, y: 0 }, data: { label: "Sistem Operasi" } },
	{ id: "link-1", type: "connector", position: { x: 0, y: 0 }, data: { label: "memiliki" } },
];

function makeSegment(overrides: Partial<MapSegmentOutput> = {}): MapSegmentOutput {
	return {
		id: "segment-1",
		goalMapId: "map-1",
		configId: "config-1",
		parentId: null,
		name: "Dasar OS",
		orderIndex: 0,
		color: "#2563eb",
		nodeIds: ["konsep-1"],
		frameBounds: null,
		framePolygon: null,
		locked: false,
		rotation: 0,
		...overrides,
	};
}

function renderPanel(overrides: Partial<PanelProps> = {}) {
	const props: PanelProps = {
		activeConfig: config,
		segments: [],
		nodes,
		draft: null,
		pending: [],
		conflict: null,
		saving: false,
		onClose: vi.fn<() => void>(),
		onOpenAdvanced: vi.fn<() => void>(),
		onStartDraft: vi.fn<() => void>(),
		onCancelDraft: vi.fn<() => void>(),
		onDraftNameChange: vi.fn<(name: string) => void>(),
		onDraftColorChange: vi.fn<(color: string) => void>(),
		onRemoveConcept: vi.fn<(nodeId: string) => void>(),
		onRemoveLink: vi.fn<(nodeId: string) => void>(),
		onEditComponent: vi.fn<(nodeId: string) => void>(),
		onResolveConflict: vi.fn<(move: boolean) => void>(),
		onAddPending: vi.fn<() => void>(),
		onSave: vi.fn<() => void>(),
		onRemovePending: vi.fn<(index: number) => void>(),
		onEditSegment: vi.fn<(segment: MapSegmentOutput) => void>(),
		onToggleLock: vi.fn<(segment: MapSegmentOutput) => void>(),
		onAddChildSegment: vi.fn<(segment: MapSegmentOutput) => void>(),
		onDeleteSegment: vi.fn<(segment: MapSegmentOutput) => void>(),
		onReorderSegment: vi.fn<(segment: MapSegmentOutput, direction: "up" | "down") => void>(),
		onFocusSegment: vi.fn<(segment: MapSegmentOutput) => void>(),
		...overrides,
	};

	render(<SegmentQuickPanel {...props} />);
	return props;
}

describe("SegmentQuickPanel", () => {
	it("menampilkan konfigurasi aktif dan memulai draft dari tombol Tambah Segmen", async () => {
		const user = userEvent.setup();
		const props = renderPanel();

		expect(screen.getByRole("complementary", { name: "Panel Tambah Segmen" })).toBeDefined();
		expect(screen.getByRole("heading", { name: "Segmen" })).toBeDefined();
		expect(screen.getByText(config.name)).toBeDefined();
		expect(screen.getByText("Belum ada segmen di konfigurasi ini.")).toBeDefined();

		const addButton = screen.getByRole("button", { name: "Tambah Segmen" });
		expect(addButton).toHaveProperty("disabled", false);
		await user.click(addButton);

		expect(props.onStartDraft).toHaveBeenCalledOnce();
	});

	it("menampilkan konsep dan link draft lalu meneruskan aksinya", async () => {
		const user = userEvent.setup();
		const props = renderPanel({
			draft: {
				id: null,
				name: "Segmen 1",
				color: "#2563eb",
				conceptIds: ["konsep-1"],
				linkIds: ["link-1"],
			},
		});

		expect(screen.getByText("2 dipilih")).toBeDefined();
		expect(screen.getByText("Konsep")).toBeDefined();
		expect(screen.getByText("Link")).toBeDefined();
		expect(screen.getByText(/bergaris tebal \+ centang = terpilih/i)).toBeDefined();
		expect(screen.getByText("Sistem Operasi")).toBeDefined();
		expect(screen.getByText("memiliki")).toBeDefined();
		expect(screen.getByRole("button", { name: "Tambah ke Daftar" })).toHaveProperty(
			"disabled",
			false,
		);
		expect(screen.getByRole("button", { name: "Simpan Segmen" })).toHaveProperty(
			"disabled",
			false,
		);

		await user.click(screen.getByRole("button", { name: "Edit Sistem Operasi" }));
		expect(props.onEditComponent).toHaveBeenCalledWith("konsep-1");

		await user.click(screen.getByRole("button", { name: "Edit memiliki" }));
		expect(props.onEditComponent).toHaveBeenCalledWith("link-1");

		await user.click(screen.getByRole("button", { name: "Hapus Sistem Operasi dari segmen" }));
		expect(props.onRemoveConcept).toHaveBeenCalledWith("konsep-1");

		await user.click(screen.getByRole("button", { name: "Hapus memiliki dari segmen" }));
		expect(props.onRemoveLink).toHaveBeenCalledWith("link-1");

		await user.click(screen.getByRole("button", { name: "Tambah ke Daftar" }));
		expect(props.onAddPending).toHaveBeenCalledOnce();

		await user.click(screen.getByRole("button", { name: "Simpan Segmen" }));
		expect(props.onSave).toHaveBeenCalledOnce();

		await user.click(screen.getByRole("button", { name: "Batal" }));
		expect(props.onCancelDraft).toHaveBeenCalledOnce();
	});

	it("meminta konfirmasi sebelum memindahkan konsep yang sudah dipakai", async () => {
		const user = userEvent.setup();
		const props = renderPanel({
			draft: {
				id: null,
				name: "Segmen 5",
				color: "#2563eb",
				conceptIds: [],
				linkIds: [],
			},
			conflict: {
				nodeId: "konsep-1",
				nodeLabel: "Sistem Operasi",
				segmentName: "GI - Frame 1 — Dasar OS",
			},
		});

		const warning = screen.getByRole("alert");
		expect(within(warning).getByText(/Sistem Operasi sudah ada di/)).toBeDefined();
		expect(screen.getByRole("button", { name: "Simpan Segmen" })).toHaveProperty(
			"disabled",
			true,
		);

		await user.click(within(warning).getByRole("button", { name: "Batal" }));
		expect(props.onResolveConflict).toHaveBeenLastCalledWith(false);

		await user.click(within(warning).getByRole("button", { name: "Pindahkan" }));
		expect(props.onResolveConflict).toHaveBeenLastCalledWith(true);
	});

	it("menampilkan draft yang siap disimpan dan menyimpannya sekaligus", async () => {
		const user = userEvent.setup();
		const props = renderPanel({
			pending: [
				{ name: "Segmen 1", color: "#2563eb", nodeCount: 2 },
				{ name: "Segmen 2", color: "#16a34a", nodeCount: 1 },
			],
		});

		expect(screen.getByText("Draft siap disimpan")).toBeDefined();
		expect(screen.getByText("Segmen 1")).toBeDefined();
		expect(screen.getByText("2 node")).toBeDefined();

		const saveAll = screen.getByRole("button", { name: "Simpan 2 Segmen" });
		expect(saveAll).toHaveProperty("disabled", false);
		await user.click(saveAll);
		expect(props.onSave).toHaveBeenCalledOnce();

		await user.click(screen.getByRole("button", { name: "Hapus draft Segmen 2" }));
		expect(props.onRemovePending).toHaveBeenCalledWith(1);
	});

	it("mengedit, mengurutkan, memfokuskan, dan menghapus segmen tersimpan", async () => {
		const user = userEvent.setup();
		const segments = [
			makeSegment({ id: "segment-1", name: "Dasar OS", orderIndex: 0, nodeIds: ["a", "b"] }),
			makeSegment({
				id: "segment-2",
				name: "Eksekusi Proses",
				orderIndex: 1,
				nodeIds: ["c"],
			}),
			makeSegment({ id: "segment-3", name: "Manajemen Memori", orderIndex: 2, nodeIds: [] }),
		];
		const props = renderPanel({ segments });

		expect(screen.getByRole("button", { name: /^1 Dasar OS/ })).toBeDefined();
		expect(screen.getByRole("button", { name: /^2 Eksekusi Proses/ })).toBeDefined();
		expect(screen.getByRole("button", { name: /^3 Manajemen Memori/ })).toBeDefined();
		expect(screen.getByRole("button", { name: "Naikkan Dasar OS" })).toHaveProperty(
			"disabled",
			true,
		);
		expect(screen.getByRole("button", { name: "Turunkan Manajemen Memori" })).toHaveProperty(
			"disabled",
			true,
		);

		await user.click(screen.getByRole("button", { name: "Turunkan Dasar OS" }));
		expect(props.onReorderSegment).toHaveBeenCalledWith(segments[0], "down");

		await user.click(screen.getByRole("button", { name: "Edit Eksekusi Proses" }));
		expect(props.onEditSegment).toHaveBeenCalledWith(segments[1]);

		await user.click(screen.getByRole("button", { name: /^1 Dasar OS/ }));
		expect(props.onFocusSegment).toHaveBeenCalledWith(segments[0]);

		await user.click(screen.getByRole("button", { name: "Hapus Eksekusi Proses" }));
		expect(props.onDeleteSegment).toHaveBeenCalledWith(segments[1]);
	});

	it("toggle kunci segmen lewat tombol lock di daftar tersimpan", async () => {
		const user = userEvent.setup();
		const unlocked = makeSegment({ id: "seg-a", name: "Dasar OS" });
		const locked = makeSegment({ id: "seg-b", name: "Konsumen", locked: true });
		const props = renderPanel({ segments: [unlocked, locked] });

		await user.click(screen.getByRole("button", { name: "Kunci Dasar OS" }));
		expect(props.onToggleLock).toHaveBeenCalledWith(unlocked);

		const unlockButton = screen.getByRole("button", { name: "Buka kunci Konsumen" });
		expect(unlockButton.getAttribute("aria-pressed")).toBe("true");
		await user.click(unlockButton);
		expect(props.onToggleLock).toHaveBeenCalledWith(locked);
	});

	it("menampilkan segmen anak bertingkat dan tombol tambah sub-segmen", async () => {
		const user = userEvent.setup();
		const parent = makeSegment({ id: "segment-1", name: "Dasar OS", orderIndex: 0 });
		const child = makeSegment({
			id: "segment-2",
			parentId: "segment-1",
			name: "Proses",
			orderIndex: 0,
			nodeIds: ["konsep-1"],
		});
		const props = renderPanel({ segments: [child, parent] });

		expect(screen.getByRole("button", { name: /^1 Dasar OS/ })).toBeDefined();
		expect(screen.getByRole("button", { name: /^1\.1 Proses/ })).toBeDefined();
		expect(screen.getByText(/1 anak/)).toBeDefined();
		// The child is reordered among its own siblings only.
		expect(screen.getByRole("button", { name: "Naikkan Proses" })).toHaveProperty(
			"disabled",
			true,
		);
		expect(screen.getByRole("button", { name: "Turunkan Dasar OS" })).toHaveProperty(
			"disabled",
			true,
		);

		await user.click(screen.getByRole("button", { name: "Tambah segmen anak dari Dasar OS" }));
		expect(props.onAddChildSegment).toHaveBeenCalledWith(parent);
	});

	it("melipat dan membuka kembali sub-segmen di daftar tersimpan", async () => {
		const user = userEvent.setup();
		const parent = makeSegment({ id: "segment-1", name: "Dasar OS", orderIndex: 0 });
		const child = makeSegment({
			id: "segment-2",
			parentId: "segment-1",
			name: "Proses",
			orderIndex: 0,
		});
		renderPanel({ segments: [parent, child] });

		const collapse = screen.getByRole("button", {
			name: "Sembunyikan sub-segmen Dasar OS",
		});
		expect(collapse.getAttribute("aria-expanded")).toBe("true");
		expect(screen.getByRole("button", { name: /^1\.1 Proses/ })).toBeDefined();

		await user.click(collapse);
		expect(screen.queryByRole("button", { name: /^1\.1 Proses/ })).toBeNull();

		await user.click(screen.getByRole("button", { name: "Tampilkan sub-segmen Dasar OS" }));
		expect(screen.getByRole("button", { name: /^1\.1 Proses/ })).toBeDefined();
	});

	it("memakai Simpan Perubahan tanpa opsi Tambah ke Daftar saat mengedit", () => {
		renderPanel({
			draft: {
				id: "segment-1",
				name: "Dasar OS",
				color: "#2563eb",
				conceptIds: ["konsep-1"],
				linkIds: [],
			},
			segments: [makeSegment()],
		});

		expect(screen.getByText("Mengedit")).toBeDefined();
		expect(screen.queryByRole("button", { name: "Tambah ke Daftar" })).toBeNull();
		expect(screen.getByRole("button", { name: "Simpan Perubahan" })).toHaveProperty(
			"disabled",
			false,
		);
	});
});

import { defineAppHotkeys } from "@tanstack/react-hotkeys";

/**
 * Every keyboard shortcut the goal-map editor knows about.
 *
 * Declaring them up front lets the cheat sheet list commands whose components
 * are not mounted yet, and gives users a stable id to rebind. `Mod` resolves to
 * Command on macOS and Control on Windows/Linux; the bare letter bindings use
 * the character the key types, so they also work on non-QWERTY layouts.
 */
export const goalMapHotkeys = defineAppHotkeys({
	"concept.add": {
		hotkey: "E",
		meta: {
			name: "Tambah konsep",
			description: "Buka dialog konsep baru",
			group: "Kanvas",
		},
	},
	"link.add": {
		hotkey: "L",
		meta: {
			name: "Tambah link",
			description: "Buka dialog link baru",
			group: "Kanvas",
		},
	},
	"material.add": {
		hotkey: "M",
		meta: {
			name: "Tambah materi",
			description: "Buka dialog materi pembelajaran",
			group: "Kanvas",
		},
	},
	"node.search": {
		hotkey: "Mod+K",
		meta: {
			name: "Cari node",
			description: "Cari dan lompat ke node di kanvas",
			group: "Navigasi",
		},
	},
	"map.save": {
		hotkey: "Mod+S",
		meta: {
			name: "Simpan peta",
			description: "Simpan peta konsep saat ini",
			group: "Berkas",
		},
	},
	"edit.undo": {
		hotkey: "Mod+Z",
		meta: {
			name: "Urungkan",
			description: "Kembalikan perubahan terakhir",
			group: "Edit",
		},
	},
	"edit.redo": {
		hotkey: {
			default: "Mod+Shift+Z",
			alternates: ["Mod+Y"],
		},
		meta: {
			name: "Ulangi",
			description: "Terapkan kembali perubahan yang diurungkan",
			group: "Edit",
		},
	},
	"selection.delete": {
		hotkey: {
			default: "Delete",
			alternates: ["Backspace"],
		},
		meta: {
			name: "Hapus pilihan",
			description: "Hapus node atau lepaskan frame yang dipilih",
			group: "Edit",
		},
	},
	"selection.frame": {
		hotkey: ["G", "G"],
		options: { timeout: 800 },
		meta: {
			name: "Bungkus frame",
			description: "Bungkus node terpilih menjadi frame bernama",
			group: "Edit",
		},
	},
	"selection.ungroup": {
		hotkey: "Shift+G",
		meta: {
			name: "Lepas frame",
			description: "Lepaskan node dari frame terpilih",
			group: "Edit",
		},
	},
	"tool.pen": {
		hotkey: "P",
		meta: {
			name: "Alat pena",
			description: "Gambar frame bebas di sekitar node",
			group: "Kanvas",
		},
	},
	"view.zoomIn": {
		hotkey: {
			default: "+",
			alternates: ["Mod+=", "Mod++"],
		},
		meta: {
			name: "Perbesar",
			description: "Perbesar tampilan kanvas",
			group: "Navigasi",
		},
	},
	"view.zoomOut": {
		hotkey: {
			default: "-",
			alternates: ["Mod+-"],
		},
		meta: {
			name: "Perkecil",
			description: "Perkecil tampilan kanvas",
			group: "Navigasi",
		},
	},
	"view.zoomReset": {
		hotkey: {
			default: "0",
			alternates: ["Mod+0"],
		},
		meta: {
			name: "Zoom 100%",
			description: "Kembalikan zoom kanvas ke 100%",
			group: "Navigasi",
		},
	},
	"view.fit": {
		hotkey: "F",
		meta: {
			name: "Fit ke layar",
			description: "Sesuaikan zoom agar seluruh peta terlihat",
			group: "Navigasi",
		},
	},
	"review.toggle": {
		hotkey: "R",
		meta: {
			name: "Review sebagai siswa",
			description: "Pratinjau peta seperti yang dilihat siswa",
			group: "Navigasi",
		},
	},
	"shortcuts.show": {
		hotkey: "Mod+/",
		meta: {
			name: "Pintasan keyboard",
			description: "Buka daftar dan atur ulang pintasan",
			group: "Bantuan",
		},
	},
});

/** localStorage key for the user's rebinds, scoped to the goal-map editor. */
export const GOAL_MAP_HOTKEYS_STORAGE_KEY = "kitbuild:goal-map:hotkeys";

declare module "@tanstack/react-hotkeys" {
	interface Register {
		appHotkeys: typeof goalMapHotkeys;
	}
}

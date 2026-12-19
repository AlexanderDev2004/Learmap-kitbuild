import { describe, expect, it } from "vite-plus/test";

import {
	canRedoEditor,
	canUndoEditor,
	dropActionKind,
	dropRedoTop,
	emptyEditorHistory,
	popRedoAction,
	popUndoAction,
	recordEditorAction,
} from "./editor-history";

describe("editor history", () => {
	it("records actions in order and clears the redo branch", () => {
		let history = emptyEditorHistory();
		expect(canUndoEditor(history)).toBe(false);
		expect(canRedoEditor(history)).toBe(false);

		history = recordEditorAction(history, "map");
		history = recordEditorAction(history, "segment");
		expect(history.undo).toEqual(["map", "segment"]);
		expect(canUndoEditor(history)).toBe(true);

		const undone = popUndoAction(history);
		expect(undone?.kind).toBe("segment");
		if (!undone) return;
		history = undone.history;
		expect(history.undo).toEqual(["map"]);
		expect(history.redo).toEqual(["segment"]);

		// A fresh action discards the redo branch.
		history = recordEditorAction(history, "map");
		expect(history.redo).toEqual([]);
	});

	it("redoes in the reverse order of undo", () => {
		let history = emptyEditorHistory();
		history = recordEditorAction(history, "map");
		history = recordEditorAction(history, "segment");

		const first = popUndoAction(history);
		if (!first) throw new Error("expected an undo entry");
		const second = popUndoAction(first.history);
		if (!second) throw new Error("expected a second undo entry");
		expect([first.kind, second.kind]).toEqual(["segment", "map"]);
		history = second.history;

		const redoMap = popRedoAction(history);
		expect(redoMap?.kind).toBe("map");
		if (!redoMap) return;
		const redoSegment = popRedoAction(redoMap.history);
		expect(redoSegment?.kind).toBe("segment");
		if (!redoSegment) return;
		expect(redoSegment.history.undo).toEqual(["map", "segment"]);
		expect(redoSegment.history.redo).toEqual([]);
	});

	it("drops the newest redo entry when a step cannot be replayed", () => {
		let history = emptyEditorHistory();
		history = recordEditorAction(history, "map");
		history = recordEditorAction(history, "segment");
		const undone = popUndoAction(history);
		if (!undone) throw new Error("expected an undo entry");

		const dropped = dropRedoTop(undone.history);
		expect(dropped.redo).toEqual([]);
		expect(dropped.undo).toEqual(["map"]);
	});

	it("drops segment entries without touching map history", () => {
		let history = emptyEditorHistory();
		history = recordEditorAction(history, "segment");
		history = recordEditorAction(history, "map");
		history = recordEditorAction(history, "segment");

		const dropped = dropActionKind(history, "segment");
		expect(dropped.undo).toEqual(["map"]);
		expect(dropped.redo).toEqual([]);
		expect(popUndoAction(emptyEditorHistory())).toBeNull();
		expect(popRedoAction(emptyEditorHistory())).toBeNull();
	});
});

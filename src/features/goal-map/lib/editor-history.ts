/**
 * One chronological undo/redo timeline for the goal-map editor.
 *
 * Map edits live in the XState machine's own history, segment edits live in
 * server snapshots; this log remembers which kind came last so `Mod+Z` undoes
 * the most recent action regardless of where it happened.
 */
export type EditorActionKind = "map" | "segment";

export type EditorHistory = {
	undo: EditorActionKind[];
	redo: EditorActionKind[];
};

export function emptyEditorHistory(): EditorHistory {
	return { undo: [], redo: [] };
}

/** Record a fresh user action; it discards the redo branch. */
export function recordEditorAction(history: EditorHistory, kind: EditorActionKind): EditorHistory {
	return { undo: [...history.undo, kind], redo: [] };
}

export function popUndoAction(
	history: EditorHistory,
): { kind: EditorActionKind; history: EditorHistory } | null {
	const kind = history.undo.at(-1);
	if (!kind) return null;
	return {
		kind,
		history: {
			undo: history.undo.slice(0, -1),
			redo: [...history.redo, kind],
		},
	};
}

export function popRedoAction(
	history: EditorHistory,
): { kind: EditorActionKind; history: EditorHistory } | null {
	const kind = history.redo.at(-1);
	if (!kind) return null;
	return {
		kind,
		history: {
			undo: [...history.undo, kind],
			redo: history.redo.slice(0, -1),
		},
	};
}

export function canUndoEditor(history: EditorHistory): boolean {
	return history.undo.length > 0;
}

export function canRedoEditor(history: EditorHistory): boolean {
	return history.redo.length > 0;
}

/**
 * Forget the most recent redo entry. Used when a step cannot be replayed (an
 * undone segment creation leaves a soft-deleted row the server cannot revive).
 */
export function dropRedoTop(history: EditorHistory): EditorHistory {
	if (history.redo.length === 0) return history;
	return { undo: history.undo, redo: history.redo.slice(0, -1) };
}

/**
 * Forget one kind of action. Used after a confirmed segment delete: the server
 * keeps no undelete endpoint, so those snapshots can never be restored.
 */
export function dropActionKind(history: EditorHistory, kind: EditorActionKind): EditorHistory {
	return {
		undo: history.undo.filter((action) => action !== kind),
		redo: history.redo.filter((action) => action !== kind),
	};
}

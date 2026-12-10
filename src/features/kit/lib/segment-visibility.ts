interface SegmentNodeIds {
	id: string;
	nodeIds: readonly string[];
}

/**
 * Concepts hidden from the canvas for the current segment selection. Several
 * selected segments contribute the union of their concepts; with no valid
 * selection every concept stays visible.
 */
export function hiddenSegmentNodeIds(
	segments: readonly SegmentNodeIds[],
	selectedIds: readonly string[],
): Set<string> {
	const hidden = new Set<string>();
	const selected = new Set(selectedIds);
	if (!segments.some((segment) => selected.has(segment.id))) return hidden;

	const visible = new Set<string>();
	for (const segment of segments) {
		if (!selected.has(segment.id)) continue;
		for (const nodeId of segment.nodeIds) visible.add(nodeId);
	}
	for (const segment of segments) {
		for (const nodeId of segment.nodeIds) {
			if (!visible.has(nodeId)) hidden.add(nodeId);
		}
	}
	return hidden;
}

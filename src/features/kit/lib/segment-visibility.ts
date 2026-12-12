interface SegmentNodeIds {
	id: string;
	nodeIds: readonly string[];
}

/**
 * Nodes hidden from the canvas for the current segment selection. Several
 * selected segments contribute the union of their concepts; with no valid
 * selection every node stays visible.
 *
 * `mapNodeIds` are the map's concept and link nodes. Any of them outside the
 * selected segments is hidden too, so a concept that was never assigned to a
 * segment cannot leak into that segment's view. Container frames are not part
 * of this list: keeping them rendered preserves the position of their children.
 */
export function hiddenSegmentNodeIds(
	segments: readonly SegmentNodeIds[],
	selectedIds: readonly string[],
	mapNodeIds: readonly string[],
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
	for (const nodeId of mapNodeIds) {
		if (!visible.has(nodeId)) hidden.add(nodeId);
	}
	return hidden;
}

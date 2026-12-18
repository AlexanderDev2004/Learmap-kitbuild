import type { Edge } from "@/features/learner-map/lib/comparator";
import type { Node } from "@/features/learner-map/lib/comparator";

import { buildSegmentChildren, directNodeIdsOf, type SegmentTreeItem } from "./segment-tree";

export type FrameBounds = { x: number; y: number; w: number; h: number };

type SizedNode = {
	id: string;
	type?: string;
	position: { x: number; y: number };
	parentId?: string;
	measured?: { width?: number; height?: number };
	style?: { width?: number | string; height?: number | string };
	width?: number;
	height?: number;
};

type GraphEdge = Pick<Edge, "source" | "target">;

const DEFAULT_NODE_WIDTH = 150;
const DEFAULT_NODE_HEIGHT = 60;

function toNumber(value: unknown): number | null {
	if (typeof value === "number" && Number.isFinite(value)) return value;
	if (typeof value === "string") {
		const parsed = Number.parseFloat(value);
		return Number.isFinite(parsed) ? parsed : null;
	}
	return null;
}

export function nodeSize(node: SizedNode): { w: number; h: number } {
	return {
		w: node.measured?.width ?? toNumber(node.style?.width) ?? node.width ?? DEFAULT_NODE_WIDTH,
		h:
			node.measured?.height ??
			toNumber(node.style?.height) ??
			node.height ??
			DEFAULT_NODE_HEIGHT,
	};
}

/**
 * Absolute flow position of a node. React Flow stores a child's position
 * relative to its parent frame, so walking the parent chain is required before
 * a frame can wrap nodes that live inside a group.
 */
export function absoluteNodePosition(
	node: SizedNode,
	nodes: readonly SizedNode[],
): { x: number; y: number } {
	const byId = new Map(nodes.map((candidate) => [candidate.id, candidate]));
	let x = node.position.x;
	let y = node.position.y;
	let parentId = node.parentId;
	const seen = new Set<string>();
	while (parentId && !seen.has(parentId)) {
		seen.add(parentId);
		const parent = byId.get(parentId);
		if (!parent) break;
		x += parent.position.x;
		y += parent.position.y;
		parentId = parent.parentId;
	}
	return { x, y };
}

/**
 * Connector nodes are link labels between concept nodes. Map each connector to
 * the concepts on both sides so a segment can include the link when both
 * endpoint concepts are selected.
 */
export function buildConnectorEndpoints(
	nodes: readonly Pick<Node, "id" | "type">[],
	edges: readonly GraphEdge[],
): Map<string, string[]> {
	const typeById = new Map(nodes.map((node) => [node.id, node.type]));
	const endpoints = new Map<string, Set<string>>();

	const add = (connectorId: string, conceptId: string) => {
		const current = endpoints.get(connectorId) ?? new Set<string>();
		current.add(conceptId);
		endpoints.set(connectorId, current);
	};

	for (const edge of edges) {
		const sourceType = typeById.get(edge.source);
		const targetType = typeById.get(edge.target);
		if (sourceType === "connector" && targetType === "text") {
			add(edge.source, edge.target);
		} else if (sourceType === "text" && targetType === "connector") {
			add(edge.target, edge.source);
		}
	}

	return new Map(
		[...endpoints.entries()].map(([connectorId, concepts]) => [connectorId, [...concepts]]),
	);
}

/** Connectors whose endpoint concepts are all selected. */
export function computeAutoLinkIds(
	selectedConceptIds: readonly string[],
	endpoints: ReadonlyMap<string, readonly string[]>,
): Set<string> {
	const selected = new Set(selectedConceptIds);
	const links = new Set<string>();
	for (const [connectorId, concepts] of endpoints) {
		if (concepts.length < 2) continue;
		if (concepts.every((conceptId) => selected.has(conceptId))) {
			links.add(connectorId);
		}
	}
	return links;
}

/**
 * Auto links plus the teacher's explicit on/off choices. An override lets a
 * link be removed even when both concepts are selected, or kept when one
 * endpoint was removed later.
 */
export function resolveLinkIds(
	autoLinkIds: ReadonlySet<string>,
	overrides: Readonly<Record<string, boolean>>,
): Set<string> {
	const links = new Set(autoLinkIds);
	for (const [linkId, included] of Object.entries(overrides)) {
		if (included) links.add(linkId);
		else links.delete(linkId);
	}
	return links;
}

/** Bounds of the frame that wraps the selected concepts and links. */
export function frameBoundsForNodes(
	nodeIds: readonly string[],
	nodes: readonly SizedNode[],
	padding = 28,
	header = 28,
): FrameBounds | null {
	const ids = new Set(nodeIds);
	const members = nodes.filter((node) => ids.has(node.id));
	if (members.length === 0) return null;

	const rects = members.map((node) => {
		const position = absoluteNodePosition(node, nodes);
		const size = nodeSize(node);
		return { x: position.x, y: position.y, w: size.w, h: size.h };
	});

	return padFrameBounds(unionFrameBounds(rects), padding, header);
}

/** Smallest box containing every given box. */
export function unionFrameBounds(boxes: readonly FrameBounds[]): FrameBounds | null {
	if (boxes.length === 0) return null;
	const minX = Math.min(...boxes.map((box) => box.x));
	const minY = Math.min(...boxes.map((box) => box.y));
	const maxX = Math.max(...boxes.map((box) => box.x + box.w));
	const maxY = Math.max(...boxes.map((box) => box.y + box.h));
	return { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
}

/** Grow a box so a frame (and its header row) fits around it. */
export function padFrameBounds(
	box: FrameBounds | null,
	padding = 28,
	header = 28,
): FrameBounds | null {
	if (!box) return null;
	return {
		x: box.x - padding,
		y: box.y - padding,
		w: box.w + padding * 2,
		h: box.h + padding * 2 + header,
	};
}

/**
 * Resolve the box drawn for every segment. A segment keeps the box the teacher
 * dragged or resized; without one, a container wraps its children's boxes plus
 * its own concepts and a leaf wraps only its own concepts.
 */
export function resolveSegmentFrameBounds<T extends SegmentTreeItem>(
	segments: readonly T[],
	nodes: readonly SizedNode[],
	storedBounds: Readonly<Record<string, FrameBounds>>,
	measure?: (nodeId: string) => { w: number; h: number } | undefined,
): Map<string, FrameBounds | null> {
	const resolved = new Map<string, FrameBounds | null>();
	const children = buildSegmentChildren(segments);
	const directById = new Map(
		segments.map((segment) => [segment.id, directNodeIdsOf(segments, segment.id)]),
	);
	const nodeRect = (nodeId: string): FrameBounds | null => {
		const node = nodes.find((candidate) => candidate.id === nodeId);
		if (!node || node.parentId) return null;
		const size = measure?.(nodeId) ?? nodeSize(node);
		return { x: node.position.x, y: node.position.y, w: size.w, h: size.h };
	};
	const resolve = (segment: T, seen: Set<string>): FrameBounds | null => {
		const cached = resolved.get(segment.id);
		if (cached !== undefined) return cached;
		if (seen.has(segment.id)) return null;
		seen.add(segment.id);
		const kids = children.get(segment.id) ?? [];
		const ownRects = (directById.get(segment.id) ?? [])
			.map(nodeRect)
			.filter((rect): rect is FrameBounds => rect !== null);
		const stored = storedBounds[segment.id];
		let box: FrameBounds | null;
		if (stored) {
			box = stored;
		} else if (kids.length > 0) {
			const boxes: FrameBounds[] = [];
			for (const kid of kids) {
				const kidBox = resolve(kid, seen);
				if (kidBox) boxes.push(kidBox);
			}
			boxes.push(...ownRects);
			box = padFrameBounds(unionFrameBounds(boxes));
		} else {
			box = ownRects.length > 0 ? padFrameBounds(unionFrameBounds(ownRects)) : null;
		}
		resolved.set(segment.id, box);
		return box;
	};
	for (const segment of segments) resolve(segment, new Set());
	return resolved;
}

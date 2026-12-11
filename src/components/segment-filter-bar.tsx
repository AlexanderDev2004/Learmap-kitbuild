import type * as React from "react";

import { cn } from "@/lib/utils";

interface SegmentPill {
	id: string;
	name: string;
	color?: string | null;
}

interface SegmentFilterBarProps {
	segments: readonly SegmentPill[];
	selectedIds: readonly string[];
	onToggle: (segmentId: string) => void;
	onSelectAll: () => void;
	segmentTitle: string;
	/** Optional control before the pills, such as a segmentation config picker. */
	leading?: React.ReactNode;
	/** Review mode only: show the button that leaves the student preview. */
	onExit?: () => void;
}

/**
 * Pills above the concept-map canvas that choose which segments are visible.
 * Clicking a pill toggles it, so several segments can be shown at once. With no
 * pill selected the full map is visible and "Semua" is active.
 */
export function SegmentFilterBar({
	segments,
	selectedIds,
	onToggle,
	onSelectAll,
	segmentTitle,
	leading,
	onExit,
}: SegmentFilterBarProps) {
	const selected = new Set(selectedIds);
	const hasSelection = segments.some((segment) => selected.has(segment.id));

	return (
		<div className="absolute top-3 left-1/2 z-20 flex max-w-[92%] -translate-x-1/2 flex-wrap items-center justify-center gap-1.5 rounded-xl border bg-white/90 p-1.5 shadow-lg backdrop-blur-sm">
			{leading}
			{segments.map((segment, index) => {
				const isSelected = selected.has(segment.id);
				return (
					<button
						key={segment.id}
						type="button"
						onClick={() => onToggle(segment.id)}
						aria-pressed={isSelected}
						style={
							isSelected && segment.color
								? {
										backgroundColor: segment.color,
										borderColor: segment.color,
									}
								: undefined
						}
						className={cn(
							"rounded-lg border border-transparent px-2.5 py-1 text-xs font-medium transition-colors",
							isSelected
								? "bg-primary text-primary-foreground"
								: "text-muted-foreground hover:bg-muted",
						)}
						title={segmentTitle}
					>
						<span
							className="mr-1.5 inline-block size-2 rounded-full align-middle"
							style={{
								backgroundColor: segment.color ?? "var(--muted-foreground)",
							}}
						/>
						{index + 1}. {segment.name}
					</button>
				);
			})}
			<button
				type="button"
				onClick={onSelectAll}
				aria-pressed={!hasSelection}
				className={cn(
					"rounded-lg px-2.5 py-1 text-xs font-medium transition-colors",
					!hasSelection
						? "bg-primary text-primary-foreground"
						: "text-muted-foreground hover:bg-muted",
				)}
				title="Show all segments"
			>
				Semua
			</button>
			{onExit && (
				<span className="inline-flex items-center gap-1.5">
					<span className="mx-1 h-4 w-px bg-border" />
					<button
						type="button"
						onClick={onExit}
						className="rounded-lg bg-foreground px-2.5 py-1 text-xs font-medium text-background transition-colors hover:bg-foreground/85"
						title="Back to editing (Esc)"
					>
						Exit Review
					</button>
				</span>
			)}
		</div>
	);
}

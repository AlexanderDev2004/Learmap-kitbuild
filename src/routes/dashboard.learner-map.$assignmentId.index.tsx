import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Guard } from "@/features/auth/components/Guard";
import {
	PreTestRequiredNotice,
	SegmentConfigChooser,
	StudyGroupRequiredNotice,
} from "@/features/learner-map/components/learner-map-gate";
import { useRpcQuery } from "@/hooks/use-rpc-query";
import { LearnerMapRpc } from "@/server/rpc/learner-map";

const LearnerMapEditorWrapper = lazy(() =>
	import("@/features/learner-map/components/learner-map-editor").then((m) => ({
		default: m.LearnerMapEditorWrapper,
	})),
);

function LearnerMapSkeleton() {
	return (
		<div className="h-full relative bg-card overflow-hidden">
			<div className="absolute inset-0 flex items-center justify-center">
				<div className="flex flex-col items-center gap-4">
					<Skeleton className="h-8 w-48" />
					<Skeleton className="h-4 w-32" />
					<div className="flex gap-2 mt-4">
						<Skeleton className="h-10 w-20" />
						<Skeleton className="h-10 w-20" />
						<Skeleton className="h-10 w-20" />
					</div>
				</div>
			</div>
		</div>
	);
}

function LearnerMapPage() {
	const { assignmentId } = Route.useParams();

	const { data, isLoading, rpcError, refetch } = useRpcQuery(
		LearnerMapRpc.getAssignmentForStudent({ assignmentId }),
	);

	if (isLoading) {
		return <LearnerMapSkeleton />;
	}

	if (rpcError) {
		return (
			<div className="h-full flex items-center justify-center">
				<div className="text-center space-y-3">
					<p className="text-sm text-muted-foreground">Failed to load assignment</p>
					<Button variant="outline" size="sm" onClick={() => void refetch()}>
						Try again
					</Button>
				</div>
			</div>
		);
	}

	// Group access gates the whole flow: a learner with no (or an unmapped)
	// study group cannot submit a research pre-test, so show the group notice
	// before asking them to take it.
	if (data && (!data.studyGroup || !data.condition)) {
		return <StudyGroupRequiredNotice assignmentId={assignmentId} />;
	}
	// The chooser sits between the pre-test and the canvas: a real choice is
	// asked once (even when the teacher pinned a design), a single option opens
	// directly, and a student who skipped the pre-test is sent back to it.
	if (data?.segmentation.status === "pre-test-required") {
		return (
			<PreTestRequiredNotice
				assignmentId={assignmentId}
				preTestFormId={data.assignment.preTestFormId}
			/>
		);
	}
	if (data?.segmentation.status === "choice-required") {
		return (
			<SegmentConfigChooser
				assignmentId={assignmentId}
				options={data.segmentation.options}
				allowFullMap={data.segmentation.allowFullMap}
				attemptCounts={data.segmentation.attemptCounts}
				attemptScores={data.segmentation.attemptScores}
			/>
		);
	}

	return (
		<Suspense fallback={<LearnerMapSkeleton />}>
			<LearnerMapEditorWrapper />
		</Suspense>
	);
}

export const Route = createFileRoute("/dashboard/learner-map/$assignmentId/")({
	component: () => (
		<Guard roles={["student"]}>
			<LearnerMapPage />
		</Guard>
	),
});

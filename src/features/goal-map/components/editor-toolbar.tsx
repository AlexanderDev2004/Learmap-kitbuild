import { useQueryClient } from "@tanstack/react-query";
import { useSetAtom } from "jotai";
import {
	BookOpen,
	Eye,
	Grid3X3,
	Group,
	Loader2,
	MoreHorizontal,
	PenTool,
	Plus,
	Save,
	Search,
	Shuffle,
	Trash2,
	Ungroup,
	FileX2,
} from "lucide-react";
import { memo, useState } from "react";

import { ToolbarButton } from "@/components/toolbar/toolbar-button";
import { NavigationButtons, ZoomButtons } from "@/components/toolbar/toolbar-groups";
import { Button } from "@/components/ui/button";
import { ButtonGroup, ButtonGroupSeparator } from "@/components/ui/button-group";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import {
	createTooltipHandle,
	TooltipContent,
	TooltipProvider,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import { useRpcMutation } from "@/hooks/use-rpc-query";
import { GoalMapRpc } from "@/server/rpc/goal-map";

import { useSaveDialog } from "../hooks/use-save-dialog";
import {
	conceptDialogOpenAtom,
	materialDialogOpenAtom,
	linkDialogOpenAtom,
	searchOpenAtom,
} from "../lib/atoms";

export type EditorToolbarProps = {
	onUndo: () => void;
	onRedo: () => void;
	canUndo: boolean;
	canRedo: boolean;
	onZoomIn: () => void;
	onZoomOut: () => void;
	onFit: () => void;
	onCenterMap: () => void;
	onAutoLayout: () => void;
	onDelete: () => void;
	onSave: () => void;
	saving: boolean;
	isNewMap: boolean;
	goalMapId?: string;
	onDeleted?: () => void;
	onOpenSegments?: () => void;
	onToggleReview?: () => void;
	canCreateGroup: boolean;
	onCreateGroup: () => void;
	canUngroup: boolean;
	onUngroup: () => void;
	/** Pen tool: click points on the canvas to draw a free-form frame. */
	penMode: boolean;
	onTogglePen: () => void;
};

const tooltipHandle = createTooltipHandle();

function EditorToolbarImpl({
	onUndo,
	onRedo,
	canUndo,
	canRedo,
	onZoomIn,
	onZoomOut,
	onFit,
	onCenterMap,
	onAutoLayout,
	onDelete,
	onSave,
	saving,
	isNewMap,
	goalMapId,
	onDeleted,
	onOpenSegments,
	onToggleReview,
	canCreateGroup,
	onCreateGroup,
	canUngroup,
	onUngroup,
	penMode,
	onTogglePen,
}: EditorToolbarProps) {
	const queryClient = useQueryClient();
	const setConceptDialogOpen = useSetAtom(conceptDialogOpenAtom);
	const setLinkDialogOpen = useSetAtom(linkDialogOpenAtom);
	const setMaterialDialogOpen = useSetAtom(materialDialogOpenAtom);
	const setSearchOpen = useSetAtom(searchOpenAtom);
	const { setSaveOpen, setSaveAsOpen } = useSaveDialog();
	const [deleteOpen, setDeleteOpen] = useState(false);

	const deleteGoalMapMutation = useRpcMutation(GoalMapRpc.deleteGoalMap(), {
		operation: "delete goal map",
		showSuccess: true,
		successMessage: "Goal map deleted",
		onSuccess: () => {
			void queryClient.invalidateQueries({ queryKey: GoalMapRpc.goalMap() });
			onDeleted?.();
		},
	});

	const handleSave = () => {
		if (isNewMap) {
			setSaveOpen(true);
		} else {
			onSave();
		}
	};

	const desktopBar = (
		<div className="hidden sm:flex flex-wrap items-center justify-center gap-0.5">
			<ButtonGroup className="mr-1">
				<TooltipTrigger
					handle={tooltipHandle}
					render={
						<Button
							size="sm"
							variant="outline"
							onClick={() => setConceptDialogOpen(true)}
						>
							<Plus className="size-4" />
							Concept
						</Button>
					}
					payload="Add concept node"
				/>
				<ButtonGroupSeparator />
				<TooltipTrigger
					handle={tooltipHandle}
					render={
						<Button size="sm" variant="outline" onClick={() => setLinkDialogOpen(true)}>
							<Plus className="size-4" />
							Link
						</Button>
					}
					payload="Add link node"
				/>
				<ButtonGroupSeparator />
				<TooltipTrigger
					handle={tooltipHandle}
					render={
						<Button
							size="sm"
							variant="outline"
							onClick={() => setMaterialDialogOpen(true)}
						>
							<BookOpen className="size-4" />
							Material
						</Button>
					}
					payload="Add learning material"
				/>
			</ButtonGroup>

			<Separator orientation="vertical" className="h-5! mx-0.5" />

			<NavigationButtons
				onUndo={onUndo}
				onRedo={onRedo}
				canUndo={canUndo}
				canRedo={canRedo}
				handle={tooltipHandle}
				disabled={false}
			/>

			<Separator orientation="vertical" className="h-5! mx-0.5" />

			<ZoomButtons
				onZoomIn={onZoomIn}
				onZoomOut={onZoomOut}
				onFit={onFit}
				handle={tooltipHandle}
			/>

			<Separator orientation="vertical" className="h-5! mx-0.5" />

			<ToolbarButton
				icon={Grid3X3}
				label="Center map"
				onClick={onCenterMap}
				handle={tooltipHandle}
			/>
			<ToolbarButton
				icon={Search}
				label="Search nodes"
				onClick={() => setSearchOpen(true)}
				handle={tooltipHandle}
			/>
			<ToolbarButton
				icon={Shuffle}
				label="Auto-layout nodes"
				onClick={onAutoLayout}
				handle={tooltipHandle}
			/>

			<Separator orientation="vertical" className="h-5! mx-0.5" />

			<TooltipTrigger
				handle={tooltipHandle}
				render={
					<Button
						size="sm"
						variant="outline"
						onClick={onOpenSegments}
						disabled={isNewMap}
					>
						<Grid3X3 className="size-4" />
						Segments
					</Button>
				}
				payload="Group/segment the concept map for step-by-step reconstruction"
			/>

			{onToggleReview && (
				<TooltipTrigger
					handle={tooltipHandle}
					render={
						<Button size="sm" variant="outline" onClick={onToggleReview}>
							<Eye className="size-4" />
							Review
						</Button>
					}
					payload="Preview the map exactly as students see it: one segment at a time, no frames, read-only"
				/>
			)}

			<ToolbarButton
				icon={PenTool}
				label={
					penMode
						? "Pen aktif — gunakan OK/Cancel di canvas"
						: "Pen: gambar segmen bebas di sekitar node"
				}
				onClick={onTogglePen}
				variant={penMode ? "default" : "ghost"}
				ariaLabel="Gambar segmen bebas"
				handle={tooltipHandle}
			/>

			<TooltipTrigger
				handle={tooltipHandle}
				render={
					<Button
						size="sm"
						variant="outline"
						onClick={onCreateGroup}
						disabled={!canCreateGroup}
					>
						<Group className="size-4" />
						Frame
					</Button>
				}
				payload="Select nodes first (click, Ctrl+click to add more, or Shift+drag a box), then Frame wraps them into a named, colored frame that moves together. Open Segments to turn frames into segments"
			/>

			<TooltipTrigger
				handle={tooltipHandle}
				render={
					<Button size="sm" variant="outline" onClick={onUngroup} disabled={!canUngroup}>
						<Ungroup className="size-4" />
						Unframe
					</Button>
				}
				payload="Select a frame, then Unframe dissolves it and releases its nodes"
			/>

			<TooltipTrigger
				handle={tooltipHandle}
				render={
					<Button
						variant="ghost"
						size="icon"
						className="size-8 text-destructive hover:text-destructive hover:bg-destructive/10"
						onClick={onDelete}
					/>
				}
				payload="Delete selected"
			>
				<Trash2 className="size-4" />
			</TooltipTrigger>

			{!isNewMap && goalMapId && (
				<>
					<Separator orientation="vertical" className="h-5! mx-0.5" />
					<TooltipTrigger
						handle={tooltipHandle}
						render={
							<Button
								variant="ghost"
								size="icon"
								className="size-8 text-destructive hover:text-destructive hover:bg-destructive/10"
								onClick={() => setDeleteOpen(true)}
							/>
						}
						payload="Delete entire goal map"
					>
						<FileX2 className="size-4" />
					</TooltipTrigger>
				</>
			)}

			<Separator orientation="vertical" className="h-5! mx-0.5" />

			<ButtonGroup className="ml-1">
				<Button size="sm" variant="default" onClick={handleSave} disabled={saving}>
					{saving ? (
						<Loader2 className="size-4 animate-spin" />
					) : (
						<Save className="size-4" />
					)}
					Save
				</Button>
				<ButtonGroupSeparator />
				<Button
					size="sm"
					variant="default"
					onClick={() => setSaveAsOpen(true)}
					disabled={saving}
				>
					Save As
				</Button>
			</ButtonGroup>
		</div>
	);

	const mobileBar = (
		<div className="sm:hidden flex items-center gap-1">
			<Button size="sm" variant="outline" onClick={() => setConceptDialogOpen(true)}>
				<Plus className="size-4" />
			</Button>

			<Separator orientation="vertical" className="h-5! mx-0.5" />

			<NavigationButtons
				onUndo={onUndo}
				onRedo={onRedo}
				canUndo={canUndo}
				canRedo={canRedo}
				handle={tooltipHandle}
				disabled={false}
			/>

			<Separator orientation="vertical" className="h-5! mx-0.5" />

			<ZoomButtons
				onZoomIn={onZoomIn}
				onZoomOut={onZoomOut}
				onFit={onFit}
				handle={tooltipHandle}
			/>

			<DropdownMenu>
				<DropdownMenuTrigger asChild>
					<Button variant="ghost" size="icon" className="size-8">
						<MoreHorizontal className="size-4" />
					</Button>
				</DropdownMenuTrigger>
				<DropdownMenuContent align="center" side="top" className="w-44">
					<DropdownMenuItem onClick={() => setLinkDialogOpen(true)}>
						<Plus className="size-4 mr-2" />
						Add Link
					</DropdownMenuItem>
					<DropdownMenuItem onClick={() => setMaterialDialogOpen(true)}>
						<BookOpen className="size-4 mr-2" />
						Add Material
					</DropdownMenuItem>
					<DropdownMenuItem onClick={() => setSearchOpen(true)}>
						<Search className="size-4 mr-2" />
						Search Nodes
					</DropdownMenuItem>
					<DropdownMenuItem onClick={onAutoLayout}>
						<Shuffle className="size-4 mr-2" />
						Auto Layout
					</DropdownMenuItem>
					<DropdownMenuItem onClick={onCenterMap}>
						<Grid3X3 className="size-4 mr-2" />
						Center Map
					</DropdownMenuItem>
					<DropdownMenuItem onClick={onTogglePen}>
						<PenTool className="size-4 mr-2" />
						{penMode ? "Pen aktif (OK/Cancel di canvas)" : "Draw Segment (Pen)"}
					</DropdownMenuItem>
					<DropdownMenuSeparator />
					<DropdownMenuItem onClick={onDelete} className="text-destructive">
						<Trash2 className="size-4 mr-2" />
						Delete Selected
					</DropdownMenuItem>
					{!isNewMap && goalMapId && (
						<DropdownMenuItem
							onClick={() => setDeleteOpen(true)}
							className="text-destructive"
						>
							<FileX2 className="size-4 mr-2" />
							Delete Goal Map
						</DropdownMenuItem>
					)}
				</DropdownMenuContent>
			</DropdownMenu>

			<Separator orientation="vertical" className="h-5! mx-0.5" />

			<Button size="sm" variant="default" onClick={handleSave} disabled={saving}>
				{saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
			</Button>
		</div>
	);

	return (
		<TooltipProvider delay={300}>
			<div className="absolute bottom-4 left-1/2 z-10 flex w-max max-w-[calc(100%-1rem)] -translate-x-1/2 items-center gap-1 rounded-xl border bg-white/90 p-1.5 shadow-lg backdrop-blur-sm min-h-10 sm:min-h-12">
				{desktopBar}
				{mobileBar}
				<TooltipContent handle={tooltipHandle} />
			</div>

			<Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
				<DialogContent>
					<DialogHeader>
						<DialogTitle>Delete Goal Map</DialogTitle>
						<DialogDescription>
							Are you sure you want to delete this goal map? This action cannot be
							undone.
						</DialogDescription>
					</DialogHeader>
					<DialogFooter>
						<Button variant="outline" onClick={() => setDeleteOpen(false)}>
							Cancel
						</Button>
						<Button
							variant="destructive"
							onClick={() => {
								if (goalMapId) deleteGoalMapMutation.mutate({ goalMapId });
							}}
							disabled={deleteGoalMapMutation.isPending}
						>
							{deleteGoalMapMutation.isPending && (
								<Loader2 className="mr-2 size-4 animate-spin" />
							)}
							Delete
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</TooltipProvider>
	);
}

export const EditorToolbar = memo(EditorToolbarImpl);

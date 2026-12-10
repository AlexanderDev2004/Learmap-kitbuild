import { useAppHotkeys } from "@tanstack/react-hotkeys";
import { useQueryClient } from "@tanstack/react-query";
import { useSetAtom } from "jotai";
import {
	BookOpen,
	ChevronDown,
	Copy,
	Eye,
	FileX2,
	Group,
	Keyboard,
	Layers,
	Link2,
	Loader2,
	LocateFixed,
	MoreHorizontal,
	PenTool,
	Plus,
	Save,
	Search,
	Shuffle,
	Trash2,
	Ungroup,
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
import { EditorOverlayHotkeys, GoalMapHotkeyHint } from "./editor-hotkeys";

export type EditorToolbarProps = {
	onUndo: () => void;
	onRedo: () => void;
	canUndo: boolean;
	canRedo: boolean;
	onZoomIn: () => void;
	onZoomOut: () => void;
	onResetZoom: () => void;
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
	onOpenShortcuts?: () => void;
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
	onResetZoom,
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
	onOpenShortcuts,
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
	const hotkeys = useAppHotkeys();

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
		<div className="hidden lg:flex flex-nowrap items-center justify-center gap-0.5">
			<ButtonGroup className="mr-1">
				<TooltipTrigger
					handle={tooltipHandle}
					render={
						<Button
							size="sm"
							variant="outline"
							aria-label="Add concept"
							onClick={() => setConceptDialogOpen(true)}
						/>
					}
					payload="Add concept node"
				>
					<Plus className="size-4" />
					<span className="hidden xl:inline">Concept</span>
				</TooltipTrigger>
				<ButtonGroupSeparator />
				<TooltipTrigger
					handle={tooltipHandle}
					render={
						<Button
							size="sm"
							variant="outline"
							aria-label="Add link"
							onClick={() => setLinkDialogOpen(true)}
						/>
					}
					payload="Add link node"
				>
					<Link2 className="size-4" />
					<span className="hidden xl:inline">Link</span>
				</TooltipTrigger>
				<ButtonGroupSeparator />
				<TooltipTrigger
					handle={tooltipHandle}
					render={
						<Button
							size="sm"
							variant="outline"
							aria-label="Add material"
							onClick={() => setMaterialDialogOpen(true)}
						/>
					}
					payload="Add learning material"
				>
					<BookOpen className="size-4" />
					<span className="hidden xl:inline">Material</span>
				</TooltipTrigger>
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
				onResetZoom={onResetZoom}
				onFit={onFit}
				showZoomPercent
				handle={tooltipHandle}
			/>

			<ToolbarButton
				icon={LocateFixed}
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
				icon={Keyboard}
				label="Keyboard shortcuts"
				onClick={onOpenShortcuts}
				disabled={!onOpenShortcuts}
				handle={tooltipHandle}
			/>
			<ToolbarButton
				icon={Shuffle}
				label="Auto-layout nodes"
				onClick={onAutoLayout}
				handle={tooltipHandle}
			/>

			<Separator orientation="vertical" className="h-5! mx-0.5" />

			<ButtonGroup>
				<TooltipTrigger
					handle={tooltipHandle}
					render={
						<Button
							size="sm"
							variant="ghost"
							className="px-2"
							aria-label="Frame selection"
							onClick={onCreateGroup}
							disabled={!canCreateGroup}
						/>
					}
					payload="Select nodes first, then Frame wraps them into a named, colored frame that moves together"
				>
					<Group className="size-4" />
					<span className="hidden 2xl:inline">Frame</span>
				</TooltipTrigger>
				<DropdownMenu>
					<DropdownMenuTrigger asChild>
						<Button
							size="icon-sm"
							variant="ghost"
							className="text-muted-foreground"
							aria-label="Frame options"
						>
							<ChevronDown className="size-3.5" />
						</Button>
					</DropdownMenuTrigger>
					<DropdownMenuContent align="center" side="top" className="w-52">
						<DropdownMenuItem onClick={onCreateGroup} disabled={!canCreateGroup}>
							<Group className="size-4" />
							Frame selection
						</DropdownMenuItem>
						<DropdownMenuItem onClick={onUngroup} disabled={!canUngroup}>
							<Ungroup className="size-4" />
							Unframe selection
						</DropdownMenuItem>
						<DropdownMenuSeparator />
						<DropdownMenuItem onClick={onTogglePen}>
							<PenTool className="size-4" />
							{penMode ? "Finish pen drawing" : "Draw frame with pen"}
						</DropdownMenuItem>
					</DropdownMenuContent>
				</DropdownMenu>
			</ButtonGroup>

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
						variant="ghost"
						className="px-2"
						aria-label="Segments"
						onClick={onOpenSegments}
						disabled={isNewMap}
					/>
				}
				payload="Group/segment the concept map for step-by-step reconstruction"
			>
				<Layers className="size-4" />
				<span className="hidden xl:inline">Segments</span>
			</TooltipTrigger>

			{onToggleReview && (
				<TooltipTrigger
					handle={tooltipHandle}
					render={
						<Button
							size="icon-sm"
							variant="ghost"
							aria-label="Review as student"
							onClick={onToggleReview}
						/>
					}
					payload="Preview the map exactly as students see it: show any combination of segments, no frames, read-only"
				>
					<Eye className="size-4" />
				</TooltipTrigger>
			)}

			<Separator orientation="vertical" className="h-5! mx-0.5" />

			<TooltipTrigger
				handle={tooltipHandle}
				render={
					<Button
						variant="ghost"
						size="icon"
						className="size-8 text-destructive hover:text-destructive hover:bg-destructive/10"
						aria-label="Delete selected"
						onClick={onDelete}
					/>
				}
				payload="Delete selected"
			>
				<Trash2 className="size-4" />
			</TooltipTrigger>

			<ButtonGroup className="ml-1">
				<Button
					size="sm"
					variant="default"
					onClick={handleSave}
					disabled={saving}
					className="gap-1.5"
				>
					{saving ? (
						<Loader2 className="size-4 animate-spin" />
					) : (
						<Save className="size-4" />
					)}
					Save
					<GoalMapHotkeyHint
						hotkey={hotkeys["map.save"]}
						className="ml-1 hidden xl:inline-flex"
					/>
				</Button>
				<DropdownMenu>
					<DropdownMenuTrigger asChild>
						<Button
							size="icon-sm"
							variant="default"
							aria-label="Save options"
							disabled={saving}
							className="border-l border-primary-foreground/20"
						>
							<ChevronDown className="size-4" />
						</Button>
					</DropdownMenuTrigger>
					<DropdownMenuContent align="end" side="top" className="w-52">
						<DropdownMenuItem onClick={() => setSaveAsOpen(true)}>
							<Copy className="size-4" />
							Save As…
						</DropdownMenuItem>
						{!isNewMap && goalMapId && (
							<>
								<DropdownMenuSeparator />
								<DropdownMenuItem
									variant="destructive"
									onClick={() => setDeleteOpen(true)}
								>
									<FileX2 className="size-4" />
									Delete goal map
								</DropdownMenuItem>
							</>
						)}
					</DropdownMenuContent>
				</DropdownMenu>
			</ButtonGroup>
		</div>
	);

	const mobileBar = (
		<div className="lg:hidden flex items-center gap-1">
			<Button
				size="sm"
				variant="outline"
				aria-label="Add concept"
				onClick={() => setConceptDialogOpen(true)}
			>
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
				onResetZoom={onResetZoom}
				onFit={onFit}
				showZoomPercent
				handle={tooltipHandle}
			/>

			<DropdownMenu>
				<DropdownMenuTrigger asChild>
					<Button
						variant="ghost"
						size="icon"
						className="size-8"
						aria-label="More actions"
					>
						<MoreHorizontal className="size-4" />
					</Button>
				</DropdownMenuTrigger>
				<DropdownMenuContent align="end" side="top" className="w-52">
					<DropdownMenuItem onClick={() => setLinkDialogOpen(true)}>
						<Link2 className="size-4 mr-2" />
						Add Link
					</DropdownMenuItem>
					<DropdownMenuItem onClick={() => setMaterialDialogOpen(true)}>
						<BookOpen className="size-4 mr-2" />
						Add Material
					</DropdownMenuItem>
					<DropdownMenuSeparator />
					<DropdownMenuItem onClick={() => setSearchOpen(true)}>
						<Search className="size-4 mr-2" />
						Search Nodes
					</DropdownMenuItem>
					<DropdownMenuItem onClick={onOpenShortcuts} disabled={!onOpenShortcuts}>
						<Keyboard className="size-4 mr-2" />
						Keyboard Shortcuts
					</DropdownMenuItem>
					<DropdownMenuItem onClick={onAutoLayout}>
						<Shuffle className="size-4 mr-2" />
						Auto Layout
					</DropdownMenuItem>
					<DropdownMenuItem onClick={onCenterMap}>
						<LocateFixed className="size-4 mr-2" />
						Center Map
					</DropdownMenuItem>
					<DropdownMenuSeparator />
					<DropdownMenuItem onClick={onCreateGroup} disabled={!canCreateGroup}>
						<Group className="size-4 mr-2" />
						Frame Selection
					</DropdownMenuItem>
					<DropdownMenuItem onClick={onUngroup} disabled={!canUngroup}>
						<Ungroup className="size-4 mr-2" />
						Unframe Selection
					</DropdownMenuItem>
					<DropdownMenuItem onClick={onTogglePen}>
						<PenTool className="size-4 mr-2" />
						{penMode ? "Pen aktif (OK/Cancel di canvas)" : "Draw Segment (Pen)"}
					</DropdownMenuItem>
					<DropdownMenuItem onClick={onOpenSegments} disabled={isNewMap}>
						<Layers className="size-4 mr-2" />
						Segments
					</DropdownMenuItem>
					{onToggleReview && (
						<DropdownMenuItem onClick={onToggleReview}>
							<Eye className="size-4 mr-2" />
							Review
						</DropdownMenuItem>
					)}
					<DropdownMenuSeparator />
					<DropdownMenuItem onClick={() => setSaveAsOpen(true)}>
						<Copy className="size-4 mr-2" />
						Save As…
					</DropdownMenuItem>
					<DropdownMenuItem variant="destructive" onClick={onDelete}>
						<Trash2 className="size-4 mr-2" />
						Delete Selected
					</DropdownMenuItem>
					{!isNewMap && goalMapId && (
						<DropdownMenuItem variant="destructive" onClick={() => setDeleteOpen(true)}>
							<FileX2 className="size-4 mr-2" />
							Delete Goal Map
						</DropdownMenuItem>
					)}
				</DropdownMenuContent>
			</DropdownMenu>

			<Separator orientation="vertical" className="h-5! mx-0.5" />

			<Button
				size="sm"
				variant="default"
				onClick={handleSave}
				disabled={saving}
				aria-label="Save"
			>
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

			<EditorOverlayHotkeys open={deleteOpen}>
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
			</EditorOverlayHotkeys>
		</TooltipProvider>
	);
}

export const EditorToolbar = memo(EditorToolbarImpl);

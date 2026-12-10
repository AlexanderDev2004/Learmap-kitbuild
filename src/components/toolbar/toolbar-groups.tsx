import { useStore } from "@xyflow/react";
import {
	Maximize2Icon,
	MinusIcon,
	PlusIcon,
	Redo2Icon,
	SearchIcon,
	ShuffleIcon,
	Undo2Icon,
} from "lucide-react";

import { TooltipTrigger, type TooltipTriggerProps } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

import { ToolbarButton } from "./toolbar-button";

interface NavigationButtonsProps {
	onUndo: () => void;
	onRedo: () => void;
	canUndo: boolean;
	canRedo: boolean;
	disabled?: boolean;
	handle: TooltipTriggerProps["handle"];
}

export function NavigationButtons({
	onUndo,
	onRedo,
	canUndo,
	canRedo,
	disabled,
	handle,
}: NavigationButtonsProps) {
	return (
		<>
			<ToolbarButton
				icon={Undo2Icon}
				label="Undo"
				onClick={onUndo}
				disabled={!canUndo || disabled}
				handle={handle}
			/>
			<ToolbarButton
				icon={Redo2Icon}
				label="Redo"
				onClick={onRedo}
				disabled={!canRedo || disabled}
				handle={handle}
			/>
		</>
	);
}

interface ZoomButtonsProps {
	onZoomIn: () => void;
	onZoomOut: () => void;
	onFit: () => void;
	handle: TooltipTriggerProps["handle"];
	/** Show the live zoom percentage, clickable to reset to 100%. */
	showZoomPercent?: boolean;
	onResetZoom?: () => void;
}

function ZoomPercent({
	handle,
	onReset,
}: {
	handle: TooltipTriggerProps["handle"];
	onReset?: () => void;
}) {
	const zoom = useStore((state) => state.transform[2]);
	const percent = Math.round(zoom * 100);
	const isReset = percent === 100;

	return (
		<TooltipTrigger
			handle={handle}
			render={
				<button
					aria-label={`Zoom ${percent}%, reset ke 100%`}
					className={cn(
						"hidden h-8 min-w-11 items-center justify-center rounded-md px-1.5 font-mono text-[11px] font-medium tabular-nums transition-colors disabled:pointer-events-none sm:inline-flex",
						isReset
							? "text-muted-foreground hover:bg-accent hover:text-foreground"
							: "bg-primary/10 font-semibold text-primary ring-1 ring-primary/30 hover:bg-primary/15",
					)}
					data-testid="zoom-percent"
					data-zoomed={!isReset}
					disabled={!onReset}
					onClick={onReset}
					type="button"
				/>
			}
			payload={`Zoom ${percent}%: klik untuk reset ke 100%`}
		>
			<span
				key={percent}
				className="animate-in zoom-in-95 duration-150 ease-out inline-flex items-center justify-center"
			>
				{percent}%
			</span>
		</TooltipTrigger>
	);
}

export function ZoomButtons({
	onZoomIn,
	onZoomOut,
	onFit,
	handle,
	showZoomPercent = false,
	onResetZoom,
}: ZoomButtonsProps) {
	return (
		<>
			<ToolbarButton icon={PlusIcon} label="Zoom In" onClick={onZoomIn} handle={handle} />
			<ToolbarButton icon={MinusIcon} label="Zoom Out" onClick={onZoomOut} handle={handle} />
			{showZoomPercent && <ZoomPercent handle={handle} onReset={onResetZoom} />}
			<ToolbarButton
				icon={Maximize2Icon}
				label="Fit to View"
				onClick={onFit}
				handle={handle}
			/>
		</>
	);
}

interface SearchLayoutButtonsProps {
	onSearch: () => void;
	onAutoLayout: () => void;
	layoutDisabled?: boolean;
	handle: TooltipTriggerProps["handle"];
}

export function SearchLayoutButtons({
	onSearch,
	onAutoLayout,
	layoutDisabled,
	handle,
}: SearchLayoutButtonsProps) {
	return (
		<>
			<ToolbarButton
				icon={SearchIcon}
				label="Search Nodes"
				onClick={onSearch}
				handle={handle}
			/>
			<ToolbarButton
				icon={ShuffleIcon}
				label="Auto Layout"
				onClick={onAutoLayout}
				disabled={layoutDisabled}
				handle={handle}
			/>
		</>
	);
}

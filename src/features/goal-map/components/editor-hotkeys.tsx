import {
	HotkeysProvider,
	useAppHotkeys,
	useFormatForDisplay,
	useHotkey,
	useHotkeyHint,
	type AppHotkey,
	type CustomHotkeys,
} from "@tanstack/react-hotkeys";
import { useCallback, useEffect, useId, useState, type ReactNode } from "react";

import { cn } from "@/lib/utils";

import { GOAL_MAP_HOTKEYS_STORAGE_KEY, goalMapHotkeys } from "../lib/hotkeys";

type GoalMapCustomHotkeys = CustomHotkeys<typeof goalMapHotkeys>;

function readStoredHotkeys(): GoalMapCustomHotkeys {
	if (typeof window === "undefined") return {};
	try {
		const raw = window.localStorage.getItem(GOAL_MAP_HOTKEYS_STORAGE_KEY);
		if (!raw) return {};
		const parsed: unknown = JSON.parse(raw);
		if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
		// The app-hotkeys store ignores unknown ids and invalid entries.
		return parsed as GoalMapCustomHotkeys;
	} catch {
		return {};
	}
}

function persistStoredHotkeys(customHotkeys: GoalMapCustomHotkeys) {
	try {
		window.localStorage.setItem(GOAL_MAP_HOTKEYS_STORAGE_KEY, JSON.stringify(customHotkeys));
	} catch {
		// Storage can be unavailable (private mode, blocked cookies). The
		// current session still keeps the rebinds in memory.
	}
}

/**
 * Owns the editor's app-hotkey catalog and persists the user's rebinds.
 *
 * Saved bindings load after hydration so server and client markup match; until
 * then the declared defaults are active.
 */
export function GoalMapHotkeysProvider({ children }: { children: ReactNode }) {
	const [customHotkeys, setCustomHotkeys] = useState<GoalMapCustomHotkeys>({});

	useEffect(() => {
		setCustomHotkeys(readStoredHotkeys());
	}, []);

	const handleCustomHotkeysChange = useCallback((next: GoalMapCustomHotkeys) => {
		setCustomHotkeys(next);
		if (typeof window !== "undefined") persistStoredHotkeys(next);
	}, []);

	return (
		<HotkeysProvider
			appHotkeys={goalMapHotkeys}
			customHotkeys={customHotkeys}
			onCustomHotkeysChange={handleCustomHotkeysChange}
			defaultOptions={{ hotkey: { capture: true } }}
		>
			{children}
		</HotkeysProvider>
	);
}

/**
 * Gives a dialog or overlay its own exclusive hotkey scope. While it is open,
 * page-level editor shortcuts are suspended, and hotkeys registered inside the
 * overlay keep working.
 */
export function EditorOverlayHotkeys({
	open = true,
	children,
}: {
	open?: boolean;
	children: ReactNode;
}) {
	const id = useId();
	return (
		<HotkeysProvider scope={`goal-map-overlay-${id}`} exclusive enabled={open}>
			{children}
		</HotkeysProvider>
	);
}

/** Closes an overlay with Escape from inside its exclusive scope. */
export function EditorOverlayEscapeHotkey({
	enabled = true,
	onEscape,
}: {
	enabled?: boolean;
	onEscape: () => void;
}) {
	useHotkey("Escape", onEscape, { enabled });
	return null;
}

/**
 * A keycap that appears only while the user holds one of the hotkey's
 * modifiers, so the toolbar stays quiet until shortcuts are relevant.
 */
export function GoalMapHotkeyHint({
	hotkey,
	className,
}: {
	hotkey: AppHotkey;
	className?: string;
}) {
	const visible = useHotkeyHint(hotkey);
	const formatForDisplay = useFormatForDisplay();

	if (!visible || !hotkey.hotkey) return null;

	return (
		<kbd
			dir="ltr"
			className={cn(
				"inline-flex h-5 items-center rounded border border-current/20 bg-current/10 px-1.5 font-mono text-[10px] font-medium leading-none opacity-80",
				className,
			)}
		>
			{formatForDisplay(hotkey.hotkey)}
		</kbd>
	);
}

/**
 * A transient legend above the toolbar. It lists only shortcuts whose
 * modifiers are currently held and whose action can fire.
 */
export function GoalMapHotkeyHints() {
	const hotkeys = useAppHotkeys();
	const formatForDisplay = useFormatForDisplay();
	const undoVisible = useHotkeyHint(hotkeys["edit.undo"]);
	const redoVisible = useHotkeyHint(hotkeys["edit.redo"]);
	const saveVisible = useHotkeyHint(hotkeys["map.save"]);
	const searchVisible = useHotkeyHint(hotkeys["node.search"]);
	const shortcutsVisible = useHotkeyHint(hotkeys["shortcuts.show"]);

	const visible = [
		{ id: "edit.undo" as const, label: "Urungkan", show: undoVisible },
		{ id: "edit.redo" as const, label: "Ulangi", show: redoVisible },
		{ id: "map.save" as const, label: "Simpan", show: saveVisible },
		{ id: "node.search" as const, label: "Cari", show: searchVisible },
		{
			id: "shortcuts.show" as const,
			label: "Pintasan",
			show: shortcutsVisible,
		},
	].filter((item) => item.show);

	if (visible.length === 0) return null;

	return (
		<div className="pointer-events-none absolute bottom-20 left-1/2 z-20 hidden -translate-x-1/2 items-center gap-2 rounded-lg border bg-background/95 px-2.5 py-1.5 shadow-sm backdrop-blur-sm lg:flex">
			{visible.map(({ id, label }) => {
				const hotkey = hotkeys[id];
				if (!hotkey.hotkey) return null;
				return (
					<span
						key={id}
						className="flex items-center gap-1 text-[11px] text-muted-foreground"
					>
						{label}
						<kbd
							dir="ltr"
							className="inline-flex h-5 items-center rounded border bg-muted px-1.5 font-mono text-[10px] font-medium text-foreground"
						>
							{formatForDisplay(hotkey.hotkey)}
						</kbd>
					</span>
				);
			})}
		</div>
	);
}

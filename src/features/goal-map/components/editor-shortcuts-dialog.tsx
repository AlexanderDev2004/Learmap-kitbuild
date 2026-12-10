import {
	useAppHotkeyList,
	useCustomHotkeys,
	useFormatForDisplay,
	useHotkeyRecorder,
	type RecorderRejection,
	type RegisteredAppHotkeyListItem,
} from "@tanstack/react-hotkeys";
import { Keyboard, RotateCcw } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "@/lib/error-toast";
import { cn } from "@/lib/utils";

import { EditorOverlayHotkeys } from "./editor-hotkeys";

function rejectionMessage(rejection: RecorderRejection): string {
	switch (rejection.reason) {
		case "alt-graph":
			return "AltGr tidak bisa direkam sebagai pintasan. Coba tombol lain.";
		case "missing-code":
			return "Tombol ini tidak punya kode fisik yang bisa direkam.";
		case "whitespace":
			return "Spasi tidak bisa dipakai sebagai pintasan.";
		case "conflict":
			return "Pintasan itu sudah dipakai oleh perintah lain.";
		case "validation":
			return rejection.message ?? "Pintasan itu tidak valid.";
	}
}

function ShortcutRow({ item }: { item: RegisteredAppHotkeyListItem }) {
	const formatForDisplay = useFormatForDisplay();
	const { setCustomHotkey, resetCustomHotkey, findConflicts } = useCustomHotkeys();
	const [message, setMessage] = useState<string | null>(null);

	const name = item.appHotkey.meta?.name ?? item.appHotkey.id;
	const description = item.appHotkey.meta?.description;
	const recorder = useHotkeyRecorder({
		detectConflicts: true,
		validate: (hotkey, context) => {
			const [conflict] = findConflicts(item.appHotkey.id, hotkey, context);
			return conflict ? `Sudah dipakai oleh ${conflict.meta?.name ?? conflict.id}.` : true;
		},
		onRecord: (hotkey, context) => {
			const conflicts = setCustomHotkey(item.appHotkey.id, hotkey, context);
			if (conflicts.length > 0) {
				const conflict = conflicts[0];
				setMessage(`Sudah dipakai oleh ${conflict.meta?.name ?? conflict.id}.`);
				return;
			}
			setMessage(null);
			toast.success(`Pintasan ${name} diperbarui.`);
		},
		onReject: (rejection) => {
			const nextMessage = rejection.message ?? rejectionMessage(rejection);
			setMessage(nextMessage);
		},
		onClear: () => {
			setCustomHotkey(item.appHotkey.id, null);
			setMessage(null);
		},
	});

	const label = item.appHotkey.hotkey ? formatForDisplay(item.appHotkey.hotkey) : "Belum diatur";

	return (
		<div
			data-shortcut={item.appHotkey.id}
			className="grid gap-2 border-b py-3 last:border-b-0 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:items-center"
		>
			<div className="min-w-0">
				<div className="flex flex-wrap items-center gap-1.5">
					<span className="text-sm font-medium">{name}</span>
					{item.isCustom && (
						<span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-900">
							Diubah
						</span>
					)}
				</div>
				{description && (
					<p className="text-muted-foreground mt-0.5 text-xs">{description}</p>
				)}
				{message && (
					<p className="mt-1 text-xs text-destructive" role="alert">
						{message}
					</p>
				)}
			</div>

			<kbd
				dir="ltr"
				className={cn(
					"inline-flex h-7 min-w-20 items-center justify-center rounded-md border bg-muted px-2 font-mono text-xs font-medium",
					recorder.isRecording && "border-primary text-primary",
				)}
			>
				{recorder.isRecording ? "Tekan tombol…" : label}
			</kbd>

			<div className="flex items-center gap-1">
				<Button
					size="sm"
					variant={recorder.isRecording ? "secondary" : "outline"}
					onClick={() => {
						if (recorder.isRecording) {
							recorder.cancelRecording();
							return;
						}
						setMessage(null);
						recorder.startRecording();
					}}
				>
					{recorder.isRecording ? "Batal" : "Ubah"}
				</Button>
				{item.isCustom && !recorder.isRecording && (
					<Button
						size="sm"
						variant="ghost"
						aria-label={`Reset pintasan ${name}`}
						onClick={() => {
							resetCustomHotkey(item.appHotkey.id);
							setMessage(null);
						}}
					>
						<RotateCcw className="size-3.5" />
					</Button>
				)}
			</div>
		</div>
	);
}

function ShortcutsDialogBody({
	open,
	onOpenChange,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	const items = useAppHotkeyList();
	const { customHotkeys, resetCustomHotkeys } = useCustomHotkeys();

	const groups = new Map<string, RegisteredAppHotkeyListItem[]>();
	for (const item of items) {
		const group = item.appHotkey.meta?.group ?? "Umum";
		const groupItems = groups.get(group);
		if (groupItems) groupItems.push(item);
		else groups.set(group, [item]);
	}

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
				<DialogHeader>
					<DialogTitle className="flex items-center gap-2">
						<Keyboard className="size-5" />
						Pintasan keyboard
					</DialogTitle>
					<DialogDescription>
						Klik <span className="font-medium">Ubah</span> lalu tekan kombinasi baru.{" "}
						<span className="font-medium">Esc</span> membatalkan perekaman,{" "}
						<span className="font-medium">Backspace</span> menghapus pintasan. Di macOS,
						Mod berarti ⌘; di Windows/Linux, Mod berarti Ctrl.
					</DialogDescription>
				</DialogHeader>

				<div className="space-y-5 py-1">
					{[...groups.entries()].map(([group, groupItems]) => (
						<section key={group}>
							<h3 className="text-muted-foreground mb-1 text-[11px] font-semibold uppercase tracking-wide">
								{group}
							</h3>
							{groupItems.map((item) => (
								<ShortcutRow key={item.appHotkey.id} item={item} />
							))}
						</section>
					))}
				</div>

				<DialogFooter className="sm:justify-between">
					<p className="text-muted-foreground text-xs">
						Pintasan disimpan otomatis di perangkat ini.
					</p>
					<Button
						variant="outline"
						size="sm"
						disabled={Object.keys(customHotkeys).length === 0}
						onClick={() => {
							resetCustomHotkeys();
							toast.success("Semua pintasan dikembalikan ke bawaan.");
						}}
					>
						<RotateCcw className="mr-1 size-3.5" />
						Reset semua
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}

export function EditorShortcutsDialog({
	open,
	onOpenChange,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	return (
		<EditorOverlayHotkeys open={open}>
			<ShortcutsDialogBody open={open} onOpenChange={onOpenChange} />
		</EditorOverlayHotkeys>
	);
}

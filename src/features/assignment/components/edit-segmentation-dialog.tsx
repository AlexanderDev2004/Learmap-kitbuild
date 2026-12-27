import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { useRpcMutation, useRpcQuery } from "@/hooks/use-rpc-query";
import { AssignmentRpc } from "@/server/rpc/assignment";
import { GoalMapRpc } from "@/server/rpc/goal-map";

type ConfigPolicy = "pinned" | "student-choice";

type EditSegmentationDialogProps = {
	assignmentId: string;
	goalMapId: string;
	open: boolean;
	onOpenChange: (open: boolean) => void;
	currentAllowedConfigIds: readonly string[];
	currentConfigPolicy: ConfigPolicy;
	currentAllowFullMap: boolean;
	currentGroupConfigIds: { experiment?: string | null; control?: string | null } | null;
	onSaved: () => void;
};

export function EditSegmentationDialog({
	assignmentId,
	goalMapId,
	open,
	onOpenChange,
	currentAllowedConfigIds,
	currentConfigPolicy,
	currentAllowFullMap,
	currentGroupConfigIds,
	onSaved,
}: EditSegmentationDialogProps) {
	const { data: configs } = useRpcQuery({
		...GoalMapRpc.listSegmentConfigs({ goalMapId }),
		enabled: open && goalMapId.length > 0,
	});
	const configList = configs ?? [];

	const [allowedConfigIds, setAllowedConfigIds] = useState<string[]>([
		...currentAllowedConfigIds,
	]);
	const [configPolicy, setConfigPolicy] = useState<ConfigPolicy>(currentConfigPolicy);
	const [allowFullMap, setAllowFullMap] = useState(currentAllowFullMap);
	const [experimentConfigId, setExperimentConfigId] = useState(
		currentGroupConfigIds?.experiment ?? "",
	);
	const [controlConfigId, setControlConfigId] = useState(currentGroupConfigIds?.control ?? "");

	useEffect(() => {
		if (!open) return;
		setAllowedConfigIds([...currentAllowedConfigIds]);
		setConfigPolicy(currentConfigPolicy);
		setAllowFullMap(currentAllowFullMap);
		setExperimentConfigId(currentGroupConfigIds?.experiment ?? "");
		setControlConfigId(currentGroupConfigIds?.control ?? "");
	}, [
		open,
		currentAllowedConfigIds,
		currentConfigPolicy,
		currentAllowFullMap,
		currentGroupConfigIds,
	]);

	const hasAnyGroupMapping = experimentConfigId.length > 0 || controlConfigId.length > 0;
	const groupMappingValid =
		experimentConfigId.length > 0 &&
		controlConfigId.length > 0 &&
		experimentConfigId !== controlConfigId;
	const groupMappingPartial = hasAnyGroupMapping && !groupMappingValid;

	const saveMutation = useRpcMutation(AssignmentRpc.updateAssignmentSegmentation(), {
		operation: "update assignment segmentation",
		showSuccess: true,
		successMessage: "Assignment segmentation updated",
		onSuccess: () => {
			onOpenChange(false);
			onSaved();
		},
	});

	const toggleConfig = (configId: string) => {
		setAllowedConfigIds((prev) => {
			if (configPolicy === "pinned") {
				return prev.includes(configId) ? [] : [configId];
			}
			return prev.includes(configId)
				? prev.filter((id) => id !== configId)
				: [...prev, configId];
		});
	};

	const setPolicy = (policy: ConfigPolicy) => {
		setConfigPolicy(policy);
		if (policy === "pinned") setAllowedConfigIds((prev) => prev.slice(0, 1));
	};

	const handleSave = () => {
		if (groupMappingPartial) return;
		saveMutation.mutate({
			id: assignmentId,
			allowedConfigIds,
			configPolicy,
			allowFullMap,
			groupConfigIds: groupMappingValid
				? { experiment: experimentConfigId, control: controlConfigId }
				: {},
		});
	};

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
				<DialogHeader>
					<DialogTitle>Edit Segmentation</DialogTitle>
					<DialogDescription>
						Map study groups to segmentation configurations, or offer configurations for
						learners to choose after the pre-test.
					</DialogDescription>
				</DialogHeader>

				<div className="space-y-4">
					<div className="space-y-3 rounded-lg border p-3">
						<Label>Pemetaan kelompok belajar (opsional)</Label>
						<p className="text-xs text-muted-foreground">
							Pilih satu konfigurasi topik dan satu kedalaman kumulatif. Periksa isi
							topik dan gunakan pre-test serta post-test khusus tugas ini. Pemetaan
							terkunci saat pre-test pertama dikirim.
						</p>
						<div className="grid gap-3 sm:grid-cols-2">
							<div className="space-y-1.5">
								<Label htmlFor="edit-experiment-config" className="text-xs">
									Grup Experiment
								</Label>
								<Select
									value={experimentConfigId || "none"}
									onValueChange={(v) =>
										setExperimentConfigId(v === "none" ? "" : v)
									}
								>
									<SelectTrigger id="edit-experiment-config" className="w-full">
										<SelectValue placeholder="Tidak dipetakan" />
									</SelectTrigger>
									<SelectContent>
										<SelectItem value="none">Tidak dipetakan</SelectItem>
										{configList.map((config) => (
											<SelectItem key={config.id} value={config.id}>
												{config.name}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
							</div>
							<div className="space-y-1.5">
								<Label htmlFor="edit-control-config" className="text-xs">
									Grup Control
								</Label>
								<Select
									value={controlConfigId || "none"}
									onValueChange={(v) => setControlConfigId(v === "none" ? "" : v)}
								>
									<SelectTrigger id="edit-control-config" className="w-full">
										<SelectValue placeholder="Tidak dipetakan" />
									</SelectTrigger>
									<SelectContent>
										<SelectItem value="none">Tidak dipetakan</SelectItem>
										{configList.map((config) => (
											<SelectItem key={config.id} value={config.id}>
												{config.name}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
							</div>
						</div>
						{groupMappingPartial && (
							<p className="text-xs text-warning">
								Pilih konfigurasi untuk kedua kelompok dengan desain berbeda, atau
								kosongkan keduanya untuk memakai penawaran di bawah.
							</p>
						)}
					</div>

					{!hasAnyGroupMapping && (
						<div className="space-y-3">
							<Label>Konfigurasi segmentasi</Label>
							<div className="max-h-44 space-y-2 overflow-y-auto rounded-lg border p-3">
								{configList.length === 0 ? (
									<p className="text-sm text-muted-foreground">
										Goal Map ini belum punya konfigurasi segmentasi.
									</p>
								) : (
									configList.map((config) => {
										const checked = allowedConfigIds.includes(config.id);
										return (
											<label
												key={config.id}
												className="flex cursor-pointer items-start gap-2"
											>
												<input
													type={
														configPolicy === "pinned"
															? "radio"
															: "checkbox"
													}
													name="edit-allowed-config"
													checked={checked}
													onChange={() => toggleConfig(config.id)}
													className="mt-0.5 rounded"
												/>
												<span className="min-w-0">
													<span className="text-sm">{config.name}</span>
													<span className="text-muted-foreground text-xs">
														{" "}
														({config.segmentCount} segmen)
													</span>
												</span>
											</label>
										);
									})
								)}
							</div>
							<label className="flex items-center gap-2 text-sm">
								<input
									type="checkbox"
									checked={allowFullMap}
									onChange={(e) => setAllowFullMap(e.target.checked)}
									className="rounded"
								/>
								Sediakan <strong>Full Kit-Build</strong> (tanpa segmentasi)
							</label>
							<div className="space-y-1">
								<Label>Penentuan konfigurasi</Label>
								<div className="flex flex-wrap gap-4 text-sm">
									<label className="flex items-center gap-2">
										<input
											type="radio"
											name="edit-config-policy"
											checked={configPolicy === "pinned"}
											onChange={() => setPolicy("pinned")}
										/>
										Dipilih guru (pinned)
									</label>
									<label className="flex items-center gap-2">
										<input
											type="radio"
											name="edit-config-policy"
											checked={configPolicy === "student-choice"}
											onChange={() => setPolicy("student-choice")}
										/>
										Siswa memilih
									</label>
								</div>
							</div>
							{allowedConfigIds.length === 0 && !allowFullMap && (
								<p className="text-xs text-warning">
									Pilih minimal satu konfigurasi atau aktifkan Full Kit-Build.
								</p>
							)}
						</div>
					)}
				</div>

				<DialogFooter>
					<Button
						variant="outline"
						onClick={() => onOpenChange(false)}
						disabled={saveMutation.isPending}
					>
						Cancel
					</Button>
					<Button
						onClick={handleSave}
						disabled={saveMutation.isPending || groupMappingPartial}
					>
						{saveMutation.isPending ? "Saving…" : "Save Segmentation"}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}

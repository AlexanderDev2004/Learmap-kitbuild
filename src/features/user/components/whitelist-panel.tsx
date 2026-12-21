import { useQueryClient } from "@tanstack/react-query";
import { Download, Trash2 } from "lucide-react";
import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { useRpcMutation, useRpcQuery } from "@/hooks/use-rpc-query";
import { formatDate } from "@/lib/date-utils";
import { WhitelistRpc } from "@/server/rpc/whitelist";

export function WhitelistPanel() {
	const queryClient = useQueryClient();
	const [selectedFile, setSelectedFile] = useState<File | null>(null);
	const [deleteId, setDeleteId] = useState<string | null>(null);

	const { data, isLoading } = useRpcQuery(WhitelistRpc.listUnregistered());
	const entries = data ?? [];

	const importMutation = useRpcMutation(WhitelistRpc.importCsv(), {
		operation: "import whitelist",
		showSuccess: true,
		successMessage: "Whitelist imported",
		onSuccess: () => {
			void queryClient.invalidateQueries({ queryKey: WhitelistRpc.whitelist() });
			setSelectedFile(null);
		},
	});

	const deleteMutation = useRpcMutation(WhitelistRpc.deleteEntry(), {
		operation: "delete whitelist entry",
		showSuccess: true,
		successMessage: "Whitelist entry deleted",
		onSuccess: () => {
			setDeleteId(null);
			void queryClient.invalidateQueries({ queryKey: WhitelistRpc.whitelist() });
		},
	});

	const updateGroupMutation = useRpcMutation(WhitelistRpc.updateStudyGroup(), {
		operation: "update whitelist study group",
		showSuccess: true,
		successMessage: "Study group updated",
		onSuccess: () => {
			void queryClient.invalidateQueries({ queryKey: WhitelistRpc.whitelist() });
		},
	});

	const handleImport = async () => {
		if (!selectedFile) return;
		const csvText = await selectedFile.text();
		importMutation.mutate({ csvText });
	};

	const handleDownloadTemplate = () => {
		// Excel splits CSV columns by the OS "list separator": Indonesian
		// regional format uses ";" (comma is the decimal mark), so a comma
		// template opens as one jammed column for Indonesian Excel. The app's
		// users are Indonesian, so always ship ";" — and the import parser
		// auto-detects both ";" and "," anyway.
		const separator = ";";
		const template = [
			["Student ID", "Name", "Cohort", "Group"].join(separator),
			["2210001", "Budi Santoso", "", "experiment"].join(separator),
			["2210002", "Siti Aminah", "", "control"].join(separator),
			["2210003", "Andi Wijaya", "", ""].join(separator),
		].join("\n");
		const blob = new Blob(["\uFEFF" + template], { type: "text/csv;charset=utf-8" });
		const url = URL.createObjectURL(blob);
		const link = document.createElement("a");
		link.href = url;
		link.download = "whitelist-template.csv";
		link.click();
		URL.revokeObjectURL(url);
	};

	return (
		<div className="space-y-4">
			<div className="flex flex-col gap-3">
				<p className="text-sm text-muted-foreground">
					Import CSV. Columns: Student ID, Name, Cohort, Group (optional: experiment /
					control — leave empty to assign later). The template uses ";" separators for
					Indonesian Excel; imports accept both ";" and ",". A student's group is copied
					at signup; without a group the student cannot open Kitbuilding.
				</p>
				<div className="grid gap-3 md:grid-cols-[1fr_auto_auto] md:items-start">
					<div className="space-y-1.5">
						<Input
							type="file"
							accept=".csv,text/csv"
							onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
						/>
						<p className="text-xs text-muted-foreground">
							{selectedFile ? selectedFile.name : "No file selected"}
						</p>
					</div>
					<Button variant="outline" onClick={handleDownloadTemplate} className="gap-2">
						<Download className="size-4" />
						Download Template
					</Button>
					<Button
						onClick={() => void handleImport()}
						disabled={!selectedFile || importMutation.isPending}
					>
						{importMutation.isPending ? "Importing..." : "Import CSV"}
					</Button>
				</div>
			</div>

			<Table>
				<TableHeader>
					<TableRow>
						<TableHead>Student ID</TableHead>
						<TableHead>Name</TableHead>
						<TableHead>Cohort</TableHead>
						<TableHead>Group</TableHead>
						<TableHead>Status</TableHead>
						<TableHead>Added</TableHead>
						<TableHead className="w-12" />
					</TableRow>
				</TableHeader>
				<TableBody>
					{isLoading ? (
						<TableRow>
							<TableCell
								colSpan={7}
								className="py-8 text-center text-muted-foreground"
							>
								Loading whitelist…
							</TableCell>
						</TableRow>
					) : entries.length === 0 ? (
						<TableRow>
							<TableCell
								colSpan={7}
								className="py-8 text-center text-muted-foreground"
							>
								No unregistered whitelist entries
							</TableCell>
						</TableRow>
					) : (
						entries.map((entry) => (
							<TableRow key={entry.id}>
								<TableCell className="font-medium">{entry.studentId}</TableCell>
								<TableCell>{entry.name}</TableCell>
								<TableCell>{entry.cohortName ?? "—"}</TableCell>
								<TableCell>
									<Select
										value={entry.studyGroup ?? "unassigned"}
										disabled={updateGroupMutation.isPending}
										onValueChange={(value) =>
											updateGroupMutation.mutate({
												id: entry.id,
												studyGroup:
													value === "unassigned"
														? null
														: (value as "experiment" | "control"),
											})
										}
									>
										<SelectTrigger size="sm" className="w-[140px]">
											<SelectValue />
										</SelectTrigger>
										<SelectContent>
											<SelectItem value="experiment">Experiment</SelectItem>
											<SelectItem value="control">Control</SelectItem>
											<SelectItem value="unassigned">Unassigned</SelectItem>
										</SelectContent>
									</Select>
								</TableCell>
								<TableCell>
									<Badge variant="secondary">Pending</Badge>
								</TableCell>
								<TableCell>{formatDate(entry.createdAt.getTime())}</TableCell>
								<TableCell>
									<Button
										variant="ghost"
										size="icon"
										className="size-8 text-destructive hover:text-destructive hover:bg-destructive/10"
										onClick={() => setDeleteId(entry.id)}
									>
										<Trash2 className="size-4" />
									</Button>
								</TableCell>
							</TableRow>
						))
					)}
				</TableBody>
			</Table>

			<Dialog open={deleteId !== null} onOpenChange={(v) => !v && setDeleteId(null)}>
				<DialogContent>
					<DialogHeader>
						<DialogTitle>Delete Whitelist Entry</DialogTitle>
						<DialogDescription>
							Are you sure you want to delete this whitelist entry? This action cannot
							be undone.
						</DialogDescription>
					</DialogHeader>
					<DialogFooter>
						<Button variant="outline" onClick={() => setDeleteId(null)}>
							Cancel
						</Button>
						<Button
							variant="destructive"
							onClick={() => deleteId && deleteMutation.mutate({ id: deleteId })}
							disabled={deleteMutation.isPending}
						>
							Delete
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</div>
	);
}

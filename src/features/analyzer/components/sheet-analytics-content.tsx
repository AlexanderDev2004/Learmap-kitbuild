import { Download, Loader2 } from "lucide-react";
import { useMemo, useState } from "react";

import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { useRpcQuery } from "@/hooks/use-rpc-query";
import { AnalyticsRpc } from "@/server/rpc/analytics";

import {
	buildSheetRows,
	formatSheetCell,
	SHEET_COLUMNS,
	sheetRowsToCsv,
} from "../lib/sheet-analytics";

interface SheetAnalyticsContentProps {
	assignmentId?: string;
}

function downloadCsv(csv: string, assignmentTitle: string) {
	const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
	const url = URL.createObjectURL(blob);
	const link = document.createElement("a");
	link.href = url;
	link.download = `${assignmentTitle.replace(/[^a-z0-9]/gi, "_")}_sheet_analytics.csv`;
	document.body.appendChild(link);
	link.click();
	document.body.removeChild(link);
	URL.revokeObjectURL(url);
}

export function SheetAnalyticsContent({ assignmentId }: SheetAnalyticsContentProps) {
	const [selectedAssignmentId, setSelectedAssignmentId] = useState(assignmentId ?? "");
	const { data: assignments, isLoading: isLoadingAssignments } = useRpcQuery({
		...AnalyticsRpc.getTeacherAssignments(),
		refetchOnWindowFocus: false,
	});
	const effectiveAssignmentId = selectedAssignmentId || assignments?.[0]?.id || "";
	const { data, isLoading } = useRpcQuery({
		...AnalyticsRpc.getAnalyticsForAssignment(effectiveAssignmentId),
		enabled: !!effectiveAssignmentId,
		refetchOnWindowFocus: false,
	});

	const rows = useMemo(() => {
		if (!data || !("learners" in data)) return null;
		return buildSheetRows(data);
	}, [data]);

	const handleExport = () => {
		if (!data || !("assignment" in data) || !rows) return;
		downloadCsv(sheetRowsToCsv(rows), data.assignment.title);
	};

	if (isLoadingAssignments) {
		return (
			<div className="flex items-center justify-center py-12">
				<Loader2 className="size-6 animate-spin text-muted-foreground" />
			</div>
		);
	}

	if (!isLoading && (!data || !rows))
		return <p className="text-muted-foreground">No sheet analytics available</p>;

	return (
		<div className="space-y-5 min-w-0 pt-4">
			<PageHeader
				title="Sheet Analytics"
				description={
					data
						? data.assignment.title
						: "Numerical analysis overview of assignment metrics"
				}
				action={
					<div className="flex flex-wrap items-center gap-2">
						<Select
							value={effectiveAssignmentId}
							onValueChange={setSelectedAssignmentId}
						>
							<SelectTrigger className="w-64">
								<SelectValue placeholder="Select assignment…" />
							</SelectTrigger>
							<SelectContent>
								{assignments?.map((a) => (
									<SelectItem key={a.id} value={a.id}>
										{a.title}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
						<Button
							variant="outline"
							size="sm"
							className="h-9 gap-1.5"
							onClick={handleExport}
							disabled={!rows}
						>
							<Download className="size-4" />
							Export CSV
						</Button>
					</div>
				}
			/>

			{effectiveAssignmentId && isLoading && (
				<div className="flex items-center justify-center py-12">
					<Loader2 className="size-6 animate-spin text-muted-foreground" />
				</div>
			)}

			{data && rows && (
				<Card className="overflow-hidden border-border/70 py-0">
					<CardHeader className="border-b bg-muted/30 py-4">
						<CardTitle className="text-base font-medium">
							{data.assignment.title} — Research data sheet
						</CardTitle>
					</CardHeader>
					<CardContent className="p-0">
						<div className="overflow-auto w-0 min-w-full">
							<table className="border-collapse text-sm">
								<thead>
									<tr className="bg-primary text-primary-foreground">
										{SHEET_COLUMNS.map((column) => (
											<th
												key={column.key}
												className={
													"whitespace-nowrap border-r border-primary-foreground/20 px-3 py-2 " +
													(column.numeric ? "text-right" : "text-left") +
													" font-medium"
												}
											>
												{column.label}
											</th>
										))}
									</tr>
								</thead>
								<tbody>
									{rows.map((row, index) => (
										<tr
											key={`${row.email}-${String(row.attempt)}-${index}`}
											className={
												index % 2 === 0 ? "bg-background" : "bg-muted/35"
											}
										>
											{SHEET_COLUMNS.map((column) => (
												<td
													key={column.key}
													className={
														"whitespace-nowrap border-b border-r px-3 py-2 tabular-nums " +
														(column.numeric
															? "text-right"
															: "text-left") +
														" text-foreground/90"
													}
												>
													{formatSheetCell(
														row[column.key],
														column.numeric,
													)}
												</td>
											))}
										</tr>
									))}
								</tbody>
							</table>
						</div>
					</CardContent>
				</Card>
			)}
		</div>
	);
}

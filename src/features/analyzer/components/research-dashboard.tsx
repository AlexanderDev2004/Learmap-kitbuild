import { Download, Loader2 } from "lucide-react";
import { useMemo } from "react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
	type ChartConfig,
	ChartContainer,
	ChartLegend,
	ChartLegendContent,
	ChartTooltip,
	ChartTooltipContent,
} from "@/components/ui/chart";
import { useRpcMutation } from "@/hooks/use-rpc-query";
import { toast } from "@/lib/error-toast";
import { AnalyticsRpc } from "@/server/rpc/analytics";

import type { AssignmentAnalytics } from "../lib/analytics-service.shared";
import {
	type ResearchDashboardData,
	type ResearchGroupKey,
	summarizeResearchDashboard,
} from "../lib/research-dashboard";

const groupColors: Record<ResearchGroupKey, string> = {
	control: "var(--chart-1)",
	experiment: "var(--chart-2)",
	unassigned: "var(--chart-3)",
};

const groupChartConfig = {
	control: { label: "Control", color: groupColors.control },
	experiment: { label: "Experiment", color: groupColors.experiment },
	unassigned: { label: "Unassigned", color: groupColors.unassigned },
} satisfies ChartConfig;

const prePostChartConfig = {
	preTest: { label: "Pre-test", color: "var(--chart-1)" },
	postTest: { label: "Post-test", color: "var(--chart-2)" },
} satisfies ChartConfig;

const durationChartConfig = {
	preTest: { label: "Pre-test", color: "var(--chart-1)" },
	mapBuild: { label: "Map build", color: "var(--chart-2)" },
	postTest: { label: "Post-test", color: "var(--chart-3)" },
	delayed: { label: "Delayed test", color: "var(--chart-4)" },
	segmentTime: { label: "Segment time", color: "var(--chart-5)" },
} satisfies ChartConfig;

const segmentationChartConfig = {
	avgMapScore: { label: "Avg map score", color: "var(--chart-1)" },
} satisfies ChartConfig;

function formatAverage(value: number | null, digits = 1, suffix = ""): string {
	return value === null ? "N/A" : `${value.toFixed(digits)}${suffix}`;
}

function formatDuration(value: number | null): string {
	if (value === null) return "N/A";
	if (value < 60) return `${Math.round(value)}s`;
	return `${(value / 60).toFixed(1)} min`;
}

function formatNormalized(value: number | null): string {
	return value === null ? "N/A" : value.toFixed(3);
}

function hasDistributionData(data: ResearchDashboardData["gainDistribution"]): boolean {
	return data.some((row) => row.control + row.experiment + row.unassigned > 0);
}

function DistributionChart({
	data,
	groups,
	emptyLabel,
}: {
	data: ResearchDashboardData["gainDistribution"];
	groups: ResearchDashboardData["groups"];
	emptyLabel: string;
}) {
	if (!hasDistributionData(data)) {
		return <EmptyChart label={emptyLabel} />;
	}
	return (
		<ChartContainer config={groupChartConfig} className="h-[220px] md:h-[260px] w-full">
			<BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
				<CartesianGrid vertical={false} strokeDasharray="3 3" />
				<XAxis dataKey="label" tickLine={false} tickMargin={8} />
				<YAxis allowDecimals={false} tickLine={false} tickMargin={8} width={30} />
				<ChartTooltip content={<ChartTooltipContent />} />
				<ChartLegend content={<ChartLegendContent />} />
				{groups.map((group) => (
					<Bar
						key={group.key}
						dataKey={group.key}
						name={group.label}
						fill={groupColors[group.key]}
						radius={[3, 3, 0, 0]}
					/>
				))}
			</BarChart>
		</ChartContainer>
	);
}

function EmptyChart({ label }: { label: string }) {
	return (
		<div className="flex h-[220px] items-center justify-center text-sm text-muted-foreground md:h-[260px]">
			{label}
		</div>
	);
}

export function ResearchDashboard({ analytics }: { analytics: AssignmentAnalytics }) {
	const dashboard = useMemo(() => summarizeResearchDashboard(analytics), [analytics]);

	const exportMutation = useRpcMutation(
		{
			...AnalyticsRpc.exportAnalyticsData(),
			onSuccess: (result) => {
				if (!result.success) return;
				const blob = new Blob([result.data.data], { type: result.data.contentType });
				const url = URL.createObjectURL(blob);
				const anchor = document.createElement("a");
				anchor.href = url;
				anchor.download = result.data.filename;
				document.body.appendChild(anchor);
				anchor.click();
				document.body.removeChild(anchor);
				URL.revokeObjectURL(url);
				toast.success(`Exported ${result.data.filename}`);
			},
		},
		{ operation: "export anonymous research dataset", showSuccess: false },
	);

	const handleExportAnonymous = () => {
		exportMutation.mutate({ analytics, format: "anonymous" });
	};

	return (
		<section className="space-y-4 rounded-lg border bg-muted/20 p-4">
			<div className="flex flex-wrap items-start justify-between gap-3">
				<div>
					<h2 className="font-heading text-lg font-medium tracking-tight">
						Research Dashboard
					</h2>
					<p className="text-sm text-muted-foreground">
						Control vs Experiment · one row per participant · treatment and completeness
						from the research snapshot
					</p>
				</div>
				<Button
					variant="outline"
					size="sm"
					className="h-8 gap-1.5"
					onClick={handleExportAnonymous}
					disabled={exportMutation.isPending || dashboard.totalParticipants === 0}
					title="One anonymous row per participant, without names, emails, student IDs, or user IDs"
				>
					{exportMutation.isPending ? (
						<Loader2 className="size-4 animate-spin" />
					) : (
						<Download className="size-4" />
					)}
					Export Anonymous Dataset
				</Button>
			</div>

			<div className="grid grid-cols-2 gap-3 md:grid-cols-4">
				<MiniStat title="Participants" value={dashboard.totalParticipants} />
				<MiniStat title="Complete" value={dashboard.complete} tone="success" />
				<MiniStat title="Incomplete" value={dashboard.incomplete} tone="warning" />
				<MiniStat title="Not started" value={dashboard.notStarted} />
			</div>

			<div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
				<Card>
					<CardHeader className="pb-3">
						<CardTitle className="text-base tracking-tight">
							Pre-test vs Post-test
						</CardTitle>
						<CardDescription>
							Average score by study group. Averages skip participants without a
							recorded score.
						</CardDescription>
					</CardHeader>
					<CardContent>
						{dashboard.hasPrePostData ? (
							<ChartContainer
								config={prePostChartConfig}
								className="h-[220px] md:h-[260px] w-full"
							>
								<BarChart data={dashboard.prePostData}>
									<CartesianGrid vertical={false} strokeDasharray="3 3" />
									<XAxis dataKey="label" tickLine={false} tickMargin={8} />
									<YAxis
										domain={[0, 100]}
										tickLine={false}
										tickMargin={8}
										width={34}
									/>
									<ChartTooltip content={<ChartTooltipContent />} />
									<ChartLegend content={<ChartLegendContent />} />
									<Bar
										dataKey="preTest"
										name="Pre-test"
										fill="var(--chart-1)"
										radius={[3, 3, 0, 0]}
									/>
									<Bar
										dataKey="postTest"
										name="Post-test"
										fill="var(--chart-2)"
										radius={[3, 3, 0, 0]}
									/>
								</BarChart>
							</ChartContainer>
						) : (
							<EmptyChart label="No pre-test or post-test scores recorded yet" />
						)}
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="pb-3">
						<CardTitle className="text-base tracking-tight">
							Gain Distribution
						</CardTitle>
						<CardDescription>
							Participants per raw gain range (post-test minus pre-test, percentage
							points).
						</CardDescription>
					</CardHeader>
					<CardContent>
						<DistributionChart
							data={dashboard.gainDistribution}
							groups={dashboard.groups}
							emptyLabel="No paired pre-test and post-test scores yet"
						/>
					</CardContent>
				</Card>
			</div>

			<div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
				<Card>
					<CardHeader className="pb-3">
						<CardTitle className="text-base tracking-tight">
							Normalized Gain Distribution
						</CardTitle>
						<CardDescription>
							Hake categories per group: Low &lt; 0.30, Medium 0.30–0.70, High &gt;
							0.70. N/A means a score is missing or the pre-test was already 100.
						</CardDescription>
					</CardHeader>
					<CardContent>
						<DistributionChart
							data={dashboard.normalizedGainDistribution}
							groups={dashboard.groups}
							emptyLabel="No normalized gain data yet"
						/>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="pb-3">
						<CardTitle className="text-base tracking-tight">
							Reconstruction Score by Segmentation
						</CardTitle>
						<CardDescription>
							Average final concept-map score for participants with a submitted or
							graded map.
						</CardDescription>
					</CardHeader>
					<CardContent>
						{dashboard.hasMapData ? (
							<>
								<ChartContainer
									config={segmentationChartConfig}
									className="h-[220px] md:h-[260px] w-full"
								>
									<BarChart
										data={dashboard.segmentationStats}
										layout="vertical"
										margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
									>
										<CartesianGrid horizontal={false} strokeDasharray="3 3" />
										<XAxis
											type="number"
											domain={[0, 100]}
											tickLine={false}
											tickMargin={8}
										/>
										<YAxis
											type="category"
											dataKey="label"
											tickLine={false}
											tickMargin={8}
											width={150}
										/>
										<ChartTooltip content={<ChartTooltipContent />} />
										<Bar
											dataKey="avgMapScore"
											name="Avg map score"
											fill="var(--chart-1)"
											radius={[0, 3, 3, 0]}
										/>
									</BarChart>
								</ChartContainer>
								<div className="mt-3 space-y-1">
									{dashboard.segmentationStats.map((row) => (
										<div
											key={row.key}
											className="flex flex-wrap items-center justify-between gap-2 rounded-md border bg-background/60 px-3 py-2 text-xs"
										>
											<span className="font-medium">{row.label}</span>
											<span className="text-muted-foreground tabular-nums">
												{row.participants}{" "}
												{row.participants === 1
													? "participant"
													: "participants"}{" "}
												· {formatAverage(row.avgMapScore, 1, "%")} · build{" "}
												{formatDuration(row.avgMapBuildDurationSeconds)} ·
												segment {formatDuration(row.avgSegmentTimeSeconds)}
											</span>
										</div>
									))}
								</div>
							</>
						) : (
							<EmptyChart label="No submitted concept maps yet" />
						)}
					</CardContent>
				</Card>
			</div>

			<Card>
				<CardHeader className="pb-3">
					<CardTitle className="text-base tracking-tight">
						Average Duration by Group
					</CardTitle>
					<CardDescription>
						Average recorded seconds per participant for tests, map build, and segment
						time.
					</CardDescription>
				</CardHeader>
				<CardContent>
					{dashboard.hasDurationData ? (
						<ChartContainer
							config={durationChartConfig}
							className="h-[240px] md:h-[280px] w-full"
						>
							<BarChart data={dashboard.durationData}>
								<CartesianGrid vertical={false} strokeDasharray="3 3" />
								<XAxis dataKey="label" tickLine={false} tickMargin={8} />
								<YAxis tickLine={false} tickMargin={8} width={40} />
								<ChartTooltip content={<ChartTooltipContent />} />
								<ChartLegend content={<ChartLegendContent />} />
								<Bar
									dataKey="preTest"
									name="Pre-test"
									fill="var(--chart-1)"
									radius={[3, 3, 0, 0]}
								/>
								<Bar
									dataKey="mapBuild"
									name="Map build"
									fill="var(--chart-2)"
									radius={[3, 3, 0, 0]}
								/>
								<Bar
									dataKey="postTest"
									name="Post-test"
									fill="var(--chart-3)"
									radius={[3, 3, 0, 0]}
								/>
								<Bar
									dataKey="delayed"
									name="Delayed test"
									fill="var(--chart-4)"
									radius={[3, 3, 0, 0]}
								/>
								<Bar
									dataKey="segmentTime"
									name="Segment time"
									fill="var(--chart-5)"
									radius={[3, 3, 0, 0]}
								/>
							</BarChart>
						</ChartContainer>
					) : (
						<EmptyChart label="No duration data recorded yet" />
					)}
				</CardContent>
			</Card>

			<Card>
				<CardHeader className="pb-3">
					<CardTitle className="text-base tracking-tight">Group Comparison</CardTitle>
					<CardDescription>
						One row per participant; averages skip missing values. Complete means all
						required tests and the map are present.
					</CardDescription>
				</CardHeader>
				<CardContent className="overflow-x-auto">
					<table className="w-full min-w-[760px] border-collapse text-sm">
						<thead>
							<tr className="border-b text-left text-xs uppercase tracking-wide text-muted-foreground">
								<th className="px-2 py-2">Group</th>
								<th className="px-2 py-2 text-right">N</th>
								<th className="px-2 py-2 text-right">Pre-test</th>
								<th className="px-2 py-2 text-right">Post-test</th>
								<th className="px-2 py-2 text-right">Gain</th>
								<th className="px-2 py-2 text-right">N-Gain</th>
								<th className="px-2 py-2 text-right">Map score</th>
								<th className="px-2 py-2 text-right">Complete</th>
								<th className="px-2 py-2 text-right">Incomplete</th>
								<th className="px-2 py-2 text-right">Not started</th>
							</tr>
						</thead>
						<tbody>
							{dashboard.groups.map((group) => (
								<tr key={group.key} className="border-b last:border-b-0">
									<td className="px-2 py-2 font-medium">{group.label}</td>
									<td className="px-2 py-2 text-right tabular-nums">
										{group.participants}
									</td>
									<td className="px-2 py-2 text-right tabular-nums">
										{formatAverage(group.avgPreTest, 1, "%")}
									</td>
									<td className="px-2 py-2 text-right tabular-nums">
										{formatAverage(group.avgPostTest, 1, "%")}
									</td>
									<td className="px-2 py-2 text-right tabular-nums">
										{formatAverage(group.avgGain, 1)}
									</td>
									<td className="px-2 py-2 text-right tabular-nums">
										{formatNormalized(group.avgNormalizedGain)}
									</td>
									<td className="px-2 py-2 text-right tabular-nums">
										{formatAverage(group.avgMapScore, 1, "%")}
									</td>
									<td className="px-2 py-2 text-right tabular-nums text-success">
										{group.complete}
									</td>
									<td className="px-2 py-2 text-right tabular-nums text-warning">
										{group.incomplete}
									</td>
									<td className="px-2 py-2 text-right tabular-nums text-muted-foreground">
										{group.notStarted}
									</td>
								</tr>
							))}
						</tbody>
					</table>
					{dashboard.possibleDropout > 0 && (
						<p className="mt-2 text-xs text-warning">
							{dashboard.possibleDropout} participant(s) are past the deadline with
							missing required work; completeness labels include “possible_dropout”.
						</p>
					)}
				</CardContent>
			</Card>
		</section>
	);
}

function MiniStat({
	title,
	value,
	tone,
}: {
	title: string;
	value: number;
	tone?: "success" | "warning";
}) {
	return (
		<Card className="transition-all duration-200">
			<CardHeader className="pb-1">
				<CardTitle className="text-xs font-medium text-muted-foreground">{title}</CardTitle>
			</CardHeader>
			<CardContent>
				<p
					className={
						tone === "success"
							? "text-2xl font-medium tracking-tight text-success"
							: tone === "warning"
								? "text-2xl font-medium tracking-tight text-warning"
								: "text-2xl font-medium tracking-tight"
					}
				>
					{value}
				</p>
			</CardContent>
		</Card>
	);
}

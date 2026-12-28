import { useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
	ArrowRightIcon,
	CheckCircle2Icon,
	FlaskConicalIcon,
	LayersIcon,
	MapIcon,
	UsersIcon,
} from "lucide-react";
import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useRpcMutation } from "@/hooks/use-rpc-query";
import { cn } from "@/lib/utils";
import { LearnerMapRpc } from "@/server/rpc/learner-map";

export interface ChooserOption {
	id: string;
	name: string;
	segmentCount: number;
}

/**
 * The student's one-time treatment choice, shown after the pre-test. Full keeps
 * the whole map with no segment bar; a configuration shows only its segments.
 */
export function SegmentConfigChooser({
	assignmentId,
	options,
	allowFullMap,
	attemptCounts = {},
	attemptScores = {},
}: {
	assignmentId: string;
	options: readonly ChooserOption[];
	allowFullMap: boolean;
	/** Submitted attempts per treatment: configuration id or "full" → count. */
	attemptCounts?: Readonly<Record<string, number>>;
	/** Latest diagnosis score (0-1 ratio) per treatment. */
	attemptScores?: Readonly<Record<string, number>>;
}) {
	const queryClient = useQueryClient();
	const [selected, setSelected] = useState<string | null>(null);
	const chooseMutation = useRpcMutation(LearnerMapRpc.chooseSegmentConfig(), {
		operation: "choose segmentation",
	});

	const start = () => {
		if (!selected) return;
		chooseMutation.mutate(
			{ assignmentId, configId: selected === "full" ? undefined : selected },
			{
				onSuccess: () => {
					void queryClient.invalidateQueries({
						queryKey: LearnerMapRpc.getAssignmentForStudent({ assignmentId }).queryKey,
					});
				},
			},
		);
	};

	const completedBadge = (count: number) =>
		count > 0 ? (
			<Badge
				variant="outline"
				className="gap-1 border-success/30 bg-success/5 text-xs text-success"
				title={`Sudah dikerjakan ${count} kali`}
			>
				<CheckCircle2Icon className="size-3" />
				Sudah dikerjakan · {count}×
			</Badge>
		) : null;

	const scoreBadge = (key: string, count: number) => {
		const score = attemptScores[key];
		if (count <= 0 || typeof score !== "number" || !Number.isFinite(score)) return null;
		const percent = Math.round(score * 100);
		return (
			<Badge
				variant="outline"
				className="border-primary/30 bg-primary/5 text-xs text-primary"
				title={`Nilai attempt terakhir: ${percent}%`}
			>
				Nilai {percent}%
			</Badge>
		);
	};

	const optionClass = (value: string) =>
		cn(
			"flex w-full cursor-pointer items-start gap-3 rounded-lg border p-3 text-left transition-colors hover:border-primary/50",
			selected === value ? "border-primary bg-primary/5" : "bg-card",
		);

	return (
		<div className="flex h-full items-center justify-center bg-muted/30 p-6">
			<Card className="w-full max-w-lg">
				<CardHeader>
					<div className="mb-2 flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
						<LayersIcon className="size-5" />
					</div>
					<CardTitle>Pilih cara mengerjakan</CardTitle>
					<CardDescription>
						Kamu sudah menyelesaikan pre-test. Pilih apakah mengerjakan seluruh peta
						atau satu desain segmentasi yang disiapkan guru. Pilihan ini dicatat untuk
						attempt ini.
					</CardDescription>
				</CardHeader>
				<CardContent className="space-y-4">
					<div className="space-y-2" role="radiogroup" aria-label="Cara mengerjakan">
						{allowFullMap && (
							<label className={optionClass("full")}>
								<input
									type="radio"
									name="learner-treatment"
									className="sr-only"
									checked={selected === "full"}
									onChange={() => setSelected("full")}
								/>
								<MapIcon className="mt-0.5 size-5 shrink-0 text-muted-foreground" />
								<span className="min-w-0 flex-1">
									<span className="flex flex-wrap items-center gap-2">
										<span className="font-medium">Full Kit-Build</span>
										<Badge variant="outline" className="text-xs">
											Tanpa segmentasi
										</Badge>
										{completedBadge(attemptCounts.full ?? 0)}
										{scoreBadge("full", attemptCounts.full ?? 0)}
									</span>
									<span className="mt-1 block text-sm text-muted-foreground">
										Seluruh peta konsep sekaligus, tanpa bar segmen.
									</span>
								</span>
							</label>
						)}
						{options.map((option) => (
							<label key={option.id} className={optionClass(option.id)}>
								<input
									type="radio"
									name="learner-treatment"
									className="sr-only"
									checked={selected === option.id}
									onChange={() => setSelected(option.id)}
								/>
								<LayersIcon className="mt-0.5 size-5 shrink-0 text-muted-foreground" />
								<span className="min-w-0 flex-1">
									<span className="flex flex-wrap items-center gap-2">
										<span className="font-medium">{option.name}</span>
										<Badge variant="secondary" className="text-xs">
											{option.segmentCount} segmen
										</Badge>
										{completedBadge(attemptCounts[option.id] ?? 0)}
										{scoreBadge(option.id, attemptCounts[option.id] ?? 0)}
									</span>
									<span className="mt-1 block text-sm text-muted-foreground">
										Mengerjakan peta selangkah demi selangkah mengikuti segmen
										desain ini.
									</span>
								</span>
							</label>
						))}
					</div>
					<Button
						className="w-full"
						onClick={start}
						disabled={!selected || chooseMutation.isPending}
					>
						{chooseMutation.isPending ? "Menyimpan pilihan…" : "Mulai Mengerjakan"}
						{!chooseMutation.isPending && <ArrowRightIcon className="size-4" />}
					</Button>
				</CardContent>
			</Card>
		</div>
	);
}

/** Direct link to the learner map still waits for the pre-test. */
export function PreTestRequiredNotice({
	assignmentId,
	preTestFormId,
}: {
	assignmentId: string;
	preTestFormId: string | null;
}) {
	return (
		<div className="flex h-full items-center justify-center bg-muted/30 p-6">
			<Card className="w-full max-w-md">
				<CardHeader>
					<div className="mb-2 flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
						<FlaskConicalIcon className="size-5" />
					</div>
					<CardTitle>Selesaikan Pre-Test dulu</CardTitle>
					<CardDescription>
						Kit-Build terbuka setelah pre-test selesai, supaya hasil belajarmu punya
						pembanding sebelum mengerjakan peta.
					</CardDescription>
				</CardHeader>
				<CardContent className="flex flex-col gap-2">
					{preTestFormId && (
						<Button asChild className="w-full">
							<Link
								to="/dashboard/forms/take"
								search={{
									formId: preTestFormId,
									redirectBack: `/dashboard/learner-map/${assignmentId}`,
								}}
							>
								Ambil Pre-Test
							</Link>
						</Button>
					)}
					<Button variant="outline" asChild className="w-full">
						<Link to="/dashboard/assignments/$assignmentId" params={{ assignmentId }}>
							Kembali ke Assignment
						</Link>
					</Button>
				</CardContent>
			</Card>
		</div>
	);
}

/** Canvas cannot open until an admin puts the student in a study group. */
export function StudyGroupRequiredNotice({ assignmentId }: { assignmentId: string }) {
	return (
		<div className="flex h-full items-center justify-center bg-muted/30 p-6">
			<Card className="w-full max-w-md">
				<CardHeader>
					<div className="mb-2 flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
						<UsersIcon className="size-5" />
					</div>
					<CardTitle>Kelompok belajarmu belum diatur</CardTitle>
					<CardDescription>
						Akunmu belum masuk kelompok belajar Experiment atau Control, atau
						konfigurasi tugas ini belum tersedia untuk kelompokmu. Minta guru atau admin
						memeriksanya, lalu muat ulang halaman ini untuk mulai mengerjakan Kit-Build.
					</CardDescription>
				</CardHeader>
				<CardContent>
					<Button variant="outline" asChild className="w-full">
						<Link to="/dashboard/assignments/$assignmentId" params={{ assignmentId }}>
							Kembali ke Assignment
						</Link>
					</Button>
				</CardContent>
			</Card>
		</div>
	);
}

import { useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { formatDistanceToNow } from "date-fns";
import {
	ArrowUpRightIcon,
	BookOpenIcon,
	CalendarIcon,
	CheckCircle2Icon,
	CircleIcon,
	ClipboardListIcon,
	FileTextIcon,
	GraduationCapIcon,
	UsersIcon,
} from "lucide-react";
import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EditFormsDialog } from "@/features/assignment/components/edit-forms-dialog";
import { EditSegmentationDialog } from "@/features/assignment/components/edit-segmentation-dialog";
import { EditTargetsDialog } from "@/features/assignment/components/edit-targets-dialog";
import { cn } from "@/lib/utils";

interface FormInfo {
	id: string;
	title: string;
	description: string | null;
	type: string;
	status: string;
}

interface CohortInfo {
	id: string;
	name: string;
	memberCount: number;
}

interface LearnerMapInfo {
	userId: string;
	status: string;
	submittedAt: number | null;
}

export interface AssignmentDetailPageProps {
	assignment: {
		id: string;
		title: string;
		description: string | null;
		goalMapId: string;
		goalMapTitle: string | null;
		allowedConfigs: Array<{ id: string; name: string; segmentCount: number }>;
		configPolicy: "pinned" | "student-choice";
		allowFullMap: boolean;
		studyLocked: boolean;
		groupConfigIds: { experiment?: string | null; control?: string | null } | null;
		groupConfigs: {
			experiment: { id: string; name: string; segmentCount: number } | null;
			control: { id: string; name: string; segmentCount: number } | null;
		};
		startDate: Date | null;
		dueAt: Date | null;
		preTestFormId: string | null;
		postTestFormId: string | null;
		delayedPostTestFormId: string | null;
		questionnaireFormId: string | null;
		tamFormId: string | null;
		preTestForm: FormInfo | null;
		postTestForm: FormInfo | null;
		delayedPostTestForm: FormInfo | null;
		questionnaireForm: FormInfo | null;
		tamForm: FormInfo | null;
		delayedPostTestDelayDays: number | null;
		createdAt: Date;
		updatedAt: Date;
		totalStudents: number;
		submittedStudents: number;
		assignedCohorts: CohortInfo[];
		assignedUsers: Array<{
			id: string;
			name: string;
			email: string;
			cohortName: string | null;
		}>;
		learnerMaps: LearnerMapInfo[];
		preTestSubmitted: number | null;
		postTestSubmitted: number | null;
		delayedPostTestSubmitted: number | null;
		questionnaireSubmitted: number | null;
		tamSubmitted: number | null;
	};
}

export function AssignmentDetailPage({ assignment }: AssignmentDetailPageProps) {
	const queryClient = useQueryClient();
	const [targetsOpen, setTargetsOpen] = useState(false);
	const [formsOpen, setFormsOpen] = useState(false);
	const [segmentationOpen, setSegmentationOpen] = useState(false);
	const hasGroupMapping = Boolean(
		assignment.groupConfigIds?.experiment && assignment.groupConfigIds?.control,
	);

	const formattedStartDate = assignment.startDate
		? new Date(assignment.startDate).toLocaleDateString()
		: "Not set";

	const formattedDueDate = assignment.dueAt
		? new Date(assignment.dueAt).toLocaleDateString()
		: "No due date";

	const timeAgo = assignment.createdAt
		? formatDistanceToNow(new Date(assignment.createdAt), { addSuffix: true })
		: "";

	const submissionRate =
		assignment.totalStudents > 0
			? Math.round((assignment.submittedStudents / assignment.totalStudents) * 100)
			: 0;

	return (
		<div className="space-y-6 pt-4">
			<div className="flex items-start justify-between gap-4">
				<div className="space-y-1 min-w-0">
					<div className="flex items-center gap-2">
						<div className="p-2 rounded-xl bg-primary shrink-0">
							<ClipboardListIcon className="size-4 text-primary-foreground" />
						</div>
						<h1 className="text-2xl font-medium truncate font-heading">
							{assignment.title}
						</h1>
						<Badge variant="secondary">
							{hasGroupMapping
								? "Konfigurasi per kelompok"
								: assignment.configPolicy === "pinned"
									? "Konfigurasi dipilih guru"
									: "Siswa memilih konfigurasi"}
						</Badge>
						<Badge variant="outline">
							{hasGroupMapping
								? "Kedua grup mengerjakan peta konsep"
								: assignment.allowFullMap
									? "Full map tersedia"
									: "Tanpa Full map"}
						</Badge>
					</div>
					{assignment.description && (
						<p className="text-muted-foreground max-w-2xl">{assignment.description}</p>
					)}
					<p className="text-sm text-muted-foreground">Created {timeAgo}</p>
				</div>
				<div className="flex items-center gap-2 shrink-0">
					<Button variant="outline" size="sm" onClick={() => setTargetsOpen(true)}>
						<UsersIcon className="size-4 mr-1.5" />
						Edit Targeting
					</Button>
					<Link
						to="/dashboard/goal-map/$goalMapId"
						params={{ goalMapId: assignment.goalMapId }}
					>
						<Button variant="outline" size="sm">
							<BookOpenIcon className="size-4 mr-1.5" />
							Goal Map
						</Button>
					</Link>
					<Link
						to="/dashboard/analytics/$assignmentId"
						params={{ assignmentId: assignment.id }}
					>
						<Button variant="outline" size="sm">
							<ArrowUpRightIcon className="size-4 mr-1.5" />
							Analytics
						</Button>
					</Link>
				</div>
			</div>

			<div className="grid gap-4 md:grid-cols-4">
				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Goal Map</CardTitle>
						<BookOpenIcon className="size-4 text-muted-foreground" />
					</CardHeader>
					<CardContent>
						<div
							className="text-2xl font-medium truncate"
							title={assignment.goalMapTitle ?? ""}
						>
							{assignment.goalMapTitle || "Unknown"}
						</div>
						<p className="text-xs text-muted-foreground">Learning material</p>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Start Date</CardTitle>
						<CalendarIcon className="size-4 text-muted-foreground" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-medium">{formattedStartDate}</div>
						<p className="text-xs text-muted-foreground">
							{assignment.startDate
								? "Assignment starts"
								: "Immediately when published"}
						</p>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between pb-2">
						<CardTitle className="text-sm font-medium">Due Date</CardTitle>
						<CalendarIcon className="size-4 text-muted-foreground" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-medium">{formattedDueDate}</div>
						<p className="text-xs text-muted-foreground">
							{assignment.dueAt ? "Assignment deadline" : "No deadline set"}
						</p>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between pb-2">
						<CardTitle className="text-sm font-medium">Students</CardTitle>
						<GraduationCapIcon className="size-4 text-muted-foreground" />
					</CardHeader>
					<CardContent className="space-y-2">
						<div className="text-2xl font-medium">
							{assignment.submittedStudents}
							<span className="text-sm text-muted-foreground font-normal">
								/{assignment.totalStudents} submitted
							</span>
						</div>
						<Progress value={submissionRate} className="h-1.5" />
						<p className="text-xs text-muted-foreground">
							{submissionRate}% submission rate
						</p>
					</CardContent>
				</Card>
			</div>

			{assignment.assignedCohorts.length > 0 && (
				<Card>
					<CardHeader className="flex flex-row items-center justify-between py-3">
						<CardTitle className="text-sm font-medium">Assigned Cohorts</CardTitle>
						<UsersIcon className="size-4 text-muted-foreground" />
					</CardHeader>
					<CardContent className="pb-3">
						<div className="flex flex-wrap gap-2">
							{assignment.assignedCohorts.map((cohort) => (
								<Badge
									key={cohort.id}
									variant="secondary"
									className="text-xs gap-1"
								>
									<UsersIcon className="size-3" />
									{cohort.name} ({cohort.memberCount})
								</Badge>
							))}
							{assignment.assignedUsers.length > 0 && (
								<Badge variant="outline" className="text-xs gap-1">
									<UsersIcon className="size-3" />
									{assignment.assignedUsers.length} direct student
									{assignment.assignedUsers.length > 1 ? "s" : ""}
								</Badge>
							)}
						</div>
					</CardContent>
				</Card>
			)}

			<Tabs defaultValue="overview" className="space-y-4">
				<div className="overflow-x-auto -mx-4 md:mx-0">
					<TabsList className="w-max md:w-auto">
						<TabsTrigger value="overview">Overview</TabsTrigger>
						<TabsTrigger value="forms">Forms</TabsTrigger>
						<TabsTrigger value="students">Students</TabsTrigger>
						<TabsTrigger value="settings">Settings</TabsTrigger>
					</TabsList>
				</div>

				<TabsContent value="overview" className="space-y-4">
					<Card>
						<CardHeader>
							<CardTitle>Learning Material</CardTitle>
							<CardDescription>Goal map used for this assignment</CardDescription>
						</CardHeader>
						<CardContent>
							<div className="flex items-start gap-4 p-4 rounded-lg border bg-card">
								<div className="p-2 rounded-md bg-primary/10">
									<BookOpenIcon className="size-5 text-primary" />
								</div>
								<div className="flex-1 min-w-0">
									<p className="font-medium truncate">
										{assignment.goalMapTitle || "Unknown Goal Map"}
									</p>
									<p className="text-sm text-muted-foreground mt-1">
										ID: {assignment.goalMapId}
									</p>
								</div>
							</div>
						</CardContent>
					</Card>

					<Card>
						<CardHeader className="flex flex-row items-start justify-between gap-3">
							<div>
								<CardTitle>Segmentation</CardTitle>
								<CardDescription>
									{assignment.studyLocked
										? "Pemetaan grup dan formulir terkunci sejak pre-test pertama dikirim."
										: hasGroupMapping
											? "Setiap kelompok belajar mengerjakan peta konsep dengan konfigurasi yang dipetakan."
											: assignment.configPolicy === "pinned"
												? "Learners pick a configuration after the pre-test; the teacher's pinned design is listed first."
												: "Learners pick one of the offered configurations after the pre-test."}
								</CardDescription>
							</div>
							<Button
								variant="outline"
								size="sm"
								disabled={assignment.studyLocked}
								onClick={() => setSegmentationOpen(true)}
							>
								Edit Segmentation
							</Button>
						</CardHeader>
						<CardContent className="space-y-2">
							{hasGroupMapping ? (
								<>
									<div className="flex items-center justify-between gap-3 rounded-lg border p-3">
										<div className="min-w-0">
											<p className="text-sm font-medium">Grup Experiment</p>
											<p className="truncate font-medium">
												{assignment.groupConfigs.experiment?.name ??
													"Konfigurasi tidak ditemukan"}
											</p>
											{assignment.groupConfigs.experiment && (
												<p className="text-sm text-muted-foreground">
													{
														assignment.groupConfigs.experiment
															.segmentCount
													}{" "}
													segment
													{assignment.groupConfigs.experiment
														.segmentCount === 1
														? ""
														: "s"}
												</p>
											)}
										</div>
										<Badge variant="outline">Pinned</Badge>
									</div>
									<div className="flex items-center justify-between gap-3 rounded-lg border p-3">
										<div className="min-w-0">
											<p className="text-sm font-medium">Grup Control</p>
											<p className="truncate font-medium">
												{assignment.groupConfigs.control?.name ??
													"Konfigurasi tidak ditemukan"}
											</p>
											{assignment.groupConfigs.control && (
												<p className="text-sm text-muted-foreground">
													{assignment.groupConfigs.control.segmentCount}{" "}
													segment
													{assignment.groupConfigs.control
														.segmentCount === 1
														? ""
														: "s"}
												</p>
											)}
										</div>
										<Badge variant="outline">Pinned</Badge>
									</div>
								</>
							) : (
								<>
									{assignment.allowedConfigs.length === 0 ? (
										<p className="text-sm text-muted-foreground">
											No configuration offered — Full Kit-Build only.
										</p>
									) : (
										assignment.allowedConfigs.map((config) => (
											<div
												key={config.id}
												className="flex items-center justify-between gap-3 rounded-lg border p-3"
											>
												<div className="min-w-0">
													<p className="truncate font-medium">
														{config.name}
													</p>
													<p className="text-sm text-muted-foreground">
														{config.segmentCount} segment
														{config.segmentCount === 1 ? "" : "s"}
													</p>
												</div>
												<Badge variant="outline">
													{assignment.configPolicy === "pinned"
														? "Pinned"
														: "Offered"}
												</Badge>
											</div>
										))
									)}
									<div className="flex items-center justify-between gap-3 rounded-lg border p-3">
										<div className="min-w-0">
											<p className="font-medium">Full Kit-Build</p>
											<p className="text-sm text-muted-foreground">
												Whole map, no segment bar
											</p>
										</div>
										<Badge
											variant={
												assignment.allowFullMap ? "secondary" : "outline"
											}
										>
											{assignment.allowFullMap ? "Available" : "Not offered"}
										</Badge>
									</div>
								</>
							)}
						</CardContent>
					</Card>
				</TabsContent>

				<TabsContent value="forms" className="space-y-4">
					<Card>
						<CardHeader className="flex flex-row items-start justify-between space-y-0">
							<div>
								<CardTitle>Associated Forms</CardTitle>
								<CardDescription>
									{assignment.studyLocked
										? "Formulir terkunci sejak pre-test pertama dikirim."
										: "Forms linked to this assignment"}
								</CardDescription>
							</div>
							<Button
								variant="outline"
								size="sm"
								disabled={assignment.studyLocked}
								onClick={() => setFormsOpen(true)}
							>
								<FileTextIcon className="size-4 mr-1.5" />
								{assignment.preTestForm ||
								assignment.postTestForm ||
								assignment.delayedPostTestForm
									? "Edit Forms"
									: "Add Forms"}
							</Button>
						</CardHeader>
						<CardContent>
							<div className="grid gap-4 md:grid-cols-2">
								{assignment.preTestForm && (
									<FormCard
										form={assignment.preTestForm}
										label="Pre-Test"
										variant="primary"
										submitted={assignment.preTestSubmitted}
										total={assignment.totalStudents}
									/>
								)}
								{assignment.postTestForm && (
									<FormCard
										form={assignment.postTestForm}
										label="Post-Test"
										variant="primary"
										submitted={assignment.postTestSubmitted}
										total={assignment.totalStudents}
									/>
								)}
								{assignment.delayedPostTestForm && (
									<FormCard
										form={assignment.delayedPostTestForm}
										label="Delayed Post-Test"
										variant="secondary"
										submitted={assignment.delayedPostTestSubmitted}
										total={assignment.totalStudents}
									>
										{assignment.delayedPostTestDelayDays && (
											<p className="text-xs text-muted-foreground mt-2">
												Unlocks {assignment.delayedPostTestDelayDays} days
												after submission
											</p>
										)}
									</FormCard>
								)}
								{assignment.questionnaireForm && (
									<FormCard
										form={assignment.questionnaireForm}
										label="Kuesioner"
										variant="secondary"
										submitted={assignment.questionnaireSubmitted}
										total={assignment.totalStudents}
									/>
								)}
								{assignment.tamForm && (
									<FormCard
										form={assignment.tamForm}
										label="TAM Survey"
										variant="secondary"
										submitted={assignment.tamSubmitted}
										total={assignment.totalStudents}
									/>
								)}
								{!assignment.preTestForm &&
									!assignment.postTestForm &&
									!assignment.delayedPostTestForm &&
									!assignment.questionnaireForm &&
									!assignment.tamForm && (
										<p className="text-sm text-muted-foreground md:col-span-2">
											No forms attached to this assignment
										</p>
									)}
							</div>
						</CardContent>
					</Card>
				</TabsContent>

				<TabsContent value="students" className="space-y-4">
					<Card>
						<CardHeader className="flex flex-row items-center justify-between">
							<div>
								<CardTitle>Students</CardTitle>
								<CardDescription>
									{assignment.totalStudents} student
									{assignment.totalStudents !== 1 ? "s" : ""} assigned
								</CardDescription>
							</div>
							<UsersIcon className="size-5 text-muted-foreground" />
						</CardHeader>
						<CardContent>
							<div className="mb-4 space-y-3 rounded-lg border bg-muted/40 p-3">
								<div className="space-y-1.5">
									<p className="text-xs font-medium text-muted-foreground">
										Targeted cohorts
									</p>
									{assignment.assignedCohorts.length > 0 ? (
										<div className="flex flex-wrap gap-1.5">
											{assignment.assignedCohorts.map((c) => (
												<Badge key={c.id} variant="secondary">
													{c.name} · {c.memberCount} members
												</Badge>
											))}
										</div>
									) : (
										<p className="text-sm text-muted-foreground">
											No cohorts targeted
										</p>
									)}
								</div>
								<div className="space-y-1.5">
									<p className="text-xs font-medium text-muted-foreground">
										Individual students
									</p>
									{assignment.assignedUsers.length > 0 ? (
										<div className="flex flex-wrap gap-1.5">
											{assignment.assignedUsers.map((u) => (
												<Badge key={u.id} variant="outline">
													{u.name} · {u.email}
												</Badge>
											))}
										</div>
									) : (
										<p className="text-sm text-muted-foreground">
											No individual students targeted
										</p>
									)}
								</div>
								<Button
									variant="outline"
									size="sm"
									onClick={() => setTargetsOpen(true)}
								>
									<UsersIcon className="size-3.5 mr-1.5" />
									{assignment.assignedCohorts.length > 0 ||
									assignment.assignedUsers.length > 0
										? "Edit Targeting"
										: "Add Targeting"}
								</Button>
							</div>
							{assignment.totalStudents > 0 ? (
								<div>
									{/* Table - desktop */}
									<div className="hidden md:block overflow-x-auto">
										<table className="w-full text-sm">
											<thead>
												<tr className="border-b">
													<th className="text-left py-2 pr-4 font-medium text-muted-foreground">
														Student
													</th>
													<th className="text-left py-2 px-4 font-medium text-muted-foreground">
														Submission
													</th>
													<th className="text-left py-2 pl-4 font-medium text-muted-foreground">
														Forms
													</th>
												</tr>
											</thead>
											<tbody>
												{assignment.assignedUsers.length > 0 ? (
													assignment.assignedUsers.map((u) => {
														const lm = assignment.learnerMaps.find(
															(l) => l.userId === u.id,
														);
														const submitted =
															lm?.status === "submitted" &&
															lm?.submittedAt !== null;
														return (
															<tr
																key={u.id}
																className="border-b last:border-0"
															>
																<td className="py-2.5 pr-4">
																	<div className="flex items-center gap-2">
																		<div className="truncate max-w-[200px]">
																			{u.name}
																		</div>
																		{u.cohortName && (
																			<Badge
																				variant="secondary"
																				className="text-[10px] h-4 px-1.5 shrink-0"
																			>
																				{u.cohortName}
																			</Badge>
																		)}
																	</div>
																</td>
																<td className="py-2.5 px-4">
																	{submitted ? (
																		<Badge className="text-xs gap-1">
																			<CheckCircle2Icon className="size-3" />
																			Submitted
																		</Badge>
																	) : (
																		<Badge
																			variant="secondary"
																			className="text-xs gap-1"
																		>
																			<CircleIcon className="size-3" />
																			Pending
																		</Badge>
																	)}
																</td>
																<td className="py-2.5 pl-4">
																	<div className="flex gap-1.5 flex-wrap">
																		{assignment.preTestForm && (
																			<Badge
																				variant="outline"
																				className="text-xs"
																			>
																				Pre
																			</Badge>
																		)}
																		{assignment.postTestForm && (
																			<Badge
																				variant="outline"
																				className="text-xs"
																			>
																				Post
																			</Badge>
																		)}
																	</div>
																</td>
															</tr>
														);
													})
												) : (
													<tr>
														<td
															colSpan={3}
															className="py-6 text-center text-sm text-muted-foreground"
														>
															Student details are loaded through
															cohort assignments.
														</td>
													</tr>
												)}
											</tbody>
										</table>
									</div>

									{/* Cards - mobile */}
									<div className="md:hidden space-y-2">
										{assignment.assignedUsers.length > 0 ? (
											assignment.assignedUsers.map((u) => {
												const lm = assignment.learnerMaps.find(
													(l) => l.userId === u.id,
												);
												const submitted =
													lm?.status === "submitted" &&
													lm?.submittedAt !== null;
												return (
													<div
														key={u.id}
														className="flex items-center justify-between p-3 rounded-lg border"
													>
														<div className="min-w-0 flex-1">
															<p className="text-sm font-medium truncate">
																{u.name}
															</p>
															{u.cohortName && (
																<p className="text-[10px] text-muted-foreground truncate">
																	{u.cohortName}
																</p>
															)}
															<div className="flex flex-wrap gap-1 mt-1">
																{assignment.preTestForm && (
																	<Badge
																		variant="outline"
																		className="text-[10px] h-4 px-1"
																	>
																		Pre
																	</Badge>
																)}
																{assignment.postTestForm && (
																	<Badge
																		variant="outline"
																		className="text-[10px] h-4 px-1"
																	>
																		Post
																	</Badge>
																)}
															</div>
														</div>
														<div>
															{submitted ? (
																<Badge className="text-xs gap-1">
																	<CheckCircle2Icon className="size-3" />
																	Submitted
																</Badge>
															) : (
																<Badge
																	variant="secondary"
																	className="text-xs gap-1"
																>
																	<CircleIcon className="size-3" />
																	Pending
																</Badge>
															)}
														</div>
													</div>
												);
											})
										) : (
											<p className="text-sm text-muted-foreground text-center py-4">
												Student details are loaded through cohort
												assignments.
											</p>
										)}
									</div>
								</div>
							) : (
								<p className="text-sm text-muted-foreground">
									No students assigned yet. Assign cohorts or individual students
									to this assignment.
								</p>
							)}
						</CardContent>
					</Card>
				</TabsContent>

				<TabsContent value="settings" className="space-y-4">
					<Card>
						<CardHeader>
							<CardTitle>Assignment Settings</CardTitle>
							<CardDescription>Configure assignment parameters</CardDescription>
						</CardHeader>
						<CardContent className="space-y-4">
							<div className="grid gap-4 md:grid-cols-2">
								<div className="space-y-2">
									<p className="text-sm font-medium">Delayed Post-Test</p>
									<p className="text-sm text-muted-foreground">
										{assignment.delayedPostTestDelayDays
											? `${assignment.delayedPostTestDelayDays} days after submission`
											: "Not configured"}
									</p>
								</div>
								<div className="space-y-2">
									<p className="text-sm font-medium">Questionnaire</p>
									<p className="text-sm text-muted-foreground"></p>
								</div>
							</div>
						</CardContent>
					</Card>
				</TabsContent>
			</Tabs>

			<EditTargetsDialog
				assignmentId={assignment.id}
				open={targetsOpen}
				onOpenChange={setTargetsOpen}
				currentCohortIds={assignment.assignedCohorts.map((c) => c.id)}
				currentUserIds={assignment.assignedUsers.map((u) => u.id)}
				onSaved={() => {
					void queryClient.invalidateQueries({ queryKey: ["assignments"] });
				}}
			/>

			<EditFormsDialog
				assignmentId={assignment.id}
				open={formsOpen}
				onOpenChange={setFormsOpen}
				currentPreTestFormId={assignment.preTestFormId}
				currentPostTestFormId={assignment.postTestFormId}
				currentDelayedPostTestFormId={assignment.delayedPostTestFormId}
				currentQuestionnaireFormId={assignment.questionnaireFormId}
				currentTamFormId={assignment.tamFormId}
				currentDelayedPostTestDelayDays={assignment.delayedPostTestDelayDays}
				onSaved={() => {
					void queryClient.invalidateQueries({ queryKey: ["assignments"] });
				}}
			/>

			<EditSegmentationDialog
				assignmentId={assignment.id}
				goalMapId={assignment.goalMapId}
				open={segmentationOpen}
				onOpenChange={setSegmentationOpen}
				currentAllowedConfigIds={assignment.allowedConfigs.map((config) => config.id)}
				currentConfigPolicy={assignment.configPolicy}
				currentAllowFullMap={assignment.allowFullMap}
				currentGroupConfigIds={assignment.groupConfigIds}
				onSaved={() => {
					void queryClient.invalidateQueries({ queryKey: ["assignments"] });
				}}
			/>
		</div>
	);
}

interface FormCardProps {
	form: FormInfo;
	label: string;
	variant: "primary" | "secondary";
	submitted: number | null;
	total: number;
	children?: React.ReactNode;
}

function FormCard({ form, label, variant, submitted, total, children }: FormCardProps) {
	return (
		<div className="flex flex-col p-4 rounded-lg border bg-card">
			<div className="flex items-start gap-3">
				<div
					className={cn(
						"p-2 rounded-md",
						variant === "primary" && "bg-primary/10",
						variant !== "primary" && "bg-muted",
					)}
				>
					<FileTextIcon
						className={cn(
							"size-4",
							variant === "primary" ? "text-primary" : "text-muted-foreground",
						)}
					/>
				</div>
				<div className="flex-1 min-w-0">
					<div className="flex items-center gap-2">
						<p className="font-medium truncate">{form.title}</p>
						<Badge
							variant={form.status === "published" ? "default" : "secondary"}
							className="shrink-0"
						>
							{form.status === "published" ? (
								<>
									<CheckCircle2Icon className="size-3 mr-1" />
									Published
								</>
							) : (
								<>
									<CircleIcon className="size-3 mr-1" />
									Draft
								</>
							)}
						</Badge>
					</div>
					<Badge variant="outline" className="mt-2 text-xs">
						{label}
					</Badge>
					{submitted !== null && (
						<p className="text-xs text-muted-foreground mt-1.5">
							{submitted}/{total} responses
						</p>
					)}
					{form.description && (
						<p className="text-sm text-muted-foreground mt-2 line-clamp-2">
							{form.description}
						</p>
					)}
					{children}
				</div>
			</div>
		</div>
	);
}

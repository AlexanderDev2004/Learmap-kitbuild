import { useMachine } from "@xstate/react";
import { UserIcon, UsersIcon } from "lucide-react";
import { SubmitEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { SearchableSelect } from "@/components/ui/searchable-select";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useRpcMutation, useRpcQuery } from "@/hooks/use-rpc-query";
import { parseDateInput } from "@/lib/date-utils";
import { assignmentWizardMachine } from "@/machines/assignment-wizard.machine";
import { AssignmentRpc } from "@/server/rpc/assignment";
import { FormRpc } from "@/server/rpc/form";
import { GoalMapRpc } from "@/server/rpc/goal-map";

import { FormSelect } from "./form-select";

interface CreateAssignmentFormProps {
	onSuccess: () => void;
	onCancel: () => void;
}

const steps = [
	{
		title: "Basic Information",
		description: "Enter assignment title, description, and optional reading material",
	},
	{
		title: "Configuration",
		description: "Select a goal map and configure time limits",
	},
	{
		title: "Procedure",
		description: "Configure tests and surveys for this assignment",
	},
	{
		title: "Assignment",
		description: "Select cohorts or students to assign this to",
	},
];

export function CreateAssignmentForm({ onSuccess, onCancel }: CreateAssignmentFormProps) {
	const [snapshot, send] = useMachine(assignmentWizardMachine);

	const { data: goalMaps } = useRpcQuery(AssignmentRpc.getTeacherGoalMaps());
	const { data: cohorts } = useRpcQuery(AssignmentRpc.getAvailableCohorts());
	const { data: users } = useRpcQuery(AssignmentRpc.getAvailableUsers());
	const { data: forms } = useRpcQuery(FormRpc.listForms());

	const ctx = snapshot.context;
	const step = ctx.currentStep;
	const isSubmitting = snapshot.matches("submitting");

	// Configurations of the selected Goal Map; the assignment offers these.
	const { data: configs } = useRpcQuery({
		...GoalMapRpc.listSegmentConfigs({ goalMapId: ctx.config.goalMapId }),
		enabled: ctx.config.goalMapId.length > 0,
	});

	const createMutation = useRpcMutation(AssignmentRpc.createAssignment(), {
		operation: "create assignment",
		showSuccess: true,
		successMessage: "Assignment created successfully",
	});

	const { experiment: experimentConfigId, control: controlConfigId } = ctx.config.groupConfigIds;
	const hasAnyGroupMapping = experimentConfigId.length > 0 || controlConfigId.length > 0;
	const groupMappingValid =
		experimentConfigId.length > 0 &&
		controlConfigId.length > 0 &&
		experimentConfigId !== controlConfigId;
	const groupMappingPartial = hasAnyGroupMapping && !groupMappingValid;

	const handleSubmit = (e: SubmitEvent) => {
		e.preventDefault();

		if (!ctx.basic.title.trim() || !ctx.config.goalMapId) {
			return;
		}

		// Never submit without a target: the machine guard blocks NEXT on the
		// last step, but the submit button must enforce it too.
		if (
			ctx.assignment.selectedCohorts.length === 0 &&
			ctx.assignment.selectedUsers.length === 0
		) {
			return;
		}

		createMutation.mutate(
			{
				title: ctx.basic.title.trim(),
				cohortIds: ctx.assignment.selectedCohorts,
				description: ctx.basic.description.trim() || undefined,
				goalMapId: ctx.config.goalMapId,
				allowedConfigIds: ctx.config.allowedConfigIds,
				configPolicy: ctx.config.configPolicy,
				allowFullMap: ctx.config.allowFullMap,
				groupConfigIds: groupMappingValid
					? { experiment: experimentConfigId, control: controlConfigId }
					: undefined,
				layout: "random",
				startDate: parseDateInput(ctx.config.startDate) ?? Date.now(),
				endDate: parseDateInput(ctx.config.endDate),
				userIds: ctx.assignment.selectedUsers,
				preTestFormId: ctx.procedure.preTestFormId,
				postTestFormId: ctx.procedure.postTestFormId || undefined,
				delayedPostTestFormId: ctx.procedure.delayedPostTestFormId || undefined,
				questionnaireFormId: ctx.procedure.questionnaireFormId || undefined,
				tamFormId: ctx.procedure.tamFormId || undefined,
				delayedPostTestDelayDays: ctx.procedure.delayedPostTestDelayDays,
			},
			{
				onSuccess: () => {
					send({ type: "SUCCESS" });
					onSuccess();
				},
			},
		);
	};

	const currentStepData = steps[step];
	const formOptions = {
		goalMaps: goalMaps ?? [],
		cohorts: cohorts ?? [],
		users: (users ?? []).filter((u) => u.role === "student"),
		forms: forms ?? [],
	};

	const formsWithDesc = formOptions.forms.map((f) => ({
		...f,
		description: f.description ?? "No description",
	}));
	const pretestForms = formsWithDesc.filter((f) => f.type === "pre_test");
	const posttestForms = formsWithDesc.filter((f) => f.type === "post_test");
	const delayedtestForms = formsWithDesc.filter((f) => f.type === "delayed_test");
	const questionnaireForms = formsWithDesc.filter((f) => f.type === "questionnaire");
	const tamForms = formsWithDesc.filter((f) => f.type === "tam");

	return (
		<form onSubmit={handleSubmit} className="space-y-4">
			{snapshot.matches("basicInfo") && (
				<div className="space-y-4">
					<div className="space-y-2">
						<Label htmlFor="title">Title *</Label>
						<Input
							id="title"
							value={ctx.basic.title}
							onChange={(e) =>
								send({ type: "SET_BASIC", field: "title", value: e.target.value })
							}
							placeholder="e.g., Photosynthesis Concept Map"
							required
						/>
					</div>
					<div className="space-y-2">
						<Label htmlFor="description">Description</Label>
						<Textarea
							id="description"
							value={ctx.basic.description}
							onChange={(e) =>
								send({
									type: "SET_BASIC",
									field: "description",
									value: e.target.value,
								})
							}
							placeholder="Optional description for students..."
							rows={2}
						/>
					</div>
				</div>
			)}

			{snapshot.matches("config") && (
				<div className="space-y-4">
					<div className="space-y-2">
						<Label htmlFor="goalMap">Goal Map *</Label>
						<SearchableSelect
							value={ctx.config.goalMapId}
							onChange={(v) =>
								send({ type: "SET_CONFIG", field: "goalMapId", value: v })
							}
							options={formOptions.goalMaps.map((gm) => ({
								id: gm.id,
								label: gm.title,
								description: gm.description,
							}))}
							placeholder="Select a goal map"
							searchPlaceholder="Search goal maps..."
						/>
					</div>
					<div className="space-y-3 rounded-lg border p-3">
						<Label>Pemetaan kelompok belajar (opsional)</Label>
						<p className="text-xs text-muted-foreground">
							Untuk penelitian, pilih satu konfigurasi topik dan satu kedalaman
							kumulatif. Periksa kesesuaian tiap topik dengan materi. Pemetaan dan
							formulir terkunci saat pre-test pertama dikirim.
						</p>
						<div className="grid gap-3 sm:grid-cols-2">
							<div className="space-y-1.5">
								<Label htmlFor="experiment-config" className="text-xs">
									Grup Experiment
								</Label>
								<Select
									value={experimentConfigId || "none"}
									onValueChange={(v) =>
										send({
											type: "SET_GROUP_CONFIG",
											group: "experiment",
											configId: v === "none" ? "" : v,
										})
									}
									disabled={ctx.config.goalMapId.length === 0}
								>
									<SelectTrigger id="experiment-config" className="w-full">
										<SelectValue placeholder="Tidak dipetakan" />
									</SelectTrigger>
									<SelectContent>
										<SelectItem value="none">Tidak dipetakan</SelectItem>
										{(configs ?? []).map((config) => (
											<SelectItem key={config.id} value={config.id}>
												{config.name}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
							</div>
							<div className="space-y-1.5">
								<Label htmlFor="control-config" className="text-xs">
									Grup Control
								</Label>
								<Select
									value={controlConfigId || "none"}
									onValueChange={(v) =>
										send({
											type: "SET_GROUP_CONFIG",
											group: "control",
											configId: v === "none" ? "" : v,
										})
									}
									disabled={ctx.config.goalMapId.length === 0}
								>
									<SelectTrigger id="control-config" className="w-full">
										<SelectValue placeholder="Tidak dipetakan" />
									</SelectTrigger>
									<SelectContent>
										<SelectItem value="none">Tidak dipetakan</SelectItem>
										{(configs ?? []).map((config) => (
											<SelectItem key={config.id} value={config.id}>
												{config.name}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
							</div>
						</div>
						{groupMappingValid && (
							<p className="text-xs text-muted-foreground">
								Grup Experiment memakai{" "}
								<strong>
									{configs?.find((c) => c.id === experimentConfigId)?.name ??
										experimentConfigId}
								</strong>
								, grup Control memakai{" "}
								<strong>
									{configs?.find((c) => c.id === controlConfigId)?.name ??
										controlConfigId}
								</strong>
								.
							</p>
						)}
						{groupMappingPartial && (
							<p className="text-xs text-warning">
								Pilih konfigurasi untuk kedua kelompok dengan desain berbeda, atau
								kosongkan keduanya untuk memakai penawaran di bawah.
							</p>
						)}
					</div>
					{!hasAnyGroupMapping && (
						<div className="space-y-3">
							<Label>Konfigurasi segmentasi *</Label>
							{ctx.config.goalMapId.length === 0 ? (
								<p className="text-sm text-muted-foreground">
									Pilih Goal Map dulu untuk melihat konfigurasi segmentasinya.
								</p>
							) : (
								<>
									<div className="max-h-44 space-y-2 overflow-y-auto rounded-lg border p-3">
										{(configs ?? []).length === 0 ? (
											<p className="text-sm text-muted-foreground">
												Goal Map ini belum punya konfigurasi segmentasi.
											</p>
										) : (
											(configs ?? []).map((config) => {
												const checked =
													ctx.config.allowedConfigIds.includes(config.id);
												return (
													<label
														key={config.id}
														className="flex cursor-pointer items-start gap-2"
													>
														<input
															type={
																ctx.config.configPolicy === "pinned"
																	? "radio"
																	: "checkbox"
															}
															name="allowed-config"
															checked={checked}
															onChange={() =>
																send({
																	type: "TOGGLE_CONFIG",
																	configId: config.id,
																})
															}
															className="mt-0.5 rounded"
														/>
														<span className="min-w-0">
															<span className="text-sm">
																{config.name}
															</span>
															<span className="text-muted-foreground text-xs">
																{" "}
																({config.segmentCount} segmen)
															</span>
															{config.usedByAssignments.length >
																0 && (
																<span className="block text-xs text-amber-700">
																	Dipakai tugas:{" "}
																	{config.usedByAssignments.join(
																		", ",
																	)}
																</span>
															)}
														</span>
													</label>
												);
											})
										)}
									</div>
									<label className="flex items-center gap-2 text-sm">
										<input
											type="checkbox"
											checked={ctx.config.allowFullMap}
											onChange={(e) =>
												send({
													type: "SET_ALLOW_FULL",
													allowFullMap: e.target.checked,
												})
											}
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
													name="config-policy"
													checked={ctx.config.configPolicy === "pinned"}
													onChange={() =>
														send({
															type: "SET_CONFIG_POLICY",
															policy: "pinned",
														})
													}
												/>
												Dipilih guru (pinned)
											</label>
											<label className="flex items-center gap-2">
												<input
													type="radio"
													name="config-policy"
													checked={
														ctx.config.configPolicy === "student-choice"
													}
													onChange={() =>
														send({
															type: "SET_CONFIG_POLICY",
															policy: "student-choice",
														})
													}
												/>
												Siswa memilih
											</label>
										</div>
										<p className="text-xs text-muted-foreground">
											{ctx.config.configPolicy === "pinned"
												? "Siswa tetap memilih setelah pre-test; konfigurasi yang dipilih guru ditampilkan lebih dulu."
												: "Setelah pre-test, siswa memilih salah satu konfigurasi yang ditawarkan."}
										</p>
									</div>
									{ctx.config.allowedConfigIds.length === 0 &&
										!ctx.config.allowFullMap && (
											<p className="text-xs text-warning">
												Pilih minimal satu konfigurasi atau aktifkan Full
												Kit-Build.
											</p>
										)}
								</>
							)}
						</div>
					)}
					<div className="grid grid-cols-2 gap-4">
						<div className="space-y-2">
							<Label htmlFor="startDate">Start Date</Label>
							<Input
								id="startDate"
								type="datetime-local"
								value={ctx.config.startDate}
								onChange={(e) =>
									send({
										type: "SET_CONFIG",
										field: "startDate",
										value: e.target.value,
									})
								}
							/>
							<p className="text-xs text-muted-foreground">
								Default: Now (when creating)
							</p>
						</div>
						<div className="space-y-2">
							<Label htmlFor="endDate">End Date (optional)</Label>
							<Input
								id="endDate"
								type="datetime-local"
								value={ctx.config.endDate}
								onChange={(e) =>
									send({
										type: "SET_CONFIG",
										field: "endDate",
										value: e.target.value,
									})
								}
							/>
							<p className="text-xs text-muted-foreground">No end date if not set</p>
						</div>
					</div>
				</div>
			)}

			{snapshot.matches("procedure") && (
				<div className="space-y-4">
					<FormSelect
						id="preTest"
						label="Pre-Test *"
						value={ctx.procedure.preTestFormId}
						onChange={(v) =>
							send({ type: "SET_PROCEDURE", field: "preTestFormId", value: v })
						}
						forms={pretestForms}
						placeholder="Select a pre-test form (required)"
						required
					/>
					{ctx.procedure.preTestFormId === "" && (
						<p className="text-xs text-warning">
							Pre-test is required by default for all assignments.
						</p>
					)}
					<FormSelect
						id="postTest"
						label="Post-Test"
						value={ctx.procedure.postTestFormId}
						onChange={(v) =>
							send({ type: "SET_PROCEDURE", field: "postTestFormId", value: v })
						}
						forms={posttestForms}
						required={groupMappingValid}
						placeholder="Select a post-test form"
					/>
					{groupMappingValid && (
						<p className="text-xs text-muted-foreground">
							Pre-test dan post-test wajib untuk penelitian. Gunakan formulir baru
							khusus tugas ini untuk kedua grup.
						</p>
					)}
					<FormSelect
						id="delayedPostTest"
						label="Delayed Post-Test"
						value={ctx.procedure.delayedPostTestFormId}
						onChange={(v) =>
							send({
								type: "SET_PROCEDURE",
								field: "delayedPostTestFormId",
								value: v,
							})
						}
						forms={delayedtestForms}
						placeholder="Select a delayed post-test form"
					/>
					<FormSelect
						id="questionnaire"
						label="Kuesioner"
						value={ctx.procedure.questionnaireFormId}
						onChange={(v) =>
							send({
								type: "SET_PROCEDURE",
								field: "questionnaireFormId",
								value: v,
							})
						}
						forms={questionnaireForms}
						placeholder="Select a questionnaire form"
					/>
					<FormSelect
						id="tam"
						label="TAM Survey"
						value={ctx.procedure.tamFormId}
						onChange={(v) =>
							send({
								type: "SET_PROCEDURE",
								field: "tamFormId",
								value: v,
							})
						}
						forms={tamForms}
						placeholder="Select a TAM form"
					/>
					<div className="space-y-2">
						<Label htmlFor="delayedPostTestDelayDays">Delayed Test Delay (days)</Label>
						<Input
							id="delayedPostTestDelayDays"
							type="number"
							value={ctx.procedure.delayedPostTestDelayDays}
							onChange={(e) =>
								send({
									type: "SET_PROCEDURE",
									field: "delayedPostTestDelayDays",
									value: Number(e.target.value),
								})
							}
						/>
					</div>
				</div>
			)}

			{snapshot.matches("assignment") && (
				<div className="space-y-4">
					<div className="rounded-md bg-muted px-3 py-2 text-sm">
						{ctx.assignment.selectedCohorts.length === 0 &&
						ctx.assignment.selectedUsers.length === 0 ? (
							<span className="text-muted-foreground">
								Nothing selected yet — pick at least one cohort or student below.
							</span>
						) : (
							<span>
								Selected:{" "}
								<strong>
									{ctx.assignment.selectedCohorts.length} cohort
									{ctx.assignment.selectedCohorts.length === 1 ? "" : "s"}
								</strong>{" "}
								and{" "}
								<strong>
									{ctx.assignment.selectedUsers.length} student
									{ctx.assignment.selectedUsers.length === 1 ? "" : "s"}
								</strong>
							</span>
						)}
					</div>
					<div className="space-y-2">
						<Label className="flex items-center gap-2">
							<UsersIcon className="size-4" />
							Assign to Cohorts
							<span className="text-xs font-normal text-muted-foreground">
								({ctx.assignment.selectedCohorts.length}/
								{formOptions.cohorts.length})
							</span>
							{formOptions.cohorts.length > 0 && (
								<Button
									type="button"
									variant="ghost"
									size="sm"
									className="ml-auto h-6 px-2 text-xs"
									onClick={() =>
										send({
											type: "SET_SELECTED_COHORTS",
											cohortIds:
												ctx.assignment.selectedCohorts.length ===
												formOptions.cohorts.length
													? []
													: formOptions.cohorts.map((c) => c.id),
										})
									}
								>
									{ctx.assignment.selectedCohorts.length ===
									formOptions.cohorts.length
										? "Deselect all"
										: "Select all"}
								</Button>
							)}
						</Label>
						<div className="border rounded-lg p-3 max-h-32 overflow-y-auto">
							{formOptions.cohorts.length > 0 ? (
								<div className="space-y-2">
									{formOptions.cohorts.map((cohort) => (
										<label
											key={cohort.id}
											className="flex items-center gap-2 cursor-pointer"
										>
											<input
												type="checkbox"
												checked={ctx.assignment.selectedCohorts.includes(
													cohort.id,
												)}
												onChange={() =>
													send({
														type: "TOGGLE_COHORT",
														cohortId: cohort.id,
													})
												}
												className="rounded"
											/>
											<span>{cohort.name}</span>
											<span className="text-xs text-muted-foreground">
												({cohort.memberCount} members)
											</span>
										</label>
									))}
								</div>
							) : (
								<p className="text-sm text-muted-foreground">
									No cohorts available
								</p>
							)}
						</div>
					</div>
					<div className="space-y-2">
						<Label className="flex items-center gap-2">
							<UserIcon className="size-4" />
							Assign to Individual Users
							<span className="text-xs font-normal text-muted-foreground">
								({ctx.assignment.selectedUsers.length}/{formOptions.users.length})
							</span>
							{formOptions.users.length > 0 && (
								<Button
									type="button"
									variant="ghost"
									size="sm"
									className="ml-auto h-6 px-2 text-xs"
									onClick={() =>
										send({
											type: "SET_SELECTED_USERS",
											userIds:
												ctx.assignment.selectedUsers.length ===
												formOptions.users.length
													? []
													: formOptions.users.map((u) => u.id),
										})
									}
								>
									{ctx.assignment.selectedUsers.length ===
									formOptions.users.length
										? "Deselect all"
										: "Select all"}
								</Button>
							)}
						</Label>
						<div className="border rounded-lg p-3 max-h-32 overflow-y-auto">
							{formOptions.users.length > 0 ? (
								<div className="space-y-2">
									{formOptions.users.map((user) => (
										<label
											key={user.id}
											className="flex items-center gap-2 cursor-pointer"
										>
											<input
												type="checkbox"
												checked={ctx.assignment.selectedUsers.includes(
													user.id,
												)}
												onChange={() =>
													send({ type: "TOGGLE_USER", userId: user.id })
												}
												className="rounded"
											/>
											<span>{user.name}</span>
											<span className="text-xs text-muted-foreground">
												({user.email})
											</span>
										</label>
									))}
								</div>
							) : (
								<p className="text-sm text-muted-foreground">
									No students available
								</p>
							)}
						</div>
					</div>
					{ctx.assignment.selectedCohorts.length === 0 &&
						ctx.assignment.selectedUsers.length === 0 && (
							<p className="text-sm text-warning">
								Please select at least one cohort or user to assign this to.
							</p>
						)}
				</div>
			)}

			<div className="sticky bottom-0 -mx-6 -mb-6 mt-2 space-y-2 border-t bg-white px-6 py-4">
				<div className="flex items-center justify-between text-xs text-muted-foreground">
					<span>
						Step {step + 1} of {steps.length}
					</span>
					<span>{currentStepData.title}</span>
				</div>
				<Progress value={((step + 1) / steps.length) * 100} />

				<div className="flex gap-2 w-full justify-end">
					<Button
						type="button"
						variant="outline"
						onClick={
							snapshot.matches("basicInfo") ? onCancel : () => send({ type: "BACK" })
						}
					>
						{snapshot.matches("basicInfo") ? "Cancel" : "Previous"}
					</Button>
					{!snapshot.matches("assignment") ? (
						<Button
							key="wizard-next"
							type="button"
							onClick={() => send({ type: "NEXT" })}
						>
							Next
						</Button>
					) : (
						<Button key="wizard-submit" type="submit" disabled={isSubmitting}>
							{isSubmitting ? "Creating..." : "Create Assignment"}
						</Button>
					)}
				</div>
			</div>
		</form>
	);
}

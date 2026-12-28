import { and, eq, isNull } from "drizzle-orm";
import { Effect } from "effect";

import { validateResearchSegmentation } from "@/features/assignment/lib/research-segmentation";
import { groupConfigForStudyGroup, readGroupConfigMap } from "@/lib/study-group-config";
import { randomString } from "@/lib/utils";
import { Database } from "@/server/db/client";
import {
	formProgress,
	formResponses,
	forms,
	learnerMaps,
	questions,
	segmentConfigs,
} from "@/server/db/schema/app-schema";

import {
	CreateFormInput,
	CreateQuestionInput,
	FormAlreadySubmittedError,
	FormHasResponsesError,
	FormNotFoundError,
	FormNotPublishedError,
	InvalidQuestionOrderError,
	normalizeAndValidateReadingMaterialSections,
	normalizeFormAudience,
	QuestionNotFoundError,
	ReorderQuestionsInput,
	resolveFormAccessScope,
	FormAudience,
	FormNotAccessibleError,
	FormType,
	ReadingMaterialSection,
	shouldExcludeForm,
	SubmitFormResponseInput,
	UpdateQuestionInput,
} from "./form-service.shared";

export const createForm = Effect.fn("createForm")(function* (
	userId: string,
	data: CreateFormInput,
) {
	const db = yield* Database;

	const formId = randomString();

	const type = data.type ?? "registration";
	const audience = normalizeFormAudience(type, data.audience ?? "all");
	const readingMaterialSections = yield* normalizeAndValidateReadingMaterialSections(
		data.readingMaterialSections,
	);

	yield* db.insert(forms).values({
		id: formId,
		title: data.title,
		description: data.description ?? null,
		type,
		audience,
		status: "draft",
		showAnswers: data.showAnswers,
		readingMaterialSections,
		createdBy: userId,
	});

	return { id: formId };
});

export const updateForm = Effect.fn("updateForm")(function* (
	formId: string,
	data: Partial<{
		title: string;
		description: string | null;
		type: FormType;
		audience: FormAudience;
		status: "draft" | "published";
		showAnswers: boolean;
		readingMaterialSections: ReadonlyArray<ReadingMaterialSection> | null;
	}>,
) {
	const db = yield* Database;

	const formRows = yield* db
		.select()
		.from(forms)
		.where(and(eq(forms.id, formId), isNull(forms.deletedAt)))
		.limit(1);

	const form = formRows[0];
	if (!form) {
		return yield* new FormNotFoundError({ formId });
	}

	const responseRows = yield* db
		.select()
		.from(formResponses)
		.where(and(eq(formResponses.formId, formId), isNull(formResponses.deletedAt)));

	// Metadata edits (title, description, status, reading material ranges) are
	// always safe: answers are stored per question, so none of them change how
	// stored responses are interpreted. Only a type change rewrites the form's
	// semantics (which phase the answers belong to), so that alone is blocked
	// once responses exist. The form builder always sends the full payload,
	// so blocking on any field would reject routine metadata saves.
	if (responseRows.length > 0 && data.type !== undefined && data.type !== form.type) {
		return yield* new FormHasResponsesError({
			formId,
			responseCount: responseRows.length,
		});
	}

	const nextType = (data.type ?? form.type) as FormType;
	const nextAudience = normalizeFormAudience(nextType, data.audience ?? form.audience);
	const normalizedReadingMaterialSections =
		data.readingMaterialSections === undefined
			? undefined
			: yield* normalizeAndValidateReadingMaterialSections(data.readingMaterialSections);

	yield* db
		.update(forms)
		.set({
			...(data.title !== undefined && { title: data.title }),
			...(data.description !== undefined && {
				description: data.description,
			}),
			...(data.type !== undefined && { type: data.type }),
			...((data.type !== undefined || data.audience !== undefined) && {
				audience: nextAudience,
			}),
			...(data.status !== undefined && { status: data.status }),
			...(data.showAnswers !== undefined && { showAnswers: data.showAnswers }),
			...(normalizedReadingMaterialSections !== undefined && {
				readingMaterialSections: normalizedReadingMaterialSections,
			}),
		})
		.where(and(eq(forms.id, formId), isNull(forms.deletedAt)));

	return {
		id: formId,
		title: data.title,
		description: data.description,
		type: data.type,
		audience: nextAudience,
		status: data.status,
		readingMaterialSections: normalizedReadingMaterialSections,
	};
});

export const deleteForm = Effect.fn("deleteForm")(function* (formId: string) {
	const db = yield* Database;

	const formRows = yield* db
		.select()
		.from(forms)
		.where(and(eq(forms.id, formId), isNull(forms.deletedAt)))
		.limit(1);

	const form = formRows[0];
	if (!form) {
		return yield* new FormNotFoundError({ formId });
	}

	yield* db
		.update(forms)
		.set({ deletedAt: new Date() })
		.where(and(eq(forms.id, formId), isNull(forms.deletedAt)));

	return true;
});

export const publishForm = Effect.fn("publishForm")(function* (formId: string) {
	const db = yield* Database;

	const formRows = yield* db
		.select()
		.from(forms)
		.where(and(eq(forms.id, formId), isNull(forms.deletedAt)))
		.limit(1);

	const form = formRows[0];
	if (!form) {
		return yield* new FormNotFoundError({ formId });
	}

	yield* db
		.update(forms)
		.set({ status: "published" })
		.where(and(eq(forms.id, formId), isNull(forms.deletedAt)));

	return true;
});

export const unpublishForm = Effect.fn("unpublishForm")(function* (formId: string) {
	const db = yield* Database;

	const formRows = yield* db
		.select()
		.from(forms)
		.where(and(eq(forms.id, formId), isNull(forms.deletedAt)))
		.limit(1);

	const form = formRows[0];
	if (!form) {
		return yield* new FormNotFoundError({ formId });
	}

	yield* db
		.update(forms)
		.set({ status: "draft" })
		.where(and(eq(forms.id, formId), isNull(forms.deletedAt)));

	return true;
});

export const cloneForm = Effect.fn("cloneForm")(function* (formId: string, userId: string) {
	const db = yield* Database;

	const formRows = yield* db
		.select()
		.from(forms)
		.where(and(eq(forms.id, formId), isNull(forms.deletedAt)))
		.limit(1);

	const originalForm = formRows[0];
	if (!originalForm) {
		return yield* new FormNotFoundError({ formId });
	}

	const originalQuestions = yield* db
		.select()
		.from(questions)
		.where(and(eq(questions.formId, formId), isNull(questions.deletedAt)))
		.orderBy(questions.orderIndex);

	const newFormId = randomString();

	yield* db.insert(forms).values({
		id: newFormId,
		title: `${originalForm.title} (Copy)`,
		description: originalForm.description,
		type: originalForm.type,
		audience: originalForm.audience,
		status: "draft",
		readingMaterialSections: originalForm.readingMaterialSections,
		createdBy: userId,
	});

	for (const question of originalQuestions) {
		yield* db.insert(questions).values({
			id: randomString(),
			formId: newFormId,
			type: question.type,
			questionText: question.questionText,
			options: question.options,
			orderIndex: question.orderIndex,
			required: question.required,
		});
	}

	return {
		id: newFormId,
	};
});

export const submitFormResponse = Effect.fn("submitFormResponse")(function* (
	data: SubmitFormResponseInput,
) {
	const db = yield* Database;

	const formRows = yield* db
		.select()
		.from(forms)
		.where(and(eq(forms.id, data.formId), isNull(forms.deletedAt)))
		.limit(1);

	const form = formRows[0];
	if (!form) {
		return yield* new FormNotFoundError({ formId: data.formId });
	}

	if (form.status !== "published") {
		return yield* new FormNotPublishedError({ formId: data.formId });
	}

	const formAccessScope = yield* resolveFormAccessScope(data.formId, data.userId);

	if (
		formAccessScope.linkedAssignmentRows.length > 0 &&
		formAccessScope.accessibleAssignmentRows.length === 0
	) {
		return yield* new FormNotAccessibleError({ formId: data.formId });
	}

	if (
		shouldExcludeForm(
			{ id: form.id, type: form.type as FormType, audience: form.audience },
			formAccessScope.studyGroup,
		)
	) {
		return yield* new FormNotAccessibleError({ formId: data.formId });
	}

	const existingResponse = yield* db
		.select()
		.from(formResponses)
		.where(
			and(
				eq(formResponses.formId, data.formId),
				eq(formResponses.userId, data.userId),
				isNull(formResponses.deletedAt),
			),
		)
		.limit(1);

	if (existingResponse.length > 0) {
		return yield* new FormAlreadySubmittedError({
			formId: data.formId,
			userId: data.userId,
		});
	}

	// The client cannot choose a task to attach an answer to. A shared
	// legacy form can only be attributed when membership resolves it uniquely.
	const accessible = formAccessScope.accessibleAssignmentRows;
	if (accessible.length > 1) return yield* new FormNotAccessibleError({ formId: data.formId });
	const assignment = accessible[0];
	if (assignment?.groupConfigIds) {
		if (assignment.preTestFormId === data.formId) {
			const mapping = readGroupConfigMap(assignment.groupConfigIds);
			const mappedConfigId = formAccessScope.studyGroup
				? groupConfigForStudyGroup(mapping, formAccessScope.studyGroup)
				: null;
			if (
				!formAccessScope.studyGroup ||
				!assignment.goalMapId ||
				!mapping ||
				!mappedConfigId
			) {
				return yield* new FormNotAccessibleError({ formId: data.formId });
			}
			const liveConfigRows = yield* db
				.select({ id: segmentConfigs.id })
				.from(segmentConfigs)
				.where(
					and(
						eq(segmentConfigs.id, mappedConfigId),
						eq(segmentConfigs.goalMapId, assignment.goalMapId),
						isNull(segmentConfigs.deletedAt),
					),
				)
				.limit(1);
			if (!liveConfigRows.length) {
				return yield* new FormNotAccessibleError({ formId: data.formId });
			}
			if (yield* validateResearchSegmentation(assignment.goalMapId, mapping)) {
				return yield* new FormNotAccessibleError({ formId: data.formId });
			}
		} else {
			const submitted = yield* db
				.select({ id: learnerMaps.id })
				.from(learnerMaps)
				.where(
					and(
						eq(learnerMaps.assignmentId, assignment.id),
						eq(learnerMaps.userId, data.userId),
						eq(learnerMaps.status, "submitted"),
						isNull(learnerMaps.deletedAt),
					),
				)
				.limit(1);
			if (!submitted.length)
				return yield* new FormNotAccessibleError({ formId: data.formId });
		}
	}
	const responseId = randomString();
	const submittedAt = new Date();

	yield* db.insert(formResponses).values({
		id: responseId,
		assignmentId: assignment?.id ?? null,
		formId: data.formId,
		userId: data.userId,
		answers: data.answers,
		submittedAt,
		timeSpentSeconds: data.timeSpentSeconds ?? null,
	});

	const existingProgress = yield* db
		.select()
		.from(formProgress)
		.where(
			and(
				eq(formProgress.formId, data.formId),
				eq(formProgress.userId, data.userId),
				isNull(formProgress.deletedAt),
			),
		)
		.limit(1);

	if (existingProgress.length > 0) {
		yield* db
			.update(formProgress)
			.set({
				status: "completed",
				completedAt: submittedAt,
			})
			.where(eq(formProgress.id, existingProgress[0].id));
	} else {
		yield* db.insert(formProgress).values({
			id: randomString(),
			formId: data.formId,
			userId: data.userId,
			status: "completed",
			completedAt: submittedAt,
		});
	}

	return true;
});

export const reorderQuestions = Effect.fn("reorderQuestions")(function* (
	input: ReorderQuestionsInput,
) {
	const db = yield* Database;

	const formRows = yield* db
		.select()
		.from(forms)
		.where(and(eq(forms.id, input.formId), isNull(forms.deletedAt)))
		.limit(1);

	const form = formRows[0];
	if (!form) {
		return yield* new FormNotFoundError({ formId: input.formId });
	}

	const responseRows = yield* db
		.select()
		.from(formResponses)
		.where(and(eq(formResponses.formId, input.formId), isNull(formResponses.deletedAt)));

	if (responseRows.length > 0) {
		return yield* new FormHasResponsesError({
			formId: input.formId,
			responseCount: responseRows.length,
		});
	}

	const existingQuestions = yield* db
		.select()
		.from(questions)
		.where(and(eq(questions.formId, input.formId), isNull(questions.deletedAt)));

	const existingQuestionIds = new Set(existingQuestions.map((q) => q.id));
	const providedQuestionIds = new Set(input.questionIds);

	if (existingQuestionIds.size !== providedQuestionIds.size) {
		return yield* new InvalidQuestionOrderError({
			formId: input.formId,
			reason: "Question count mismatch",
		});
	}

	for (const id of input.questionIds) {
		if (!existingQuestionIds.has(id)) {
			return yield* new InvalidQuestionOrderError({
				formId: input.formId,
				reason: `Invalid question ID: ${id}`,
			});
		}
	}

	for (let i = 0; i < input.questionIds.length; i++) {
		yield* db
			.update(questions)
			.set({ orderIndex: i })
			.where(and(eq(questions.id, input.questionIds[i]), eq(questions.formId, input.formId)));
	}

	return true;
});

export const createQuestion = Effect.fn("createQuestion")(function* (data: CreateQuestionInput) {
	const db = yield* Database;

	const formRows = yield* db
		.select()
		.from(forms)
		.where(and(eq(forms.id, data.formId), isNull(forms.deletedAt)))
		.limit(1);

	const form = formRows[0];
	if (!form) {
		return yield* new FormNotFoundError({ formId: data.formId });
	}

	const responseRows = yield* db
		.select()
		.from(formResponses)
		.where(and(eq(formResponses.formId, data.formId), isNull(formResponses.deletedAt)));

	if (responseRows.length > 0) {
		return yield* new FormHasResponsesError({
			formId: data.formId,
			responseCount: responseRows.length,
		});
	}

	const existingQuestions = yield* db
		.select()
		.from(questions)
		.where(and(eq(questions.formId, data.formId), isNull(questions.deletedAt)));

	const orderIndex = existingQuestions.length;

	const questionId = randomString();

	yield* db.insert(questions).values({
		id: questionId,
		formId: data.formId,
		type: data.type,
		questionText: data.questionText,
		options: data.options ?? null,
		orderIndex,
		required: data.required,
	});

	return true;
});

export const updateQuestion = Effect.fn("updateQuestion")(function* (data: UpdateQuestionInput) {
	const db = yield* Database;

	const questionRows = yield* db
		.select()
		.from(questions)
		.where(and(eq(questions.id, data.questionId), isNull(questions.deletedAt)))
		.limit(1);

	const question = questionRows[0];
	if (!question) {
		return yield* new QuestionNotFoundError({
			questionId: data.questionId,
		});
	}

	const responseRows = yield* db
		.select()
		.from(formResponses)
		.where(and(eq(formResponses.formId, question.formId), isNull(formResponses.deletedAt)));

	if (responseRows.length > 0) {
		return yield* new FormHasResponsesError({
			formId: question.formId,
			responseCount: responseRows.length,
		});
	}

	yield* db
		.update(questions)
		.set({
			...(data.questionText !== undefined && {
				questionText: data.questionText,
			}),
			...(data.options !== undefined && { options: data.options }),
			...(data.required !== undefined && { required: data.required }),
		})
		.where(and(eq(questions.id, data.questionId), isNull(questions.deletedAt)));

	return true;
});

export const deleteQuestion = Effect.fn("deleteQuestion")(function* (questionId: string) {
	const db = yield* Database;

	const questionRows = yield* db
		.select()
		.from(questions)
		.where(and(eq(questions.id, questionId), isNull(questions.deletedAt)))
		.limit(1);

	const question = questionRows[0];
	if (!question) {
		return yield* new QuestionNotFoundError({ questionId });
	}

	const responseRows = yield* db
		.select()
		.from(formResponses)
		.where(and(eq(formResponses.formId, question.formId), isNull(formResponses.deletedAt)));

	if (responseRows.length > 0) {
		return yield* new FormHasResponsesError({
			formId: question.formId,
			responseCount: responseRows.length,
		});
	}

	yield* db
		.update(questions)
		.set({ deletedAt: new Date() })
		.where(and(eq(questions.id, questionId), isNull(questions.deletedAt)));

	return true;
});

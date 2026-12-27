import { setup, assign } from "xstate";

export type ConfigPolicy = "pinned" | "student-choice";

export type WizardFields = {
	basic: { title: string; description: string };
	config: {
		goalMapId: string;
		allowedConfigIds: string[];
		configPolicy: ConfigPolicy;
		allowFullMap: boolean;
		groupConfigIds: { experiment: string; control: string };
		startDate: string;
		endDate: string;
	};
	procedure: {
		preTestFormId: string;
		postTestFormId: string;
		delayedPostTestFormId: string;
		questionnaireFormId: string;
		tamFormId: string;
		delayedPostTestDelayDays: number;
	};
	assignment: { selectedCohorts: string[]; selectedUsers: string[] };
};

export type WizardEvent =
	| { type: "NEXT" }
	| { type: "BACK" }
	| { type: "SET_BASIC"; field: keyof WizardFields["basic"]; value: string }
	| { type: "SET_CONFIG"; field: "goalMapId" | "startDate" | "endDate"; value: string }
	| { type: "TOGGLE_CONFIG"; configId: string }
	| { type: "SET_GROUP_CONFIG"; group: "experiment" | "control"; configId: string }
	| { type: "SET_CONFIG_POLICY"; policy: ConfigPolicy }
	| { type: "SET_ALLOW_FULL"; allowFullMap: boolean }
	| {
			type: "SET_PROCEDURE";
			field: keyof WizardFields["procedure"];
			value: string | number;
	  }
	| { type: "TOGGLE_COHORT"; cohortId: string }
	| { type: "TOGGLE_USER"; userId: string }
	| { type: "SET_SELECTED_COHORTS"; cohortIds: string[] }
	| { type: "SET_SELECTED_USERS"; userIds: string[] }
	| { type: "SUBMIT" }
	| { type: "SUCCESS" }
	| { type: "RESET" };

const initialFields: WizardFields = {
	basic: { title: "", description: "" },
	config: {
		goalMapId: "",
		allowedConfigIds: [],
		configPolicy: "pinned",
		allowFullMap: true,
		groupConfigIds: { experiment: "", control: "" },
		startDate: "",
		endDate: "",
	},
	procedure: {
		preTestFormId: "",
		postTestFormId: "",
		delayedPostTestFormId: "",
		questionnaireFormId: "",
		tamFormId: "",
		delayedPostTestDelayDays: 7,
	},
	assignment: { selectedCohorts: [], selectedUsers: [] },
};

export const assignmentWizardMachine = setup({
	types: {
		context: {} as WizardFields & { currentStep: number; error: string | null },
		events: {} as WizardEvent,
	},
	actions: {
		assignBasic: assign(({ context, event }) => {
			if (event.type !== "SET_BASIC") return {};
			return {
				basic: { ...context.basic, [event.field]: event.value },
			};
		}),
		assignConfig: assign(({ context, event }) => {
			if (event.type !== "SET_CONFIG") return {};
			// Another Goal Map has other configurations; keeping the old ids
			// would offer designs that belong to a different map.
			if (event.field === "goalMapId") {
				return {
					config: {
						...context.config,
						goalMapId: event.value,
						allowedConfigIds: [],
						groupConfigIds: { experiment: "", control: "" },
					},
				};
			}
			return {
				config: { ...context.config, [event.field]: event.value },
			};
		}),
		toggleConfig: assign(({ context, event }) => {
			if (event.type !== "TOGGLE_CONFIG") return {};
			const selected = context.config.allowedConfigIds;
			// Pinned means one configuration for everyone, so the list behaves
			// like a radio group there.
			const next =
				context.config.configPolicy === "pinned"
					? selected.includes(event.configId)
						? []
						: [event.configId]
					: selected.includes(event.configId)
						? selected.filter((id) => id !== event.configId)
						: [...selected, event.configId];
			return { config: { ...context.config, allowedConfigIds: next } };
		}),
		setGroupConfig: assign(({ context, event }) => {
			if (event.type !== "SET_GROUP_CONFIG") return {};
			return {
				config: {
					...context.config,
					groupConfigIds: {
						...context.config.groupConfigIds,
						[event.group]: event.configId,
					},
				},
			};
		}),
		setConfigPolicy: assign(({ context, event }) => {
			if (event.type !== "SET_CONFIG_POLICY") return {};
			return {
				config: {
					...context.config,
					configPolicy: event.policy,
					// Pinning keeps a single configuration; dropping the extras
					// keeps the offer valid instead of relying on a later guard.
					allowedConfigIds:
						event.policy === "pinned"
							? context.config.allowedConfigIds.slice(0, 1)
							: context.config.allowedConfigIds,
				},
			};
		}),
		setAllowFull: assign(({ context, event }) => {
			if (event.type !== "SET_ALLOW_FULL") return {};
			return { config: { ...context.config, allowFullMap: event.allowFullMap } };
		}),
		assignProcedure: assign(({ context, event }) => {
			if (event.type !== "SET_PROCEDURE") return {};
			return {
				procedure: { ...context.procedure, [event.field]: event.value },
			};
		}),
		toggleCohort: assign(({ context, event }) => {
			if (event.type !== "TOGGLE_COHORT") return {};
			const cohorts = context.assignment.selectedCohorts.includes(event.cohortId)
				? context.assignment.selectedCohorts.filter((id) => id !== event.cohortId)
				: [...context.assignment.selectedCohorts, event.cohortId];
			return { assignment: { ...context.assignment, selectedCohorts: cohorts } };
		}),
		toggleUser: assign(({ context, event }) => {
			if (event.type !== "TOGGLE_USER") return {};
			const users = context.assignment.selectedUsers.includes(event.userId)
				? context.assignment.selectedUsers.filter((id) => id !== event.userId)
				: [...context.assignment.selectedUsers, event.userId];
			return { assignment: { ...context.assignment, selectedUsers: users } };
		}),
		setSelectedCohorts: assign(({ context, event }) => {
			if (event.type !== "SET_SELECTED_COHORTS") return {};
			return {
				assignment: { ...context.assignment, selectedCohorts: event.cohortIds },
			};
		}),
		setSelectedUsers: assign(({ context, event }) => {
			if (event.type !== "SET_SELECTED_USERS") return {};
			return {
				assignment: { ...context.assignment, selectedUsers: event.userIds },
			};
		}),
		resetFields: assign(() => ({
			...initialFields,
			currentStep: 0,
			error: null,
		})),
		setError: assign(({ event }) => {
			if (event.type !== "SUBMIT") return {};
			return { error: "Validation failed" };
		}),
		clearError: assign({ error: null }),
	},
	guards: {
		canProceed: ({ context }) => {
			switch (context.currentStep) {
				case 0:
					return context.basic.title.trim().length > 0;
				case 1: {
					const { experiment, control } = context.config.groupConfigIds;
					const hasAnyMapping = experiment.length > 0 || control.length > 0;
					const mappedValid =
						experiment.length > 0 && control.length > 0 && experiment !== control;
					const offerValid =
						context.config.allowedConfigIds.length > 0 || context.config.allowFullMap;
					const policyValid =
						context.config.configPolicy === "student-choice" ||
						context.config.allowedConfigIds.length <= 1;
					return (
						context.config.goalMapId.length > 0 &&
						(mappedValid || (!hasAnyMapping && offerValid && policyValid))
					);
				}
				case 2:
					return (
						context.procedure.preTestFormId.length > 0 &&
						(!context.config.groupConfigIds.experiment ||
							context.procedure.postTestFormId.length > 0)
					);
				case 3:
					return (
						context.assignment.selectedCohorts.length > 0 ||
						context.assignment.selectedUsers.length > 0
					);
				default:
					return false;
			}
		},
		isFirstStep: ({ context }) => context.currentStep === 0,
		isLastStep: ({ context }) => context.currentStep === 3,
	},
}).createMachine({
	id: "assignmentWizard",
	initial: "basicInfo",
	context: { ...initialFields, currentStep: 0, error: null },
	states: {
		basicInfo: {
			on: {
				NEXT: { guard: "canProceed", target: "config" },
				SET_BASIC: { actions: "assignBasic" },
				RESET: { target: "basicInfo", actions: "resetFields" },
			},
		},
		config: {
			entry: assign({ currentStep: 1 }),
			on: {
				NEXT: { guard: "canProceed", target: "procedure" },
				BACK: { target: "basicInfo" },
				SET_CONFIG: { actions: "assignConfig" },
				TOGGLE_CONFIG: { actions: "toggleConfig" },
				SET_GROUP_CONFIG: { actions: "setGroupConfig" },
				SET_CONFIG_POLICY: { actions: "setConfigPolicy" },
				SET_ALLOW_FULL: { actions: "setAllowFull" },
				RESET: { target: "basicInfo", actions: "resetFields" },
			},
		},
		procedure: {
			entry: assign({ currentStep: 2 }),
			on: {
				NEXT: { guard: "canProceed", target: "assignment" },
				BACK: { target: "config" },
				SET_PROCEDURE: { actions: "assignProcedure" },
				RESET: { target: "basicInfo", actions: "resetFields" },
			},
		},
		assignment: {
			entry: assign({ currentStep: 3 }),
			on: {
				NEXT: { guard: "canProceed", target: "submitting" },
				BACK: { target: "procedure" },
				TOGGLE_COHORT: { actions: "toggleCohort" },
				TOGGLE_USER: { actions: "toggleUser" },
				SET_SELECTED_COHORTS: { actions: "setSelectedCohorts" },
				SET_SELECTED_USERS: { actions: "setSelectedUsers" },
				RESET: { target: "basicInfo", actions: "resetFields" },
			},
		},
		submitting: {
			on: {
				SUCCESS: { target: "done" },
				BACK: { target: "assignment" },
			},
		},
		done: {
			type: "final",
		},
	},
});

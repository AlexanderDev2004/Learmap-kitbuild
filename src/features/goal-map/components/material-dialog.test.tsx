import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createStore, Provider } from "jotai";
import { beforeEach, describe, expect, it, vi } from "vite-plus/test";

import { toast } from "@/lib/error-toast";

import { imagesAtom, materialDialogOpenAtom, materialTextAtom } from "../lib/atoms";
import { MaterialDialog } from "./material-dialog";

const { saveMutate, uploadMutate } = vi.hoisted(() => ({
	saveMutate: vi.fn<() => void>(),
	uploadMutate: vi.fn<() => void>(),
}));

vi.mock("@/hooks/use-rpc-query", () => ({
	useRpcMutation: (options: { mutationKey?: readonly unknown[] }) =>
		options.mutationKey?.includes("material")
			? { mutate: saveMutate, isPending: false }
			: { mutate: uploadMutate, isPending: false },
}));

vi.mock("@/server/rpc/goal-map", () => ({
	GoalMapRpc: {
		updateMaterial: () => ({
			mutationKey: ["goal-map", "material"],
			mutationFn: vi.fn<() => void>(),
		}),
	},
}));

vi.mock("@/server/rpc/material-image", () => ({
	MaterialImageRpc: {
		upload: () => ({
			mutationKey: ["material-image", "upload"],
			mutationFn: vi.fn<() => void>(),
		}),
	},
}));

vi.mock("@/lib/error-toast", () => ({
	toast: {
		success: vi.fn<(message: string) => void>(),
		error: vi.fn<() => void>(),
	},
}));

vi.mock("@/components/ui/markdown-editor", () => ({
	MarkdownEditor: ({
		content,
		onChange,
	}: {
		content: string;
		onChange: (html: string) => void;
	}) => (
		<textarea
			aria-label="Material content"
			value={content}
			onChange={(event) => onChange(event.target.value)}
		/>
	),
}));

const image = {
	id: "image-1",
	url: "/api/materials/images/map-1/image-1",
	name: "earth.png",
	type: "image/png",
	size: 1024,
	uploadedAt: 1,
};

function renderDialog(props: {
	goalMapId: string;
	isNewMap: boolean;
	materialText?: string;
	materialImages?: (typeof image)[];
}) {
	const store = createStore();
	store.set(materialDialogOpenAtom, true);
	render(
		<Provider store={store}>
			<MaterialDialog
				goalMapId={props.goalMapId}
				isNewMap={props.isNewMap}
				materialText={props.materialText ?? ""}
				materialImages={props.materialImages ?? []}
			/>
		</Provider>,
	);
	return store;
}

describe("MaterialDialog", () => {
	beforeEach(() => {
		saveMutate.mockReset();
		uploadMutate.mockReset();
	});

	it("keeps material in the editor state while the goal map has not been saved", async () => {
		const user = userEvent.setup();
		const store = renderDialog({
			goalMapId: "new",
			isNewMap: true,
			materialText: "Sejarah Bumi",
			materialImages: [image],
		});

		await user.click(screen.getByRole("button", { name: "Save" }));

		expect(saveMutate).not.toHaveBeenCalled();
		expect(store.get(materialTextAtom)).toBe("Sejarah Bumi");
		expect(store.get(imagesAtom)).toEqual([image]);
		expect(toast.success).toHaveBeenCalledWith(
			"Material saved. It will be stored when you save the goal map.",
		);
	});

	it("persists material immediately once the goal map exists", async () => {
		const user = userEvent.setup();
		const store = renderDialog({
			goalMapId: "map-1",
			isNewMap: false,
			materialText: "Sejarah Bumi",
			materialImages: [image],
		});

		await user.click(screen.getByRole("button", { name: "Save" }));

		expect(saveMutate).toHaveBeenCalledWith({
			goalMapId: "map-1",
			materialText: "Sejarah Bumi",
			materialImages: [image],
		});
		expect(store.get(materialTextAtom)).toBe("");
	});
});

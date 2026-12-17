import type { Locator, Page } from "@playwright/test";

import { expect, test } from "./fixtures";

type ConceptLinkChain = {
	connector: string;
	left: string;
	right: string;
};

async function findConceptLinkChain(
	page: Page,
	avoidRightEdge?: number,
): Promise<ConceptLinkChain | null> {
	const textIds = await page
		.locator(".react-flow__node-text")
		.evaluateAll((elements) =>
			elements
				.map((element) => element.getAttribute("data-id"))
				.filter((id): id is string => Boolean(id)),
		);
	const connectorIds = await page
		.locator(".react-flow__node-connector")
		.evaluateAll((elements) =>
			elements
				.map((element) => element.getAttribute("data-id"))
				.filter((id): id is string => Boolean(id)),
		);
	const edgeLabels = await page
		.locator('[data-testid^="rf__edge-"]')
		.evaluateAll((elements) =>
			elements
				.map((element) => element.getAttribute("aria-label"))
				.filter((label): label is string => Boolean(label)),
		);

	const textSet = new Set(textIds);
	const connectorSet = new Set(connectorIds);
	const sides = new Map<string, { left?: string; right?: string }>();

	for (const label of edgeLabels) {
		const match = /^Edge from (.+) to (.+)$/.exec(label);
		if (!match) continue;
		const [, source, target] = match;
		if (connectorSet.has(target)) {
			sides.set(target, { ...sides.get(target), left: source });
		}
		if (connectorSet.has(source)) {
			sides.set(source, { ...sides.get(source), right: target });
		}
	}

	const viewport = page.viewportSize();
	for (const [connector, { left, right }] of sides) {
		if (!left || !right || !textSet.has(left) || !textSet.has(right)) continue;
		const boxes = await Promise.all(
			[left, connector, right].map((id) =>
				page.locator(`.react-flow__node[data-id="${id}"]`).boundingBox(),
			),
		);
		if (boxes.some((box) => !box)) continue;
		if (
			boxes.some(
				(box) =>
					box!.x < 0 ||
					box!.y < 0 ||
					(viewport !== null && box!.y + box!.height > viewport.height),
			)
		) {
			continue;
		}
		if (avoidRightEdge && boxes.some((box) => box!.x + box!.width > avoidRightEdge - 12)) {
			continue;
		}
		return { connector, left, right };
	}
	return null;
}

async function findTextNodeLeftOfPanel(
	page: Page,
	panelBox: { x: number; y: number; width: number; height: number } | null,
) {
	if (!panelBox) return null;
	const viewport = page.viewportSize();
	const ids = await page
		.locator(".react-flow__node-text")
		.evaluateAll((elements) =>
			elements
				.map((element) => element.getAttribute("data-id"))
				.filter((id): id is string => Boolean(id)),
		);
	for (const id of ids) {
		const box = await page.locator(`.react-flow__node[data-id="${id}"]`).boundingBox();
		if (!box) continue;
		if (
			box.x < 0 ||
			box.y < 100 ||
			(viewport !== null && box.y + box.height > viewport.height - 120)
		) {
			continue;
		}
		if (box.x + box.width < panelBox.x - 60) {
			return { id, box };
		}
	}
	return null;
}

async function waitForToastsToClear(page: Page) {
	await expect(page.locator("[data-sonner-toast]")).toHaveCount(0, { timeout: 10_000 });
}

async function openPanel(page: Page, panel: Locator) {
	if ((await panel.count()) === 0) {
		await page.getByRole("button", { name: "Segmen", exact: true }).click();
	}
	await expect(panel).toBeVisible();
}

async function createTestConfig(page: Page, panel: Locator, name: string) {
	await page.getByRole("button", { name: "Konfigurasi baru" }).click();
	const input = page.getByRole("textbox", { name: "Nama konfigurasi" });
	await input.fill(name);
	await page.getByRole("button", { name: "Simpan nama konfigurasi" }).click();
	await expect(page.getByRole("combobox").first()).toContainText(name, { timeout: 10_000 });
	await expect(panel.getByText(name)).toBeVisible();
}

async function dragAndResizeDraftFrame(page: Page, panel: Locator, frame: Locator) {
	// Panel menutupi sisi kanan canvas; matikan pointer sementara agar drag dan
	// resize tidak tertangkap overlay panel tanpa mengeluarkannya dari DOM.
	await panel.evaluate((element) => {
		(element as HTMLElement).style.pointerEvents = "none";
	});
	try {
		const beforeDrag = await frame.boundingBox();
		expect(beforeDrag).not.toBeNull();
		if (!beforeDrag) throw new Error("Frame draft tidak punya bounding box");

		await page.mouse.move(beforeDrag.x + beforeDrag.width * 0.35, beforeDrag.y + 8);
		await page.mouse.down();
		await page.mouse.move(beforeDrag.x + beforeDrag.width * 0.35 + 40, beforeDrag.y + 8 + 24, {
			steps: 8,
		});
		await page.mouse.up();
		await page.waitForTimeout(400);

		const afterDrag = await frame.boundingBox();
		expect(afterDrag).not.toBeNull();
		if (!afterDrag) throw new Error("Frame draft hilang setelah digeser");
		const movedDistance =
			Math.abs(afterDrag.x - beforeDrag.x) + Math.abs(afterDrag.y - beforeDrag.y);
		expect(movedDistance).toBeGreaterThan(4);

		// Node lain bisa menutupi handle sudut frame draft. Pilih corner yang
		// benar-benar menerima pointer, lalu tarik keluar sesuai arahnya.
		const resizeHandles = frame.locator(".react-flow__resize-control");
		const handleCount = await resizeHandles.count();
		let chosenHandle: {
			box: { x: number; y: number; width: number; height: number };
			className: string;
		} | null = null;
		for (let index = 0; index < handleCount; index += 1) {
			const candidate = resizeHandles.nth(index);
			const className = (await candidate.getAttribute("class")) ?? "";
			const isCorner = /(top|bottom)/.test(className) && /(left|right)/.test(className);
			if (!isCorner) continue;
			const candidateBox = await candidate.boundingBox();
			if (!candidateBox) continue;
			const receivesPointer = await page.evaluate(
				({ x, y }) => {
					const target = document.elementFromPoint(x, y);
					return Boolean(target?.closest(".react-flow__resize-control"));
				},
				{
					x: candidateBox.x + candidateBox.width / 2,
					y: candidateBox.y + candidateBox.height / 2,
				},
			);
			if (!receivesPointer) continue;
			chosenHandle = { box: candidateBox, className };
			break;
		}

		expect(chosenHandle).not.toBeNull();
		if (!chosenHandle) throw new Error("Tidak ada handle resize frame yang bisa diakses");

		const horizontal = chosenHandle.className.includes("right") ? 36 : -36;
		const vertical = chosenHandle.className.includes("bottom") ? 26 : -26;
		const handleX = chosenHandle.box.x + chosenHandle.box.width / 2;
		const handleY = chosenHandle.box.y + chosenHandle.box.height / 2;

		await page.mouse.move(handleX, handleY);
		await page.mouse.down();
		await page.mouse.move(handleX + horizontal, handleY + vertical, { steps: 6 });
		await page.mouse.up();
		await page.waitForTimeout(400);

		const afterResize = await frame.boundingBox();
		expect(afterResize).not.toBeNull();
		if (!afterResize) throw new Error("Frame draft hilang setelah di-resize");
		expect(afterResize.width).toBeGreaterThan(afterDrag.width + 10);
		expect(afterResize.height).toBeGreaterThan(afterDrag.height + 8);
	} finally {
		await panel.evaluate((element) => {
			(element as HTMLElement).style.pointerEvents = "";
		});
	}
}

async function deleteTestConfig(page: Page, panel: Locator, name: string) {
	await waitForToastsToClear(page);
	await openPanel(page, panel);
	const cancelButton = panel.getByRole("button", { name: "Batal", exact: true });
	if ((await cancelButton.count()) > 0) {
		await cancelButton.last().click();
	}
	await panel.getByRole("button", { name: "Buka pengelolaan segmen lanjutan" }).click();
	const dialog = page.getByRole("dialog");
	await dialog.getByRole("button", { name: "Hapus konfigurasi" }).click();
	await expect(panel.getByText(name)).toHaveCount(0, { timeout: 10_000 });
}

test.describe("Teacher - Segment canvas interactions", () => {
	test.describe.configure({ mode: "serial" });

	test.skip(
		({ browserName }) => browserName !== "chromium",
		"Pointer drag/resize geometry is verified in Chromium",
	);

	test("mengubah link dan menggeser/mengubah ukuran frame draft di canvas", async ({
		teacherPage: page,
	}) => {
		test.setTimeout(60_000);
		const pageErrors: string[] = [];
		page.on("dialog", (dialog) => void dialog.accept());
		page.on("pageerror", (error) => pageErrors.push(error.message));

		await page.goto("/dashboard");
		await page.getByText("Topics", { exact: true }).waitFor({ state: "visible" });
		await page.locator("button.interactive.w-full").first().click();

		const mapLink = page.locator('a[href^="/dashboard/goal-map/"]:not([href$="/new"])').first();
		await mapLink.waitFor({ state: "visible", timeout: 15_000 }).catch(() => {});
		test.skip((await mapLink.count()) === 0, "Tidak ada goal map untuk diuji");

		await mapLink.click();
		await page.waitForURL(/\/dashboard\/goal-map\/[^/]+$/);
		await page
			.locator(".react-flow__node")
			.first()
			.waitFor({ state: "visible", timeout: 20_000 });
		await page.waitForTimeout(1500);

		const panel = page.getByRole("complementary", { name: "Panel Tambah Segmen" });
		await openPanel(page, panel);

		const panelBox = await panel.boundingBox();
		const chain = await findConceptLinkChain(page, panelBox?.x);
		test.skip(!chain, "Goal map tidak punya rantai konsep-link-konsep di area canvas");
		if (!chain) return;

		const configName = `Canvas Uji ${Date.now()}`;
		let activeConfigName = configName;
		let configCreated = false;
		try {
			await createTestConfig(page, panel, configName);
			configCreated = true;

			// Konfigurasi aktif bisa diganti namanya langsung dari toolbar.
			await page.getByRole("button", { name: "Ganti nama konfigurasi" }).click();
			const configNameInput = page.getByRole("textbox", { name: "Nama konfigurasi" });
			await configNameInput.fill(`${configName} Baru`);
			await page.getByRole("button", { name: "Simpan nama konfigurasi" }).click();
			await expect(panel.getByText(`${configName} Baru`)).toBeVisible();
			activeConfigName = `${configName} Baru`;

			await panel.getByRole("button", { name: "Tambah Segmen", exact: true }).click();
			await expect(panel.getByText("Draft segmen")).toBeVisible();

			const node = (id: string) => page.locator(`.react-flow__node[data-id="${id}"]`);

			await node(chain.left).click();
			await node(chain.right).click();

			const selectedText = panel.getByText(/^\d+ dipilih$/);
			await expect(selectedText).toBeVisible();
			const selectedBefore = Number((await selectedText.innerText()).match(/\d+/)?.[0] ?? 0);
			expect(selectedBefore).toBeGreaterThanOrEqual(3);

			const frame = page.locator('.react-flow__node[data-id="segment-draft"]');
			await expect(frame).toBeVisible();
			await expect(frame.locator(".react-flow__resize-control")).toHaveCount(8);
			// Rectangle drafts keep the box renderer; only Pen frames use a polygon.
			await expect(frame.locator("svg polygon")).toHaveCount(0);

			// Klik link di canvas: override manual harus melepasnya dari draft.
			await node(chain.connector).click();
			await expect(selectedText).toHaveText(`${selectedBefore - 1} dipilih`);

			// Klik link yang sama lagi: override manual mengembalikannya.
			await node(chain.connector).click();
			await expect(selectedText).toHaveText(`${selectedBefore} dipilih`);

			await dragAndResizeDraftFrame(page, panel, frame);

			// Simpan lalu edit segment yang sama: konsep dan link tersimpan
			// harus muncul kembali sebagai pilihan, termasuk link yang bisa
			// diubah lewat garis koneksinya di canvas.
			await waitForToastsToClear(page);
			await panel.getByRole("button", { name: "Simpan Segmen", exact: true }).click();
			await expect(panel.getByText("1. Segmen 1")).toBeVisible({ timeout: 10_000 });
			await panel.getByRole("button", { name: /^Edit Segmen 1/ }).click();
			await expect(selectedText).toHaveText("3 dipilih");

			await node(chain.connector).click();
			await expect(selectedText).toHaveText("2 dipilih");

			await node(chain.connector).click();
			await expect(selectedText).toHaveText("3 dipilih");

			const edgePath = page.locator(
				`.react-flow__edge[aria-label="Edge from ${chain.left} to ${chain.connector}"] .react-flow__edge-path`,
			);
			if ((await edgePath.count()) > 0) {
				await edgePath.click({ force: true });
				await expect(selectedText).toHaveText("2 dipilih");
				await edgePath.click({ force: true });
				await expect(selectedText).toHaveText("3 dipilih");
			}
		} finally {
			if (configCreated) {
				await deleteTestConfig(page, panel, activeConfigName).catch((error) => {
					console.warn("Canvas test cleanup failed:", error);
				});
			}
		}

		expect(pageErrors).toEqual([]);
	});

	test("Pen: Cancel membuang gambar dan OK membuat segmen", async ({ teacherPage: page }) => {
		test.setTimeout(60_000);
		const pageErrors: string[] = [];
		page.on("dialog", (dialog) => void dialog.accept());
		page.on("pageerror", (error) => pageErrors.push(error.message));

		await page.goto("/dashboard");
		await page.getByText("Topics", { exact: true }).waitFor({ state: "visible" });
		await page.locator("button.interactive.w-full").first().click();

		const mapLink = page.locator('a[href^="/dashboard/goal-map/"]:not([href$="/new"])').first();
		await mapLink.waitFor({ state: "visible", timeout: 15_000 }).catch(() => {});
		test.skip((await mapLink.count()) === 0, "Tidak ada goal map untuk diuji");

		await mapLink.click();
		await page.waitForURL(/\/dashboard\/goal-map\/[^/]+$/);
		await page
			.locator(".react-flow__node")
			.first()
			.waitFor({ state: "visible", timeout: 20_000 });
		await page.waitForTimeout(1500);

		const panel = page.getByRole("complementary", { name: "Panel Tambah Segmen" });
		await openPanel(page, panel);
		const target = await findTextNodeLeftOfPanel(page, await panel.boundingBox());
		test.skip(!target, "Tidak ada konsep di area canvas yang bisa diuji");
		if (!target) return;

		const configName = `Pen Uji ${Date.now()}`;
		let configCreated = false;
		try {
			await createTestConfig(page, panel, configName);
			configCreated = true;

			const overlay = page.getByRole("application", { name: "Frame drawing canvas" });
			const drawAroundTarget = async () => {
				const padding = 45;
				const centerX = target.box.x + target.box.width / 2;
				const centerY = target.box.y + target.box.height / 2;
				// A diamond, not the bounding-box corners, so the test proves the
				// saved outline is a polygon rather than a rectangle.
				for (const point of [
					{ x: centerX, y: target.box.y - padding },
					{ x: target.box.x + target.box.width + padding, y: centerY },
					{ x: centerX, y: target.box.y + target.box.height + padding },
					{ x: target.box.x - padding, y: centerY },
				]) {
					await page.mouse.click(point.x, point.y);
				}
			};

			await page.getByRole("button", { name: "Gambar segmen bebas" }).click();
			await expect(overlay).toBeVisible();
			await drawAroundTarget();
			await page.getByRole("button", { name: "Cancel", exact: true }).click();
			await expect(overlay).toHaveCount(0);
			await expect(panel.getByText("Belum ada segmen di konfigurasi ini.")).toBeVisible();

			await page.getByRole("button", { name: "Gambar segmen bebas" }).click();
			await expect(overlay).toBeVisible();
			await drawAroundTarget();
			await expect(page.getByRole("button", { name: "OK", exact: true })).toBeEnabled();

			// Regresi: tombol Pen yang masih aktif tidak boleh membuang outline.
			await page.getByRole("button", { name: "Gambar segmen bebas" }).click();
			await expect(overlay).toBeVisible();

			await page.getByRole("button", { name: "OK", exact: true }).click();
			await expect(overlay).toHaveCount(0);
			await expect(panel.getByText("1. Segmen 1")).toBeVisible({ timeout: 10_000 });

			const createdFrame = page
				.locator('.react-flow__node[data-id^="segment-frame-"]')
				.first();
			await expect(createdFrame).toBeVisible();
			const outline = createdFrame.locator("svg polygon");
			await expect(outline).toHaveCount(1);
			expect((await outline.getAttribute("points"))?.trim().split(/\s+/)).toHaveLength(4);
			const pointsBefore = (await outline.getAttribute("points"))?.trim() ?? "";

			// Pilih segmen dari panel agar frame tersorot dan handle titik muncul.
			await panel.getByTitle("Tampilkan Segmen 1 di canvas").click();
			const handles = page.locator("[data-segment-polygon-handle]");
			await expect(handles).toHaveCount(4);
			await page.waitForTimeout(500);

			await panel.evaluate((element) => {
				(element as HTMLElement).style.pointerEvents = "none";
			});
			let pointsAfter = "";
			try {
				const frameBefore = await createdFrame.boundingBox();
				expect(frameBefore).not.toBeNull();
				if (!frameBefore) throw new Error("Frame Pen tidak punya bounding box");
				const viewport = page.viewportSize();
				const centerX = frameBefore.x + frameBefore.width / 2;
				const centerY = frameBefore.y + frameBefore.height / 2;

				let chosenHandle: {
					x: number;
					y: number;
					targetX: number;
					targetY: number;
				} | null = null;
				for (let index = 0; index < 4; index += 1) {
					const box = await handles.nth(index).boundingBox();
					if (!box) continue;
					const x = box.x + box.width / 2;
					const y = box.y + box.height / 2;
					const reachable = await page.evaluate(
						({ x, y }) =>
							Boolean(
								document
									.elementFromPoint(x, y)
									?.closest("[data-segment-polygon-handle]"),
							),
						{ x, y },
					);
					if (!reachable) continue;
					const dx = x - centerX;
					const dy = y - centerY;
					const length = Math.hypot(dx, dy);
					if (length === 0) continue;
					const targetX = x + (dx / length) * 48;
					const targetY = y + (dy / length) * 48;
					if (
						!viewport ||
						targetX < 8 ||
						targetX > viewport.width - 8 ||
						targetY < 8 ||
						targetY > viewport.height - 8
					) {
						continue;
					}
					chosenHandle = { x, y, targetX, targetY };
					break;
				}
				expect(chosenHandle).not.toBeNull();
				if (!chosenHandle) throw new Error("Tidak ada handle titik yang bisa diakses");

				const savePolygonResponse = page.waitForResponse(
					(response) =>
						response.request().method() === "POST" &&
						(response.request().postData() ?? "").includes("framePolygon"),
					{ timeout: 10_000 },
				);
				await page.mouse.move(chosenHandle.x, chosenHandle.y);
				await page.mouse.down();
				await page.mouse.move(chosenHandle.targetX, chosenHandle.targetY, {
					steps: 8,
				});
				await page.mouse.up();
				await savePolygonResponse;

				// Titik yang ditarik keluar kotak lama membuat kotak frame ikut membesar.
				await expect
					.poll(async () => {
						const box = await createdFrame.boundingBox();
						if (!box) return 0;
						return box.width + box.height - (frameBefore.width + frameBefore.height);
					})
					.toBeGreaterThan(10);

				pointsAfter = (await outline.getAttribute("points"))?.trim() ?? "";
				expect(pointsAfter).not.toBe(pointsBefore);
			} finally {
				await panel.evaluate((element) => {
					(element as HTMLElement).style.pointerEvents = "";
				});
			}

			// Muat ulang: titik yang digeser harus kembali dari data segmen.
			await page.reload();
			await page
				.locator(".react-flow__node")
				.first()
				.waitFor({ state: "visible", timeout: 20_000 });
			await page.waitForTimeout(1200);
			const reloadedPanel = page.getByRole("complementary", { name: "Panel Tambah Segmen" });
			await openPanel(page, reloadedPanel);
			const configSelect = page.getByRole("combobox").first();
			await configSelect.click();
			await page.getByRole("option", { name: configName, exact: true }).click();
			await expect(configSelect).toContainText(configName);
			await reloadedPanel.getByTitle("Tampilkan Segmen 1 di canvas").click();
			const reloadedFrame = page
				.locator('.react-flow__node[data-id^="segment-frame-"]')
				.first();
			await expect(reloadedFrame).toBeVisible();
			await expect(reloadedFrame.locator("svg polygon")).toHaveAttribute(
				"points",
				pointsAfter,
			);

			await waitForToastsToClear(page);
			await panel.getByRole("button", { name: "Buka pengelolaan segmen lanjutan" }).click();
			const dialog = page.getByRole("dialog");
			await expect(dialog.getByText("Segmen 1", { exact: false }).first()).toBeVisible();
			await dialog.getByRole("button", { name: "Close" }).click();
			await expect(dialog).toBeHidden();
		} finally {
			if (configCreated) {
				await deleteTestConfig(page, panel, configName).catch((error) => {
					console.warn("Pen test cleanup failed:", error);
				});
			}
		}

		expect(pageErrors).toEqual([]);
	});
});

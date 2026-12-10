import { expect, test } from "./fixtures";

/**
 * Keyboard shortcuts in the teacher's goal-map editor: app hotkeys, dialogs
 * suspending page shortcuts, sequences, the cheat sheet, and persisted rebinds.
 */

test("goal-map editor keyboard shortcuts", async ({ teacherPage: page }) => {
	test.skip(
		test.info().project.name === "webkit" && process.platform !== "darwin",
		"WebKit on Linux reports a macOS user agent, so Mod labels differ.",
	);

	await page.goto("/dashboard/goal-map/new");
	await page.evaluate(() => localStorage.removeItem("kitbuild:goal-map:hotkeys"));
	await page.reload();

	await expect(page.getByRole("button", { name: "Add concept" }).first()).toBeVisible();
	// The browser may report a macOS user agent even on another host, so read
	// the platform the same way the editor does instead of using process.platform.
	const mod = await page.evaluate(() =>
		/Mac|iPhone|iPad/.test(navigator.userAgent) ? "Meta" : "Control",
	);
	// Hotkey registrations land in a layout effect just after the editor paints.
	await page.bringToFront();
	await page.waitForTimeout(1500);
	await page.locator(".react-flow__pane").click({ position: { x: 20, y: 20 } });

	// + and - zoom the canvas in and out.
	const viewportScale = () =>
		page.locator(".react-flow__viewport").evaluate((element) => {
			const matrix = new DOMMatrixReadOnly(getComputedStyle(element).transform);
			return matrix.a;
		});
	const initialScale = await viewportScale();
	const zoomPercent = page.locator('[data-testid="zoom-percent"]:visible');
	const initialPercent = (await zoomPercent.innerText()).trim();
	await page.keyboard.press("Shift+Equal");
	await page.waitForTimeout(400);
	const zoomedInScale = await viewportScale();
	expect(zoomedInScale).toBeGreaterThan(initialScale);
	await expect(zoomPercent).not.toHaveText(initialPercent);
	await expect(zoomPercent).toHaveAttribute("data-zoomed", "true");
	await page.keyboard.press("Minus");
	await page.waitForTimeout(400);
	expect(await viewportScale()).toBeLessThan(zoomedInScale);
	await page.keyboard.press("0");
	await page.waitForTimeout(400);
	expect(await viewportScale()).toBeCloseTo(1, 2);
	await expect(zoomPercent).toHaveText("100%");
	await expect(zoomPercent).toHaveAttribute("data-zoomed", "false");

	// E opens the concept dialog.
	await page.keyboard.press("e");
	await expect(page.getByRole("dialog")).toBeVisible();
	await expect(page.getByRole("heading", { name: "Add Concept" })).toBeVisible();

	// The dialog's exclusive scope suspends page shortcuts: L must not open
	// the link dialog behind the concept dialog.
	await page.getByRole("button", { name: "Cancel" }).focus();
	await page.keyboard.press("l");
	await page.waitForTimeout(300);
	await expect(page.getByRole("dialog")).toHaveCount(1);
	await expect(page.getByRole("heading", { name: "Add Concept" })).toBeVisible();

	// The dialog owns the label; submit it through the normal button.
	const label = page.getByRole("dialog").getByLabel("Label");
	await label.fill("Node dari shortcut");
	await page.getByRole("dialog").getByRole("button", { name: "Add Concept" }).click();
	await expect(page.getByRole("dialog")).toBeHidden();
	await expect(page.getByText("Node dari shortcut")).toBeVisible();

	// L then Escape opens and closes the link dialog.
	await page.keyboard.press("l");
	await expect(page.getByRole("heading", { name: "Add Link" })).toBeVisible();
	await page.keyboard.press("Escape");
	await expect(page.getByRole("dialog")).toBeHidden();

	// G G wraps the selected node in a frame.
	await page.getByText("Node dari shortcut").click();
	await page.keyboard.press("g");
	await page.keyboard.press("g");
	await expect(page.getByText("Frame created")).toBeVisible();
	await expect(page.getByText("Frame 1", { exact: true })).toBeVisible();

	// Mod+/ opens the cheat sheet.
	await page.keyboard.press(`${mod}+/`);
	await expect(page.getByRole("heading", { name: "Pintasan keyboard" })).toBeVisible();
	const saveRow = page.locator('[data-shortcut="map.save"]');
	const initialSaveLabel = (await saveRow.locator("kbd").innerText()).trim();
	expect(initialSaveLabel).not.toBe("");
	expect(initialSaveLabel).not.toBe("Tekan tombol…");

	// A conflicting binding is rejected with the owning command's name.
	await saveRow.getByRole("button", { name: "Ubah" }).click();
	await page.keyboard.press("e");
	await expect(saveRow.getByRole("alert")).toContainText("Sudah dipakai oleh Tambah konsep.");
	await page.keyboard.press("Escape");
	await expect(saveRow.locator("kbd")).toHaveText(initialSaveLabel);

	// Rebind Save, then use the new binding.
	await saveRow.getByRole("button", { name: "Ubah" }).click();
	await page.keyboard.press(`${mod}+Shift+S`);
	const customSaveLabel = (await saveRow.locator("kbd").innerText()).trim();
	expect(customSaveLabel).not.toBe(initialSaveLabel);
	const stored = await page.evaluate(() => localStorage.getItem("kitbuild:goal-map:hotkeys"));
	expect(stored).toContain('"map.save":"Mod+Shift+S"');

	// The custom binding survives a reload.
	await page.reload();
	await expect(page.getByRole("button", { name: "Add concept" }).first()).toBeVisible();
	await page.waitForTimeout(1500);
	await page.keyboard.press(`${mod}+/`);
	await expect(page.getByRole("heading", { name: "Pintasan keyboard" })).toBeVisible();
	await expect(page.locator('[data-shortcut="map.save"]').locator("kbd")).toHaveText(
		customSaveLabel,
	);
	await page.keyboard.press("Escape");
	await expect(page.getByRole("heading", { name: "Pintasan keyboard" })).toBeHidden();

	await page.keyboard.press(`${mod}+Shift+S`);
	await expect(page.getByRole("heading", { name: "Save As…" })).toBeVisible();
	await page.keyboard.press("Escape");
	await expect(page.getByRole("heading", { name: "Save As…" })).toBeHidden();

	// Reset all bindings and confirm Save is back to its default label.
	await page.keyboard.press(`${mod}+/`);
	await expect(page.getByRole("heading", { name: "Pintasan keyboard" })).toBeVisible();
	await page.getByRole("button", { name: "Reset semua" }).click();
	await expect(page.locator('[data-shortcut="map.save"]').locator("kbd")).toHaveText(
		initialSaveLabel,
	);
	await page.keyboard.press("Escape");

	// Holding Mod reveals the hint bar.
	const hintBar = page.locator("div.pointer-events-none").filter({ hasText: "Simpan" }).first();
	await page.keyboard.down(mod);
	await expect(hintBar).toBeVisible();
	await expect(hintBar.locator("kbd")).not.toHaveCount(0);
	await page.keyboard.up(mod);
	await expect(hintBar).toBeHidden();
});

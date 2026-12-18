import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import type * as React from "react";
import { describe, expect, it, vi } from "vite-plus/test";

import { SegmentFilterBar } from "@/components/segment-filter-bar";

const segments = [
	{ id: "a", name: "Dasar Jaringan", color: "#dc2626" },
	{ id: "b", name: "Alamat & Nama", color: "#d97706" },
];

function Fixture({ onExit, leading }: { onExit?: () => void; leading?: React.ReactNode }) {
	const [selectedIds, setSelectedIds] = useState<string[]>(["a"]);
	return (
		<SegmentFilterBar
			segments={segments}
			selectedIds={selectedIds}
			leading={leading}
			onToggle={(segmentId) =>
				setSelectedIds((prev) =>
					prev.includes(segmentId)
						? prev.filter((id) => id !== segmentId)
						: [...prev, segmentId],
				)
			}
			onSelectAll={() => setSelectedIds([])}
			segmentTitle="Add or remove this segment"
			onExit={onExit}
		/>
	);
}

describe("SegmentFilterBar", () => {
	it("mempertahankan beberapa segmen terpilih sekaligus", async () => {
		const user = userEvent.setup();
		render(<Fixture />);

		const first = screen.getByRole("button", { name: /1\. Dasar Jaringan/ });
		const second = screen.getByRole("button", { name: /2\. Alamat & Nama/ });
		expect(first.getAttribute("aria-pressed")).toBe("true");
		expect(second.getAttribute("aria-pressed")).toBe("false");

		await user.click(second);
		expect(first.getAttribute("aria-pressed")).toBe("true");
		expect(second.getAttribute("aria-pressed")).toBe("true");

		await user.click(first);
		expect(first.getAttribute("aria-pressed")).toBe("false");
		expect(second.getAttribute("aria-pressed")).toBe("true");

		await user.click(screen.getByRole("button", { name: "Semua" }));
		expect(second.getAttribute("aria-pressed")).toBe("false");
		expect(screen.getByRole("button", { name: "Semua" }).getAttribute("aria-pressed")).toBe(
			"true",
		);
	});

	it("menampilkan segmen anak dengan nomor bertingkat", () => {
		render(
			<SegmentFilterBar
				segments={[
					{ id: "a", name: "Dasar", color: "#dc2626" },
					{ id: "a1", parentId: "a", name: "Dasar 1", color: "#2563eb" },
					{ id: "b", name: "Lanjut", color: "#d97706" },
				]}
				selectedIds={[]}
				onToggle={vi.fn<() => void>()}
				onSelectAll={vi.fn<() => void>()}
				segmentTitle="Add or remove this segment"
			/>,
		);

		expect(screen.getByRole("button", { name: "1. Dasar" })).not.toBeNull();
		expect(screen.getByRole("button", { name: "1.1. Dasar 1" })).not.toBeNull();
		expect(screen.getByRole("button", { name: "2. Lanjut" })).not.toBeNull();
	});

	it("menampilkan kontrol tambahan sebelum pill segmen", () => {
		render(<Fixture leading={<span>Konfigurasi</span>} />);

		expect(screen.getByText("Konfigurasi")).not.toBeNull();
	});

	it("hanya menampilkan Exit Review di mode review", () => {
		const onExit = vi.fn<() => void>();
		const { rerender } = render(<Fixture onExit={onExit} />);
		expect(screen.getByRole("button", { name: "Exit Review" })).not.toBeNull();

		rerender(<Fixture />);
		expect(screen.queryByRole("button", { name: "Exit Review" })).toBeNull();
	});
});

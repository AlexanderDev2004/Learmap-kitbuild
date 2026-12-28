#!/usr/bin/env python3
"""Generate the thesis diagrams into figures/ (Gambar 2.1-2.3, 2.9, 3.1)."""

from __future__ import annotations

import os

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import FancyArrowPatch, FancyBboxPatch

BASE = os.path.dirname(os.path.abspath(__file__))
FIG = os.path.join(BASE, "figures")
os.makedirs(FIG, exist_ok=True)

INK = "#1e293b"
MUTED = "#475569"
LINE = "#94a3b8"
FILL = "#f8fafc"
BORDER = "#cbd5e1"

P_COLORS = {"P1": "#dc2626", "P2": "#d97706", "P3": "#16a34a", "P4": "#0d9488"}
D_COLORS = {"D1": "#2563eb", "D2": "#0891b2", "D3": "#9333ea", "D4": "#db2777"}

plt.rcParams.update({"font.family": "DejaVu Sans", "font.size": 10})


def blend(hex_color: str, factor: float) -> str:
    h = hex_color.lstrip("#")
    r, g, b = (int(h[i : i + 2], 16) for i in (0, 2, 4))
    r = int(r + (255 - r) * factor)
    g = int(g + (255 - g) * factor)
    b = int(b + (255 - b) * factor)
    return f"#{r:02x}{g:02x}{b:02x}"


def flow_box(ax, x, y, w, h, title, lines=None, fill=FILL, edge=BORDER, title_size=10.5,
             body_size=8.8, title_color=INK, body_color=MUTED, lw=1.0, align="center"):
    patch = FancyBboxPatch(
        (x, y), w, h, boxstyle="round,pad=0,rounding_size=0.018",
        facecolor=fill, edgecolor=edge, linewidth=lw, transform=ax.transAxes, zorder=2,
    )
    ax.add_patch(patch)
    title_lines = [title] if isinstance(title, str) else list(title)
    lines = lines or []
    ax_h_in = ax.get_position().height * ax.figure.get_size_inches()[1]
    title_line = (title_size * 1.45 / 72) / ax_h_in
    step = (body_size * 1.45 / 72) / ax_h_in
    block_h = len(title_lines) * title_line + len(lines) * step
    top = y + h / 2 + block_h / 2
    tx = x + w / 2 if align == "center" else x + 0.015
    for i, t in enumerate(title_lines):
        ax.text(tx, top - i * title_line, t, ha=align, va="top", fontsize=title_size,
                fontweight="bold", color=title_color, transform=ax.transAxes, zorder=3)
    body_y = top - len(title_lines) * title_line - 0.02 / ax_h_in
    for i, line in enumerate(lines):
        ax.text(tx, body_y - i * step, line, ha=align, va="top", fontsize=body_size,
                color=body_color, transform=ax.transAxes, zorder=3)


def arrow(ax, x1, y1, x2, y2, color="#475569", rad=0.0, lw=1.3, style="-|>"):
    arr = FancyArrowPatch(
        (x1, y1), (x2, y2), arrowstyle=style, mutation_scale=12,
        connectionstyle=f"arc3,rad={rad}", color=color, linewidth=lw,
        transform=ax.transAxes, zorder=1, shrinkA=0, shrinkB=0,
    )
    ax.add_patch(arr)


def save(fig, name):
    path = os.path.join(FIG, name)
    fig.savefig(path, dpi=220, bbox_inches="tight", pad_inches=0.06, facecolor="white")
    plt.close(fig)
    print("wrote", os.path.relpath(path))


# ---------------------------------------------------------------- Gambar 2.1
def fig_siklus():
    fig = plt.figure(figsize=(8.0, 2.9))
    ax = fig.add_axes((0, 0, 1, 1))
    ax.set_xlim(0, 1)
    ax.set_ylim(0, 1)
    ax.axis("off")

    boxes = [
        ("1. Guru / ahli materi", ["Menyusun goal map", "13 konsep · 14 proposisi"], "#e0f2fe", "#0369a1"),
        ("2. Sistem LearnMap", ["Membangkitkan kit", "simpul konsep +", "kata penghubung"], "#ede9fe", "#6d28d9"),
        ("3. Siswa", ["Merekonstruksi", "learner map", "menyusun proposisi"], "#dcfce7", "#15803d"),
        ("4. Sistem LearnMap", ["Diagnosis proposisi", "correct · missing", "excessive"], "#fef3c7", "#b45309"),
    ]
    w, h, y = 0.225, 0.44, 0.38
    xs = [0.01, 0.26, 0.51, 0.76]
    for (title, lines, fill, edge), x in zip(boxes, xs):
        flow_box(ax, x, y, w, h, title, lines, fill=fill, edge=edge, title_size=9.8,
                 body_size=8.8, title_color=INK, lw=1.3)
    for i in range(3):
        arrow(ax, xs[i] + w + 0.004, y + h / 2, xs[i + 1] - 0.004, y + h / 2, lw=1.6)
    # feedback loop: box 4 -> under the boxes -> box 1
    x4 = xs[3] + w / 2
    x1 = xs[0] + w / 2
    loop_y = 0.16
    ax.plot([x4, x4], [y, loop_y], color="#475569", lw=1.4, transform=ax.transAxes, zorder=1)
    ax.plot([x4, x1], [loop_y, loop_y], color="#475569", lw=1.4, transform=ax.transAxes, zorder=1)
    arrow(ax, x1, loop_y, x1, y - 0.004, lw=1.4)
    ax.text(0.5, 0.07, "Umpan balik untuk guru dan siswa", ha="center", va="center",
            fontsize=9.0, color=MUTED, style="italic")
    save(fig, "fig-siklus-kitbuild.png")


# ---------------------------------------------------------------- Gambar 2.2
NODES = {
    "rantai-makanan": ("Rantai Makanan", 850, 40),
    "produsen": ("Produsen", 200, 240),
    "konsumen": ("Konsumen", 700, 240),
    "pengurai": ("Pengurai", 1140, 240),
    "aliran-energi": ("Aliran Energi", 1520, 240),
    "tumbuhan": ("Tumbuhan", 60, 440),
    "konsumen-1": ("Konsumen I\n(Herbivora)", 380, 440),
    "konsumen-2": ("Konsumen II\n(Karnivora)", 620, 440),
    "konsumen-3": ("Konsumen III\n(Predator Puncak)", 860, 440),
    "omnivora": ("Omnivora", 1100, 440),
    "bakteri-jamur": ("Bakteri & Jamur", 1340, 440),
    "jaring-makanan": ("Jaring Makanan", 1580, 440),
    "fotosintesis": ("Fotosintesis", 60, 640),
}
EDGES = [
    ("rantai-makanan", "produsen"),
    ("rantai-makanan", "konsumen"),
    ("rantai-makanan", "pengurai"),
    ("rantai-makanan", "aliran-energi"),
    ("produsen", "tumbuhan"),
    ("tumbuhan", "fotosintesis"),
    ("konsumen", "konsumen-1"),
    ("konsumen", "konsumen-2"),
    ("konsumen", "konsumen-3"),
    ("konsumen", "omnivora"),
    ("konsumen-1", "konsumen-2"),
    ("konsumen-2", "konsumen-3"),
    ("pengurai", "bakteri-jamur"),
    ("aliran-energi", "jaring-makanan"),
]
P_MEMBERS = {
    "P1": ["rantai-makanan", "produsen", "tumbuhan", "fotosintesis"],
    "P2": ["konsumen", "konsumen-1", "konsumen-2"],
    "P3": ["konsumen-3", "omnivora"],
    "P4": ["pengurai", "bakteri-jamur", "aliran-energi", "jaring-makanan"],
}
D_MEMBERS = {
    "D1": ["rantai-makanan"],
    "D2": ["produsen", "konsumen", "pengurai", "aliran-energi"],
    "D3": ["tumbuhan", "konsumen-1", "konsumen-2", "konsumen-3", "omnivora", "bakteri-jamur", "jaring-makanan"],
    "D4": ["fotosintesis"],
}
P_LABELS = {
    "P1": "P1 — Pengertian & Produsen",
    "P2": "P2 — Konsumen I & II",
    "P3": "P3 — Predator & Omnivora",
    "P4": "P4 — Pengurai & Aliran Energi",
}
D_LABELS = {
    "D1": "D1 — Level 0",
    "D2": "D2 — Level 1",
    "D3": "D3 — Level 2",
    "D4": "D4 — Level 3",
}


def draw_graph(ax, members, colors, labels, note):
    node_color = {}
    for seg, ids in members.items():
        for nid in ids:
            node_color[nid] = colors[seg]
    for u, v in EDGES:
        x1, y1 = NODES[u][1], NODES[u][2]
        x2, y2 = NODES[v][1], NODES[v][2]
        ax.plot([x1, x2], [y1, y2], color="#94a3b8", linewidth=1.1, zorder=1)
    w, h = 224, 124
    for nid, (label, x, y) in NODES.items():
        color = node_color[nid]
        patch = FancyBboxPatch(
            (x - w / 2, y - h / 2), w, h, boxstyle="round,pad=0,rounding_size=16",
            facecolor=blend(color, 0.84), edgecolor=color, linewidth=1.6, zorder=3,
        )
        ax.add_patch(patch)
        name, _, sub = label.partition("\n")
        if sub:
            ax.text(x, y - 15, name, ha="center", va="center", fontsize=9.8, color=INK, zorder=5)
            ax.text(x, y + 17, sub, ha="center", va="center", fontsize=8.4, color=MUTED, zorder=5)
        else:
            ax.text(x, y, name, ha="center", va="center", fontsize=9.8, color=INK, zorder=5)
    # legend along the bottom
    xs = [-50, 400, 790, 1250]
    for (seg, label), x in zip(labels.items(), xs):
        c = colors[seg]
        ax.add_patch(FancyBboxPatch((x, 775), 34, 28, boxstyle="round,pad=0,rounding_size=6",
                                    facecolor=blend(c, 0.84), edgecolor=c, linewidth=1.4, zorder=3))
        ax.text(x + 48, 789, label, ha="left", va="center", fontsize=9.2, color=INK)
    ax.text(830, 838, note, ha="center", va="center", fontsize=9.0, color=MUTED, style="italic")
    ax.set_xlim(-60, 1720)
    ax.set_ylim(858, -85)
    ax.set_aspect("equal")
    ax.axis("off")


def fig_segmentasi():
    fig, (ax1, ax2) = plt.subplots(2, 1, figsize=(9.5, 10.6))
    draw_graph(
        ax1, P_MEMBERS, P_COLORS, P_LABELS,
        "Segmentasi Topik: disjoint · 4 segmen · koherensi internal 8/14 (57%)",
    )
    ax1.set_title("(a) Segmentasi Topik — segmen terpisah (P1–P4)", loc="left", fontsize=12,
                  fontweight="bold", color=INK, pad=10)
    draw_graph(
        ax2, D_MEMBERS, D_COLORS, D_LABELS,
        "Segmentasi Kedalaman: kumulatif D1 ⊂ D2 ⊂ D3 ⊂ D4 · koherensi internal 2/14 (14%)",
    )
    ax2.set_title("(b) Segmentasi Kedalaman — lapisan kumulatif (D1–D4)", loc="left", fontsize=12,
                  fontweight="bold", color=INK, pad=10)
    fig.tight_layout(h_pad=1.2)
    save(fig, "fig-model-segmentasi.png")


# ---------------------------------------------------------------- Gambar 2.3
def fig_diagnosis():
    fig, axes = plt.subplots(1, 2, figsize=(8.4, 3.5))
    nodes = {
        "rm": ("Rantai Makanan", 50, 84),
        "prod": ("Produsen", 20, 55),
        "kons": ("Konsumen", 80, 55),
        "tumb": ("Tumbuhan", 8, 22),
        "foto": ("Fotosintesis", 40, 22),
        "k1": ("Konsumen I", 86, 22),
    }
    w, h = 26, 13

    def draw_nodes(ax):
        for nid, (label, x, y) in nodes.items():
            ax.add_patch(FancyBboxPatch(
                (x - w / 2, y - h / 2), w, h, boxstyle="round,pad=0,rounding_size=2.2",
                facecolor=FILL, edgecolor="#94a3b8", linewidth=1.1, zorder=3,
            ))
            ax.text(x, y, label, ha="center", va="center", fontsize=8.8, color=INK, zorder=4)

    def edge(ax, a, b, word, color="#475569", ls="-", lw=1.4, offset=(0, 3)):
        x1, y1 = nodes[a][1], nodes[a][2]
        x2, y2 = nodes[b][1], nodes[b][2]
        ax.plot([x1, x2], [y1, y2], color=color, linestyle=ls, linewidth=lw, zorder=1)
        ax.text((x1 + x2) / 2 + offset[0], (y1 + y2) / 2 + offset[1], word, ha="center",
                va="center", fontsize=8.2, color=color,
                bbox=dict(boxstyle="round,pad=0.16", facecolor="white", edgecolor="none", alpha=0.92),
                zorder=2)

    ax_goal, ax_learn = axes
    for ax, title in ((ax_goal, "Goal Map (4 proposisi)"), (ax_learn, "Learner Map (3 correct, 1 excessive)")):
        draw_nodes(ax)
        ax.set_title(title, fontsize=11.5, fontweight="bold", color=INK, pad=6)
        ax.set_xlim(-6, 104)
        ax.set_ylim(0, 96)
        ax.set_aspect("equal")
        ax.axis("off")

    edge(ax_goal, "rm", "prod", "meliputi")
    edge(ax_goal, "prod", "tumb", "yaitu")
    edge(ax_goal, "tumb", "foto", "menghasilkan", offset=(5, 11))
    edge(ax_goal, "kons", "k1", "yaitu")

    edge(ax_learn, "rm", "prod", "meliputi", color="#16a34a")
    edge(ax_learn, "prod", "tumb", "yaitu", color="#16a34a")
    edge(ax_learn, "tumb", "foto", "menghasilkan", color="#dc2626", ls=(0, (4, 3)), lw=1.2, offset=(5, 11))
    edge(ax_learn, "kons", "k1", "yaitu", color="#16a34a")
    edge(ax_learn, "kons", "prod", "yaitu", color="#2563eb", offset=(0, -5))

    # legend + score
    fig.text(0.5, 0.045,
             "Hijau = correct  ·  merah putus-putus = missing  ·  biru = excessive     |     "
             "map score = 3 / 4 × 100% = 75%",
             ha="center", va="center", fontsize=9.2, color=MUTED)
    fig.tight_layout(rect=(0, 0.09, 1, 1), w_pad=2.0)
    save(fig, "fig-diagnosis.png")


# ---------------------------------------------------------------- Gambar 2.9
def fig_kerangka():
    H = 7.0
    gap = 0.36
    fig = plt.figure(figsize=(7.8, H))
    ax = fig.add_axes((0, 0, 1, 1))
    ax.set_xlim(0, 1)
    ax.set_ylim(0, 1)
    ax.axis("off")

    cursor = H

    def take(h_in):
        nonlocal cursor
        cursor -= h_in
        y = cursor / H
        cursor -= gap
        return y

    def box(x, w, h_in, title, lines, fill, edge, **kw):
        y = take(h_in)
        flow_box(ax, x, y, w, h_in / H, title, lines, fill=fill, edge=edge, **kw)
        return y, h_in / H

    y1, h1 = box(0.04, 0.92, 0.55, "Masalah praktis",
                 ["Belum ada pedoman berbasis bukti untuk memotong goal map Kit-Build yang besar"],
                 fill="#fef2f2", edge="#fca5a5", title_size=10.0, body_size=8.6)
    y2, h2 = box(0.04, 0.92, 0.86, "Landasan teori",
                 ["Kit-Build: goal map, kit, learner map, diagnosis proposisi (Hirashima et al., 2015)",
                  "Beban kognitif dan prinsip segmentasi (Sweller et al., 2019; Mayer, 2021; Rey et al., 2019)",
                  "Koherensi lokal dan proposisi lintas segmen sebagai sifat desain segmentasi"],
                 fill="#eff6ff", edge="#93c5fd", title_size=10.0, body_size=8.6)
    y3, h3 = box(0.10, 0.80, 0.55, "Perlakuan: dua model segmentasi pada goal map Rantai Makanan yang sama",
                 ["13 konsep · 14 proposisi · 4 segmen · komponen kit identik · pemetaan kelompok dikunci (pinned)"],
                 fill="#f0fdf4", edge="#86efac", title_size=9.6, body_size=8.6)

    yg = take(1.02)
    hg = 1.02 / H
    flow_box(ax, 0.03, yg, 0.455, hg,
             ["Kelompok Control", "Segmentasi Topik (disjoint)"],
             ["Koherensi internal basis 57%", "Ketersediaan proposisi 3, 7, 10, 14",
              "Fokus: chunk lokal yang koheren"],
             fill=blend(P_COLORS["P2"], 0.86), edge=P_COLORS["P2"], title_size=9.5, body_size=8.4)
    flow_box(ax, 0.515, yg, 0.455, hg,
             ["Kelompok Experiment", "Segmentasi Kedalaman (kumulatif)"],
             ["Koherensi internal basis 14%", "Ketersediaan proposisi 0, 4, 13, 14",
              "Fokus: integrasi lintas lapisan"],
             fill=blend(D_COLORS["D1"], 0.86), edge=D_COLORS["D1"], title_size=9.5, body_size=8.4)

    y5, h5 = box(0.04, 0.92, 0.70, "Proses yang diamati",
                 ["Jumlah segmen dikunjungi · waktu aktivitas segmen · waktu rekonstruksi · map score",
                  "Rincian proposisi correct, missing, dan excessive"],
                 fill="#fefce8", edge="#fde047", title_size=10.0, body_size=8.6)
    y6, h6 = box(0.04, 0.92, 0.55, "Hasil yang diuji",
                 ["H1 posttest & delayed posttest  ·  H2 map score  ·  H3 waktu rekonstruksi  ·  H4 persepsi PU & PEoU"],
                 fill="#faf5ff", edge="#d8b4fe", title_size=10.0, body_size=8.8)

    arrow(ax, 0.50, y1 - 0.002, 0.50, y2 + h2 + 0.002)
    arrow(ax, 0.50, y2 - 0.002, 0.50, y3 + h3 + 0.002)
    arrow(ax, 0.38, y3 - 0.002, 0.28, yg + hg + 0.002)
    arrow(ax, 0.62, y3 - 0.002, 0.72, yg + hg + 0.002)
    arrow(ax, 0.26, yg - 0.002, 0.44, y5 + h5 + 0.002)
    arrow(ax, 0.74, yg - 0.002, 0.56, y5 + h5 + 0.002)
    arrow(ax, 0.50, y5 - 0.002, 0.50, y6 + h6 + 0.002)
    arrow(ax, 0.50, y6 - 0.002, 0.50, 0.20 / H)

    ax.text(0.5, 0.10 / H, "Rekomendasi model segmentasi yang lebih efektif bagi guru dan perancang pembelajaran",
            ha="center", va="center", fontsize=9.2, color=INK, fontweight="bold")
    save(fig, "fig-kerangka-pemikiran.png")


# ---------------------------------------------------------------- Gambar 3.1
def fig_flowchart():
    fig = plt.figure(figsize=(8.2, 9.6))
    ax = fig.add_axes((0, 0, 1, 1))
    ax.set_xlim(0, 1)
    ax.set_ylim(0, 1)
    ax.axis("off")

    stages = [
        (0.905, 0.075, "1. Studi literatur dan analisis kebutuhan",
         ["Menetapkan masalah penelitian, variabel, dan model segmentasi yang diuji"], "#eff6ff", "#93c5fd"),
        (0.795, 0.075, "2. Perancangan desain, instrumen, dan rencana analisis",
         ["Kuasi-eksperimen dua kelompok · tiga form tes · TAM · kuesioner persepsi"], "#eff6ff", "#93c5fd"),
        (0.655, 0.105, "3. Pengembangan platform LearnMap",
         ["Editor goal map · segmen · kit · kanvas rekonstruksi · diagnosis proposisi · form pretest dan posttest",
          "Kuesioner · cohort · pemetaan kelompok belajar · study lock · Research Dashboard · ekspor data"], "#f5f3ff", "#c4b5fd"),
        (0.535, 0.085, "4. Penyusunan materi dan konfigurasi segmentasi",
         ["Materi Rantai Makanan · goal map 13 konsep, 14 proposisi",
          "Segmentasi Topik dan Segmentasi Kedalaman, masing-masing 4 segmen"], "#f0fdf4", "#86efac"),
        (0.395, 0.105, "5. Validasi ahli, uji coba instrumen, dan pengujian alur",
         ["Validasi guru dan pembimbing · uji coba instrumen 10–15 siswa di luar sampel",
          "Pengujian seed · pilot teknis 2–4 siswa (minimal 1 per kelompok) · verifikasi data",
          "Jika verifikasi gagal, perbaiki dan ulangi pilot dengan assignment baru"], "#fefce8", "#fde047"),
        (0.215, 0.14, "6. Pelaksanaan penelitian",
         ["Seleksi peserta dan pemetaan kelompok (Control → Segmentasi Topik, Experiment → Segmentasi Kedalaman)",
          "Sesi 1: pretest → membaca → rekonstruksi learner map → posttest → kuesioner persepsi dan TAM",
          "Sesi 2: delayed posttest 5 butir, tujuh hari setelah sesi pertama"], "#fff7ed", "#fdba74"),
        (0.045, 0.13, "7. Ekstraksi data, analisis, dan penarikan kesimpulan",
         ["Sheet Analytics · Export Pre/Post Gain · Export Anonymous Dataset · Forms > Results",
          "Analisis statistik (ANCOVA, uji beda, ukuran efek) dan analisis tematik jawaban terbuka",
          "Interpretasi untuk menjawab rumusan masalah dan rekomendasi"], "#fef2f2", "#fca5a5"),
    ]
    for y, h, title, lines, fill, edge in stages:
        flow_box(ax, 0.05, y, 0.90, h, title, lines, fill=fill, edge=edge,
                 title_size=10.2, body_size=8.8, lw=1.2)
    # arrows between consecutive boxes
    for i in range(len(stages) - 1):
        y_top = stages[i][0]
        y_next = stages[i + 1][0] + stages[i + 1][1]
        arrow(ax, 0.50, y_top - 0.002, 0.50, y_next + 0.002, lw=1.4)
    save(fig, "fig-flowchart-tahapan.png")


if __name__ == "__main__":
    fig_siklus()
    fig_segmentasi()
    fig_diagnosis()
    fig_kerangka()
    fig_flowchart()

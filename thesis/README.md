# Skripsi — Bab 1–3 (Sempro)

Naskah Bab 1, Bab 2, dan Bab 3 ditulis dalam bahasa Indonesia mengikuti aturan penulisan
laporan skripsi referensi (`report.pdf`, Dicha Zelianivan Arkana, Politeknik Negeri Malang):

- A4; margin kiri 4 cm, kanan 2,8 cm, atas/bawah 3 cm
- Times New Roman 12 pt (fallback FreeSerif), rata kiri-kanan, indent baris pertama 1 cm, spasi baris 20 pt
- Judul bab `BAB 1.` / `PENDAHULUAN` (16 pt bold, tengah), subbab `1.1.` + judul, sub-subbab `1.1.1.`
- Caption tabel di atas (`Tabel 2.1: ...`), caption gambar di bawah (`Gambar 2.1: ...`)
- Sitasi author–year, `DAFTAR PUSTAKA` alfabetis dengan hanging indent 0,635 cm
- Naskah gabungan: halaman judul, `ABSTRAK` (ii), `DAFTAR ISI` (iii–v), `DAFTAR TABEL` (vi),
  `DAFTAR GAMBAR` (vii), Bab 1–3 mulai halaman 1, dan `DAFTAR PUSTAKA` gabungan

## Isi folder

| File                                           | Keterangan                                                                                                                                           |
| ---------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `bab-1.md`                                     | BAB 1. PENDAHULUAN — 1.1 Latar Belakang s.d. 1.6 Sistematika Penulisan                                                                               |
| `bab-2.md`                                     | BAB 2. LANDASAN TEORI — 2.1 Telaah Pustaka, 2.2 Penelitian Terdahulu, 2.3 Celah Penelitian, 2.4 Kerangka Pemikiran, 2.5 Hipotesis, 2.6 Ringkasan Bab |
| `bab-3.md`                                     | BAB 3. METODOLOGI PENELITIAN — 3.1 Jenis dan Desain Penelitian s.d. 3.13 Ringkasan Bab                                                               |
| `front-matter.md`                              | Sampul, ABSTRAK, dan penanda daftar isi/tabel/gambar untuk naskah gabungan                                                                           |
| `bibliography.md`                              | Daftar pustaka gabungan 31 entri unik (Bab 1–3)                                                                                                      |
| `build.py`                                     | Konverter Markdown → Typst → PDF dan DOCX; membangun bab satuan dan naskah gabungan                                                                  |
| `make_figures.py`                              | Pembuat 5 diagram skripsi (matplotlib) ke `figures/`                                                                                                 |
| `bab-1.typ` / `bab-1.pdf` / `bab-1.docx`       | Hasil build Bab 1 (PDF 12 halaman)                                                                                                                   |
| `bab-2.typ` / `bab-2.pdf` / `bab-2.docx`       | Hasil build Bab 2 (PDF 38 halaman)                                                                                                                   |
| `bab-3.typ` / `bab-3.pdf` / `bab-3.docx`       | Hasil build Bab 3 (PDF 26 halaman)                                                                                                                   |
| `skripsi.md`                                   | Naskah gabungan (dihasilkan otomatis oleh `build.py`)                                                                                                |
| `skripsi.typ` / `skripsi.pdf` / `skripsi.docx` | Naskah gabungan Bab 1–3 (PDF 79 halaman)                                                                                                             |
| `figures/`                                     | 8 screenshot LearnMap terbaru + 5 diagram hasil `make_figures.py`                                                                                    |
| `assets/logo-polinema.png`                     | Logo Politeknik Negeri Malang untuk sampul naskah gabungan                                                                                           |

## Sumber naskah dan pembaruan

Naskah Bab 1–3 disusun dari draf thread **Revisi Bab II**
(`T-01a2749b-53e0-70b2-8aff-e804f37ad23e`) dan diperbarui dengan hasil thread
**Kecukupan data skripsi** (`T-01a2a1c4-0b43-741e-8b7c-699a70021339`):

- Judul dan istilah mengikuti aplikasi terbaru: **Segmentasi Topik** dan **Segmentasi Kedalaman**.
- Pemetaan kelompok pada seed dan contoh assignment: **Grup Control → Segmentasi Topik**,
  **Grup Experiment → Segmentasi Kedalaman**.
- Fitur baru yang masuk ke naskah: Pemetaan kelompok belajar (opsional), study lock setelah
  pre-test pertama (`study_participants`), validasi struktur segmentasi di server, aturan form
  penelitian (form unik per assignment, post-test menunggu learner map), Sheet Analytics dengan
  `Participant Completeness`, **Export Pre/Post Gain**, **Export Anonymous Dataset** (`P001`, ...),
  dan **Research Dashboard** (ringkasan peserta, pre/post, distribusi gain dan N-Gain, skor
  rekonstruksi per segmentasi, durasi per kelompok, Group Comparison).
- Pilot teknis 2–4 siswa (minimal satu per kelompok) dan verifikasi data mengikuti
  Checklist Pilot Penelitian.
- Penomoran tabel dan gambar dirapikan mengikuti urutan kemunculan: Tabel 2.1 (karakteristik
  segmentasi), Tabel 2.2 (perbandingan penelitian terdahulu), Gambar 3.1 (Sheet Analytics),
  Gambar 3.2 (Export Pre/Post Gain), Gambar 3.3 (diagram alir tahapan), Gambar 3.4 (study lock).

## Gambar

Screenshot LearnMap terbaru sudah ada di `figures/`:

| Gambar     | File                                         | Sumber                              |
| ---------- | -------------------------------------------- | ----------------------------------- |
| Gambar 2.4 | `fig-learnmap-create-assignment.png`         | `create-assignment-mapping.png`     |
| Gambar 2.5 | `fig-learnmap-edit-segmentation.png`         | `edit-segmentation-mapped.png`      |
| Gambar 2.6 | `fig-learnmap-assignment-detail.png`         | `assignment-detail-mapped.png`      |
| Gambar 2.7 | `fig-learnmap-research-dashboard.jpg`        | `research-dashboard-top.jpg`        |
| Gambar 2.8 | `fig-learnmap-research-dashboard-charts.jpg` | `research-dashboard-charts.jpg`     |
| Gambar 3.1 | `fig-learnmap-sheet-analytics.jpg`           | `study-sheet-completeness.jpg`      |
| Gambar 3.2 | `fig-learnmap-export-prepost-gain.jpg`       | `analytics-prepost-gain-button.jpg` |
| Gambar 3.4 | `fig-learnmap-study-lock.jpg`                | `study-lock-assignment.jpg`         |

Lima diagram dibuat ulang oleh `make_figures.py` ke `figures/`:
`fig-siklus-kitbuild.png` (Gambar 2.1), `fig-model-segmentasi.png` (Gambar 2.2),
`fig-diagnosis.png` (Gambar 2.3), `fig-kerangka-pemikiran.png` (Gambar 2.9), dan
`fig-flowchart-tahapan.png` (Gambar 3.3). Kelimanya sudah tertanam di PDF dan DOCX.

## Build ulang

```bash
pip install typst python-docx matplotlib
python make_figures.py     # buat ulang 5 diagram di figures/
python build.py            # build bab-1..3 dan naskah gabungan skripsi.*
python build.py --combined # hanya naskah gabungan
python build.py bab-2.md   # build satu file
```

`skripsi.md` dihasilkan otomatis dari `front-matter.md` + `bab-1.md` + `bab-2.md` +
`bab-3.md` + `bibliography.md`; edit file bab, bukan `skripsi.md`. PDF dihasilkan dari
`.typ` memakai Typst; DOCX dihasilkan langsung dari Markdown memakai `python-docx`
dengan layout yang sama (A4, margin 4/2,8/3/3 cm, Times New Roman 12 pt, spasi 1,5,
tabel bergaris horizontal, caption, nomor halaman, dan DAFTAR PUSTAKA di halaman baru).
Naskah gabungan memakai penomoran halaman Romawi untuk front matter dan Arab untuk isi.
Daftar isi, daftar tabel, dan daftar gambar di DOCX memakai field TOC yang diperbarui
otomatis saat dokumen dibuka di Word.

## Daftar pustaka

Bab 1 mengutip 25 entri, Bab 2 mengutip 25 entri, dan Bab 3 mengutip 7 entri metode.
`bibliography.md` berisi 31 entri unik hasil penggabungan, dipakai sebagai daftar pustaka
naskah gabungan.

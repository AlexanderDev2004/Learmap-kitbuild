# LearnMap

A modern reimplementation of the [KitBuild Concept Map](https://collab.kit-build.net/) platform using contemporary web technologies. Originally built as part of a bachelor thesis.

---

## What is LearnMap?

LearnMap is a modern, researcher-friendly reimplementation of the KitBuild Concept Map platform originally developed by the [Learning Engineering Laboratory at Hiroshima University](https://lel.main.jp/kb/).

The original system (operational since 2009) pioneered automatic diagnosis of concept maps for formative assessment. This reimplementation aims to:

- Provide a cleaner, more accessible interface for researchers and educators. Everything is managed in a single place: pre-test, post-test, delayed-test, questionnaires â€” no external platforms like Google Forms needed.
- Run on modern web infrastructure (Cloudflare Workers + Turso/LibSQL). No VPS required to deploy.

All core assessment methods â€” automatic map diagnosis, kit generation algorithms, feedback frameworks â€” come directly from the original KitBuild research. This reimplementation **does not** introduce new pedagogical approaches; it reimplements the proven ones in a more maintainable, extensible form. All credits belong to the original researchers.

---

## About KitBuild

KitBuild is a pedagogical approach developed by Tsukasa Hirashima and colleagues at Hiroshima University. The original system has been used across 1700+ institutions worldwide for:

- Automatic diagnosis of student understanding through concept map reconstruction
- Formative assessment in large classroom settings
- Visualizing gaps between instructor expectations and student comprehension

### Original System

- Live System: [collab.kit-build.net](https://collab.kit-build.net/)
- Homepage: [lel.main.jp/kb](https://lel.main.jp/kb)

### Foundational Research

The KitBuild methodology is backed by extensive peer-reviewed research:

| Paper                                                                                                                                   | Authors             | Year |
| --------------------------------------------------------------------------------------------------------------------------------------- | ------------------- | ---- |
| [Framework of Kit-Build Concept Map for Automatic Diagnosis](https://telrp.springeropen.com/articles/10.1186/s41039-015-0018-9)         | Hirashima et al.    | 2015 |
| [The Practical Use of Kit-Build Concept Map on Formative Assessment](https://telrp.springeropen.com/articles/10.1186/s41039-017-0060-x) | Pailai et al.       | 2017 |
| [Collaborative Concept Mapping with Reciprocal Kit-Build](https://link.springer.com/article/10.1186/s41039-020-00136-6)                 | Hayashi & Hirashima | 2020 |
| [Evaluating the Kit-Build Process Using Sub-Map Scoring](https://rptel.apsce.net/index.php/RPTEL/article/view/2024-19021)               | Rismanto et al.     | 2024 |

---

## How It Works

The KitBuild method follows a 4-step cycle:

1. Goal Map: Instructor creates an expert concept map showing correct relationships
2. Kit Generation: System disassembles the goal map into components (concepts + links)
3. Reconstruction: Students rebuild the map from the kit, demonstrating their understanding
4. Automatic Diagnosis: System compares student maps against the goal map and identifies misconceptions

This approach reduces cognitive load on students (no need to invent terminology) while giving instructors precise, actionable data about understanding gaps.

---

## Research Focus

LearnMap is built for a thesis experiment comparing **two segmentation models** for Kit-Build concept maps:

| Model                    | Description                                                                                                                                                                        |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Paragraph Segmentation   | The concept map is segmented following the paragraph structure of the learning material (disjoint chunks).                                                                         |
| Depth-Topic Segmentation | The map is segmented into cumulative depth layers: each segment keeps every concept up to its depth (general concepts toward more specific ones), so the map grows layer by layer. |

Grounded in segmentation theory (Schneider et al., 2021), which applies Mayer's Segmenting Principle to concept maps: meaningful, coherent segmentation can reduce cognitive load and improve learning outcomes.

The two models above are the thesis presets. More generally, a goal map can hold several named **segment configurations**, each with its own segments and frames. This lets an instructor compare arbitrary groupings (for example `Gmap 1 - Segmentasi 1` vs `Gmap 1 - Segmentasi 2`) without changing the underlying map.

Assignments can map the **experiment** and **control** study groups to two different configurations. When both groups are mapped, both groups build the concept map, each through its mapped configuration, and the student chooser is skipped. Without a group mapping, the legacy offer stays available: the experiment group builds the map and the control group writes a summary.

For a thesis assignment, map one group to a topic design and the other to a
cumulative depth design. The server validates both configurations against the
goal map, requires distinct fresh pre/post forms available to both groups, and
freezes the group and configuration when a student submits the pre-test. After
that first submission, the mapping, forms, segments, and configuration names
cannot change; create a new assignment to run another design. Pre-test-only
students keep their test scores, and Sheet Analytics and the pre/post gain
export include a participant completeness status (`complete`, `missing_map`,
`missing_post_test`, `not_started`, or `possible_dropout` after the deadline).

### Segment labels in the student kit

Student kits show the chosen configuration's segments as numbered pills with
the segment's color and name (for example `1. Pengertian & Produsen`). With
**Full Kit-Build**, there is no segment bar and students work on the whole map.
The Analyzer records the configuration each learner worked through, and its
metrics page breaks results down by configuration (including Full).

**Measured variables:** pretest, posttest, map score (learner map vs goal map match), completion time, and student perception questionnaire. Sub-Map Scoring (SMS) and build-order analysis are deliberately **not** used.

### Thesis data exports

Every submitted attempt is stored separately, so a learner who tries both
segment configurations (or repeats one) keeps each attempt's map, diagnosis,
score, treatment, and segment timing. Static Analyzer lists each attempt
(configuration + attempt number) and its CSV/JSON export includes the map
score, correct/missing/excessive links, build and segment time, configuration
selection mode (`full`/`pinned`/`chosen`), attempt timestamps, pre/post/delayed
tests, questionnaire mean, and TAM PU/PEoU means. Sheet Analytics shows the same
variables in one research sheet with attempt ID, configuration, selection mode,
dates, and its own CSV export; targeted students who never started keep a row.
Forms > View Results exports every response (not only the first page) with
student ID, assignment ID, study group, condition, segmentation, score, and
readable answers. New responses store the assignment that owns the form; legacy
responses are attributed only when the form belongs to a single assignment.
Form responses are stored per learner and form, while map attempts are per
attempt: when a learner has several attempts, the same pre/post/delayed/
questionnaire/TAM results repeat on each attempt row so the file can be
analyzed per attempt without extra joins. The Static Analyzer toolbar also
exports a one-row-per-student pre/post gain CSV with raw gain, Hake normalized
gain, delayed gain, segmentation, and participant completeness. The Metrics
page adds a Research Dashboard comparing Control vs Experiment: average
pre-test/post-test scores, raw gain and normalized gain distributions,
reconstruction score per segmentation, average durations, and participant
completeness counts. Its **Export Anonymous Dataset** action downloads one row
per participant without names, emails, student IDs, or user IDs, using
sequential participant codes instead.

---

## Features

LearnMap reimplements the core KitBuild workflow with modern tooling:

| Feature                  | Description                                                                                                     |
| ------------------------ | --------------------------------------------------------------------------------------------------------------- |
| Concept Map Editor       | Visual editor for creating goal maps with bi-directional/multi-link support                                     |
| Automatic Kit Generation | Disassembles goal maps into student-ready activity kits                                                         |
| Map Diagnosis            | Automatic comparison of learner maps against goal maps                                                          |
| Segmentation             | Multiple named configurations per goal map, each with ordered segments; Paragraph and Depth-Topic presets       |
| Visual Grouping (Frames) | Rectangle frames from selected nodes or free-form Pen outlines; saved as visual frames or segments              |
| Guided Segment Builder   | Right-side **Tambah Segmen** panel with name, color, concepts, automatic links, generated frame, and batch save |
| Student Choice           | After the pre-test, students choose Full Kit-Build or an offered configuration; teachers can pin one instead    |
| Extended Assessments     | Quiz builder for MCQ, text, and Likert-scale questions (research extension)                                     |
| Aiken Import/Export      | Import and export assessment questions in the Moodle [Aiken format](https://docs.moodle.org/en/Aiken_format)    |
| Answer Review Control    | Teachers toggle "Show Answer" so students see which questions they missed after submission                      |
| Assignment Management    | Deadlines, time limits, access controls, and per-assignment associated forms (pretest/posttest/questionnaire)   |
| Research Dashboard       | Analytics sheets with per-configuration and per-attempt breakdown, student-level results, and exportable CSV    |
| Feedback System          | Targeted feedback based on diagnosis results                                                                    |

### Segments, configurations, and frames

- **Configuration** is a named segmentation design for one goal map. A map can
  have several configurations (for example `Gmap 1 - Segmentasi 1` and
  `Gmap 1 - Segmentasi 2`), each with its own ordered segments. The active
  configuration is shown in the right-side **Segmen** panel; the advanced
  **Segments** dialog creates, renames, duplicates, and deletes them.
- **Segment** is one ordered unit inside a configuration. It has a name, color,
  member concepts and links, and a frame whose bounds can be moved or resized.
  Students work through the segments in order, or take the whole map as a
  **Full Kit-Build** when the assignment offers it. Select a frame on the canvas
  to edit it in place: drag the box to move it, drag any of its eight handles to
  resize, drag the round handle above the top edge to rotate it (hold Shift for
  15° steps), double-click the label to rename, pick a color from the palette,
  or lock it so accidental drags cannot move it. The angle is saved on the
  segment, so the box keeps its width and height while it turns, and the resize
  handles follow the rotated outline.
- **Frame** is the visual boundary around a segment. The **Frame** button wraps
  selected nodes in a rectangle; **Pen** draws a free-form outline. A frame made
  with **Frame** stays visual until you turn it into a segment from the advanced
  dialog. A Pen drawing becomes a segment when you press **OK**, using the
  concepts inside the outline; **Cancel** or Escape discards the drawing.
  Rectangle and free-form frames are both saved and survive reloads.

### Guided Tambah Segmen panel

For the normal teacher/admin flow, open the **Segmen** panel on the right side
of the goal map editor:

1. Press **Tambah Segmen**. The panel shows the active configuration and a
   default name such as `Segmen 1`; change the name and color if needed.
2. Click concepts on the canvas to add or remove them. Selected concepts and
   links get a primary ring, a check badge, and a bold label so the canvas
   matches the **Komponen segmen** list, where each item has a pencil to edit
   it. Links between selected concepts are included automatically; click a
   link on the canvas to toggle it.
3. A frame preview follows the selection. Drag or resize it to adjust the
   bounds that will be saved.
4. Press **Tambah ke Daftar** to stage more than one segment, then **Simpan
   Segmen** to save the batch. **Batal** discards the draft.
5. Saved segments appear below the form with reorder, edit, focus, and delete
   controls. Child segments sit nested under their parent (labeled `1.1`,
   `1.2`, …) behind a guide line, and the chevron on a parent hides or shows
   its children. The per-segment action buttons appear when a row is hovered
   or focused, so names keep the full width of the list. If a concept already
   belongs to another segment, the panel asks **Pindahkan** or **Batal** before
   moving it.

Segment edits share the editor's undo history with map edits: `Mod+Z` undoes the
last action, whether it moved a frame, changed membership, reordered, or locked
a segment, and `Mod+Shift+Z` (or `Mod+Y`) redoes it. Deleting a segment is final;
it is not added to that history.

The gear icon in the panel opens the advanced **Segments** dialog for
configuration CRUD, Auto Depth-Topic, and importing canvas frames. A
configuration used by a live assignment shows a warning; duplicate it instead
of changing a running treatment.

### Forms: Aiken format and Show Answer

- Forms support multiple choice, short answer, and Likert-scale questions.
  Teachers can import/export questions in the Aiken format for round-tripping
  with Moodle or plain-text question banks.
- On an assignment, the teacher decides whether students may review their
  answers. With **Show Answer** enabled, a student's result page lists each
  question with their answer marked wrong and the correct answer shown below
  it; when disabled, students only see their score.

## Workflow Guide: from Goal Map to Assignment

A complete Kit-Build activity is built in four stages. Everything below is done
from the teacher/admin dashboard (`alex@kitbuild.mail` in the demo data).

### 1. Topic and Goal Map (`/dashboard/goal-map`)

1. Create the reading material first if you have one: open a goal map (or a
   new one) and press **Material** in the editor toolbar to paste or upload
   (`.txt` / `.md`) the reading text students will read.
2. Build the map: **Concept** adds concept nodes, **Link** adds linking words
   and connects two nodes (bi-directional and multi-link are supported).
3. Press **Save** and pick the topic and map name in the _Save Asâ€¦_ dialog.
   Saving the goal map also stores its segments.

### 2. Segmentation (`Segmen` panel and `Segments` dialog)

Start with the guided **Segmen** panel on the right side of the editor (see
[Segments, configurations, and frames](#segments-configurations-and-frames)).
Choose the active configuration, then create segments with **Tambah Segmen**;
the frame is generated from the concepts you select and can be dragged or
resized before saving. Use the advanced **Segments** dialog for configuration
CRUD, Auto Depth-Topic, and bulk import:

- **Paragraph model** â€” press _Add Segment_, give it a name, choose the
  **Paragraf (manual)** type, pick a color, then tick which nodes belong to it.
  Create one segment per paragraph of the reading material.
- **Depth-Topic model** â€” choose the **Depth-Topic (kedalaman topik)** type.
  Segments follow the depth levels of the topic hierarchy (core concept → main concepts → details) and are cumulative: each segment keeps every concept up to its level, so D2 includes D1, D3 includes D1–D2, and so on. In the thesis seed, the frame marks only the new layer; auto-generated segments auto-fit their cumulative concept set, so adjust the frame if you want a new-layer highlight. The dialog can also generate the segments automatically from the map structure.
- **Import Frame** â€” frames you drew in the editor can be converted into
  segments in one go. Pick the segmentation model once in the import dialog
  (Paragraf or Depth-Topic) and it is applied to every imported frame.

Both models can live in the **same goal map** — that is exactly how the
dual-model experiment kit is set up (see the seed script
`scripts/seed/rantai-makanan.ts` for a complete worked example: topic
_Rantai Makanan_, segments P1–P4 = Paragraph, D1–D4 = Depth-Topic).

### 3. Forms (`/dashboard/forms`)

Create the assessments in the form builder:

1. **New Form**, choose the type: `Pre-Test`, `Post-Test`, `Delayed Test`, or
   `Questionnaire`, then **Publish** it when done.
2. Add questions: multiple choice (with correct answer), short answer, or
   Likert scale. For MCQ question banks you can use **Import Aiken** to paste
   an [Aiken format](https://docs.moodle.org/en/Aiken_format) file, and
   **Export Aiken** to hand questions back out.

### 4. Assignment (`/dashboard/assignments`)

Press **Create Assignment** and follow the 4-step wizard:

1. **Basic Information** â€” title, description, and the reading material.
2. **Configuration** â€” pick the goal map, start/end date, and time limit. The
   kit is generated automatically from the goal map when the assignment is
   created.
3. **Procedure** â€” attach the **Pre-Test** (required), **Post-Test**,
   **Delayed Post-Test** (+ delay in days), and the questionnaire; here you can
   also toggle **Show Answer** per form.
4. **Assignment** â€” choose the target cohorts and/or individual students.

At step 2 you can offer one or more configurations and optionally **Full
Kit-Build**, then choose **Dipilih guru (pinned)** or **Siswa memilih**. Both
policies show the chooser after the pre-test: a pinned design is listed first
and the rest of the map's configurations follow, while **Siswa memilih** lists
only the configurations the teacher picked.

Students only see assignments targeted at them (via their cohort membership or
directly), so make sure the students are members of the chosen cohorts
(`/dashboard/users` manages cohorts and members).

### 5. Working as a Student

Student view (`tanaka@kitbuild.mail` in the demo data):

If the assignment offers choices, a configuration chooser appears after the
Pre-Test. Pick **Full Kit-Build** to work on the whole map, or one of the
offered configurations to work through its segments. A configuration the
student already submitted in an earlier attempt is marked **Sudah dikerjakan**
with its attempt count and latest score so the remaining designs are easy to
spot; it can still be chosen again. After submitting, the result page offers a
dropdown of configurations that are not finished yet, so the next attempt can
start on one of them directly.

1. **My Assignments** lists the targeted assignments with the current phase
   badge. Open one to see the four-phase flow:
   **Pre-Test â†’ Kitbuilding â†’ Post-Test â†’ Kuesioner**.
2. **Take Pre-Test** first â€” Kitbuilding stays locked until it is submitted.
3. **Kitbuilding** â€” rebuild the concept map by dragging concepts and
   connecting them with linking words. The segment pills let you work segment
   by segment (this is where Paragraph vs Depth-Topic segmentation is
   experienced). Press **Submit** when done â€” Post-Test unlocks after that.
4. **Post-Test**, then the questionnaire if one is attached.
5. If the teacher enabled **Show Answer**, the result page shows every missed
   question with the correct answer below the student's answer; otherwise only
   the score is shown.

---

## Quick Start (Development)

```bash
# Install dependencies
vp install

# Configure environment
cp .env.example .env
# Edit .env with your credentials

# First time: start the local database, then create the schema and demo data
pnpm run db:server   # keep it running; migrations need it

# In another terminal:
pnpm run db:migrate
pnpm run db:seed

# Start the development server
pnpm run dev
```

`pnpm run dev` is `vp dev`. The dev server starts a small LibSQL-compatible HTTP
server (`scripts/dev/sqlite-server.ts`) automatically when `TURSO_DATABASE_URL`
points at a local endpoint that is not listening yet, so `pnpm run db:server`
only has to be started manually before the first migrate/seed. The Workers
runtime used by `vp dev` cannot open `file:` SQLite URLs, so local development
talks to sqld over HTTP â€” with no Docker and no Turso account. If you prefer a
real sqld instance (Linux/WSL), start Docker first and it will be reused as-is:

```bash
docker compose -f docker-compose.dev.yml up -d
pnpm run dev
```

Visit http://localhost:5173

> Tip: cookies are scoped per host, so you can test two accounts side by side â€”
> sign in as a researcher at `http://localhost:5173` and as a student at
> `http://127.0.0.1:5173`.

### Demo accounts (after `pnpm run db:seed`)

| Role    | Email                | Password   |
| ------- | -------------------- | ---------- |
| Admin   | admin@kitbuild.mail  | admin12345 |
| Admin   | bagas@kitbuild.mail  | bagas12345 |
| Admin   | citra@kitbuild.mail  | citra12345 |
| Teacher | banni@kitbuild.mail  | banni12345 |
| Teacher | helmy@kitbuild.mail  | helmy12345 |
| Teacher | alex@kitbuild.mail   | alex12345  |
| Student | tanaka@kitbuild.mail | demo12345  |
| Student | sari@kitbuild.mail   | demo12345  |
| Student | rudi@kitbuild.mail   | demo12345  |

`db:seed` creates the base accounts above **plus the Rantai Makanan
dual-model experiment kit** â€” the same dataset used on production: the goal
map with 13 concepts and 14 propositions, one kit over it, **eight segments
(P1â€“P4 Paragraf + D1â€“D4 Depth-Topic) each with a pre-modeled frame**, the
Pre-Test / Post-Test / Delayed Test forms, the perception (Kuesioner
Persepsi) and TAM questionnaires, and the assignment "Uji Coba Dua Model
Segmen - Rantai Makanan" wiring them all together. Sign in as
`alex@kitbuild.mail` to inspect the goal map and segments, or as
`tanaka@kitbuild.mail` to work through the segmented flow.

`db:seed:fotosintesis` additionally loads the photosynthesis experiment kit
(two segmentation models in one goal map: Kelompok A = Segmen Paragraf, Kelompok
B = Segmen Depth Topik) with the student accounts above.

For the **15 segmentation test accounts** (8 students in cohort
_Uji Segmen A â€” Paragraf_, 7 in _Uji Segmen B â€” Depth-Topic_), run after
`db:seed`:

```bash
pnpm run db:seed:segment-users
```

Each account signs in with password `segmen12345`
(`para01..para08@kitbuild.mail`, `depth01..depth07@kitbuild.mail`); both
cohorts are added as targets of the "Uji Coba Dua Model Segmen" assignment so
the two segmentation-model groups can be compared.

`db:seed:os` loads the **Sistem Operasi Frame-Pen fixture**: one goal map with
14 concepts and 15 propositions, one kit, and two frame-based configurations
(`Gmap 1 - Segmentasi 1` and `Gmap 1 - Segmentasi 2`). One student-choice
assignment offers Full Kit-Build plus both configurations. The four test
accounts `os01..os04@kitbuild.mail` (password `osdemo12345`) already passed the
pre-test; `os01`, `os02`, and `os03` have submitted attempts for Segmentasi 1,
Segmentasi 2, and Full respectively, while `os04` is untouched so you can try
the chooser yourself.

`db:seed:network` loads the same fixture for **Jaringan Komputer**: one goal map
with 14 concepts and 15 propositions, one kit, and two frame-based configurations
(`Gmap 1 - Segmentasi 1` and `Gmap 1 - Segmentasi 2`). The four accounts
`net01..net04@kitbuild.mail` (password `netdemo12345`) also passed the pre-test;
`net01`, `net02`, and `net03` have submitted attempts for Segmentasi 1,
Segmentasi 2, and Full respectively, while `net04` is untouched for trying the
chooser.

Both fixtures are owned by `alex@kitbuild.mail`. Open the goal map as that
teacher to try the **Tambah Segmen** panel, and use **Pen** with **OK/Cancel**
to draw a free-form frame.

This project is using these tech stack, so check their respective documentations for further information:

- [Tanstack Start](https://tanstack.com/start/latest)
- [Vite+](https://viteplus.dev)
- [Drizzle](https://orm.drizzle.team/)
- [TailwindCSS](https://tailwindcss.com/)
- [Effect](https://effect.website)

---

## Deploying to Cloudflare Workers

Aplikasi ini live di **https://learnmap.alexanderar.com** (Cloudflare Workers),
dengan Worker name `learnmap`, storage gambar di R2 bucket
`learnmap-materials`, dan database di Turso (LibSQL remote).

### Prasyarat

- Akun [Cloudflare](https://dash.cloudflare.com/sign-up) â€” R2 harus sudah
  **diaktifkan** sekali lewat dashboard (menu R2 â†’ Get started), karena
  aktivasi R2 tidak bisa dilakukan lewat API. Tanpa ini `wrangler deploy`
  gagal dengan error `10042`.
- Database [Turso](https://turso.tech) (SQLite di edge).
- Wrangler ter-autentikasi: `npx wrangler login` (OAuth), atau set env
  `CLOUDFLARE_API_TOKEN` + `CLOUDFLARE_ACCOUNT_ID`.

> **Catatan SSR/SPA:** aplikasi berjalan dalam **SPA mode**
> (`tanstackStart({ spa: { enabled: true } })` di `vite.config.ts`).
> Alasannya: plan gratis Workers membatasi CPU 10ms per request dan SSR
> kadang melewatinya (Cloudflare error 1102 "Worker exceeded resource
> limits"). Dengan SPA mode, worker hanya menyajikan aset statis (tanpa
> CPU) dan server function (IO database). Kalau nanti upgrade ke plan
> berbayar, SSR bisa diaktifkan kembali dengan menghapus opsi `spa`.

### 1. Buat Database Turso

```bash
# Install Turso CLI
curl -sSfL https://get.tur.so/install.sh | bash   # macOS/Linux
irm get.tur.so/install.ps1 | iex                   # Windows PowerShell

turso auth login

# Buat database lalu ambil detail koneksinya
turso db create learnmap
turso db show learnmap --url        # -> TURSO_DATABASE_URL
turso db tokens create learnmap     # -> TURSO_AUTH_TOKEN
```

### 2. Set Konfigurasi Production

Yang sudah terpasang di `wrangler.json` (tidak perlu diubah):

- `routes`: custom domain `learnmap.alexanderar.com`
  (`custom_domain: true` â€” wrangler otomatis membuat DNS record di zone
  `alexanderar.com` saat deploy).
- `vars`: `VITE_APP_URL`, `BETTER_AUTH_URL`, `SITE_URL` menunjuk ke
  `https://learnmap.alexanderar.com` (vars ini juga ikut ter-bake ke build
  client oleh @cloudflare/vite-plugin).

### 3. Set Secrets Worker

Secrets di-set langsung ke Worker lewat wrangler (bukan lewat `.env`):

```bash
npx wrangler secret put TURSO_DATABASE_URL   # paste libsql://... turso
npx wrangler secret put TURSO_AUTH_TOKEN     # paste token Turso
npx wrangler secret put BETTER_AUTH_SECRET   # random string min. 32 karakter
```

### 4. Push Schema ke Turso lalu Deploy

> Untuk database production yang **sudah berisi data**, jangan jalankan
> `drizzle-kit push` untuk perubahan segmentasi. Push akan menghapus
> `map_segments.type` sebelum backfill. Ikuti
> [docs/production-segmentation-migration.md](docs/production-segmentation-migration.md):
> `backup → audit → expand → verify → deploy → contract`.

```bash
# Push schema Drizzle ke database Turso production
$env:DATABASE_MODE='remote'
$env:TURSO_DATABASE_URL='libsql://learnmap-xxx.turso.io'
$env:TURSO_AUTH_TOKEN='your-turso-token'
npx drizzle-kit push

# Buat R2 bucket (sekali saja, setelah R2 diaktifkan di dashboard)
npx wrangler r2 bucket create learnmap-materials

# Deploy (menjalankan typecheck + lint + test dulu)
vp run deploy
```

### 5. Seeding Data Production (opsional)

Script seed membaca env file, jadi arahkan seed ke database Turso production
dengan `--env-file=.env.prod` (`DATABASE_MODE=remote`, `TURSO_DATABASE_URL`,
`TURSO_AUTH_TOKEN`) — plus `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, dan
`SITE_URL` production untuk service Auth — lalu jalankan:

```bash
npx tsx --env-file=.env.prod scripts/seed/index.ts   # base accounts + kit Rantai Makanan
npx tsx --env-file=.env.prod scripts/seed/segment-test-users.ts   # 15 akun uji segmen (opsional)
```

### Environment Reference

| Variable             | Type          | Purpose                                     |
| -------------------- | ------------- | ------------------------------------------- |
| `TURSO_DATABASE_URL` | Worker secret | Database connection string                  |
| `TURSO_AUTH_TOKEN`   | Worker secret | Turso authentication                        |
| `BETTER_AUTH_SECRET` | Worker secret | Session signing key (32+ chars)             |
| `BETTER_AUTH_URL`    | wrangler vars | Auth callback URL                           |
| `SITE_URL`           | wrangler vars | Canonical site URL                          |
| `VITE_APP_URL`       | wrangler vars | Base URL yang ter-bake ke client build      |
| `MATERIAL_IMAGES`    | R2 binding    | Image storage bucket (`learnmap-materials`) |

---

---

## Deploying with Docker (self-hosted)

Prefer to run KitBuild on your own server instead of Cloudflare Workers? The Docker image builds the app for a **Bun runtime** and serves it as a regular HTTP server with a local SQLite database and on-disk image storage.

```bash
cp .env.example .env        # then set DATABASE_MODE=local, TURSO_DATABASE_URL=file:/app/data/kitbuild.sqlite
vp run docker:up            # build + start (migrations run automatically)
# â†’ open http://localhost:3000
```

Full instructions â€” including the production setup, environment reference, persistence, and backups â€” are in [docs/docker.md](docs/docker.md).

---

## Attribution

- Original research and algorithms: Tsukasa Hirashima and colleagues
- Original system: [collab.kit-build.net](https://collab.kit-build.net/)

If you use KitBuild for research, please cite the original KitBuild papers to acknowledge the foundational work.

## License

See [LICENSE](./LICENSE)

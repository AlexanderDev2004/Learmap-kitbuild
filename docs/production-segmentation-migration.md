# Production segmentation migration

Production predates Drizzle's migration history and was last deployed on
**2026-11-07**. It is normally managed with `drizzle-kit push`, but running push
first for this change is unsafe: it would drop `map_segments.type` before the
existing segments have been attached to configurations.

Use the phased script instead:

```bash
# Always preview first (read-only)
vpx tsx --env-file=.env.prod scripts/prod/segmentation-migration.ts audit

# Logical JSON backup of every table
vpx tsx --env-file=.env.prod scripts/prod/segmentation-migration.ts backup

# Add tables/columns and backfill. Old app keeps working.
vpx tsx --env-file=.env.prod scripts/prod/segmentation-migration.ts expand --apply

# Assert schema and data integrity
vpx tsx --env-file=.env.prod scripts/prod/segmentation-migration.ts verify
```

Then deploy the new application and smoke-test it. Only after that:

```bash
# Drop map_segments.type. This is irreversible without the backup.
vpx tsx --env-file=.env.prod scripts/prod/segmentation-migration.ts contract --apply
```

## What expand does

- Creates `segment_configs` and `segment_activity`.
- Adds the assignment offer columns, learner configuration columns, and
  `map_segments.config_id`.
- Creates one configuration per live legacy segment type per Goal Map
  (`Segmentasi Paragraf`, `Segmentasi Kedalaman`).
- Attaches every existing segment to its configuration.
- Backfills assignment offers:
    - titles containing `Paragraf` and not `Depth` → that configuration, pinned;
    - titles containing `Depth`/`Kedalaman` and not `Paragraf` → that
      configuration, pinned;
    - titles containing `Dua Model` → every available configuration,
      student-choice;
    - unknown titles → every available configuration; a single option is pinned;
    - maps with no live segments → Full only.
- Backfills existing pinned learner maps. Learner maps with a real multi-option
  choice stay unrecorded and will ask once for a choice on the next open.

Review the `audit` output before applying. In particular, an assignment whose
title names a design that has no live segments falls back to the available
designs; that is intentional so nobody loses access.

## Safety properties

- `expand` and `contract` are dry runs unless `--apply` is passed.
- `expand` runs in one write transaction; a failure rolls the whole phase back.
- `expand` is idempotent, so it can be re-run in the deploy window to pick up
  segments created by the old app.
- `contract` runs `verify` first and refuses to drop the column when data is
  inconsistent.
- Keep the JSON backup until the post-deploy smoke test and retention period
  are complete. It contains user data, so store it privately.

## Deployment order

1. `audit` and review the mapping.
2. `backup`.
3. `expand --apply`.
4. `verify`.
5. Deploy the Worker.
6. Smoke-test login, assignment detail, pinned student flow, student-choice
   flow, and analytics.
7. `contract --apply`.
8. `verify`.

## Rollback

- Before `contract`: the old app can still run against the expanded schema.
  Restore the backup only if the backfill needs to be discarded.
- After `contract`: `map_segments.type` is gone. Restore the backup or re-add
  and repopulate the column before running the old build.

Do not run `drizzle-kit push` between `backup` and `contract`.

## Follow-up 0014: frame_polygon

The free-form Pen frames need one more additive column:
`map_segments.frame_polygon` (nullable JSON text). Production still predates
Drizzle's migration history, so **do not run `drizzle-kit migrate` or
`drizzle-kit push`** there. `drizzle/0014_good_genesis.sql` remains the
canonical migration for fresh/local/CI databases; production uses the targeted
script below.

Run from the repository root with `.env.prod`:

```bash
# 1. Read-only: check the column and current segment counts.
vpx tsx --env-file=.env.prod scripts/prod/frame-polygon-migration.ts audit

# 2. Full logical backup (reuses the existing backup command).
vpx tsx --env-file=.env.prod scripts/prod/segmentation-migration.ts backup

# 3. Add the nullable column. Dry run without --apply.
vpx tsx --env-file=.env.prod scripts/prod/frame-polygon-migration.ts expand --apply

# 4. Assert the column exists and the existing rows are intact.
vpx tsx --env-file=.env.prod scripts/prod/frame-polygon-migration.ts verify
```

Then build and deploy the Worker. Applying the column before the Worker is
backward-compatible: the old Worker ignores it. After deploy, smoke-test the
teacher segment panel and draw one Pen frame, then reload the editor to confirm
the polygon persists.

There is no contract phase. The column is nullable and safe to leave in place
on rollback; the old Worker ignores it. Remove it only after the new Worker has
been rolled back and the backup is no longer needed.

## Follow-up 0015/0016: nested segments and segment lock

Nested child segments add `map_segments.parent_id` (migration 0015) and the
editor lock adds `map_segments.locked` (`integer DEFAULT false NOT NULL`,
migration 0016). Production still predates Drizzle's migration history, so do
NOT run `drizzle-kit migrate` or `drizzle-kit push` there. Use the targeted
script with `.env.prod`:

```bash
# 1. Read-only: check the columns and current segment counts.
vpx tsx --env-file=.env.prod scripts/prod/segment-tree-lock-migration.ts audit

# 2. Full logical backup before changing the schema.
vpx tsx --env-file=.env.prod scripts/prod/segmentation-migration.ts backup

# 3. Add the missing columns. Dry run without --apply.
vpx tsx --env-file=.env.prod scripts/prod/segment-tree-lock-migration.ts expand --apply

# 4. Assert both columns exist and the existing rows are intact.
vpx tsx --env-file=.env.prod scripts/prod/segment-tree-lock-migration.ts verify
```

Then build and deploy the Worker. Both columns are additive and backward
compatible: the old Worker ignores them, and the new Worker requires them for
segment saves. Run the migration before deploying the Worker that reads
`parent_id` and `locked`; otherwise saving segments fails with a server error.
There is no contract phase.

## Follow-up 0017: segment rotation

Stored frame rotation adds `map_segments.rotation` (`real DEFAULT 0 NOT NULL`,
migration 0017). Production still predates Drizzle's migration history, so do
NOT run `drizzle-kit migrate` or `drizzle-kit push` there. Use the targeted
script with `.env.prod`:

```bash
# 1. Read-only: check the column and current segment counts.
vpx tsx --env-file=.env.prod scripts/prod/segment-rotation-migration.ts audit

# 2. Full logical backup before changing the schema.
vpx tsx --env-file=.env.prod scripts/prod/segmentation-migration.ts backup

# 3. Add the missing column. Dry run without --apply.
vpx tsx --env-file=.env.prod scripts/prod/segment-rotation-migration.ts expand --apply

# 4. Assert the column exists and the existing rows are intact.
vpx tsx --env-file=.env.prod scripts/prod/segment-rotation-migration.ts verify
```

The column is additive and backward compatible. Run it before deploying a
Worker that reads `rotation`; otherwise saving a segment fails with a server
error.

## Follow-up 0018: attempt counts per treatment in the chooser

Marking configurations the learner already submitted and showing their attempt
counts adds `learner_maps.completed_treatment_counts` (migration 0018), a JSON
object keyed by configuration id or `full`. Production still predates Drizzle's
migration history, so do NOT run `drizzle-kit migrate` or `drizzle-kit push`
there. Use the targeted script with `.env.prod`:

```bash
# 1. Read-only: check the column and current submitted attempts.
vpx tsx --env-file=.env.prod scripts/prod/learner-treatment-counts-migration.ts audit

# 2. Full logical backup before changing the schema.
vpx tsx --env-file=.env.prod scripts/prod/segmentation-migration.ts backup

# 3. Add the column and backfill submitted attempts. Dry run without --apply.
vpx tsx --env-file=.env.prod scripts/prod/learner-treatment-counts-migration.ts expand --apply

# 4. Assert the column exists and the submitted rows are intact.
vpx tsx --env-file=.env.prod scripts/prod/learner-treatment-counts-migration.ts verify
```

Then build and deploy the Worker. The column is additive and backward
compatible; there is no contract phase. Run the migration before deploying the
Worker that writes `completed_treatment_counts`; otherwise submitting a map
fails with a server error.

## Follow-up 0019: latest score per treatment in the chooser

Showing the score of each treatment already submitted in the chooser adds
`learner_maps.completed_treatment_scores` (migration 0019), a JSON object
keyed like the counts whose values are diagnosis ratios (0-1). Production still
predates Drizzle's migration history, so do NOT run `drizzle-kit migrate` or
`drizzle-kit push` there. Use the targeted script with `.env.prod`:

```bash
# 1. Read-only: check the column and scored submitted attempts.
vpx tsx --env-file=.env.prod scripts/prod/learner-treatment-scores-migration.ts audit

# 2. Full logical backup before changing the schema.
vpx tsx --env-file=.env.prod scripts/prod/segmentation-migration.ts backup

# 3. Add the column and backfill scores. Dry run without --apply.
vpx tsx --env-file=.env.prod scripts/prod/learner-treatment-scores-migration.ts expand --apply

# 4. Assert the column exists and the submitted rows are intact.
vpx tsx --env-file=.env.prod scripts/prod/learner-treatment-scores-migration.ts verify
```

Then build and deploy the Worker. The column is additive and backward
compatible; there is no contract phase. Run the migration before deploying the
Worker that writes `completed_treatment_scores`; otherwise submitting a map
fails with a server error.

## Follow-up 0020: per-attempt segment activity

Keeping one segment-activity row per attempt adds `segment_activity.attempt`
(`integer DEFAULT 1 NOT NULL`, migration 0020) and replaces the unique index
`segment_activity_assignment_user_segment_unique` with
`segment_activity_assignment_user_segment_attempt_unique` over
`(assignment_id, user_id, segment_id, attempt)`.

Use the dedicated script rather than `drizzle-kit migrate` / `push`, because
production predates Drizzle's migration history. It also works after
`segmentation-migration.ts contract --apply` has dropped `map_segments.type`
(which makes that older script stop at its schema assertion):

```bash
# 1. Read-only: check the column, indexes, and activity row counts.
vpx tsx --env-file=.env.prod scripts/prod/segment-attempt-migration.ts audit

# 2. Full logical backup before changing the schema.
vpx tsx --env-file=.env.prod scripts/prod/segmentation-migration.ts backup

# 3. Add the column and swap the unique index. Dry run without --apply.
vpx tsx --env-file=.env.prod scripts/prod/segment-attempt-migration.ts expand --apply

# 4. Assert the column is NOT NULL, the old index is gone, and the new one exists.
vpx tsx --env-file=.env.prod scripts/prod/segment-attempt-migration.ts verify
```

Run it before deploying a Worker that writes `attempt` (submitting or logging
segment time, and the analytics export); otherwise those requests fail with
`no such column: attempt`. The old Worker keeps working on the new index because
existing rows all default to attempt 1. There is no contract phase.

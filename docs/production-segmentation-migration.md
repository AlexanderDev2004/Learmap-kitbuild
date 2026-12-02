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

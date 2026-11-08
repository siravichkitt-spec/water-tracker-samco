# SAMCO Water Level Tracker — Operations Handoff

**Version:** v8 (UI NO DATA repair; publication approved)

**Verified:** 2026-11-08 local UI regressions and fixture browser checks. Production release verification is recorded separately as described below; local checks alone do not prove publication.

**Entity:** SAMCO LOGISTICS — (ก) แพนสั่งได้เอง

**Production:** https://samco-water-tracker.vercel.app
**GitHub:** https://github.com/siravichkitt-spec/water-tracker-samco

## UI publication scope approved 2026-11-08

- Owner subsequently approved committing/pushing only this UI repair and publishing it to the existing Vercel project, followed by production NO DATA/ERROR browser checks. No database mutation, backfill, poll invocation or Edge Function deployment is authorized by this release scope.
- Release marker: `water-tracker-v4.6-20261108`; connected Vercel project `samco-water-tracker` (`prj_NBRdKEn3HLyMzla3nIdgrSOXVkyK`), original alias above. Use the Git commit/deployment state and alias to verify the release, not the marker alone.
- Production checks must use browser response fixtures for empty records and failed requests; never delete stored readings or break the actual source to manufacture a test case. Distinguish the fixture scenarios from normal public-data reads.
- Latest post-publish evidence/handoff is maintained locally in `../output/release_ui_no_data_water_tracker_v01_20261108/HANDOFF_release_ui_no_data_water_tracker_v01_20261108.md`. Read that file for actual commit, deployment ID, test results and any remaining blockers. Its absence means post-publish evidence has not yet been recorded; do not infer success.

## Historical local UI verification 2026-11-08 — before publication

- Initial approval covered only the empty-record UI fix, regression tests and local verification. The publication authorization above supersedes that initial restriction for Git/Vercel only. Database/Edge Function/schema/station/datum changes, poll invocation and backfill remain outside scope.
- Baseline HEAD and fetched origin/master: `f1560d099e79ff9cc0f462b4edf9a61368f00294`, ahead/behind 0/0. The existing untracked `HANDOFF_ingestion_v01_20261107.md` is user-owned and unchanged. Preserve it.
- A successful empty latest-reading SELECT now renders neutral `NO DATA` in the header and KPI, rerenders the drawing/source receipt state, invalidates cached history and rereads both charts/table, including a refresh with `refreshCharts: false`. Independently returned real history remains valid; no records are fabricated or zero-filled.
- API/network/history request failures still show `ERROR`. A separate UI error flag keeps the one-minute freshness callback from incorrectly replacing an error with NO DATA or LIVE; the next successful read clears that flag.
- Ingestion health remains separate: named PARTIAL reasons still render when a site has no reading; absent health says unavailable. Buengkan TKS.121 MSL remains isolated from its local drawing datum, without overlay/freeboard/conversion.
- New `reading-state.test.js`: 12 regressions covering empty boot/switch/refresh, recovery, valid zero, unavailable health, actual errors, timer persistence and superseded requests. Complete Node suite: **66/66 passed**. No native Deno rerun for this UI-only change.
- Actual Chromium UI at `http://127.0.0.1:8765/`: **16 scenario checkpoints passed** using explicitly labeled synthetic fixtures. All SAMCO REST/RPC/Realtime traffic was intercepted; no production calls or writes. Tested all five existing sites, empty Buengkan, recovery/errors and desktop 1440x1000 / phone 375x900 / landscape 844x390. No uncaught page exceptions or unexpected operations. Deliberate HTTP 503 fixture emits expected console errors. Year-tab and section controls also exercised, not a production history-quality audit.
- Visually reviewed desktop/mobile screenshots. A transient responsive resize was allowed to settle before layout assertions; no app layout change was needed. Fixed a new no-data-message/status-dot CSS class collision before the final passing run.
- `.impeccable/config.json` records two value exceptions scoped only to `index.html`: existing status-dot lighting is intentional status signaling; the PDF dialog image receives its bundled src before opening. No design findings remain unresolved. No renderer redesign was made.
- Evidence: `output/playwright/ui_no_data_browser_v01_20261108.js`, `ui_no_data_browser_result_v01_20261108.log`, `ui_no_data_node_result_v01_20261108.log` and `ui_no_data_{desktop,375,844}_v01_20261108.png` (ignored local artifacts). Dated review outside the repo: `../output/ui_no_data_water_tracker_v01_20261108/review_ui_no_data_water_tracker_v01_20261108.md`.
- At this pre-publication check production still used v4.5. Publication was subsequently approved as recorded above; use the dated release evidence for the actual deployed state.

Current local test command:

```text
node --test typical-sections.test.js section-animation.test.js ingestion-health.test.js edge-functions.node.test.js reading-state.test.js
```

## Ingestion repair verified 2026-11-07

- Repository baseline: dec11fdb7cdd34b5a67a7765f9ae2aece527c2a0. Its DB-only-site renderer fallback is preserved.
- RID's official frontend now uses https://bigdata.rid.go.th/api/ma/pier/rid/get_pier_by_station. The old bigdata-api /api/v1/ma route returned HTTP 404.
- Both adapters require the explicit wl_values_msl field. wl_values is gauge-relative and is never substituted for MSL. Missing or invalid MSL remains no-data.
- Backfill date filters use Bangkok calendar dates, including the UTC evening boundary. Dry-run, identity, timestamp and conflict protections remain in place.
- Poll runs report partial for skipped sites or source warnings. The dashboard selects the latest poll, shows coverage and named site issues, and corrects legacy success rows whose coverage was incomplete.
- Ingestion coverage is separate from measurement freshness. Site IDs, station assignments, datum restrictions, thresholds, schema, cron and authorization are unchanged.
- Verification: 54/54 Node regressions; Deno 2.9.6 native checks and 6/6 native tests. Native pure tests used cached dependencies with all runtime permissions denied.
- Focused browser verification used synthetic data, in-memory rendering and networking disabled at desktop and phone widths. It does not establish full production/database health.
- No historical readings were imported by these tests. A protected backfill remains a separately scoped maintenance action.

Run local checks:

```text
node --test typical-sections.test.js section-animation.test.js ingestion-health.test.js edge-functions.node.test.js
deno check --no-config --no-lock edge-function-poll.ts edge-function-backfill.ts edge-function-poll.test.ts edge-function-backfill.test.ts
deno test --no-config --no-lock --cached-only --deny-net --deny-read --deny-write --deny-env --deny-run --deny-ffi --deny-sys --no-prompt edge-function-poll.test.ts edge-function-backfill.test.ts
```

The sections below retain historical provenance and operating guidance. Old dates and source snapshots are historical, not a fresh check. Apply only release steps needed for an authorized change; this repair requires no schema migration.

## Historical source of truth

### Typical-section release

Current presentation is SVG animation, not PDF images: see `README.md` and `outputs/section_animation_v01_20261002/review_section_animation_water_tracker_v01_20261002.md`. Earlier six-section transcription below remains historical provenance. Buengkan's full drawing adds detail sections and all 76 surveyed-profile references, with explicit schematic/not-digitized ground limitations. Current totals including repeats are 94 entries / 1265 component occurrences / 184 level occurrences.

Buengkan latest actual database measurement checked 2026-10-02 is 2026-09-14 09:00 Bangkok (182.840 mMSL, ThaiWater). It must show STALE. No BM-to-MSL tie was found in the supplied local-datum BM page; never infer the offset from water values. Drawing page 48 is sheet 47/65, not the previously misread 17/65.

Owner approved the new PDF set and confirmed the Prachinburi drawing belongs to the existing site. `water_tracker_sites.typical_sections` contains all six sections, 93 component records, 18 explicit levels, source references and hashes. The full review/recovery files are in `outputs/typical_sections_water_tracker_v01_20261001/`.

Thachin has two distinct crests (100.000 and 99.200); Angthong's approved crest is 99.000, not the legacy 96.500. Critical thresholds use the lowest explicit crest for compatible-datum sites. Existing operational warning thresholds, all telemetry, gauges, coordinates and datum offsets are unchanged. Never treat @ pile spacing as a cut-off elevation. Never derive unknown component elevations from image pixels or pile length. Request the referenced standard/detail drawings to fill the missing fields.

The water tracker is stored in the Supabase project named `samco-logistics`, project ref `yiyoagypmcnatdauuadf`, region `ap-northeast-2`. It is separate from the Supabase project named `samakee`.

Data path:

```text
ThaiWater public API -> protected water-tracker-poll Edge Function
RID Big Data historical API -> protected water-tracker-backfill Edge Function
  -> validated station identity/value/timestamp
  -> SAMCO LOGISTICS Supabase Postgres
  -> RLS public SELECT-only API + Supabase Realtime
  -> Vercel public dashboard
```

The upstream source publishes on its own cadence. Realtime means a new database row is pushed to the browser immediately; it does not mean the gauge measures every second.

## Public data contract

| Object | Public access | Server access |
|---|---|---|
| `water_tracker_sites` | SELECT active sites | full via service role |
| `water_tracker_readings` | SELECT | full via service role |
| `water_tracker_alerts` | SELECT | full via service role |
| `water_tracker_ingestion_runs` | SELECT operational health | full via service role |
| `water_tracker_bucket(...)` | EXECUTE for chart reads | EXECUTE |
| `water_tracker_verify_cron_secret(...)` | none | EXECUTE by service role only |

RLS is enabled on all four exposed tables. The public roles have no INSERT, UPDATE, DELETE, TRUNCATE, TRIGGER, or REFERENCES grant.

## Edge Functions

### `water-tracker-poll`

- Called by `pg_cron` every 15 minutes.
- Requires `x-samco-cron-secret`; the secret is read by the scheduler from Supabase Vault.
- Fetches ThaiWater once, filters configured stations, validates values/timestamps, and upserts idempotently.
- For RID telemetry codes (`TKS.*`), the adapter reads the official same-origin /api/ma feed and requires wl_values_msl. Verify production deployment and stored readings separately before declaring source recovery.
- Rejects `null`, blank, non-numeric, and timezone-free RID values; a missing value is never converted to zero.
- Creates at most one severity per reading and logs ingestion health.

### `water-tracker-backfill`

- Maintenance only; `POST` plus the same scheduler secret.
- `days` must be an integer from 1 through 365.
- Optional `site=<site_id>` restricts the maintenance run.
- Defaults to a read-only dry run. It fetches and validates the source but writes neither readings nor an ingestion run.
- A write requires the explicit query parameter `write=true`. Source validation is all-or-nothing: if any selected site has no valid values, no readings are written.
- Reads historical telemetry from the official RID Big Data station endpoint using each configured `station_code`.
- Station identity mismatches, `null`, blank, non-numeric, timezone-free/invalid timestamps, and conflicting duplicate values are rejected; `null` is never converted to zero.
- A publishable key is never sufficient to invoke it.

First run this dry run without copying the secret out of Vault. Change only the non-secret query parameters:

```sql
select net.http_post(
  url := 'https://yiyoagypmcnatdauuadf.supabase.co/functions/v1/water-tracker-backfill?days=365&site=buengkan-nam-hi',
  headers := jsonb_build_object(
    'x-samco-cron-secret', (
      select decrypted_secret
      from vault.decrypted_secrets
      where name = 'water_tracker_cron_secret'
      limit 1
    ),
    'Content-Type', 'application/json'
  ),
  body := '{}'::jsonb,
  timeout_milliseconds := 60000
);
```

Only after the response says both `ok: true` and `safe_to_write: true`, invoke the same URL with `&write=true`. A `422` response with `source_has_no_valid_water_level_values` means the upstream historical endpoint has timestamps but no usable readings; leave production data unchanged and escalate the source gap.

## Dashboard semantics

- `LIVE`, `DELAYED`, and `STALE` derive from the median interval of recent readings at that station.
- Change is calculated from the previous stored reading. If none exists, the UI says there is no prior reading; it never substitutes zero.
- The page shows the source timestamp, database receipt time, station identity, and ingestion health.
- Buengkan uses a local project datum that is incompatible with TKS.121 MSL telemetry. Design conversion, distance-to-crest, distance-to-pile, reference overlays, and related alerts must remain disabled until field calibration supplies an approved conversion.
- Every site uses a nearby/proxy gauge unless a field sensor is explicitly installed. The UI must never relabel a station measurement as an on-site measurement.

## Verification checklist

1. Confirm the Supabase project name is `samco-logistics` and ref is `yiyoagypmcnatdauuadf`.
2. Confirm all public water tracker tables have RLS enabled and public roles have SELECT only.
3. Call both Edge Function URLs without the scheduler secret; expect `401` for the allowed HTTP method.
4. Confirm `water_tracker_readings` and `water_tracker_ingestion_runs` are in the `supabase_realtime` publication.
5. Compare the latest timestamp and `wl_msl` for all configured stations against their configured authoritative feed (ThaiWater and RID Big Data for `TKS.*`).
6. Confirm `water_tracker_ingestion_runs` reports a recent successful poll.
7. Open production, switch all sites, switch MSL/design scale, and verify Buengkan cannot select design scale.
8. Confirm no browser console error and no service-role/cron secret in HTML, Git, or logs.

## Historical release workflow (not a mandatory checklist for this repair)

1. Run syntax and security checks locally.
2. Apply a tracked migration only if the authorized change actually requires it. This ingestion repair proposes none.
3. With explicit release approval, deploy only the required Edge Functions with custom secret authentication (`verify_jwt=false` because the handler validates the scheduler secret).
4. Verify unauthorized calls and trigger one authorized poll from the database scheduler path.
5. Deploy a Vercel preview and complete browser QA.
6. Push the verified commit to `master`; the connected Vercel project auto-deploys production.
7. Compare production content with GitHub and perform the verification checklist again.

## Incident order

1. Check `water_tracker_ingestion_runs` for the last status and error.
2. Check Supabase Edge Function logs for `water-tracker-poll`.
3. Compare one station directly with its authoritative upstream source.
4. Check `cron.job` and recent `cron.job_run_details`.
5. If upstream is stale, leave the last valid reading intact and keep the dashboard marked `STALE`; never insert a made-up replacement.

## Credential rule

Never place a service-role key, scheduler secret, Vercel token, or GitHub token in this file, source code, browser code, issue, commit, or chat output.

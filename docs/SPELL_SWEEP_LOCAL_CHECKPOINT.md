# Current priority: M01 puzzle-map repair (2026-12-24)

Worktree: HomebrewGod-puzzle-focus-fix-20261224; branch ai/puzzle-map-focus-20261224; base ea64cafb480ff5e4ddefce5d3bd0a1a4bc3ddef9. User requests reliable unfocus/image switching and mapping usability before more spells. Map candidate is pushed in PR 133 and locally checked (46 broad browser cases, final 16 floor/navigation cases, final 13 layout/visual cases, 2,096 full unit cases plus final 7 map/cache cases, syntax/import/data/build). First head 1914d2465ca2c8ae7d21117416f72284debe142c began workflow 51526746254; the phone-layout follow-up supersedes that head. Fetch the current PR head and its exact workflow before merging; do not treat old-head results as current-head passes. Latest source is not merged or live. Independent live index/app/floor/lighting files match ea64caf. See MAP_NAVIGATION_RELEASE.md. No saved maps, floors, characters, custom spells or rules were migrated or deleted.

Release PR 131 workflow 51478027686 PASSED all seven groups, deployment and deployed verification. PR 132 at 28187ba5a042510b122fe500b1ce233a672c3eac PASSED all seven PR groups in 51478288481, but is still open, not merged/live. Preserve the Dissonant Whispers uncommitted draft in HomebrewGod-level1-reactions-20261224 on ai/level1-reaction-movement-20261224; no actual full mapped Dissonant result was collected. Do not promote it or mix it into this map release. Resume Level 1 after M01 release.

Older checkpoints below are retained as history and do not override this section.

# Local Playable-first checkpoint — 2026-12-24

Goal remains active: all 368 spells Playable, lowest incomplete level first. Preserve prior implementations and saved/custom content. Optional enforcement stays deferred.

Checkout HomebrewGod-playable-sweep-20261222, branch ai/level1-playable-20261222; pushed HEAD 7569dfe, PR 131, base 84eaddf. Newer work is local and uncommitted. No production data/rules/dependency changes.

Live base 84eaddf: existing public-site suite 49/49 and four exact served-source comparisons pass. Workflow 51260678455 remains RED after the same desktop creator smoke/module-fetch failure in both deployment attempts. No blind retries. Newly found named-map confirmation gaps invalidate claiming its historical 45/45 manifest as actual map-casting evidence.

PR 131 at 7569dfe: workflow 51267369728 terminal FAILURE, six Detect Magic creator/multiclass journeys failed at Confirm Cast. Other six production groups passed. Earlier local candidate had 2,064 unit cases, 561 native and 19 focused browser passes. Do not merge a failing candidate. Necessary checked fixes may now be appended to the failed candidate under standing publish authority.

Current local audit: 75 Playable / 76 Partial / 217 Not Started, 0 Advanced/Complete (20.4%). Cantrips 45/45 Playable locally after all 12 actual named map casts pass. Level 1: 24 Playable / 9 Partial / 24 Not Started out of 57 (42.1%); all six reopened named paths now pass actual map verification.

Local correction: mappedGuidedDeclaration binds actual mode, public social recipient and nonhostile review to original map point/source before canonical payment. Single named modes preselect; multiple choices require explicit selection. Twelve real authenticated cantrip map casts PASS in output-mapped-cantrips-validated.log; unchanged Bard 3 / Cleric 3 full creator/rest journey is red-before/green-after. All nine original source journeys PASS in output-mapped-all-journeys-validated.log. New tests/mapped-level1-spells.spec.mjs PASSES all 11 checks: all three senses, four water modes with upcast, purification normal/ritual, mental/audible Alarm normal/ritual and actual long-cast clock completion. New module and both map suites are wired into cache/package/authenticated production gates.

Environment utilities pass 12 model / 5 native / 10 desktop/phone tests. Burning Hands and Thunderwave original cone/directional-cube object follow-ups pass 177 related model / 119 related native / 4 browser checks. Secondary actor cloning preserves native SDK values (red-before/green-after). Shared recovery race fix passes 72 model / 27 native with a controlled two-DM interleaving; stale pending facts remain rejected. Prior full native run FAILED on that real race after 350 reported cases; final full native run PASSES 569/569, zero failures/exit 0, in output-mapped-final-native.log. Prior broad unit 2,089 and static checks predate the latest fixes.

Unpublished cache cohort level1-secondary-20261223. Final validation PASSES: 2,094 reported unit cases/zero failed commands, 569 native, 9 unchanged source journeys, 23 actual named-map casts, 42 desktop/phone control cases, unchanged creator assertion with added diagnostics, and syntax/import/data/cache/preset/audit/sweep checks. Required map and previously focused control suites are wired into production gates. Next: checked commit/push, exact workflow observation, merge only a passing head and verify deployment separately. No test process remains active. Keep root output logs and emulator/browser artifacts out of commits. No new local changes are merged or confirmed live. After release checks, resume unfinished Level 1; no new higher-level spell batch.

## Preserved historical Friends checkpoint (superseded status, evidence retained)

# Separate local Friends work — not part of release PR 129

This is an uncommitted working checkpoint. The published-candidate audit still has
Friends as Not started; do not promote it until its wider verification is finished.
Keep this checkout's work separate from `HomebrewGod-spell-release-20261221`.

Implemented locally: one reviewed nonhostile public recipient; schema-five guided
capture and canonical payment checks; explicit DM activation; a protected durable
room ledger; scoped Charisma checks through the actual ability-check engine;
replay-safe saved rolls; concentration/minute ending; explicit awareness and DM
attitude decisions; and desktop/phone results controls. These records do not
rewrite NPC attitudes or invent story outcomes. Old paid declarations stay readable.

Focused evidence: 33 model checks passed, including eight Friends cases; five
native Firestore permission/concurrency/action-payment cases and four Chromium 149
desktop/phone checks passed after the private-caster and retained-history guards.
The malformed-ledger model reproduced a null-entry validator crash, which was
corrected and rechecked. The combined eight-model/five-native run passes all 13.
Logs: `output-friends-model-validated.log`, `output-friends-hardened-validated.log`,
`output-friends-ui-hardened.log`.

Next: review malformed saved-ledger handling and source-record edits, expand
condition/optional-bonus and legacy/monster/alias checks, wire the new tests into
package scripts, run the full unit/regression gates, update the import-map cache
cohort, and then review the Friends fingerprint/checklist and generated reports.
The initial native test harness was corrected to use the existing action-economy
contract; the browser fixture was corrected to reveal the real results panel.

Known limitations: checks outside the dedicated panel do not automatically discover
this influence; full skill bonuses are entered by the DM; unusual/private/transformed
targets, late decisions after an unreviewed cast already expired, archive/correction
controls, components/equipment, campaign policy and full animation/lifecycle
acceptance still need work. Cleanup depends on the connected DM path. Ledgers
retain bounded history rather than silently deleting it.

Release PR 129 is being published independently. Its current cantrip counts remain
45 total: 0 Complete / 37 Partial / 3 DM-guided / 5 Not started. The full catalog goal
remains active. Keep S12 (CI test readiness/timing) in the deferred shared-fix list.

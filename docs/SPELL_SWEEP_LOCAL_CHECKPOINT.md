# Local Playable-first checkpoint — 2026-12-24

Goal ACTIVE: all 368 spells Playable, Cantrips → Level 1 → Levels 2–9; then shared bugs, advanced settings and polish. Do not shrink, pause or mark complete. Preserve saved/custom content. Optional enforcement stays deferred, materials/ammunition default disabled.

Active next-batch checkout: HomebrewGod-level1-reactions-20261224; branch ai/level1-reactions-20261224, based on 999496a. Checked reaction work is saved locally as commit 45c364ee3968332119f5796a2aa12734fa848cfd (28 files); it is not pushed. Subsequent checkpoint edits are metadata only. node_modules junction points to existing checked dependencies. No production data, rules or dependency versions changed. Keep all root output/firestore/firebase/test artifacts excluded from commits.

Frozen pushed release checkout: HomebrewGod-playable-sweep-20261222, branch ai/level1-playable-20261222, HEAD 999496a0e7c423dda41076eeaa405d34858c8c49, PR 131. Required workflow 51474124369 is in progress. Last observation: movement, authenticated DM/player, unit/security/native and both ordinary browser shards PASS; both spell journey shards still running. Do not push this new reaction batch onto that candidate while checks run. Merge only the exact passing head, then observe main/deployment separately. Prior failed 7569dfe workflow 51267369728 had six Detect Magic failures; corrected 999496a passed all nine unchanged source journeys locally.

Pushed milestone: Cantrips 45/45 Playable (100%); Level 1 24/57 Playable / 9 Partial / 24 Not Started (42.1%); catalog 75/368 Playable (20.4%), 76 Partial, 217 Not Started. Validation: 2,094 unit cases/zero failed commands, 569 native, 23 actual named-map checks, nine unchanged creator/casting/reopen/rest journeys, 42 focused control checks. PR body and preserved merged PR 130 body now explicitly disclose the earlier missed named-map declaration acceptance.

Live remains base 84eaddf: existing 49 public-site checks plus four exact source comparisons pass for their scope, but 12 named cantrip map declarations need the pushed correction. Main workflow 51260678455 stays RED after two creator smoke/module-load errors. No blind retry. 999496a preserves the failed desktop assertion and adds failed-script URL/HTTP/page-error diagnostics if it recurs.

New local L1F milestone: Cantrips 45/45; Level 1 26 Playable / 7 Partial / 24 Not Started out of 57 (45.6%). Catalog 77 Playable / 74 Partial / 217 Not Started (20.9%), 0 Advanced/Complete. Shield acceptance reuses actual existing reaction, source, protected payment, +5 AC, force-dart ward and physical next-start cleanup. Two unchanged actual owner/DM reaction journeys pass in output-level1f-reaction-journeys.log.

Hellish Rebuke now uses a single public target and version-two targetFacts requiring an explicit protected DM damage-trigger fact. Unknown trigger blocks saving throws/results before rolls/one-use consumption; false records no effect without refunding payment. Canonical reaction/slot, upcast fire damage, half save, defenses/temporary HP, saved executor/time, dismissal/replay and old paid semantics are retained. New target-trigger-facts-v1 capability rejects older clients. Version-one hearing/armor paths and their original assertions remain intact. Actual trigger discovery is DM-reviewed, not fabricated from unknown events. Five DM/player desktop/phone cases + eight prior UI cases PASS (13); eight new model + 23 prior cases PASS (31); two new native owner/two-DM cases + eight prior facts cases PASS (10); one actual full app map/class reaction/trigger/result/reload journey PASS.

Final broad verification PASSES: 2,102 reported unit cases / zero failed commands (output-level1f-full-unit-validated.log), 571 full native database cases / zero failures / exit 0 (output-level1f-full-native.log), all syntax/import/data/cache/preset/audit/progress checks (output-level1f-full-static-validated.log). No active test process remains. First full unit/static attempt caught the intentionally stale reviewed recipe fingerprint and the all-recipes fixture lacking the new required trigger fact. Corrected only Hellish Rebuke’s explicitly reviewed fingerprint and added the valid declared trigger in that fixture; all existing assertions retained. Both affected command suites now PASS 161 cases. The final corrected broad runs pass; all process handles were collected. First broad unit failure is preserved in output-level1f-full-unit.log and must not be described as passing.

Unpublished next-batch cache cohort level1-reactions-20261224; new spellCastingRules module is included, all previous aliases retained, actual app entry and result CSS updated. New model/native/ordinary UI and authenticated map suites are wired into package/workflow gates. Audit and progress reports regenerated after exact reviewed fingerprint update. No new reaction changes are pushed, merged or live.

Next: observe the two remaining production groups for unchanged candidate 999496a. Local reaction commit 45c364e is preserved separately and must not be pushed into that checking candidate. Keep production candidate frozen, observe its exact checks/merge/deployment. Continue Dissonant Whispers required reaction and safe movement using shared mechanics. It remains Partial; do not count a plain recipe or unconnected instruction as a usable reaction/movement workflow. No higher-level batch.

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

USER PRIORITY 2026-12-24: stop spell advancement and fix puzzle-map focus/unfocus/image navigation first. Current active branch ai/level1-reaction-movement-20261224 has uncommitted shared reaction movement draft/model/native/UI work. It is NOT accepted or pushed; Dissonant Whispers remains Partial. Model: 16 new cases pass (output-level1g-movement-model-final.log), 5 native pass, 4 UI pass after fixture context/reopened-panel correction. Actual full map test output-level1g-movement-mapped.log has no terminal result and was interrupted by the user’s priority change; do not count it as passing. PR 131 merged ea64caf, main run 51478027686 active; checked reaction release PR 132 head28187ba, run51478288481 active. Fix puzzle maps in a separate checkout based on fetched current main, preserving all this work. Goal remains active but puzzle bug is the immediate task.

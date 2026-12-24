# Checked reaction release checkpoint — 2026-12-24

Goal ACTIVE: all 368 catalog spells Playable by ascending level, then shared bugs, advanced settings and polish. No optional enforcement is being prioritized; preserve saved/custom content.

Release checkout HomebrewGod-level1-reaction-release-20261224, branch ai/level1-reactions-20261224. Runtime/test batch commit 45c364e is checked: 2,102 reported unit cases/zero failed commands; 571 native; 13 focused desktop/phone cases; two unchanged Shield/reaction owner-DM journeys; one real Hellish Rebuke map/class/reaction/trigger/result/reload journey; syntax/import/data/cache/preset/audit/progress checks. Logs are preserved in sibling HomebrewGod-level1-reactions-20261224. Newer checkpoint changes here only update release metadata.

PR 131 at exact 999496a passed all seven required groups in workflow 51474124369 and merged as ea64cafb480ff5e4ddefce5d3bd0a1a4bc3ddef9. Main/deployment workflow 51478027686 is queued; do not claim it is live yet. This checked reaction release is separate. It adds Shield acceptance and recorded Hellish Rebuke damage-trigger/single-target/reaction controls, retaining native saved data and older paid packets. New target-trigger-facts-v1 packets explicitly reject older clients.

Current release milestone: Cantrips 45/45 Playable. Level 1: 57 total; 26 Playable / 7 Partial / 24 Not Started / 0 Advanced / 0 Complete (45.6%). Catalog: 77 Playable / 74 Partial / 217 Not Started (20.9%). Required reaction/safe movement for Dissonant Whispers remains unfinished and is excluded from this release.

Original base 84eaddf remains the last independently served-source/public-suite verified build. Its existing 49 public checks and four source comparisons did not cover the named-map declaration gap corrected in PR 131. Its old main workflow remains red after repeated creator module-loading failures; PR 131 adds specific failed script/HTTP/page-error diagnostics without weakening assertions. Verify the new main/deployment/live site separately.

Ongoing movement checkout is HomebrewGod-level1-reactions-20261224, active branch ai/level1-reaction-movement-20261224, based on checked 45c364e. Its uncommitted spellReactionMovement.js, spellReactionMovementPersistence.js and forced-movement validator draft are not included here. Do not overwrite/reset them.

Next: push this checked reaction branch, open a reviewable PR, observe its exact checks, and merge only a passing head. Observe deployment ea64caf independently and avoid blind CI retries. Continue the lowest unfinished Level 1 mechanics; no goal completion claim.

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

# Local Playable-first checkpoint — 2026-12-22

Active checkout: HomebrewGod-playable-sweep-20261222, branch ai/playable-spell-sweep-20261222. No changes pushed in this batch. Published baseline remains confirmed-live 551b841. Preserve the older implementation/release checkouts and their saved work.

Current benchmark: all 368 spells Playable before advanced automation/polish, in spell-level order. DM-guided is a resolution method. Strict audit preserved separately in data/spellCompletionLegacyAudit.json. Current catalog: 54 Playable / 90 Partial / 224 Not Started / 0 Advanced / 0 Complete (14.7% Playable or better). Cantrips: 44/45 Playable (97.8%); Produce Flame is the only unfinished cantrip. Higher-level generic profiles remain conservative pending essential acceptance review.

This batch preserves and integrates Friends casting/scoped checks/end/aftermath; adds Resistance death-save d4 receipts with original natural die/counters left to the DM; adds shared persistent Dancing Lights, Light and Mage Hand declarations, control operations, actual action/bonus costs, location/result history, endings and DM-managed map edits. Browser testing found and fixed a consecutive-operation draft/review mismatch. Old paid records, native database values and existing saved content are preserved. No live data, permissions or dependencies changed.

Validation: 2,006 reported cases in the full package unit runner, no failed commands; syntax/import/data/preset/audit checks passed. Updated audit contract suite: 11 passing cases. Native emulator: 18 Friends/optional-bonus cases plus 3 controlled-cantrip permission/concurrency cases. Browser: 13 Friends/optional-bonus cases plus 8 controlled-cantrip desktop/phone/history cases passed with pinned Chromium 149. Additional control/recast/profile checks are in tests/controlled-cantrips.test.mjs. Logs: output-playable-unit.log, output-playable-focused-native.log, output-playable-focused-browser.log, output-controlled-native.log, output-controlled-browser-validated.log, output-playable-browser-validated.log (21 passed), output-playable-contracts.log (60 passed). Interrupted earlier browser runs are superseded by the validated run, not hidden passing results.

Next: Produce Flame needs a retained held-light state, initial/later hurl tied to actual attack/damage and original statistics, correct action use, recast/dismiss/expiry/hurl cleanup, focused native/UI checks. Reuse the shared guided controls and saved attack/HP engine. Do not advance to level 1 or classify it Playable until these work. After all cantrips are Playable, broaden regression and prepare the release. Optional material/ammunition/equipment enforcement remains deferred.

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

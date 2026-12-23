# Local Playable-first checkpoint — 2026-12-22

Active checkout: HomebrewGod-playable-sweep-20261222; branch ai/playable-spell-sweep-20261222. Last saved benchmark/shared-control commit: 2b6c677. Produce Flame and the cantrip milestone are now also implemented locally; commit/push/release checks are being prepared. Published baseline remains confirmed-live 551b841. Preserve older implementation/release checkouts.

Primary objective remains all 368 spells Playable before advanced automation/polish, in level order. Current catalog: **55 Playable / 90 Partial / 223 Not Started / 0 Advanced / 0 Complete (14.9% Playable or better)**. **Cantrips: 45/45 Playable (100%)**. Current level: **Level 1, 57 spells, 4 Playable / 23 Partial / 30 Not Started**, with exact counts generated in the sweep report. Higher-level generic profiles are not promoted from recipes alone.

Produce Flame now supports held-light and initial-hurl modes. Canonical payment snapshots original class statistics and character-level damage; later hurl uses an action while initial hurl shares the casting action. Both queue one protected ranged attack with actual scaling fire damage, critical dice, defenses, temporary HP and HP handling, then end the held light even on a miss. Original recast, expiry, nonconcentration and other ongoing concentration semantics remain. The DM handles actual map lighting and exceptional geometry/private/form targets explicitly. Unknown original caster level needs a recorded DM choice. No material/ammunition enforcement or visual polish was added.

Shared safeguards: queue pruning now re-finds the original guided cast instead of assuming its index remains stable after an attack is queued. Protected launch signatures reject altered or stripped hurls. The ordinary harmful-action guard prevents a held-light declaration from bypassing charm restrictions. Earlier paid guided records remain valid; no production data, security rules or dependency versions changed.

Validation: full unit runner **2,021 reported tests**, zero failed commands; additional Produce Flame regression expansion **15/15** passed. Syntax (844 JS files), imports (7,007 local references), data/preset/level/sweep audits passed. Produce Flame focused native suite **5/5**, plus shared control native **3/3**; owner payment, two-client launch/roll races, native values and once-only HP verified. Browser **13/13** (5 Produce Flame and 8 shared control/history) passed on desktop/phone Chromium 149, including real attack/damage controls and panel reconnect. Existing previous-batch related browser suite **21/21** and native suite **21/21** remain preserved. Full spell database suite completed successfully: **543 reported tests, zero failures** in output-cantrips-native-full.log. Total multiclass level is explicitly tested for cantrip scaling.

Logs: output-cantrips-unit.log, output-produce-model-validated.log, output-produce-native-validated.log, output-produce-browser-validated.log, output-produce-contracts.log. Initial native test incorrectly expected the existing apply command to reject a replay; the corrected test asserts its actual idempotent alreadyApplied response and unchanged HP. Initial browser attempts incorrectly closed an already-open pending-results panel; the validated test uses the actual panel state without relaxing product assertions.

Next: finish cantrip release preparation and check production gates. Then review Level 1 preserved implementation in shared damage/healing, buffs/conditions, object/control and weapon-rider batches. Do not advance to Level 2 before every Level 1 spell is Playable. Narrative judgments stay DM-controlled. Existing audit and evidence remain intact in the strict archive and batch history.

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

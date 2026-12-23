# Local Playable-first checkpoint — 2026-12-22

Active checkout: HomebrewGod-playable-sweep-20261222. Level-1 branch: ai/level1-playable-20261222, based on merged cantrip release 84eaddf. Preserve the older implementation/release checkouts. PR 130 passed seven PR gates and merged; All seven main production groups passed. Pages deployment completed, but live checks failed on a module-fetch error. Exact failed/retried desktop and Bard multiclass paths passed independently against the public site (2/2); only the failed deployment job is being retried under workflow 51260678455. The full live suite is still required. Last confirmed-live baseline is 551b841. Do not claim the merged version live before its deployment and served-release checks finish.

Primary objective remains all 368 catalog spells Playable before advanced work, in level order. Local current totals: **71 Playable / 78 Partial / 219 Not Started / 0 Advanced / 0 Complete (19.3%)**. Cantrips: **45/45 Playable (100%)**. Current level: **Level 1, 57 total: 20 Playable / 11 Partial / 26 Not Started (35.1%)**. DM-guided is a resolution method, not a sixth status. No Level 2 work started.

L1A/L1B: actual canonical-source level-one/two Cure Wounds, Healing Word, Inflict Wounds, Magic Missile; full Guiding Bolt/Arms of Hadar/Ray of Sickness riders and Shield of Faith acceptance. Model 11+3 and expanded native 7 pass; shared Shield of Faith native persistence/removal evidence is reused. Ray of Sickness preserves the catalog poison-on-hit policy; it does not silently adopt a different edition rule.

L1C: Bless/Bane/Longstrider bind upcast target counts before payment; False Life binds its actual caster while preserving specialized schema-two pools and readable legacy paid casts. Three sensing profiles retain safe protected DM observations, actual Detect Magic aura action cost, concentration, exact duration and ritual completion. Alarm adds fixed-location mental/audible wards, declared exemptions, actual 60/660-second casting, eight-hour nonconcentration duration, repeated DM-reviewed triggers and multiple independent wards. Fixed passive controls do not borrow the caster's turn/body/location or copy private token facts. Physical map/sound/secret observation facts stay explicit DM decisions.

Validation: full corrected unit run in output-level1-unit-validated.log passed with zero failed commands before Alarm. Final full unit regression passes: 2,064 reported tests and zero failed commands in output-level1c-unit-validated.log. Final full native regression passes: 561 reported tests, zero failures and terminal exit 0 in output-level1-final-native-validated.log. Focused ward/sense/control model **27/27**, target/ward native **7/7**, desktop/phone Chromium 149 controls **19/19** pass. Previous expanded Level 1 native **11/11**, target/pool/legacy checks **57/57**, corrected compatibility fixtures **46/46** and cantrip full native **543** remain retained evidence. Earlier approval-review usage limit prevented its browser attempt from executing; a normal approved retry after the stated retry time succeeded. There is no remaining approval blocker for those checks.

Level-1 changes are LOCAL and uncommitted, excluded from cantrip PR 130. Cache cohort is level1-playable-20261222, including the new levelOneGuidedModes module. No production data/security rules/dependency versions/saved custom content changed. Do not add output logs, emulator logs or generated test artifacts to commits. Static syntax (859 JS files), imports (7,247 local references / 911 sources), data/preset/level/sweep/cache and diff checks pass. The explicit 44-file release list is staged; logs and the unintegrated next utility draft are excluded. Push its separate level-1 PR and wait for actual production gates.

Next: finish level-1 batch release verification, then continue environment utilities (Create or Destroy Water and Purify Food and Drink) and remaining common effects. Preserve the strict old audit, every hard spell and all deferred issues. Do not advance to Level 2 before all Level 1 spells are Playable.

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

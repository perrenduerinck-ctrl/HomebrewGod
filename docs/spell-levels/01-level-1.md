# Level 1 playability checklist

[All milestones](../SPELL_LEVEL_MILESTONES.md) · 57 spells · Not Started: 5 / Partial: 0 / Playable: 52 / Advanced: 0 / Complete: 0

**Playable or better: 52/57 (91.2%). Fully Complete: 0.0%.** DM-guided resolution is allowed; optional enforcement and polish do not block this milestone.

## Immediate damage

### Arms of Hadar — Playable

- **Present:** An executable save-damage result recipe is present in the shared public casting/result engine. L1B local essential review: Failed save deals full damage and denies reactions until the target starts; a successful save takes half and gets no reaction lock. Canonical class/slot/action, base/upcast damage or defense, retained outcomes and concurrency were verified beyond the recipe flag.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Automatic unknown geometry/sight and rare turn-edit/alias/private/form interactions remain future work; the normal public path and recorded DM fact review are retained.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Actual class source and canonical slot payment were exercised in level1-playability fixtures and protected native public results; base casts/upcasts preserve original statistics. |
| targeting | dm-guided | Saved actual public target and source scope are retained; DM/map casting checks applicable range, sight and unknown scene facts. Private and unusual targets keep manual resolution. |
| rolls | verified | Real recorded Strength save with a reviewed target bonus is retained in native results; failed and successful save outcomes were checked. |
| damageHealing | verified | Actual scaled necrotic damage applies once through defenses, temporary HP and HP; source upcast and two-client native outcomes are covered. |
| effects | verified | Failed save deals full damage and denies reactions until the target starts; a successful save takes half and gets no reaction lock. |
| resources | verified | Normal class-owned slots are consumed exactly once at the selected level; DM result application and secondary effects do not spend another cast or slot. |
| actionEconomy | verified | Canonical original spell action is paid once; saved rolls and later timed benefits/restrictions do not add casting actions. |
| duration | verified | Original source/target turn timing is retained. Ordinary next-turn/end-turn boundary cases passed per-spell secondary-effect tests. |
| cleanup | verified | One-use or timed expiry ends the actual rider/condition; source/target indexes, no-effect saves and misses were verified. |
| persistence | verified | Seven Level 1 native cases include these three spells: two DM clients apply a class-paid upcast once, deny owners result authority and preserve timestamps/references. |
| dmResolution | dm-guided | Normal result controls retain the DM-selected facts and actual outcome. Unknown visibility/geometry and story consequences are never invented. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js), [combat/characterCombatCommands.js](../../combat/characterCombatCommands.js), [combat/attackRollPersistence.js](../../combat/attackRollPersistence.js), [combat/spellRiderTurnCasting.js](../../combat/spellRiderTurnCasting.js), [effects/effectDuration.js](../../effects/effectDuration.js), [tests/level1-riders.test.mjs](../../tests/level1-riders.test.mjs), [tests/level1-buffs.test.mjs](../../tests/level1-buffs.test.mjs), [tests/level1-playability-emulator.test.mjs](../../tests/level1-playability-emulator.test.mjs), [tests/spell-outcomes-emulator.test.mjs](../../tests/spell-outcomes-emulator.test.mjs). Catalog selector: `getDefaultSpellById("arms-of-hadar")`.

### Burning Hands — Playable

- **Present:** An executable save-damage result recipe is present in the shared public casting/result engine. Local secondary-effect implementation retains the original cone or rotated cube and a protected DM environmental task after saved creature damage/pushes. Eight focused level-one/two damage/save/cancellation/empty-area model cases pass.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Automatic object ignition/movement, hearing discovery and exceptional geometry remain advanced work; actual outcomes use retained DM decisions. Optional components/equipment enforcement remains deferred.
- **DM decisions and limits:** Actual environmental objects, flammability/security, full area inclusion and secret listeners are reviewed by the DM, applied with normal world controls and retained in the original-area decision. Extra incidental damage or story consequences are not invented.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Actual Wizard-source canonical owner payment binds the original level-one/two spell and immutable saved area. Altered or missing shape semantics cannot be read as an older result. |
| targeting | dm-guided | The actual placed fifteen-foot cone retains origin, direction, opening, map/scene/floor and size for creature selection and environmental review. |
| rolls | verified | Native actual Dexterity saving throws and failed/saved decisions are retained with original class DC. |
| damageHealing | verified | Base/upcast actual HP and temporary HP, successful-save half damage, replay-safe native application and cancellation are tested; no secondary task causes another damage application. |
| effects | verified | Flammable objects not worn or carried receive an explicit post-result ignition task with actual DM changes and retained outcome. |
| resources | verified | Actual owner upcast payment spends the original slot once. Competing DM damage and environmental decisions do not charge again. |
| actionEconomy | verified | One actual casting action is spent; the subsequent DM environmental decision costs no new attack, action, save or slot. Forced pushes do not spend target turn movement. |
| duration | not-applicable | Instantaneous spell damage and movement have no lasting spell duration or concentration; actual environmental changes remain world state. |
| cleanup | verified | Applied/cancelled states and once-only secondary receipts retain history; cancellation never opens a task or refunds payment. Actual fires/objects are not reset when an instantaneous cast ends. |
| persistence | verified | Two per-spell actual-owner/native DM race cases plus the 117-case shared result suite pass (119 total). Source Timestamp/Reference data, target HP and original shape are preserved. |
| dmResolution | dm-guided | Four desktop/phone Chromium 149 checks exercise actual rule checkboxes, original area details, retained environmental outcomes and unchanged post-result HP/resources. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js), [data/levelOneSecondaryProfiles.js](../../data/levelOneSecondaryProfiles.js), [spells/spellFollowUps.js](../../spells/spellFollowUps.js), [spells/spellAreas.js](../../spells/spellAreas.js), [spells/spellFollowUpPersistence.js](../../spells/spellFollowUpPersistence.js), [tests/level1-secondary-effects.test.mjs](../../tests/level1-secondary-effects.test.mjs), [tests/level1-secondary-shapes.test.mjs](../../tests/level1-secondary-shapes.test.mjs), [spells/spellFollowUpPanel.js](../../spells/spellFollowUpPanel.js), [tests/level1-secondary-effects-emulator.test.mjs](../../tests/level1-secondary-effects-emulator.test.mjs), [tests/level1-secondary-effects.spec.mjs](../../tests/level1-secondary-effects.spec.mjs). Catalog selector: `getDefaultSpellById("burning-hands")`.

### Dissonant Whispers — Playable

- **Present:** One canonical mapped creature, actual Bard action/slot, original caster position, one target contract and original-slot psychic dice are captured before settlement. Failed saves deal 3d6 psychic damage plus 1d6 per higher slot, then spend one available surviving target reaction and propose movement at its current usable walking speed. Ordinary turn movement is retained; zero speed, spent reactions, incapacitation and lethal damage have explicit outcomes. A deafened target automatically succeeds, takes half damage and does not move or spend its reaction. The protected automatic-success receipt rolls no dice, does not consume Resistance or optional bonuses and cannot be supplied by a player. The DM reviews terrain costs, hazards and opportunity attacks or records a different actual route. A later turn or older paid declaration uses a recorded DM resolution without spending a new current-turn reaction. Saved damage, payment and movement are replay-safe and survive reload.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Typed verbal component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **DM decisions and limits:** The geometric proposal is a straight route limited by known physical barriers. The DM must confirm the farthest safe route, terrain costs, occupants, support, elevation and opportunity attacks; alternate routes use normal DM map controls and a retained decision. Outside tracked initiative, after the cast turn/time changes, and for older already-paid casts without the reaction contract, the actual original reaction and route are DM-recorded. No current or invented turn reaction is charged. Unknown hearing facts require DM review through the ordinary condition/save controls. Unsupported private creatures and unusual bodies/movement modes need the existing DM workflow; no hidden data is exposed.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Two full authenticated mapped Bard casts (hearing and deafened targets) confirm actual source selection, level-two slot, payment, final result and reload. The canonical limited-use monster model preserves both save and reaction contracts. |
| targeting | dm-guided | One captured public creature and original cast origin share the existing target-limit, range and floor guards. DM review covers unknown hearing, route, hazards, terrain costs and opportunity attacks; private data is not fabricated. |
| rolls | verified | Saved Wisdom rolls and external DM saves retain protected receipts. Known deafness produces a validated automatic-success result without d20/extra dice or consuming Resistance. Unsupported/malformed receipts and dropped profiles reject; existing Dexterity cover and automatic-failure tests remain intact. |
| damageHealing | verified | Independent 3d6/4d6 formula assertions, failed/half-success psychic damage, immunity, temporary HP, zero-HP behavior and replay checks pass. This is not a healing spell. |
| effects | verified | The actual surviving target spends one available reaction and moves on the approved current-speed route. Known reaction restrictions prevent movement; zero speed spends the available reaction without displacement. Straight-route barriers and fresh position/speed/object facts are checked. |
| resources | verified | Actual owner Bard payment uses one canonical level-one/level-two slot; duplicate results, dismissal and reconnect do not charge another slot. A limited-use monster entry pays once and rejects an omitted automatic-save contract. |
| actionEconomy | verified | Mapped/native casting spends the caster Action; failed-save movement spends only the target Reaction and preserves its turn movement. Later-turn and legacy casts require recorded DM review and do not spend a current reaction for an old event. |
| duration | verified | Instantaneous damage and immediate reaction movement; no concentration, continuing effect or repeated schedule is invented. |
| cleanup | verified | Applied/dismissed outcomes retain their decisions and settle once. No ongoing condition remains. Legacy declarations retain their original capture; protected DM route results do not migrate them or invent resources. |
| persistence | verified | The final full database suite passes 581/581, including ten current/deafened/stale/concurrent/forged/delayed/legacy cases with native SDK values. Actual mapped reloads preserve damage, payment, reaction and movement. The final full package unit suite passes 2,134 cases. |
| dmResolution | dm-guided | Desktop/phone controls retain approval and actual route/reason, allow an alternate route without first accepting a proposal, keep player controls disabled and expose a usable legacy route. The full app uses the visible Return to spell results step after previewing the map. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js), [spells/spellReactionMovement.js](../../spells/spellReactionMovement.js), [spells/spellReactionMovementPersistence.js](../../spells/spellReactionMovementPersistence.js), [spells/spellForcedMovement.js](../../spells/spellForcedMovement.js), [spells/spellForcedMovementPanel.js](../../spells/spellForcedMovementPanel.js), [spells/spellSaveRules.js](../../spells/spellSaveRules.js), [spells/spellOutcomeProtocol.js](../../spells/spellOutcomeProtocol.js), [spells/spellOutcomePanel.js](../../spells/spellOutcomePanel.js), [combat/characterCombatCommands.js](../../combat/characterCombatCommands.js), [combat/monsterSpellcasting.js](../../combat/monsterSpellcasting.js), [combat/actionEconomy.js](../../combat/actionEconomy.js), [combat/savingThrows.js](../../combat/savingThrows.js), [combat/savingThrowPersistence.js](../../combat/savingThrowPersistence.js), [combat/manualSavingThrowEvents.js](../../combat/manualSavingThrowEvents.js), [combat/savingThrowConsumption.js](../../combat/savingThrowConsumption.js), [tests/level1-reaction-movement.test.mjs](../../tests/level1-reaction-movement.test.mjs), [tests/spell-auto-save-success.test.mjs](../../tests/spell-auto-save-success.test.mjs), [tests/level1-reaction-movement-emulator.test.mjs](../../tests/level1-reaction-movement-emulator.test.mjs), [tests/level1-reaction-movement.spec.mjs](../../tests/level1-reaction-movement.spec.mjs), [tests/mapped-reaction-movement.spec.mjs](../../tests/mapped-reaction-movement.spec.mjs). Catalog selector: `getDefaultSpellById("dissonant-whispers")`.

### Guiding Bolt — Playable

- **Present:** An executable attack-damage result recipe is present in the shared public casting/result engine. L1B local essential review: On-hit next incoming attack has advantage, is consumed even on a miss, and expires after the next caster turn. Canonical class/slot/action, base/upcast damage or defense, retained outcomes and concurrency were verified beyond the recipe flag.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Automatic unknown geometry/sight and rare turn-edit/alias/private/form interactions remain future work; the normal public path and recorded DM fact review are retained.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Actual class source and canonical slot payment were exercised in level1-playability fixtures and protected native public results; base casts/upcasts preserve original statistics. |
| targeting | dm-guided | Saved actual public target and source scope are retained; DM/map casting checks applicable range, sight and unknown scene facts. Private and unusual targets keep manual resolution. |
| rolls | verified | Ordinary saved spell attack resolves before damage and secondary effect. Miss/hit handling and native roll application are covered. |
| damageHealing | verified | Actual scaled radiant damage applies once through defenses, temporary HP and HP; source upcast and two-client native outcomes are covered. |
| effects | verified | On-hit next incoming attack has advantage, is consumed even on a miss, and expires after the next caster turn. |
| resources | verified | Normal class-owned slots are consumed exactly once at the selected level; DM result application and secondary effects do not spend another cast or slot. |
| actionEconomy | verified | Canonical original spell action is paid once; saved rolls and later timed benefits/restrictions do not add casting actions. |
| duration | verified | Original source/target turn timing is retained. Ordinary next-turn/end-turn boundary cases passed per-spell secondary-effect tests. |
| cleanup | verified | One-use or timed expiry ends the actual rider/condition; source/target indexes, no-effect saves and misses were verified. |
| persistence | verified | Seven Level 1 native cases include these three spells: two DM clients apply a class-paid upcast once, deny owners result authority and preserve timestamps/references. |
| dmResolution | dm-guided | Normal result controls retain the DM-selected facts and actual outcome. Unknown visibility/geometry and story consequences are never invented. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js), [combat/characterCombatCommands.js](../../combat/characterCombatCommands.js), [combat/attackRollPersistence.js](../../combat/attackRollPersistence.js), [combat/spellRiderTurnCasting.js](../../combat/spellRiderTurnCasting.js), [effects/effectDuration.js](../../effects/effectDuration.js), [tests/level1-riders.test.mjs](../../tests/level1-riders.test.mjs), [tests/level1-buffs.test.mjs](../../tests/level1-buffs.test.mjs), [tests/level1-playability-emulator.test.mjs](../../tests/level1-playability-emulator.test.mjs), [tests/spell-outcomes-emulator.test.mjs](../../tests/spell-outcomes-emulator.test.mjs). Catalog selector: `getDefaultSpellById("guiding-bolt")`.

### Hellish Rebuke — Playable

- **Present:** An executable save-damage result recipe is present in the shared public casting/result engine. One original public creature, canonical class/monster resource, a recorded DM damage-trigger fact and explicit reaction confirmation are retained. Unknown trigger facts block saves/results; an invalid trigger records no effect without refunding payment. Dexterity-save fire damage, half on success, original-slot upcasting, immunity/temporary HP, action/reaction payment, dismissal and saved replay handling use shared engines. New versioned target-trigger-facts-v1 packets are rejected by older clients.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **DM decisions and limits:** The DM confirms the actual immediate damage trigger, visibility and range using a retained public eligibility decision. Damage-event discovery is not automatic; private facts are not exposed. Legacy already-paid packets retain their original semantics.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Actual mapped Warlock level-2 reaction cast passes through trigger confirmation, selected resource, final DM result and reload in tests/mapped-reaction-damage.spec.mjs (output-level1f-reaction-mapped.log). |
| targeting | dm-guided | One actual public creature is selected and retained. Target-limit-v1 rejects multiple-target packets before payment. The DM records that this visible creature just caused the damage while within 60 feet; unknown or invalid trigger facts cannot silently apply damage. |
| rolls | verified | Shared Dexterity-save engine records the version-2 DM trigger receipt with its roll; unknown eligibility rejects before rolling or consuming a one-use effect. Model and native regressions cover both valid/invalid decisions and saved results. |
| damageHealing | verified | Base 2d10 fire and one extra d10 per higher slot use original captured dice. Failed/successful save damage, half rounding, fire immunity, temporary HP, replay and no-effect trigger decision pass focused model/native checks. |
| effects | verified | This spell has no lasting condition or concentration. The actual damage trigger is a retained DM decision; invalid triggers record no effect, valid ones use the ordinary HP result. |
| resources | verified | Actual owner native payment uses the canonical Warlock class source and one selected level-two slot. Replays/dismissal do not spend another resource. Native values on source and target survive. |
| actionEconomy | verified | The actual mapped reaction and real native owner command spend one Reaction in the same cast transaction, preserving the Action. Existing action guards and canonical source/economy validation remain in force. |
| duration | verified | Instantaneous fire damage; no recurring schedule or concentration is invented. |
| cleanup | verified | Saved results become applied or dismissed, retain their decisions and do not leave active effects; replay does not repeat HP or resource use. Existing paid profiles stay readable. |
| persistence | verified | Eight new model cases plus 23 existing target-fact cases pass (31 total); two new native/8 existing facts cases pass (10 total), including two competing DM clients, owner-forgery rejection and SDK preservation. Actual map test reload preserves result/payment. |
| dmResolution | dm-guided | Desktop/phone controls require an explicit true/false DM trigger decision with retained reason and executor/time. The player can read but cannot force a decision. Five new and eight existing UI cases pass (13 total). |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js), [spells/spellTargetFacts.js](../../spells/spellTargetFacts.js), [spells/spellTargetLimits.js](../../spells/spellTargetLimits.js), [spells/spellOutcomeProtocol.js](../../spells/spellOutcomeProtocol.js), [spells/spellOutcomePanel.js](../../spells/spellOutcomePanel.js), [spells/spellCastingRules.js](../../spells/spellCastingRules.js), [combat/characterCombatCommands.js](../../combat/characterCombatCommands.js), [combat/monsterSpellcasting.js](../../combat/monsterSpellcasting.js), [combat/actionEconomy.js](../../combat/actionEconomy.js), [combat/savingThrowPersistence.js](../../combat/savingThrowPersistence.js), [tests/level1-reaction-damage.test.mjs](../../tests/level1-reaction-damage.test.mjs), [tests/level1-reaction-damage-emulator.test.mjs](../../tests/level1-reaction-damage-emulator.test.mjs), [tests/level1-reaction-damage.spec.mjs](../../tests/level1-reaction-damage.spec.mjs), [tests/mapped-reaction-damage.spec.mjs](../../tests/mapped-reaction-damage.spec.mjs). Catalog selector: `getDefaultSpellById("hellish-rebuke")`.

### Inflict Wounds — Playable

- **Present:** An executable attack-damage result recipe is present in the shared public casting/result engine. L1A local acceptance: actual Cleric/Wizard casting-source payment, level-one/two slots, action or Healing Word bonus action, saved outcomes and replay-safe HP verified. Native two-DM upcast application and owner rejection preserve source SDK data. Saved melee attack and necrotic HP outcome use the ordinary attack/result engine.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Automatic unknown sight/path/touch geometry, private/transformed/unusual-target automation, optional components/equipment, broader rare class interactions and polish remain deferred; actual scene facts use DM review.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Actual Cleric spell source, class modifier and canonical payment exercised through createSpellOutcomeRequest and applyConfirmedSpellCast, not just recipe flags. |
| targeting | dm-guided | Actual selected public creature IDs and source map/floor are captured. Normal map casting and DM review handle touch/range/sight facts; private/unknown eligibility uses explicit manual review rather than guessing. |
| rolls | verified | Ordinary saved melee spell attack resolves before HP; base/upcast model and native paths passed. |
| damageHealing | verified | Base 3d10 and level-two 4d10 necrotic damage use captured spell dice and ordinary critical/defense/temporary-HP/HP pipeline; saved hit and native once-only HP passed. |
| effects | verified | Instantaneous damage has no separately maintained buff or concentration effect. Outcome and actual creature changes are retained. |
| resources | verified | Actual normal slot at the selected level is spent once through class-owned canonical resources. Replay and cancellation cannot refund or pay twice; base and upcast source ledgers were checked. |
| actionEconomy | verified | Verified original spell action spent once; result application does not spend another action. |
| duration | not-applicable | Instantaneous: no ongoing duration or concentration applies. Existing unrelated concentration remains subject to ordinary cast rules. |
| cleanup | verified | Applying or cancelling settles the saved request; recent history is retained and repeated application returns alreadyApplied without another HP/resource change. No ongoing effect requires removal. |
| persistence | verified | Four real-permission level-one native cases verified two DM clients applying one class-paid upcast, owner rejection, saved slot usage and preserved timestamps/references. Shared native/release evidence is retained, with fresh per-spell model sequences. |
| dmResolution | dm-guided | Normal result controls allow DM review of actual target facts and saved outcomes; explicit unknown healing-type/living-state choices are preserved. Geometry and story facts remain human decisions where necessary. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js), [combat/characterCombatCommands.js](../../combat/characterCombatCommands.js), [combat/actionEconomy.js](../../combat/actionEconomy.js), [combat/attackRollPersistence.js](../../combat/attackRollPersistence.js), [spells/spellHealingEligibility.js](../../spells/spellHealingEligibility.js), [tests/level1-playability.test.mjs](../../tests/level1-playability.test.mjs), [tests/level1-playability-emulator.test.mjs](../../tests/level1-playability-emulator.test.mjs), [tests/spell-outcomes.test.mjs](../../tests/spell-outcomes.test.mjs), [tests/spell-outcomes-emulator.test.mjs](../../tests/spell-outcomes-emulator.test.mjs). Catalog selector: `getDefaultSpellById("inflict-wounds")`.

### Magic Missile — Playable

- **Present:** An executable projectile-automatic result recipe is present in the shared public casting/result engine. L1A local acceptance: actual Cleric/Wizard casting-source payment, level-one/two slots, action or Healing Word bonus action, saved outcomes and replay-safe HP verified. Native two-DM upcast application and owner rejection preserve source SDK data. Shared dart roll, scaled projectile count and active Shield ward against every dart are verified.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Automatic unknown sight/path/touch geometry, private/transformed/unusual-target automation, optional components/equipment, broader rare class interactions and polish remain deferred; actual scene facts use DM review.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Actual Wizard spell source, class modifier and canonical payment exercised through createSpellOutcomeRequest and applyConfirmedSpellCast, not just recipe flags. |
| targeting | dm-guided | Actual selected public creature IDs and source map/floor are captured. Normal map casting and DM review handle touch/range/sight facts; private/unknown eligibility uses explicit manual review rather than guessing. |
| rolls | verified | Darts hit automatically without attack/save. All darts share the configured roll; Shield force-dart ward suppresses every dart against the protected target. |
| damageHealing | verified | Three base darts and four level-two darts, shared 1d4+1 force roll, defenses/Shield and real temporary-HP/HP outcome were verified. |
| effects | verified | Instantaneous damage has no separately maintained buff or concentration effect. Outcome and actual creature changes are retained. |
| resources | verified | Actual normal slot at the selected level is spent once through class-owned canonical resources. Replay and cancellation cannot refund or pay twice; base and upcast source ledgers were checked. |
| actionEconomy | verified | Verified original spell action spent once; result application does not spend another action. |
| duration | not-applicable | Instantaneous: no ongoing duration or concentration applies. Existing unrelated concentration remains subject to ordinary cast rules. |
| cleanup | verified | Applying or cancelling settles the saved request; recent history is retained and repeated application returns alreadyApplied without another HP/resource change. No ongoing effect requires removal. |
| persistence | verified | Four real-permission level-one native cases verified two DM clients applying one class-paid upcast, owner rejection, saved slot usage and preserved timestamps/references. Shared native/release evidence is retained, with fresh per-spell model sequences. |
| dmResolution | dm-guided | Normal result controls allow DM review of actual target facts and saved outcomes; explicit unknown healing-type/living-state choices are preserved. Geometry and story facts remain human decisions where necessary. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js), [combat/characterCombatCommands.js](../../combat/characterCombatCommands.js), [combat/actionEconomy.js](../../combat/actionEconomy.js), [combat/attackRollPersistence.js](../../combat/attackRollPersistence.js), [spells/spellHealingEligibility.js](../../spells/spellHealingEligibility.js), [tests/level1-playability.test.mjs](../../tests/level1-playability.test.mjs), [tests/level1-playability-emulator.test.mjs](../../tests/level1-playability-emulator.test.mjs), [tests/spell-outcomes.test.mjs](../../tests/spell-outcomes.test.mjs), [tests/spell-outcomes-emulator.test.mjs](../../tests/spell-outcomes-emulator.test.mjs). Catalog selector: `getDefaultSpellById("magic-missile")`.

### Ray of Sickness — Playable

- **Present:** An executable attack-damage + condition-on-hit result recipe is present in the shared public casting/result engine. L1B local essential review: Catalog poison-on-hit rule applies poisoned disadvantages, respects condition immunity, and ends after the next caster turn. Canonical class/slot/action, base/upcast damage or defense, retained outcomes and concurrency were verified beyond the recipe flag.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Automatic unknown geometry/sight and rare turn-edit/alias/private/form interactions remain future work; the normal public path and recorded DM fact review are retained.
- **DM decisions and limits:** The current catalog intentionally describes poison on hit without a separate Constitution save; this review preserves that existing behavior rather than silently changing edition/house rules.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Actual class source and canonical slot payment were exercised in level1-playability fixtures and protected native public results; base casts/upcasts preserve original statistics. |
| targeting | dm-guided | Saved actual public target and source scope are retained; DM/map casting checks applicable range, sight and unknown scene facts. Private and unusual targets keep manual resolution. |
| rolls | verified | Ordinary saved spell attack resolves before damage and secondary effect. Miss/hit handling and native roll application are covered. |
| damageHealing | verified | Actual scaled poison damage applies once through defenses, temporary HP and HP; source upcast and two-client native outcomes are covered. |
| effects | verified | Catalog poison-on-hit rule applies poisoned disadvantages, respects condition immunity, and ends after the next caster turn. |
| resources | verified | Normal class-owned slots are consumed exactly once at the selected level; DM result application and secondary effects do not spend another cast or slot. |
| actionEconomy | verified | Canonical original spell action is paid once; saved rolls and later timed benefits/restrictions do not add casting actions. |
| duration | verified | Original source/target turn timing is retained. Ordinary next-turn/end-turn boundary cases passed per-spell secondary-effect tests. |
| cleanup | verified | One-use or timed expiry ends the actual rider/condition; source/target indexes, no-effect saves and misses were verified. |
| persistence | verified | Seven Level 1 native cases include these three spells: two DM clients apply a class-paid upcast once, deny owners result authority and preserve timestamps/references. |
| dmResolution | dm-guided | Normal result controls retain the DM-selected facts and actual outcome. Unknown visibility/geometry and story consequences are never invented. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js), [combat/characterCombatCommands.js](../../combat/characterCombatCommands.js), [combat/attackRollPersistence.js](../../combat/attackRollPersistence.js), [combat/spellRiderTurnCasting.js](../../combat/spellRiderTurnCasting.js), [effects/effectDuration.js](../../effects/effectDuration.js), [tests/level1-riders.test.mjs](../../tests/level1-riders.test.mjs), [tests/level1-buffs.test.mjs](../../tests/level1-buffs.test.mjs), [tests/level1-playability-emulator.test.mjs](../../tests/level1-playability-emulator.test.mjs), [tests/spell-outcomes-emulator.test.mjs](../../tests/spell-outcomes-emulator.test.mjs). Catalog selector: `getDefaultSpellById("ray-of-sickness")`.

### Thunderwave — Playable

- **Present:** An executable save-damage result recipe is present in the shared public casting/result engine. Local secondary-effect implementation retains the original cone or rotated cube and a protected DM environmental task after saved creature damage/pushes. Eight focused level-one/two damage/save/cancellation/empty-area model cases pass.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Automatic object ignition/movement, hearing discovery and exceptional geometry remain advanced work; actual outcomes use retained DM decisions. Optional components/equipment enforcement remains deferred.
- **DM decisions and limits:** Actual environmental objects, flammability/security, full area inclusion and secret listeners are reviewed by the DM, applied with normal world controls and retained in the original-area decision. Extra incidental damage or story consequences are not invented.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Actual Wizard-source canonical owner payment binds the original level-one/two spell and immutable saved area. Altered or missing shape semantics cannot be read as an older result. |
| targeting | dm-guided | The actual directional fifteen-foot cube retains original caster-facing orientation and center/size. Caster exclusion distinguishes aliases; objects require complete inclusion review. |
| rolls | verified | Native actual Constitution saving throws and failed/saved decisions are retained with original class DC. |
| damageHealing | verified | Base/upcast actual HP and temporary HP, successful-save half damage, replay-safe native application and cancellation are tested; no secondary task causes another damage application. |
| effects | verified | Failed saves push the actual creature ten feet through the shared reviewed movement path; success does not push. Unsecured object movement and the 300-foot audible boom have a retained original-cube task. |
| resources | verified | Actual owner upcast payment spends the original slot once. Competing DM damage and environmental decisions do not charge again. |
| actionEconomy | verified | One actual casting action is spent; the subsequent DM environmental decision costs no new attack, action, save or slot. Forced pushes do not spend target turn movement. |
| duration | not-applicable | Instantaneous spell damage and movement have no lasting spell duration or concentration; actual environmental changes remain world state. |
| cleanup | verified | Applied/cancelled states and once-only secondary receipts retain history; cancellation never opens a task or refunds payment. Actual fires/objects are not reset when an instantaneous cast ends. |
| persistence | verified | Two per-spell actual-owner/native DM race cases plus the 117-case shared result suite pass (119 total). Source Timestamp/Reference data, target HP and original shape are preserved. |
| dmResolution | dm-guided | Four desktop/phone Chromium 149 checks exercise actual rule checkboxes, original area details, retained environmental outcomes and unchanged post-result HP/resources. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js), [data/levelOneSecondaryProfiles.js](../../data/levelOneSecondaryProfiles.js), [spells/spellFollowUps.js](../../spells/spellFollowUps.js), [spells/spellAreas.js](../../spells/spellAreas.js), [spells/spellFollowUpPersistence.js](../../spells/spellFollowUpPersistence.js), [tests/level1-secondary-effects.test.mjs](../../tests/level1-secondary-effects.test.mjs), [tests/level1-secondary-shapes.test.mjs](../../tests/level1-secondary-shapes.test.mjs), [spells/spellFollowUpPanel.js](../../spells/spellFollowUpPanel.js), [tests/level1-secondary-effects-emulator.test.mjs](../../tests/level1-secondary-effects-emulator.test.mjs), [tests/level1-secondary-effects.spec.mjs](../../tests/level1-secondary-effects.spec.mjs). Catalog selector: `getDefaultSpellById("thunderwave")`.

## Weapon and hit riders

### Divine Favor — Playable

- **Present:** Canonical Paladin bonus-action payment and higher-slot casting create one original self-only one-minute concentration effect without dealing instant damage. Current native/body bindings and original cleanup are guarded; older explicitly manual paid declarations retain their original semantics. Actual recorded supported weapon attacks capture the active bonus once, retain immutable normal and critical dice in the protected weapon receipt, apply weapon and radiant defenses separately and then use one combined HP/condition-damage/concentration event. Misses do not consume the lasting buff. Weapon-cantrip initial damage includes the bonus without changing their original fire-leap or movement-thunder follow-ups. A separate DM-confirmed hit path retains actual target, hit/critical ruling, original attack-cost review and protected damage/ending history without spending another action or slot. Known recorded attacks already carrying the bonus cannot receive a duplicate guided copy. Legacy or separately resolved damage needs explicit combined-damage/concentration review. Thirty-one focused models, eleven canonical native permission/concurrency/SDK cases and six desktop/phone actual result-panel cases pass. Native ordinary/critical attacks create one combined damage/save event. Actual controls retain focus, restore retry, keep owner history and record external results without touching already-resolved HP or saves. Canonical mapped and broader regression gates remain pending. Actual desktop/phone Paladin map journeys pass through bonus-action slot use, exact weapon targeting, one combined weapon/radiant HP event and concentration check, original character-sheet concentration ending and reload. All676 native security/spell cases, 67 related browser cases and full local static/unit/data/phase/Pages gates pass. Saved character AC fallback and character-action animation lookup have red-before/green-after shared regressions; keyboard targeting supports precise overlapping-token activation and free cancellation.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Optional materials, ammunition, free hands and advanced component enforcement remain deferred; future material/ammunition campaign settings default disabled. Advanced private/transformed bodies and rare rule interactions remain later work.
- **DM decisions and limits:** Ordinary supported recorded weapon hits automatically include the bonus in one combined event. Legacy/separately resolved hits record actual external damage and combined concentration outcomes without another HP write. Unresolved separate bonuses against concentrating targets are rejected; use the actual recorded weapon attack or retain a completed external ruling instead. Private/transformed/unusual bodies require separate DM handling. Optional materials, equipment, ammunition and advanced component enforcement remain deferred.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Canonical Paladin level1/2 payment models, eleven native permission cases and two actual desktop/phone map casting journeys pass. |
| targeting | verified | Only the original self creature gains the effect. Character aliases share the actor; physical monster bodies cannot borrow another body’s bonus. |
| rolls | verified | Original recorded weapon hits retain their own attack and critical result; ordinary/critical spell dice are captured once. A miss deals no bonus damage. Guided legacy/external rolls remain to be checked through actual controls. |
| damageHealing | verified | Weapon and radiant defenses apply separately before one combined HP event and concentration check. No healing is granted. |
| effects | verified | One persistent original source-bound self buff survives misses and normal attacks; original source/body/profile/time checks and version rejection pass models. |
| resources | verified | Actual normal slot pays once; upcasting adds no die or duration. Recorded hits and protected guided damage spend no new slot. |
| actionEconomy | verified | Casting uses the actual bonus-action resource; weapon attacks use their ordinary workflow. The bonus itself creates no attack/action/reaction. |
| duration | verified | One minute and original concentration are retained; expired or replacement concentration cannot create a new effect or hit. Already recorded damage is not cancelled by later original concentration ending. |
| cleanup | verified | Original effect removal clears only matching original concentration and checks; newer spells survive. Actual sheet ending, automatic map cleanup and reload pass on desktop/phone. External rulings remain readable after cleanup. |
| persistence | verified | All676 native security/spell cases pass, including11 canonical weapon-buff permission/concurrency/SDK cases. All67 related browser cases and two actual mapped desktop/phone Paladin journeys pass through original casting, combined damage/save, source sheet cleanup and reload. Full static/unit/data/phase and Pages gates pass. |
| dmResolution | dm-guided | Guarded actual hit/cost review, explicit external final damage/concentration outcome, retained history and cleanup work through actual desktop/phone controls and native transactions. No dice, HP, save or scene outcome is invented for already-resolved events. |

</details>

Reviewed code: [data/levelOneWeaponBuffProfiles.js](../../data/levelOneWeaponBuffProfiles.js), [spells/spellWeaponBuff.js](../../spells/spellWeaponBuff.js), [spells/spellWeaponBuffRequest.js](../../spells/spellWeaponBuffRequest.js), [spells/spellWeaponAttackBonuses.js](../../spells/spellWeaponAttackBonuses.js), [spells/spellWeaponBuffHits.js](../../spells/spellWeaponBuffHits.js), [spells/spellWeaponBuffHitPersistence.js](../../spells/spellWeaponBuffHitPersistence.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomeProtocol.js](../../spells/spellOutcomeProtocol.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js), [combat/characterCombatCommands.js](../../combat/characterCombatCommands.js), [combat/monsterSpellcasting.js](../../combat/monsterSpellcasting.js), [combat/attackRollPersistence.js](../../combat/attackRollPersistence.js), [combat/weaponHitDamage.js](../../combat/weaponHitDamage.js), [spells/weaponCantrips.js](../../spells/weaponCantrips.js), [effects/effectModel.js](../../effects/effectModel.js), [effects/conditionPersistence.js](../../effects/conditionPersistence.js), [spells/spellOutcomePanel.js](../../spells/spellOutcomePanel.js), [tests/spell-weapon-buff.test.mjs](../../tests/spell-weapon-buff.test.mjs), [tests/spell-weapon-buff-casting.test.mjs](../../tests/spell-weapon-buff-casting.test.mjs), [tests/spell-weapon-buff-hits.test.mjs](../../tests/spell-weapon-buff-hits.test.mjs), [spells/spellWeaponBuffPanel.js](../../spells/spellWeaponBuffPanel.js), [tests/weapon-buffs-emulator.test.mjs](../../tests/weapon-buffs-emulator.test.mjs), [tests/level1-weapon-buffs.spec.mjs](../../tests/level1-weapon-buffs.spec.mjs), [tests/mapped-weapon-buffs.spec.mjs](../../tests/mapped-weapon-buffs.spec.mjs), [combat/attackRolls.js](../../combat/attackRolls.js), [combat/combatActionPlan.js](../../combat/combatActionPlan.js), [tests/spell-combat-regressions.test.mjs](../../tests/spell-combat-regressions.test.mjs), [app.js](../../app.js). Catalog selector: `getDefaultSpellById("divine-favor")`.

### Ensnaring Strike — Playable

- **Present:** Actual catalog timing, concentration, slot scaling and escape/save distinctions are captured in isolated bounded profiles; Wrathful Smite remains a separate next-hit spell. A typed declaration binds the original protected pending weapon hit, actual caster and actual just-hit victim. Misses, modified outcomes/damage, missing receipts and stale map/body/identity reject before payment. Real Paladin/Ranger ordinary and third-level class-slot and Bonus Action payment pass model/native tests without another attack or early HP change. Fresh payment time is captured. Searing preserves another concentration; Ensnaring starts its own original concentration. Concurrent duplicate confirmations charge once. Previously paid generic declarations remain readable without invented triggers or automatic effects. Fresh current-profile casts cannot silently pay from stale generic packets. Actual mapped hit controls list only protected saved hits awaiting damage, require immediate-timing and original-attack-cost review, bind the actual victim rather than the Self preview, refresh stale hits and pass desktop/phone payment journeys. Initial STR save reuses current conditions, modifiers, one-use Resistance selection/consumption and original DC. Large-or-larger advantage cancels ordinary disadvantage correctly. Success or restraint immunity ends only original Ensnaring concentration, without early damage or refund. Missing size/bonus/DC have explicit DM controls and known original facts cannot be overwritten. A failed initial save creates a normal restrained Effect with original minute/concentration/slot/DC and physical start-turn cursor. Recurring piercing scales by original slot, never creates a repeat save, and cannot run before original weapon damage resolves. Protected receipts prevent two DMs applying the same tick twice. Physical monster copies retain separate HP, conditions and Actions. The victim or a helper confirmed within reach can spend its own actual Action on a DM-recorded Strength (Athletics) total. Failure retains restraint and spends the Action; success removes original indexes/effect, ends original concentration and closes its cast. Acting creature/position/elevation/map/turn review is revalidated. Helper-caster cleanup does not restore concentration via a stale payer write. Actual desktop/phone mapped Ranger ordinary/upcast journeys pass through original hotbar weapon hit, reviewed hit selection, payment, initial save, ordinary weapon damage, recurring piercing, Action escape, reload and cleanup. Failed initial attempts exposed a duplicate trigger prompt, cramped effects layout and inconsistent default ground elevation; real source/fixture fixes retained the gameplay assertions. Versioned external/unarmed/already-applied-hit declarations now bind actual public source/victim, a reusable hit label, final hit/critical kind, immediate timing and original cost. Named saved hits retain known target/outcome/receipt and cannot already include this spell. Actual class or public-monster selected resources and Bonus Action pay once. The DM records the full initial hit and combined concentration result without another HP/save/attack write; normal lasting Effects continue from the original slot/DC/deadline. Protected external rulings reject duplicate labels/casts and altered replays. Actual generated website acceptance:45 journeys pass, including12 full mapped protected/external Paladin/Ranger/public-monster casting, target/payment, later turns, saves/escape Actions, reload and cleanup.43 related native cases pass across retained runs, including two-DM races, SDK fields and original-only cleanup. Fourteen external-hit models cover unarmed/critical/already-applied hits, unknown DC, record-only initial damage and rejected duplicate/altered rulings. Earlier paid generic casts remain readable; no saved/custom content was rewritten.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Optional material/component/ammunition/equipment/hands restrictions and custom animations remain deferred; future material/ammunition enforcement defaults to disabled. Advanced private/transformed contexts, automatic Athletics dice/one-use check-bonus integration and geometric helper reach remain future automation; actual full totals, reach and Actions have a working recorded DM workflow.
- **DM decisions and limits:** Locally verified Playable release candidate; not pushed or confirmed live yet. External initial damage and combined concentration are resolved with normal table/HP controls and explicitly recorded by the DM, rather than automatically applied again. Actual helper reach and full Strength (Athletics) totals remain DM-reviewed; the acting creature’s Action, result and cleanup are recorded. Earlier paid generic declarations retain their original readable semantics.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Actual protected-PC and external/unarmed/already-applied declarations pass canonical class and public-monster resource/Bonus Action payment. The real website map/spell bar is verified on desktop and phone; stale identity/body/map/hit facts reject before payment or approval. |
| targeting | verified | The original actual victim replaces the catalog Self preview. Protected hits keep their receipt/target/roll; external hits bind public physical source/victim and recorded DM timing/cost. Ensnaring accepts melee/ranged weapons; Searing accepts melee weapons/unarmed strikes. Known misses, changed targets, pending named external hits and duplicate captured bonuses reject. |
| rolls | verified | Initial STR save, Large advantage/disadvantage cancellation, condition automatic failure, restraint immunity and optional Resistance consumption pass. Missing original size/bonus/DC require explicit DM entries; known originals remain fixed. |
| damageHealing | verified | No initial spell damage is added. At each actual physical victim start, original-slot d6 piercing is applied through shared defenses, temporary HP/maximum HP and concentration handling, with protected cursor/receipt. No repeat save or critical doubling is invented; original weapon damage must be resolved first. |
| effects | verified | Normal restrained Effects/indexes participate in shared attack, save, movement and Action restrictions. Actual victim/helper Athletics escape uses the actor taking the Action; failed checks retain restraint. Public monster targets and independent copies are covered. |
| resources | verified | Ordinary/upcast selected Paladin/Ranger slots and actual public-monster slot pools pay once with the current caster Bonus Action. Two clients cannot charge twice. Initial external hit costs are explicitly reviewed and never charged again; later damage, saves, escape or cleanup do not spend another slot. |
| actionEconomy | dm-guided | Victim or a creature the DM confirms within reach uses its own current-turn Action for an actual Strength (Athletics) check. Both failed and successful attempts have protected receipts; replay cannot charge twice. Outside combat the real Action is DM-reviewed. |
| duration | verified | Original 60-second world-time deadline and original concentration timestamp are stored on the normal Effect. Expiry, replaced concentration and cleanup preserve unrelated newer concentration. |
| cleanup | verified | Successful initial save/immunity, successful escape, original time expiry, manual removal and guided ending clear only original state. Original caster as helper cannot restore its cleared concentration through a later payer write. Supplied public victim aliases are cleared by escape. |
| persistence | verified | Actual generated website acceptance:45 journeys pass, including12 full mapped protected/external Paladin/Ranger/public-monster casting, target/payment, later turns, saves/escape Actions, reload and cleanup.43 related native cases pass across retained runs, including two-DM races, SDK fields and original-only cleanup. Fourteen external-hit models cover unarmed/critical/already-applied hits, unknown DC, record-only initial damage and rejected duplicate/altered rulings. Earlier paid generic casts remain readable; no saved/custom content was rewritten. The282-module release cohort preserves all historical aliases, updates initial startup/result/effect styles and builds the actual Pages artifact. |
| dmResolution | dm-guided | Actual original hit timing/cost, unknown original DC/size/save bonus, missed turn timing and external full-hit/concentration rulings are explicit, readable, protected DM decisions. Victim/helper reach and full Strength (Athletics) checks use the actual acting creature’s Action, recorded failed/successful result and original-only cleanup. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [data/levelOneWeaponHitProfiles.js](../../data/levelOneWeaponHitProfiles.js), [spells/spellWeaponHitSpells.js](../../spells/spellWeaponHitSpells.js), [spells/spellWeaponHitSpellCasting.js](../../spells/spellWeaponHitSpellCasting.js), [combat/spellRiderTurnCasting.js](../../combat/spellRiderTurnCasting.js), [combat/weaponHitDamage.js](../../combat/weaponHitDamage.js), [combat/actionEconomy.js](../../combat/actionEconomy.js), [spells/spellWeaponHitSelection.js](../../spells/spellWeaponHitSelection.js), [spells/spellWeaponHitSpellProfile.js](../../spells/spellWeaponHitSpellProfile.js), [spells/mappedGuidedDeclaration.js](../../spells/mappedGuidedDeclaration.js), [app.js](../../app.js), [spells/spellEnsnaringEffect.js](../../spells/spellEnsnaringEffect.js), [spells/spellEnsnaringActivation.js](../../spells/spellEnsnaringActivation.js), [spells/spellEnsnaringEscape.js](../../spells/spellEnsnaringEscape.js), [spells/spellEnsnaringEscapePersistence.js](../../spells/spellEnsnaringEscapePersistence.js), [effects/ensnaringEscapeControls.js](../../effects/ensnaringEscapeControls.js), [effects/conditionPersistence.js](../../effects/conditionPersistence.js), [effects/effectPanel.css](../../effects/effectPanel.css), [spells/spellHitTurnPersistence.js](../../spells/spellHitTurnPersistence.js), [combat/externalHitResolution.js](../../combat/externalHitResolution.js), [spells/spellExternalHitTrigger.js](../../spells/spellExternalHitTrigger.js), [spells/spellHitExternalRecords.js](../../spells/spellHitExternalRecords.js), [spells/spellHitExternalReview.js](../../spells/spellHitExternalReview.js), [spells/spellAfterHitCapture.js](../../spells/spellAfterHitCapture.js). Catalog selector: `getDefaultSpellById("ensnaring-strike")`.

### Hunter's Mark — Playable

- **Present:** Typed original quarry profile and actual Ranger declaration/payment: one selected slot and bonus action, one target, concentration and no immediate damage/save/attack. Third-level payment captures the existing eight-hour duration profile. Reusable weapon-hit bonus dice preserve original weapon type, fixed1d6 and critical doubling. Pure quarry identity, search-purpose, original duration/concentration and subsequent-turn retarget contracts pass; existing Divine Favor/weapon damage behavior is retained. Fresh actual caster/target identity, map/floor and payment-time guards now precede resource commit. Real DM seen/range approval creates one indexed source/cast-bound normal effect with original concentration/expiry; duplicate approvals are read-only. Ordinary recorded weapon hits now include fixed quarry dice in the same protected hit, double only dice on criticals and create one combined concentration check. Same weapon-type damage is grouped before resistance rounding. Current typed bonus captures cannot be stripped or altered; recorded damage survives later spell ending. Guided original-ending and ordinary Effects removal both clean only the matching mark/indexes/concentration, preserving newer spells and SDK values. Desktop/phone approval, error recovery, player view and ending controls pass. Protected DM-reviewed subsequent-turn retargeting now spends the actual caster bonus once, moves bound actor/token indexes and preserves original slot, concentration and deadline. Historical defeat is explicit when the quarry revived, changed form or left the map; no synthetic zero-HP or turn counters are invented. Wisdom Perception/Survival checks to find this exact quarry reuse ordinary advantage/disadvantage, fear, extra-die and one-use consumption rules. Unknown DCs remain unresolved and no location/story outcome is invented. Already-resolved checks and manual/monster weapon hits record actual rulings without applying HP/actions/saves twice. Independent saved-effect controls survive recent-cast pruning, preserve focused drafts and reject stale quarry captures. Desktop/phone approval, retarget, finding, remount and original-ending journeys pass; eight native permission/concurrency/SDK cases include the new operations. Actual mapped casting exposed a checked single-quarry target still requiring an unrelated template lock. The casting session now accepts exactly one freshly available selected quarry and rejects stale, missing or multiple selections. Thirty-eight selection/session/operation models pass.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Automatic defeat/turn-history inference, advanced weapon rider combinations and unusual historical external-hit reconstruction remain future automation; essential retargeting and external resolution use explicit recorded DM reviews. Typed verbal component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **DM decisions and limits:** Previously paid generic Hunter Mark declarations retain their original manual records and gain no invented benefit. Defeat after marking and a later caster turn are explicit DM-reviewed facts. Historical defeat requires an additional review when current HP does not establish it. Finding results never automatically reveal a location. External hit records require damage/defenses/combined concentration and original action to be resolved beforehand. These records do not apply them again. Playable candidate is locally checked, not confirmed live. Unknown sight, range, historical defeat, later-turn timing and scene/action costs require genuine recorded DM decisions. Automatic turn/defeat inference remains advanced work.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Actual Ranger class/source, one-target declaration and ordinary/third-level slot payment pass with no immediate damage. |
| targeting | dm-guided | Fresh public identity/map/floor and payment-time guards precede resource commit. Original sight and range require actual typed DM approval; desktop/phone controls and native rejection/atomicity cases pass. |
| rolls | verified | Initial cast has no attack/save. Later quarry damage uses shared immutable weapon-hit dice, actual weapon type and critical doubling in the original protected weapon event. |
| damageHealing | verified | Actual native recorded weapon hit includes the fixed quarry bonus in one combined damage/concentration event. Same weapon-type resistance is rounded once; capture alteration/stripping and replay are rejected. |
| effects | dm-guided | Indexed original quarry, fixed weapon bonus, DM-reviewed defeat/subsequent-turn retarget, scoped finding checks and already-resolved external-hit records pass models/native/UI. Automatic historical zero-HP/turn inference is deferred, not fabricated. |
| resources | verified | Actual Ranger selected-slot payment and concentration are preserved. Pure upcast durations match1/8/24hours without damage scaling. |
| actionEconomy | verified | Initial Ranger bonus action and one selected slot pay once. Actual current-caster-turn retarget spends one bonus without declaring a new spell. Search scene/action cost and external attack cost require actual DM review; external paths do not spend again. |
| duration | verified | Original fresh payment time, fixed1/8/24-hour slot durations and exact original concentration identity are preserved through normal serialized effects. Model/native ending checks pass. |
| cleanup | verified | Guided ending and ordinary Effects removal delete only the bound mark and indexes and clear only matching original concentration, preserving a newer spell and its pending checks. |
| persistence | verified | 49 related native SDK/permission/concurrency/indexing cases pass, including eight quarry cases. Independent controls survive pruned casts/remounts. Actual desktop/phone Ranger mapped journeys verify casting, combined damage, retarget/finding, reload and cleanup; corrected opening synchronization and both Paladin legacy journeys pass. |
| dmResolution | dm-guided | Original sight/range, actual defeat and later turn, historical form/revival/off-map defeat, scoped finding results and external weapon damage are recorded with explicit decisions. Unknown facts remain unknown and private facts are excluded. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [data/levelOneWeaponMarkProfiles.js](../../data/levelOneWeaponMarkProfiles.js), [spells/spellWeaponMark.js](../../spells/spellWeaponMark.js), [spells/spellWeaponHitBonusDice.js](../../spells/spellWeaponHitBonusDice.js), [spells/spellWeaponBuff.js](../../spells/spellWeaponBuff.js), [combat/attackRollPersistence.js](../../combat/attackRollPersistence.js), [spells/spellWeaponAttackBonuses.js](../../spells/spellWeaponAttackBonuses.js), [spells/spellWeaponMarkEffect.js](../../spells/spellWeaponMarkEffect.js), [spells/spellWeaponMarkPersistence.js](../../spells/spellWeaponMarkPersistence.js), [effects/effectModel.js](../../effects/effectModel.js), [effects/conditionPersistence.js](../../effects/conditionPersistence.js), [spells/weaponMarkOperations.js](../../spells/weaponMarkOperations.js), [spells/spellWeaponMarkPanel.js](../../spells/spellWeaponMarkPanel.js), [spells/spellOutcomePanel.js](../../spells/spellOutcomePanel.js), [battleMap/castingSession.js](../../battleMap/castingSession.js), [combat/abilityChecks.js](../../combat/abilityChecks.js), [combat/savingThrowConsumption.js](../../combat/savingThrowConsumption.js). Catalog selector: `getDefaultSpellById("hunters-mark")`.

### Searing Smite — Playable

- **Present:** Actual catalog timing, concentration, slot scaling and escape/save distinctions are captured in isolated bounded profiles; Wrathful Smite remains a separate next-hit spell. A typed declaration binds the original protected pending weapon hit, actual caster and actual just-hit victim. Misses, modified outcomes/damage, missing receipts and stale map/body/identity reject before payment. Real Paladin/Ranger ordinary and third-level class-slot and Bonus Action payment pass model/native tests without another attack or early HP change. Fresh payment time is captured. Searing preserves another concentration; Ensnaring starts its own original concentration. Concurrent duplicate confirmations charge once. Previously paid generic declarations remain readable without invented triggers or automatic effects. Fresh current-profile casts cannot silently pay from stale generic packets. DM approval appends initial Searing fire as a typed variant in the existing protected weapon-bonus header. Base weapon/target/roll and prior captured bonuses are retained; the original protected hit receipt is revised atomically. The usual hit applies combined weapon/fire damage with one concentration event, including criticals and upcasting. Initial fire capture survives the ongoing spell ending, without rerolling. Approval/apply replays, changed/stripped bonus data and unsettled original reactions reject or remain read-only. Desktop/phone approval, named bonus breakdown, apply and remount controls pass. Actual mapped hit controls list only protected saved hits awaiting damage, require immediate-timing and original-attack-cost review, bind the actual victim rather than the Self preview, refresh stale hits and pass desktop/phone payment journeys. Normal indexed burning Effects retain the original slot, DC, non-concentration minute deadline and physical start-turn cursor. Initial fire remains captured on the original weapon hit when burning ends. Expiration, manual removal, guided ending and successful-save cleanup remove only original indexes and preserve unrelated concentration. Actual start-turn fire precedes the Constitution save and reuses shared dice, current typed defenses, temporary HP, maximum-HP handling, concentration events, save modifiers and one-use consumption. Protected turn receipts and Effect cursors prevent duplicate ticks; missed/untracked turns require a recorded DM timing decision. Success closes the original guided cast. Seventh-to-ninth-level initial bonuses are accepted by the bounded shared dice validator. Normal Effects desktop/phone controls resolve damage/save, survive reopening, prevent same-turn repeat application and clean up on success. Twenty-eight native related cases include competing DMs resolving one tick/save, replay, real permissions and retained Firestore timestamps/references. When original casting statistics did not record a save DC, actual DM approval can capture a reviewed original DC. Known original DCs cannot be replaced; later class statistics do not overwrite the paid packet. Native and browser cases confirm the captured DC with one original slot/Bonus Action. Actual desktop/phone mapped Paladin ordinary/upcast casting now passes original hotbar hit, selected protected trigger, one class slot/Bonus Action, combined initial weapon/fire damage, reload, recurring fire-before-CON-save and cleanup. A reviewed protected hit reuses its existing timing/cost confirmation instead of opening a second generic trigger dialog. Shared start-turn processing now requires the original saved weapon hit to finish before later damage. If its older history is unavailable, the DM must record how original damage was already resolved. Normal effect cards use a readable single-column controls layout. Searing approval now accepts genuine protected Booming Blade and Green-Flame Blade melee weapon hits. Original weapon/cantrip dice, target, roll, follow-up capture and prior bonus header remain immutable; one usual combined hit and concentration event include ordinary/upcast/critical fire. Later independent movement/leap results remain usable after burning ends. Six dedicated models, three native concurrency/tamper cases and four desktop/phone cantrip-approval journeys pass. Versioned external/unarmed/already-applied-hit declarations now bind actual public source/victim, a reusable hit label, final hit/critical kind, immediate timing and original cost. Named saved hits retain known target/outcome/receipt and cannot already include this spell. Actual class or public-monster selected resources and Bonus Action pay once. The DM records the full initial hit and combined concentration result without another HP/save/attack write; normal lasting Effects continue from the original slot/DC/deadline. Protected external rulings reject duplicate labels/casts and altered replays. Actual generated website acceptance:45 journeys pass, including12 full mapped protected/external Paladin/Ranger/public-monster casting, target/payment, later turns, saves/escape Actions, reload and cleanup.43 related native cases pass across retained runs, including two-DM races, SDK fields and original-only cleanup. Fourteen external-hit models cover unarmed/critical/already-applied hits, unknown DC, record-only initial damage and rejected duplicate/altered rulings. Earlier paid generic casts remain readable; no saved/custom content was rewritten.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Optional material/component/ammunition/equipment/hands restrictions and custom animations remain deferred; future material/ammunition enforcement defaults to disabled. Advanced private/transformed bodies, automatic external/unarmed initial damage capture and unusual multi-rider interactions remain future automation; essential public paths have explicit recorded DM review.
- **DM decisions and limits:** Locally verified Playable release candidate; not pushed or confirmed live yet. External initial damage and combined concentration are resolved with normal table/HP controls and explicitly recorded by the DM, rather than automatically applied again. Private/transformed bodies and unusual hit reconstruction remain advanced follow-up work. Earlier paid generic declarations retain their original readable semantics.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Actual protected-PC and external/unarmed/already-applied declarations pass canonical class and public-monster resource/Bonus Action payment. The real website map/spell bar is verified on desktop and phone; stale identity/body/map/hit facts reject before payment or approval. |
| targeting | verified | The original actual victim replaces the catalog Self preview. Protected hits keep their receipt/target/roll; external hits bind public physical source/victim and recorded DM timing/cost. Ensnaring accepts melee/ranged weapons; Searing accepts melee weapons/unarmed strikes. Known misses, changed targets, pending named external hits and duplicate captured bonuses reject. |
| rolls | verified | Protected original weapon/cantrip hit and critical outcome remain immutable. Initial fire and later fire-before-CON-save use shared dice/modifiers/one-use consumption and protected receipts. External/unarmed initial full-hit damage is a genuine recorded DM result, with original scaled/critical fire shown in the review; unknown original DC has a guarded entry path. |
| damageHealing | verified | Initial ordinary/critical/upcast fire joins the original protected weapon hit, with component defenses and one combined concentration event. Original-slot start-turn fire is applied before the CON save through shared HP/temporary HP/maximum HP/defense/concentration handling; no periodic critical doubling or duplicate tick is invented. Protected blade cantrips retain their independent initial components and later movement/fire-leap captures; critical doubling, component defenses and one combined concentration event are verified. |
| effects | verified | Normal burning Effects preserve original DC/slot/minute and physical turn cursor. Successful saves, actual expiry/manual/guided endings and reload work through the real mapped interface. Initial fire remains captured after burning ends. |
| resources | verified | Ordinary/upcast selected Paladin/Ranger slots and actual public-monster slot pools pay once with the current caster Bonus Action. Two clients cannot charge twice. Initial external hit costs are explicitly reviewed and never charged again; later damage, saves, escape or cleanup do not spend another slot. |
| actionEconomy | verified | The actual original attack paid its action. The after-hit spell spends one real current-caster-turn Bonus Action. Concurrent duplicate confirmations cannot charge again. |
| duration | verified | Original one-minute deadline is preserved on the normal burning Effect and revalidated before every tick. Physical turn tracking has explicit DM review for missed/untracked turns. Real mapped reload/expiration/save cleanup tests pass. |
| cleanup | verified | A successful post-damage CON save, original time expiry, manual removal and guided ending remove original indexes and preserve unrelated concentration/effects and captured initial hit fire. Real map/reload and native concurrency tests pass. |
| persistence | verified | Actual generated website acceptance:45 journeys pass, including12 full mapped protected/external Paladin/Ranger/public-monster casting, target/payment, later turns, saves/escape Actions, reload and cleanup.43 related native cases pass across retained runs, including two-DM races, SDK fields and original-only cleanup. Fourteen external-hit models cover unarmed/critical/already-applied hits, unknown DC, record-only initial damage and rejected duplicate/altered rulings. Earlier paid generic casts remain readable; no saved/custom content was rewritten. The282-module release cohort preserves all historical aliases, updates initial startup/result/effect styles and builds the actual Pages artifact. |
| dmResolution | dm-guided | Actual original hit timing/cost, unknown original DC/size/save bonus, missed turn timing and external full-hit/concentration rulings are explicit, readable, protected DM decisions. Initial external/unarmed fire and critical/upcast dice are displayed for the DM; subsequent fire-before-CON-save uses the original captured rules. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [data/levelOneWeaponHitProfiles.js](../../data/levelOneWeaponHitProfiles.js), [spells/spellWeaponHitSpells.js](../../spells/spellWeaponHitSpells.js), [spells/spellWeaponHitSpellCasting.js](../../spells/spellWeaponHitSpellCasting.js), [combat/spellRiderTurnCasting.js](../../combat/spellRiderTurnCasting.js), [combat/weaponHitDamage.js](../../combat/weaponHitDamage.js), [combat/actionEconomy.js](../../combat/actionEconomy.js), [spells/spellAfterHitBonus.js](../../spells/spellAfterHitBonus.js), [spells/spellWeaponHitSpellPersistence.js](../../spells/spellWeaponHitSpellPersistence.js), [spells/spellWeaponAttackBonuses.js](../../spells/spellWeaponAttackBonuses.js), [spells/spellOutcomePanel.js](../../spells/spellOutcomePanel.js), [spells/spellWeaponHitSelection.js](../../spells/spellWeaponHitSelection.js), [spells/spellWeaponHitSpellProfile.js](../../spells/spellWeaponHitSpellProfile.js), [spells/mappedGuidedDeclaration.js](../../spells/mappedGuidedDeclaration.js), [app.js](../../app.js), [spells/spellAfterHitCapture.js](../../spells/spellAfterHitCapture.js), [spells/spellAfterHitEffect.js](../../spells/spellAfterHitEffect.js), [spells/spellHitTurnTiming.js](../../spells/spellHitTurnTiming.js), [spells/spellHitTurnPersistence.js](../../spells/spellHitTurnPersistence.js), [spells/spellOngoingDamageTarget.js](../../spells/spellOngoingDamageTarget.js), [effects/afterHitTurnControls.js](../../effects/afterHitTurnControls.js), [effects/effectModel.js](../../effects/effectModel.js), [effects/effectPanel.js](../../effects/effectPanel.js), [effects/effectPanel.css](../../effects/effectPanel.css), [spells/weaponCantrips.js](../../spells/weaponCantrips.js), [combat/externalHitResolution.js](../../combat/externalHitResolution.js), [spells/spellExternalHitTrigger.js](../../spells/spellExternalHitTrigger.js), [spells/spellHitExternalRecords.js](../../spells/spellHitExternalRecords.js), [spells/spellHitExternalReview.js](../../spells/spellHitExternalReview.js). Catalog selector: `getDefaultSpellById("searing-smite")`.

### Wrathful Smite — Playable

- **Present:** Actual2014 catalog rules remain distinct from after-hit smites:Bonus Action before the next melee weapon hit, concentration one minute, fixed1d6 psychic (initial critical2d6), initial Wisdom save and later victim Action Wisdom ability CHECK. Higher paid slots never add damage. Canonical Paladin/public-monster ordinary/upcast payment and guarded original Self declaration spend one slot and Bonus, leaving the Action available and causing no attack, HP damage or fear during preparation. Nearby map creatures cannot enter the Self preview or declaration. The normal armed Effect stores original caster/body, paid slot, DC, concentration timestamp and deadline. A genuine DM first-hit/order/cost review binds the actual public victim and records the full initial damage/defenses/combined-concentration outcome without another attack, HP write, save for that damage or resource payment. Optional named already-applied weapon hits retain their protected receipt, final result, victim and known casting order. Unarmed/ranged hits, misses, stale/changed/private bodies, altered replays and duplicate original casts/opportunities reject. No engine hit or timestamp is fabricated for an external hit. The initial Wisdom save reuses current modifiers, optional Resistance and normal consumption. Unknown save bonuses/DCs and ward source types require actual DM review; known originals cannot be replaced. Frightened immunity and active qualifying creature wards prevent the new condition. Failure replaces the armed Effect with one normal indexed frightened Effect bound to the actual fear source and victim. Shared fear attack/check/movement rules remain applicable. The victim uses its own Action for a real Wisdom ability-check total, including current modifiers and frightened disadvantage while the source is visible; this is never a repeat save. Original expiration, successful escape, manual removal and guided ending clean up original indexes and concentration while preserving newer concentration and the recorded hit. Saved old generic casts remain readable/resolvable; new payment cannot use their obsolete declaration. Actual full-map Paladin/monster desktop/phone ordinary/upcast, preparation, recorded initial hit, fear, Action check, reload and original minute-expiration journeys pass. Native two-DM races, one original HP/concentration event, permissions and native SDK metadata preservation pass.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Optional component/material/ammunition/equipment/hand restrictions and custom animations remain deferred; future material/ammunition enforcement defaults to disabled. Automatic engine rider attachment, private/transformed bodies and rare combined interactions are future automation; the essential public original-hit path has a recorded DM decision.
- **DM decisions and limits:** The DM identifies the first actual melee weapon hit after preparation, confirms its original attack cost and resolves the complete weapon+psychic damage and one combined concentration outcome with normal controls before recording it. The app does not deal that initial damage again. The DM supplies unknown original statistics or creature-ward source facts and the actual later Wisdom ability-check total with current modifiers. Frightened is not automatic obedience or lost character control. Public actual bodies are supported. Private/transformed creature interactions and unusual simultaneous/rider combinations need separate DM handling.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Actual canonical Paladin and public-monster map/spell-bar casts pay ordinary/upcast slots and one Bonus before the hit, with the Action available. Source/body/map guards and missing original DC review pass model/native/UI tests. |
| targeting | verified | The actual catalog compiles caster-only preview and mapped preparation even beside another creature. First-hit review binds the actual public physical victim after casting; misses, unarmed/ranged hits, changed/private bodies and altered known receipts reject. |
| rolls | verified | The DM records the actual first eligible melee weapon hit and complete psychic-inclusive initial result. Initial WIS save uses the original DC, current save modifiers, optional Resistance and consumption. Later escape is a victim Action WIS ability CHECK with the actual full total, not a repeat save. Unknown originals require a guarded entry. |
| damageHealing | dm-guided | The complete original weapon hit plus fixed1d6 psychic (initial critical2d6), defenses and one combined concentration event is resolved once with normal HP controls and retained as a protected DM result. Higher slots do not scale dice. Native and mapped tests prove recording causes no duplicate HP/concentration/attack or resource writes. |
| effects | verified | A normal armed Self Effect becomes one indexed, source-bound frightened Effect after the failed initial save. Frightened immunity and creature wards, including unknown source review, are respected. Existing source-aware fear rules remain in combat; no repeat-save effect is created. |
| resources | verified | Actual class/public-monster ordinary and higher-level slots pay once before the hit. Higher slots retain fixed psychic dice. Approval, first-hit recording, saves, escape and cleanup never pay another slot or Bonus; concurrent DM decisions are idempotent. |
| actionEconomy | verified | Preparation pays only the real original Bonus. The actual original attack Action is reviewed/handled separately once without resetting that Bonus. The victim Action ability check spends its current turn Action on both failure and success. Native and real mapped UI assertions pass. |
| duration | verified | Normal armed/fear Effects retain the original60-second deadline and exact concentration timestamp. Reload does not restart duration. Actual map class/monster minute expiration after reload ends the original preparation without a hit or additional payment. |
| cleanup | verified | Successful initial save, immunity/ward prevention, Action WIS check, manual removal, time expiry and guided reconciliation remove the original Effects/indexes/concentration. Newer concentration, original slot use and recorded initial-hit history are preserved. Model/native/full-map reload tests pass. |
| persistence | verified | Six actual canonical map journeys pass:Paladin/public-monster desktop/phone ordinary/upcast hit/fear/Action-check/reload plus both original armed-minute expiry paths. Eight related native cases and final3 next-hit native cases verify races, real rules, one initial HP/concentration event and SDK retention. Existing paid generic declarations remain readable without invented triggers/effects. Generated artifact and release checks are separate publication gates, still local at this review. Generated website acceptance now passes57 journeys, including6 new canonical map cases and6 new UI cases, plus14 related native permission/race/SDK cases.292 JavaScript modules and historical aliases share the level1-next-hit-20270101 cache cohort; the panel stylesheet loader also uses this version.298 selected built/source files match exactly. A final rebuild with the aligned stylesheet passes18 targeted generated-site journeys. Four final native cases include physical monster victim isolation and retained SDK fields; original failures and corrected fixtures remain in the logs. |
| dmResolution | dm-guided | Actual Effects controls collect original hit label, final hit/critical, first-hit and casting order, original attack cost, full damage/defenses/concentration result and current victim. Readable protected history survives cleanup. Unknown save/ward facts and later Action check are explicit reviewed decisions; player controls are read-only and changed clock reviews invalidate. |

</details>

Reviewed code: [data/levelOneWeaponHitProfiles.js](../../data/levelOneWeaponHitProfiles.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellNextHitDeclaration.js](../../spells/spellNextHitDeclaration.js), [spells/spellNextHitCapture.js](../../spells/spellNextHitCapture.js), [spells/spellNextHitCasting.js](../../spells/spellNextHitCasting.js), [spells/spellNextHitEffect.js](../../spells/spellNextHitEffect.js), [spells/spellNextHitPersistence.js](../../spells/spellNextHitPersistence.js), [spells/spellNextHitTrigger.js](../../spells/spellNextHitTrigger.js), [spells/spellNextHitRecords.js](../../spells/spellNextHitRecords.js), [spells/spellNextHitResolution.js](../../spells/spellNextHitResolution.js), [spells/spellExternalWeaponHit.js](../../spells/spellExternalWeaponHit.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/mappedGuidedDeclaration.js](../../spells/mappedGuidedDeclaration.js), [effects/nextHitControls.js](../../effects/nextHitControls.js), [effects/conditionSourceRules.js](../../effects/conditionSourceRules.js), [effects/conditionEscapePersistence.js](../../effects/conditionEscapePersistence.js), [effects/conditionPersistence.js](../../effects/conditionPersistence.js), [effects/effectPanel.js](../../effects/effectPanel.js), [tests/next-hit-precast.test.mjs](../../tests/next-hit-precast.test.mjs), [tests/next-hit-resolution.test.mjs](../../tests/next-hit-resolution.test.mjs), [tests/next-hit-spells-emulator.test.mjs](../../tests/next-hit-spells-emulator.test.mjs), [tests/mapped-next-hit-spells.spec.mjs](../../tests/mapped-next-hit-spells.spec.mjs). Catalog selector: `getDefaultSpellById("wrathful-smite")`.

## Persistent areas and turn triggers

### Entangle — Playable

- **Present:** An executable condition-on-save result recipe is present in the shared public casting/result engine. Actual Druid class casting pays one slot and Action, records the original Strength saving throw and applies initial restraint with concentration-bound one-minute difficult ground. Escape records the actual Strength ability-check total on failure or success, spends one available Action on the affected physical creature’s tracked turn, and retains a DM action decision outside combat. Protected histories, repeat submissions, concurrent DMs, stale reviews, account/ownership changes and saved native values are checked. Escape removes only restraint; ground/concentration stay active until their own exact-cast end. Recorded escape totals remain readable on the Effects panel after reload.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path. Durable turn/event/expiry processing after all DM clients disconnect is unfinished.
- **DM decisions and limits:** The DM confirms the actual ground footprint, elevation, initial target eligibility, walls and unusual surfaces. Walking uses the mapped center path; overlapping difficult ground does not stack. Escape uses the DM-supplied actual Strength ability-check total, including situational modifiers. Automatic escape-check dice and transformed/private-body resolution are deferred; untracked action use is explicitly recorded by the DM. A connected DM handles visible expiry synchronization; saved time/concentration validity prevents stale ground from continuing to charge movement.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Actual mapped Druid spell is selected and cast from the combat action bar in tests/mapped-condition-escape.spec.mjs; source, slot, saved result and reload are asserted. |
| targeting | dm-guided | Actual placed twenty-foot ground area and selected initial creature are retained. DM confirms mapped ground/elevation and actual eligibility; unusual surfaces and hidden bodies require DM review. |
| rolls | dm-guided | Initial Strength save uses the protected shared saving-throw engine. Escape is a Strength ability check against the saved spell DC, with actual external total confirmed and recorded on failure or success; no saving-throw bonus is substituted. |
| damageHealing | not-applicable | Entangle causes no damage or healing. |
| effects | verified | Failed initial saves apply restrained and difficult ground; escaping removes only restraint. Shared restrained attack, Dexterity-save and movement rules are retained. Existing persistent-terrain tests verify overlapping ground and crawling costs. |
| resources | verified | Actual mapped Druid source uses one normal level-one slot; reload and both escape attempts spend no further spell resources. Entangle has no extra effect for a higher slot; canonical slot handling is preserved. |
| actionEconomy | verified | Mapped casting spends the caster Action. Six native and nine model escape cases verify one target Action, failures, duplicate attempts, two-DM races, spent actions, incapacitation and wrong turns. Exploration records actual DM-reviewed action use. Verified expired effect indexes cannot keep blocking the Action while visible cleanup is pending. |
| duration | verified | Existing exact-cast concentration and sixty campaign-second expiry are retained and tested in persistent-terrain.test.mjs; replacement/loss stops active ground. |
| cleanup | verified | Mapped successful escape preserves the ground/concentration. End spell and area clears the original ground and concentration without refunding the slot. Actor/token condition indexes are cleared with protected histories retained. |
| persistence | verified | Native duplicate/competing DM tests preserve SDK Timestamp/DocumentReference values and one receipt. Actual map journey reloads between failed and successful attempts; original slot/result/history survive. |
| dmResolution | dm-guided | Effects controls confirm the actual check total/action, permit cancellation without writes, show retained failed/successful check history and disable player execution on desktop/phone. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js), [app.js](../../app.js), [spells/spellTerrain.js](../../spells/spellTerrain.js), [spells/spellTerrainPersistence.js](../../spells/spellTerrainPersistence.js), [effects/conditionEscape.js](../../effects/conditionEscape.js), [effects/conditionEscapePersistence.js](../../effects/conditionEscapePersistence.js), [effects/conditionPersistence.js](../../effects/conditionPersistence.js), [effects/effectPanel.js](../../effects/effectPanel.js), [tests/persistent-terrain.test.mjs](../../tests/persistent-terrain.test.mjs), [tests/condition-escape.test.mjs](../../tests/condition-escape.test.mjs), [tests/condition-escape-emulator.test.mjs](../../tests/condition-escape-emulator.test.mjs), [tests/condition-escape.spec.mjs](../../tests/condition-escape.spec.mjs), [tests/mapped-condition-escape.spec.mjs](../../tests/mapped-condition-escape.spec.mjs). Catalog selector: `getDefaultSpellById("entangle")`.

### Grease — Playable

- **Present:** Initial Dexterity saves and ordinary until-removed prone use the shared cast/result and condition engine. Canonical Wizard and monster payment preserve one slot/use, casting action and the nonconcentration one-minute duration. Fresh payment anchors the area to actual campaign time, independently of unrelated concentration. The original ten-foot ground square, actual confirmed ground elevation and captured save DC persist. Mapped walking pays the covered difficult-ground fraction; overlapping areas do not stack and flight bypasses ground cost. Protected DM trigger receipts queue ordinary Dexterity rolls for the first entry on any tracked turn and the affected creature’s own turn end, without another cast payment. Outside initiative, actual entries use a campaign-time receipt. Shared saved-roll/results apply ordinary prone and preserve current modifiers and immunities. Scope/visibility/link/body checks, exact declaration fingerprints, concurrent-DM retry protection, current-turn receipt retention and actor revision checks protect saved results. Ended areas reject pending applications, which can be safely dismissed. Ordinary prone remains after area cleanup. Focused and release acceptance: seventeen models, six Grease-specific native permission/concurrency/SDK/payment/outside-combat cases, and three actual desktop/phone mapped Wizard casting/later-save/reload/expiry/early-removal journeys pass. Full static/unit/data/phase/Pages-build gate: 2,176 cases; full native gate: 601 cases. Final cache/import/Pages-build checks pass after verifying every changed runtime module has a current alias.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path. Durable turn/event/expiry processing after all DM clients disconnect is unfinished.
- **DM decisions and limits:** The DM confirms actual first entry, occupied footprint, walls and ground contact; the map cannot infer every surface or historical crossing. Entry/end saves are explicitly queued, not silently invented from reconnect history. Outside initiative, entries for one creature at the same recorded campaign time share a receipt. Advance campaign time before a later distinct entry. Turn-end resolution requires the actual tracked turn before advancing initiative. Hidden/unlinked/transformed or unusual bodies and missed historical events use a recorded DM ruling plus ordinary Effects controls; this public flow does not reveal hidden facts or reconstruct missed events. The area expires by the original campaign clock. Ordinary prone is separately removed by standing or condition controls, and is not removed merely because the grease ends. Older paid Grease results and custom copies keep their declared profiles; no persistent ground or new trigger semantics are silently added.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Actual mapped Wizard cast and native canonical owner payment, initial target selection and saved result. |
| targeting | dm-guided | Actual mapped ten-foot square and initial targets; DM confirms ground surface and elevation. Later public linked creature footprints/elevation/scene/floor are re-read before a saved trigger. |
| rolls | verified | Initial and later Dexterity saves use saved d20 outcomes, current effects, optional bonuses and protected DM roll receipts. |
| damageHealing | not-applicable | Grease deals no damage and restores no HP. |
| effects | verified | Failed saves apply ordinary prone, while difficult ground persists independently; successful saves create no prone. |
| resources | verified | Native canonical owner pays one selected slot; later entry/end saves neither pay another slot nor alter the caster action economy. |
| actionEconomy | verified | Initial cast pays one action. Triggered saves are consequences of the original cast and pay no second action. |
| duration | verified | One minute from actual payment-time campaign clock; no concentration requirement and unrelated concentration is retained. |
| cleanup | verified | Area expiry/DM recorded early removal stop new saves; pending results can be dismissed; ordinary prone is independent. |
| persistence | verified | Six native tests cover two concurrent DMs, permission refusal, altered actor declarations, SDK values, expiry, outside-combat entries and canonical payment. Three actual desktop/phone browser journeys retain area, save receipts, slot usage and conditions across reload. |
| dmResolution | dm-guided | The DM records the qualifying entry/end event and ground-contact reasoning, then uses shared saved-roll/result controls. Unknown/private/historical cases use a recorded manual ruling and ordinary condition controls. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js), [spells/spellTerrainSaves.js](../../spells/spellTerrainSaves.js), [spells/spellTerrainSavePersistence.js](../../spells/spellTerrainSavePersistence.js), [spells/spellTerrainSaveControls.js](../../spells/spellTerrainSaveControls.js). Catalog selector: `getDefaultSpellById("grease")`.

## Healing and restoration

### Cure Wounds — Playable

- **Present:** An executable healing result recipe is present in the shared public casting/result engine. L1A local acceptance: actual Cleric/Wizard casting-source payment, level-one/two slots, action or Healing Word bonus action, saved outcomes and replay-safe HP verified. Native two-DM upcast application and owner rejection preserve source SDK data. Excluded undead/construct targets, living zero-HP recovery/death-save reset and cancelled-without-refund outcomes are covered.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Automatic unknown sight/path/touch geometry, private/transformed/unusual-target automation, optional components/equipment, broader rare class interactions and polish remain deferred; actual scene facts use DM review.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Actual Cleric spell source, class modifier and canonical payment exercised through createSpellOutcomeRequest and applyConfirmedSpellCast, not just recipe flags. |
| targeting | dm-guided | Actual selected public creature IDs and source map/floor are captured. Normal map casting and DM review handle touch/range/sight facts; private/unknown eligibility uses explicit manual review rather than guessing. |
| rolls | not-applicable | No attack or saving throw is part of this healing spell. |
| damageHealing | verified | Actual healing, max-HP clamp and excluded undead/construct rules use spellHealingEligibility and ordinary HP recovery. Living zero-HP/death-save reset and native concurrent healing passed; dead targets remain excluded. |
| effects | verified | Instantaneous HP recovery has no separately maintained buff or concentration effect. Outcome and actual creature changes are retained. |
| resources | verified | Actual normal slot at the selected level is spent once through class-owned canonical resources. Replay and cancellation cannot refund or pay twice; base and upcast source ledgers were checked. |
| actionEconomy | verified | Verified original spell action spent once; result application does not spend another action. |
| duration | not-applicable | Instantaneous: no ongoing duration or concentration applies. Existing unrelated concentration remains subject to ordinary cast rules. |
| cleanup | verified | Applying or cancelling settles the saved request; recent history is retained and repeated application returns alreadyApplied without another HP/resource change. No ongoing effect requires removal. |
| persistence | verified | Four real-permission level-one native cases verified two DM clients applying one class-paid upcast, owner rejection, saved slot usage and preserved timestamps/references. Shared native/release evidence is retained, with fresh per-spell model sequences. |
| dmResolution | dm-guided | Normal result controls allow DM review of actual target facts and saved outcomes; explicit unknown healing-type/living-state choices are preserved. Geometry and story facts remain human decisions where necessary. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js), [combat/characterCombatCommands.js](../../combat/characterCombatCommands.js), [combat/actionEconomy.js](../../combat/actionEconomy.js), [combat/attackRollPersistence.js](../../combat/attackRollPersistence.js), [spells/spellHealingEligibility.js](../../spells/spellHealingEligibility.js), [tests/level1-playability.test.mjs](../../tests/level1-playability.test.mjs), [tests/level1-playability-emulator.test.mjs](../../tests/level1-playability-emulator.test.mjs), [tests/spell-outcomes.test.mjs](../../tests/spell-outcomes.test.mjs), [tests/spell-outcomes-emulator.test.mjs](../../tests/spell-outcomes-emulator.test.mjs). Catalog selector: `getDefaultSpellById("cure-wounds")`.

### Goodberry — Playable

- **Present:** Original Druid spell/action payment creates no healing. A genuine DM quantity decision creates one independent protected supply of1–10 berries. Higher slots do not increase quantity, healing or24-hour potency. Actual eating consumes one berry and the eater action, restores1HP through shared healing/form/restriction rules, and records one day of food. Competing DM transactions, identical retries and owner-forgery attempts cannot duplicate a use. Finite supply and receipts survive deletion of the original caster. Original potency expires without deleting consumed food history or unrelated concentration. Actual external rulings can be recorded without applying HP/actions twice.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Optional components/equipment/hands/advanced V/S and custom animations remain deferred. Native hunger/exhaustion automation and exceptional class combinations remain DM-resolved.
- **DM decisions and limits:** DM confirms actual possession, ability to eat and narrative food facts. No automatic hunger or exhaustion changes are invented. Exceptional feeding and modified healing are resolved by the DM first, then recorded once without another action or HP application. Private uses can be recorded by count only, with no secret details. Existing paid manual Goodberry declarations remain unchanged. New finite supply history is bounded and never silently pruned.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Eight paid-creation models and actual owner payment create only the original finite supply after a real DM quantity decision. Actual Druid Level1 and Ranger Level2 mapped desktop/phone creation, eating, reload and expiry journeys pass. |
| targeting | dm-guided | Mapped creation explicitly binds the actual caster hands even when a nearby creature appears in a touch preview. Fresh current public eater/body identity and actual possession are reviewed at use; unlinked public bodies and transformations retain distinct HP. |
| rolls | not-applicable | Goodberry has no attack or save. |
| damageHealing | verified | Ten use models verify actual1HP shared healing, full HP/healing prevention and exceptional already-resolved cases; native competing-last-berry checks pass. |
| effects | dm-guided | Each actual eating receipt records one day of food. No fabricated hunger/exhaustion or scene effects. |
| resources | verified | Actual paid spell slot is consumed only at creation; original quantities1–10 never scale with slot. Protected use receipts cannot exceed the original supply. |
| actionEconomy | verified | Eating spends the actual mapped eater action on its turn, independently of the caster. Incapable/dead/depleted recipients require separate real DM resolution. |
| duration | verified | Independent original payment-time24-hour potency cannot be extended by replay or recast. |
| cleanup | verified | Expired supplies stop offering eating, keep their history and consumed nourishment. Last use closes only a matching original guided source; original caster deletion does not erase supply. |
| persistence | verified | Seven native SDK/permission/concurrency/expiry/deletion cases pass, preserving Timestamp, reference and future metadata. Actual mapped Druid/Ranger reload retains quantity, receipts and original payment. |
| dmResolution | dm-guided | Three desktop/phone supply UI cases and two actual mapped Druid/Ranger journeys pass for original quantity, eater action, remount/player view, history/expiry, removal and snapshot drafts. Exceptional already-resolved rulings are recorded once without another HP/action application. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [data/levelOneConsumableModes.js](../../data/levelOneConsumableModes.js), [spells/spellConsumables.js](../../spells/spellConsumables.js), [spells/spellConsumableDefinition.js](../../spells/spellConsumableDefinition.js), [spells/spellConsumableCasting.js](../../spells/spellConsumableCasting.js), [spells/spellConsumablePersistence.js](../../spells/spellConsumablePersistence.js), [spells/spellConsumablePanel.js](../../spells/spellConsumablePanel.js), [spells/spellTargetHealing.js](../../spells/spellTargetHealing.js), [combat/spellRiderTurnCasting.js](../../combat/spellRiderTurnCasting.js). Catalog selector: `getDefaultSpellById("goodberry")`.

### Healing Word — Playable

- **Present:** An executable healing result recipe is present in the shared public casting/result engine. L1A local acceptance: actual Cleric/Wizard casting-source payment, level-one/two slots, action or Healing Word bonus action, saved outcomes and replay-safe HP verified. Native two-DM upcast application and owner rejection preserve source SDK data. Excluded undead/construct targets, living zero-HP recovery/death-save reset and cancelled-without-refund outcomes are covered.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Automatic unknown sight/path/touch geometry, private/transformed/unusual-target automation, optional components/equipment, broader rare class interactions and polish remain deferred; actual scene facts use DM review.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Actual Cleric spell source, class modifier and canonical payment exercised through createSpellOutcomeRequest and applyConfirmedSpellCast, not just recipe flags. |
| targeting | dm-guided | Actual selected public creature IDs and source map/floor are captured. Normal map casting and DM review handle touch/range/sight facts; private/unknown eligibility uses explicit manual review rather than guessing. |
| rolls | not-applicable | No attack or saving throw is part of this healing spell. |
| damageHealing | verified | Actual healing, max-HP clamp and excluded undead/construct rules use spellHealingEligibility and ordinary HP recovery. Living zero-HP/death-save reset and native concurrent healing passed; dead targets remain excluded. |
| effects | verified | Instantaneous HP recovery has no separately maintained buff or concentration effect. Outcome and actual creature changes are retained. |
| resources | verified | Actual normal slot at the selected level is spent once through class-owned canonical resources. Replay and cancellation cannot refund or pay twice; base and upcast source ledgers were checked. |
| actionEconomy | verified | Verified one bonus action spent while the normal action remains available; original spell-turn restrictions and class resources use shared canonical economy. |
| duration | not-applicable | Instantaneous: no ongoing duration or concentration applies. Existing unrelated concentration remains subject to ordinary cast rules. |
| cleanup | verified | Applying or cancelling settles the saved request; recent history is retained and repeated application returns alreadyApplied without another HP/resource change. No ongoing effect requires removal. |
| persistence | verified | Four real-permission level-one native cases verified two DM clients applying one class-paid upcast, owner rejection, saved slot usage and preserved timestamps/references. Shared native/release evidence is retained, with fresh per-spell model sequences. |
| dmResolution | dm-guided | Normal result controls allow DM review of actual target facts and saved outcomes; explicit unknown healing-type/living-state choices are preserved. Geometry and story facts remain human decisions where necessary. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js), [combat/characterCombatCommands.js](../../combat/characterCombatCommands.js), [combat/actionEconomy.js](../../combat/actionEconomy.js), [combat/attackRollPersistence.js](../../combat/attackRollPersistence.js), [spells/spellHealingEligibility.js](../../spells/spellHealingEligibility.js), [tests/level1-playability.test.mjs](../../tests/level1-playability.test.mjs), [tests/level1-playability-emulator.test.mjs](../../tests/level1-playability-emulator.test.mjs), [tests/spell-outcomes.test.mjs](../../tests/spell-outcomes.test.mjs), [tests/spell-outcomes-emulator.test.mjs](../../tests/spell-outcomes-emulator.test.mjs). Catalog selector: `getDefaultSpellById("healing-word")`.

## Temporary and maximum HP

### Armor of Agathys — Playable

- **Present:** A versioned self-only action cast grants 5 temporary HP per actual selected slot level for one hour and deals no immediate damage. Explicit keep/replace choice preserves nonstacking pools; original grant ownership, expiration, exhaustion and replacement retain existing False Life semantics. Individual recorded melee hits capture flat cold retaliation from the spell-owned pool before consuming it. The exhausting hit still retaliates; later hits do not. Misses and ranged hits do not trigger; zero actual incoming damage can still trigger an actual melee hit. Durable DM-owned receipts retain the actual attacker, original attack/unit and original pool facts. Retaliation survives pool cleanup/reload, respects typed defenses, costs no extra resource or reaction, and rejects duplicate, changed and stripped results. All684 native security/spell cases,74 related browser cases,43 related focused models and two final actual mapped desktop/phone Warlock journeys pass. The map verifies one level3 pact slot/action, explicit non-immediate retaliation preview, actual critical staff hit, final-pool exhaustion, automatic cleanup, reload with pending cold damage, one actual cold/concentration event and another reload. All-slot scaling, flat critical behavior and old paid guided declarations are preserved. Full local static/unit/data/preset/progress/phase/source ownership and Pages gates pass.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Optional material ingredients, ammunition, equipment/hands and advanced verbal/somatic enforcement; future material/ammunition settings default disabled. Private/transformed bodies, entirely unrecorded external hits and rare interactions remain guided/advanced work.
- **DM decisions and limits:** Ordinary recorded melee attacks include this spell’s follow-up automatically. The DM confirms actual external hit outcomes through the attack-result flow; hits resolved entirely outside it, private/transformed bodies and unlinked creatures need separate DM resolution. Optional material/equipment enforcement and rare interactions remain deferred.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Actual canonical Warlock map casts use the selected pact slot; normal selected-slot models and native owner payment pass. |
| targeting | verified | Only the original public self creature gains its owned pool. Retaliation targets the actual melee attacker and retains original body/actor bindings. |
| rolls | verified | No roll on casting or flat retaliation. Actual recorded melee hit/critical outcomes trigger; misses and ranged attacks do not. The critical hit never doubles flat retaliation. |
| damageHealing | verified | The pool is inspected before each hit, including zero incoming damage and the final exhausting hit. Cold resistance/immunity and one actual concentration damage event pass native tests. |
| effects | verified | Nonstacking spell-owned temporary HP retain keep/replace, manual ownership release and original grant cleanup. |
| resources | verified | One selected spell slot/upcast pays once; retaliation has slotLevel0 and no payment call. Actual mapped Warlock pact slot usage remains one after reconnect. |
| actionEconomy | verified | One original action is spent; retaliation spends no action, reaction or spell slot. The original actual melee attack uses its ordinary action controls. |
| duration | verified | Original one-hour campaign expiry is retained; expired/replaced/empty pools do not create further hits. |
| cleanup | verified | Original pool cleanup does not erase a saved retaliation. The actual desktop/phone map automatically removes the exhausted effect, then reconnects with the cold result still pending. |
| persistence | verified | All684 native security/spell cases pass, including8 new canonical permission/concurrency/SDK cases. All74 related browser cases, full local model/static/data gates and two final actual mapped desktop/phone Warlock pact casts pass through exhaustion, automatic effect cleanup, pending-result reload, cold damage and another reload. |
| dmResolution | dm-guided | The existing actual attack outcome and result controls retain DM hit/miss and damage adjustments; protected actual retaliation can be applied or dismissed without invented attacks or extra costs. |

</details>

Reviewed code: [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellTemporaryHp.js](../../spells/spellTemporaryHp.js), [spells/spellTemporaryHpRetaliation.js](../../spells/spellTemporaryHpRetaliation.js), [spells/spellTemporaryHpPersistence.js](../../spells/spellTemporaryHpPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomeProtocol.js](../../spells/spellOutcomeProtocol.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js), [spells/spellOutcomePanel.js](../../spells/spellOutcomePanel.js), [effects/effectModel.js](../../effects/effectModel.js), [combat/characterCombatCommands.js](../../combat/characterCombatCommands.js), [combat/monsterSpellcasting.js](../../combat/monsterSpellcasting.js), [battleMap/castingSession.js](../../battleMap/castingSession.js), [tests/spell-temporary-hp-retaliation.test.mjs](../../tests/spell-temporary-hp-retaliation.test.mjs), [tests/temporary-hp-retaliation-emulator.test.mjs](../../tests/temporary-hp-retaliation-emulator.test.mjs), [tests/level1-temporary-hp-retaliation.spec.mjs](../../tests/level1-temporary-hp-retaliation.spec.mjs), [tests/mapped-temporary-hp-retaliation.spec.mjs](../../tests/mapped-temporary-hp-retaliation.spec.mjs), [tests/additional-spells.test.mjs](../../tests/additional-spells.test.mjs), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js). Catalog selector: `getDefaultSpellById("armor-of-agathys")`.

### False Life — Playable

- **Present:** An executable temporary-hp result recipe is present in the shared public casting/result engine. Local: self-only targeting is now bound before payment using the existing caster identity contract. Specialized temporary-HP packets keep their version-two pool schema and negotiate self-only/physical-body capabilities; older paid pools remain readable. L1C: real owner payment binds the actual upcast target count or original self-only caster. Four native contract cases pass, including forged-request rejection before payment and competing-DM False Life application; seven buff model cases and 57 target/pool/legacy protocol regressions pass.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **DM decisions and limits:** Temporary HP does not stack. The DM confirms keep or replace. New grants to active forms, private and unlinked targets require manual resolution.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Actual class source and canonical create/pay path are exercised in model checks and native owner transactions. |
| targeting | verified | Actual original caster is bound before payment. Character aliases share one creature; separate monster bodies cannot borrow another self-only target. |
| rolls | verified | Original slot-scaled temporary HP dice are captured before payment and retained through resolution. |
| damageHealing | verified | Actual keep/replace temporary-HP pool does not stack, absorbs damage and expires with its own grant. Native competing DMs apply the level-two 12-HP grant once. |
| effects | verified | Actual temporary-HP grant identity is preserved. |
| resources | verified | Canonical actual-source slot payment and upcasting pass; invalid target scope fails without spending a slot. Existing paid legacy packets remain readable. |
| actionEconomy | verified | The model fixture and native owner transaction spend one actual casting action with the actor-bound spell-turn ledger. |
| duration | verified | Original one-hour nonconcentration duration is checked; newer concentration remains intact. |
| cleanup | verified | Damage absorption and exact owned-grant expiration remove remaining temporary HP; keeping another pool never overwrites it. |
| persistence | verified | New native target-contract tests pass alongside existing shared result/effect/pool persistence checks; owner permissions and exact once-only False Life application are retained. |
| dmResolution | dm-guided | Normal saved result controls require an explicit keep/replace choice when an existing pool makes that necessary. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js), [tests/level1-buffs.test.mjs](../../tests/level1-buffs.test.mjs), [spells/selfSpellTargets.js](../../spells/selfSpellTargets.js), [spells/spellTargetLimits.js](../../spells/spellTargetLimits.js), [spells/spellOutcomeProtocol.js](../../spells/spellOutcomeProtocol.js), [tests/level1-target-contracts-emulator.test.mjs](../../tests/level1-target-contracts-emulator.test.mjs). Catalog selector: `getDefaultSpellById("false-life")`.

### Heroism — Playable

- **Present:** Actual Action/slot class and public-NPC payment captures original modifier, willing touched recipients and physical payment-time turn cursors. Recorded activation creates one ordinary Effect per recipient: frightened immunity and own-start-turn temporary HP with keep/replace, bounded history, reload and original-only cleanup. Actual typed, ordinary, recurring and delayed damage reconcile ended original Heroism-owned HP before absorption.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Optional component/equipment enforcement. Rare private/transformed-body interactions and visual polish.
- **DM decisions and limits:** Private and transformed creatures use separate DM resolution; rare transformed-body overflow is deferred. Untracked or missed recipient turns require an explicit retained DM timing decision.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Actual catalog Bard/Paladin/public-NPC desktop/phone source and built map casts pass; canonical payment captures the original caster, modifier, time, consent and touch. |
| targeting | dm-guided | Checked current creatures confirm without an unrelated point lock. One willing touch recipient per actual slot level, self/other selection, nine-recipient native case, stale positions/bodies and over-slot rejection pass. The DM confirms actual willingness and reach. |
| rolls | not-applicable | No attack roll or saving throw applies to Heroism. |
| damageHealing | verified | No initial HP, damage or healing. Own-start-turn temporary HP uses the original modifier (minimum0), explicit keep/replace, saved physical cursors and no stacking. Current damage paths reconcile ended owned pools before absorption. |
| effects | verified | Normal per-recipient indexed Effects provide frightened immunity without deleting saved fear. Canonical PC aliases and independent monster bodies retain separate effects and owned HP. |
| resources | verified | Native ordinary class/NPC slots, owner special-use grant and NPC daily-use payment pass; model innate/at-will cases pass. Higher slots add recipients only. Later grants/ending spend no resource; replay is rejected. |
| actionEconomy | verified | Actual source/generated Bard/Paladin/NPC map casts spend one Action, preserve the Bonus Action, and use no action for normal own-start-turn grants. Native owner and nine-target casts retain the same action cost. |
| duration | verified | Original payment-time one-minute concentration and immutable casting modifier survive delayed approval, own-turn grants, reload and stat changes. Ending/replacement/expiry retain the original deadline. |
| cleanup | verified | Manual child removal and guided whole-cast ending remove normal Effects and only their remaining owned HP. Expiry/missing Effect/replaced concentration are reconciled before damage. Later manual pools and newer concentration survive; ending does not invent healing. |
| persistence | verified | Twenty focused native-rule cases verify canonical payment, competing DMs, player rejection, SDK preservation, physical bodies, nine recipients and original-only cleanup. Real owner browser synchronization, read-only controls and reload pass on source and built website. |
| dmResolution | dm-guided | Actual casting consent/touch confirmations and saved DM activation/end forms work. Unknown original modifiers require retained review, and untracked/missed turns require an explicit recorded timing choice. The ordinary history identifies kept/replaced pools. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellTurnBuffCasting.js](../../spells/spellTurnBuffCasting.js), [spells/spellTurnBuffActivation.js](../../spells/spellTurnBuffActivation.js), [spells/spellTurnBuffPersistence.js](../../spells/spellTurnBuffPersistence.js), [spells/spellTemporaryHpLifecycle.js](../../spells/spellTemporaryHpLifecycle.js), [effects/turnBuffControls.js](../../effects/turnBuffControls.js), [app.js](../../app.js), [tests/turn-buff-casting-emulator.test.mjs](../../tests/turn-buff-casting-emulator.test.mjs), [tests/turn-buff-spells.spec.mjs](../../tests/turn-buff-spells.spec.mjs), [spells/spellTurnBuffProfile.js](../../spells/spellTurnBuffProfile.js), [spells/spellTurnBuffDeclaration.js](../../spells/spellTurnBuffDeclaration.js), [spells/spellTurnBuffEffect.js](../../spells/spellTurnBuffEffect.js), [spells/spellTurnBuffTurns.js](../../spells/spellTurnBuffTurns.js), [effects/conditionPersistence.js](../../effects/conditionPersistence.js), [effects/combatRules.js](../../effects/combatRules.js), [effects/conditionSourceRules.js](../../effects/conditionSourceRules.js), [battleMap/castingSession.js](../../battleMap/castingSession.js), [tests/mapped-turn-buff-spells.spec.mjs](../../tests/mapped-turn-buff-spells.spec.mjs), [tests/turn-buff-damage-lifecycle.test.mjs](../../tests/turn-buff-damage-lifecycle.test.mjs). Catalog selector: `getDefaultSpellById("heroism")`.

## Conditions and creature control

### Animal Friendship — Playable

- **Present:** Canonical slot-scaled beast casting checks all targets within 30 feet and Intelligence 3 or less. Reviewed original caster sight and recipient sight/hearing feed protected Wisdom saves. Failed saves apply source-bound Charmed for the original 24-hour deadline. Protected room history retains original source, recipient, rules, reviewed facts and results. DM controls roll and retain directed Charisma checks with current conditions, optional bonuses and cancellation. Recorded caster/companion harm, dispelling, expiry and explicit correction remove only the original condition and mirrors; unrelated concentration/resources stay intact. No Charm Person friendly-acquaintance or ending awareness rule is added to Animal Friendship.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Optional components, ammunition, equipment and hand enforcement remain deferred; future material/ammunition settings default disabled. Private-caster/recipient execution, unusual transformed bodies, automatic harm attribution and disconnected-session recovery remain later work.
- **DM decisions and limits:** Original sensory/fighting/companion-harm facts and creature responses require explicit DM decisions. Unknown creature type and Intelligence are reviewed rather than guessed. Shared history uses public-safe notes; private or transformed creatures require separate DM handling. Automatic harmful-event attribution, unusual geometry/body cases and disconnected-session processing remain later automation. Expired conditions stop granting benefits; retained ending decisions record required consequences even after cleanup. Old paid untyped declarations and custom content keep their original semantics.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Canonical owner payment and actual mapped casting pass. Typed new captures are isolated from incompatible mechanics; untyped old paid casts are retained. |
| targeting | verified | Slot-scaled distinct beasts, caster range, Intelligence limit and mutual sight/hearing reviewed; fresh moved/relinked preview rejects before payment. |
| rolls | verified | Protected Wisdom outcomes retain actual sensory/Intelligence facts. External saves require acknowledgment; original review and dice cannot be rewritten. |
| damageHealing | not-applicable | This charm deals no damage and grants no healing. |
| effects | verified | Actual source-bound Charmed prevents harm toward its original charmer. Directed Charisma checks use actual source/recipient identity, current conditions and optional bonuses without deciding creature choices. |
| resources | verified | Actual character/monster payment validates original typed rules, selected slot and slot-scaled targets. Retries and later commands do not spend another slot. |
| actionEconomy | verified | Actual mapped casts spend one action and selected slot. Recording DM checks and endings does not charge another casting action. |
| duration | verified | 24-hour nonconcentration expiry anchors to actual payment, never delayed results. Late pending results cannot create an expired charm. |
| cleanup | verified | Recorded original harm, dispelling or correction removes only its bound condition/mirrors. Automatic expiry stops benefits and retains the ending decision. Newer casts under reused IDs are preserved. |
| persistence | verified | Eight real-permission/native cases include two-DM save/result/check/end races, owner forgery rejection, SDK values and expiry. Desktop/phone controls and four actual mapped reload journeys pass; protected history survives recent cast pruning. |
| dmResolution | dm-guided | DM reviews actual beast/Intelligence and sensory facts, determines responses and records actual caster/companion harm or another ending. No humanoid friendship/awareness rule is invented. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [data/spellCatalogRepairs.js](../../data/spellCatalogRepairs.js), [data/levelOneCharmProfiles.js](../../data/levelOneCharmProfiles.js), [spells/spellCharm.js](../../spells/spellCharm.js), [tests/level1-charm-rules.test.mjs](../../tests/level1-charm-rules.test.mjs), [spells/spellCharmProfile.js](../../spells/spellCharmProfile.js), [spells/spellCharmRequest.js](../../spells/spellCharmRequest.js), [spells/spellLinkedTargets.js](../../spells/spellLinkedTargets.js), [combat/spellRiderTurnCasting.js](../../combat/spellRiderTurnCasting.js), [combat/characterCombatCommands.js](../../combat/characterCombatCommands.js), [combat/monsterSpellcasting.js](../../combat/monsterSpellcasting.js), [tests/level1-charm-casting.test.mjs](../../tests/level1-charm-casting.test.mjs), [spells/spellCharmResolution.js](../../spells/spellCharmResolution.js), [spells/spellCharmEvents.js](../../spells/spellCharmEvents.js), [spells/spellCharmPersistence.js](../../spells/spellCharmPersistence.js), [spells/spellCharmReviewControls.js](../../spells/spellCharmReviewControls.js), [spells/spellCharmPanel.js](../../spells/spellCharmPanel.js), [combat/savingThrowPersistence.js](../../combat/savingThrowPersistence.js), [combat/manualSavingThrowEvents.js](../../combat/manualSavingThrowEvents.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js), [spells/spellOutcomePanel.js](../../spells/spellOutcomePanel.js), [effects/effectModel.js](../../effects/effectModel.js), [tests/level1-charm-resolution.test.mjs](../../tests/level1-charm-resolution.test.mjs), [tests/level1-charm-lifecycle.test.mjs](../../tests/level1-charm-lifecycle.test.mjs), [tests/charm-effects-emulator.test.mjs](../../tests/charm-effects-emulator.test.mjs), [tests/level1-charms.spec.mjs](../../tests/level1-charms.spec.mjs), [tests/mapped-charms.spec.mjs](../../tests/mapped-charms.spec.mjs). Catalog selector: `getDefaultSpellById("animal-friendship")`.

### Charm Person — Playable

- **Present:** Canonical slot-scaled humanoid casting checks all targets within 30 feet of the caster and every pair within 30 feet. Reviewed original sight and actual fighting facts feed protected Wisdom saves, including fighting advantage. Failed saves apply source-bound Charmed for the original one-hour deadline. Protected room history retains original source, recipient, rules, reviewed facts and results. DM controls roll and retain directed Charisma checks with current conditions, optional bonuses and cancellation. Recorded caster/companion harm, dispelling, expiry and explicit correction remove only the original condition and mirrors; unrelated concentration/resources stay intact. The DM handles friendly-acquaintance responses and records the recipient’s awareness of this original caster when ending; no obedience or NPC attitude is invented.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Optional components, ammunition, equipment and hand enforcement remain deferred; future material/ammunition settings default disabled. Private-caster/recipient execution, unusual transformed bodies, automatic harm attribution and disconnected-session recovery remain later work.
- **DM decisions and limits:** Original sensory/fighting/companion-harm facts and creature responses require explicit DM decisions. Unknown creature type and Intelligence are reviewed rather than guessed. Shared history uses public-safe notes; private or transformed creatures require separate DM handling. Automatic harmful-event attribution, unusual geometry/body cases and disconnected-session processing remain later automation. Expired conditions stop granting benefits; retained ending decisions record required consequences even after cleanup. Old paid untyped declarations and custom content keep their original semantics.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Canonical owner payment and actual mapped casting pass. Typed new captures are isolated from incompatible mechanics; untyped old paid casts are retained. |
| targeting | verified | Slot-scaled distinct humanoids, caster range, every-pair range and sight reviewed; fresh moved/relinked preview rejects before payment. |
| rolls | verified | Protected Wisdom outcomes include fighting advantage, cancellation and explicit reasoned mode overrides. External saves require acknowledgment; original review and dice cannot be rewritten. |
| damageHealing | not-applicable | This charm deals no damage and grants no healing. |
| effects | verified | Actual source-bound Charmed prevents harm toward its original charmer. Directed Charisma checks use actual source/recipient identity, current conditions and optional bonuses without deciding creature choices. |
| resources | verified | Actual character/monster payment validates original typed rules, selected slot and slot-scaled targets. Retries and later commands do not spend another slot. |
| actionEconomy | verified | Actual mapped casts spend one action and selected slot. Recording DM checks and endings does not charge another casting action. |
| duration | verified | One-hour nonconcentration expiry anchors to actual payment, never delayed results. Late pending results cannot create an expired charm. |
| cleanup | verified | Recorded original harm, dispelling or correction removes only its bound condition/mirrors. Automatic expiry stops benefits and retains the ending decision. Newer casts under reused IDs are preserved. |
| persistence | verified | Eight real-permission/native cases include two-DM save/result/check/end races, owner forgery rejection, SDK values and expiry. Desktop/phone controls and four actual mapped reload journeys pass; protected history survives recent cast pruning. |
| dmResolution | dm-guided | DM reviews sensory/fighting facts, determines friendly-acquaintance responses, records actual harm and acknowledges recipient awareness at ending. No obedience or attitude is invented. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js), [data/levelOneCharmProfiles.js](../../data/levelOneCharmProfiles.js), [spells/spellCharm.js](../../spells/spellCharm.js), [spells/spellCharmProfile.js](../../spells/spellCharmProfile.js), [spells/spellCharmRequest.js](../../spells/spellCharmRequest.js), [spells/spellLinkedTargets.js](../../spells/spellLinkedTargets.js), [combat/spellRiderTurnCasting.js](../../combat/spellRiderTurnCasting.js), [combat/characterCombatCommands.js](../../combat/characterCombatCommands.js), [combat/monsterSpellcasting.js](../../combat/monsterSpellcasting.js), [tests/level1-charm-casting.test.mjs](../../tests/level1-charm-casting.test.mjs), [spells/spellCharmResolution.js](../../spells/spellCharmResolution.js), [spells/spellCharmEvents.js](../../spells/spellCharmEvents.js), [spells/spellCharmPersistence.js](../../spells/spellCharmPersistence.js), [spells/spellCharmReviewControls.js](../../spells/spellCharmReviewControls.js), [spells/spellCharmPanel.js](../../spells/spellCharmPanel.js), [combat/savingThrowPersistence.js](../../combat/savingThrowPersistence.js), [combat/manualSavingThrowEvents.js](../../combat/manualSavingThrowEvents.js), [spells/spellOutcomePanel.js](../../spells/spellOutcomePanel.js), [effects/effectModel.js](../../effects/effectModel.js), [tests/level1-charm-resolution.test.mjs](../../tests/level1-charm-resolution.test.mjs), [tests/level1-charm-lifecycle.test.mjs](../../tests/level1-charm-lifecycle.test.mjs), [tests/charm-effects-emulator.test.mjs](../../tests/charm-effects-emulator.test.mjs), [tests/level1-charms.spec.mjs](../../tests/level1-charms.spec.mjs), [tests/mapped-charms.spec.mjs](../../tests/mapped-charms.spec.mjs). Catalog selector: `getDefaultSpellById("charm-person")`.

### Color Spray — Playable

- **Present:** Canonical one-action casting pays the selected original slot once, captures 6d10 plus 2d10 per higher slot as an HP budget rather than damage, and retains the original 15-foot cone. The complete chosen public roster is reviewed using fresh current HP, physical body identity and actual eligibility. Whole HP are spent from lowest upward. A meaningful equal-HP boundary needs a recorded DM order; character aliases are one creature and distinct monster tokens sharing a template stay separate. No partial HP damage is applied. Unconscious creatures and creatures unable to see the flash are excluded. Unknown sight needs a DM choice. Eligible creatures are blinded until the original caster’s next turn ends; physical monster turn counters avoid template-alias early expiration. Outside initiative the original six-second deadline is retained. Protected DM result/wake receipts, fresh-review comparisons, current scope/role/body checks, native actor revisions and unknown-version refusal preserve multiplayer state. Replays do not roll/pay/apply again. UI shows pool allocation, recorded ties, eligibility and wake history. An explicit DM area-membership/condition-immunity budget ruling covers uncertain geometry and immunity exceptions. Acceptance: 31 pool/lifecycle models, eight focused native ownership/concurrency/SDK/action cases and seven actual mapped Wizard desktop/phone casting/reload/wake/damage/expiry/turn/tie journeys pass. Full unit/native release gates are pending.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Implement the actual target eligibility, saves/contests, behavior restrictions and repeat/ending rules. Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **DM decisions and limits:** The DM confirms complete original area membership, walls, unusual footprints, unknown creature facts and whether the flash can be seen. Condition-immunity pool-budget exceptions require an explicit recorded ruling; condition immunity still blocks the condition. Public automation covers at most 24 chosen targets and requires linked current bodies. Private/unlinked/transformed bodies or missing historical targets use an explicit recorded DM resolution and ordinary Effects controls; no hidden facts or story outcomes are fabricated. Unresolved results beyond the original lifetime are blocked for dismissal and a recorded historical correction. Unknown/replaced turn clocks use the existing DM timing-review flow. Older paid/custom/manual declarations retain their original fields. No pool, wake action, duration or targeting contract is silently reconstructed for legacy records.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Actual mapped Wizard casting plus real owner level-two canonical payment; selected shape/targets, action and slot are retained. |
| targeting | dm-guided | Original area and target IDs are saved; fresh linked physical identities and HP are reviewed before applying the whole pool. Explicit original-area and eligibility rulings are recorded; private facts are not copied. |
| rolls | verified | One bounded saved pool roll scales by two dice per higher slot. Every die/formula/total is validated; no attack or saving throw is invented. |
| damageHealing | not-applicable | The roll is an HP budget, not damage/healing. Actual map/native checks preserve HP while applying conditions. |
| effects | verified | Eligible creatures receive blinded with the original source-turn clock; sight and unconsciousness exclusions are reviewed. |
| resources | verified | Canonical selected slots/upcasts are paid once. Result application, damage cleanup and expiry pay nothing again. |
| actionEconomy | verified | Casting spends one action. Pool resolution and source-turn cleanup do not spend another action. |
| duration | verified | Ends after the original caster’s next turn, using physical counters for shared-template monster bodies. The six-second outside-combat deadline begins at payment. |
| cleanup | verified | The original source next-turn ending clears blinded. Other template bodies do not expire it early; reload preserves the clock. |
| persistence | verified | Eight native tests cover real ownership, two concurrent DMs, protected receipts, native SDK values, stale HP review, paid wake/damage, player denial and unknown versions. Seven actual mapped journeys cover reload and desktop/phone lifecycle. |
| dmResolution | dm-guided | The DM records complete area/eligibility facts, meaningful ties and condition-immunity budget choices. Unknown/private/historical cases remain explicitly guided rather than silently invented. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [data/levelOneHitPointProfiles.js](../../data/levelOneHitPointProfiles.js), [spells/spellHitPointPool.js](../../spells/spellHitPointPool.js), [spells/spellHitPointPoolRequest.js](../../spells/spellHitPointPoolRequest.js), [spells/spellHitPointPoolResolution.js](../../spells/spellHitPointPoolResolution.js), [spells/spellHitPointPoolControls.js](../../spells/spellHitPointPoolControls.js), [effects/conditionWake.js](../../effects/conditionWake.js), [effects/conditionWakePersistence.js](../../effects/conditionWakePersistence.js), [combat/spellTurnClock.js](../../combat/spellTurnClock.js), [combat/spellRiderTurnCasting.js](../../combat/spellRiderTurnCasting.js), [battleMap/castingSession.js](../../battleMap/castingSession.js). Catalog selector: `getDefaultSpellById("color-spray")`.

### Command — Playable

- **Present:** Immutable2014 one-word Command profile, standard/custom DM choice, explicit sight/language/direct-harm and ordinary creature-type eligibility. Isolated save-command preset reuses ordinary linked WIS saves and one recipient per slot level, with all-pairs30-foot geometry. A typed capability prevents clients from silently stripping command metadata. Actual character/public-NPC payment captures the original word and fresh physical recipient timing, spends one Action/resource and preserves older concentration. Stale positions, bodies, map, DC and injected timing reject before saved writes. Physical next-turn waiting/ready/ended/review state does not expire at a new round before the actual recipient acts or reapply a missed order on a later turn. DM confirmation stores the original word, actual resource, save DC, targets and physical cursors in ordinary DM-owned per-recipient Effects with a bounded audit receipt. Later editable source proposals do not replace that capture; matching committed receipts recover racing approvals. Wisdom saves and eligibility resolve only from the DM-owned declaration. Shared current saving-throw context, extra dice, optional Resistance, one-use consumption, successful-save/no-effect cleanup and recorded external saves are connected. Original next-turn controls record actual standard/custom behavior, genuine inability and historical versus current untracked timing. Halt and ended-turn restrictions project through shared combat/movement contexts; Grovel creates ordinary Prone that survives original-only Command cleanup. The actual catalog one-word casting, dedicated declaration approval and Effects save/turn/cleanup controls pass desktop/phone ordinary/upcast class and public-NPC maps plus a separate real-owner cancellation/synchronization/read-only/reload journey on source and generated websites.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Optional components, equipment enforcement and visual polish. Rare private/transformed-body interactions require a separate DM workflow.
- **DM decisions and limits:** Safe routes, fastest available movement/Dash, dropped possessions, custom word meanings, language, direct harm and actual ability to comply require recorded DM judgments using normal map/inventory tools; these physical/story outcomes are not invented automatically. Missing or restarted physical turn history requires a recorded current-next-turn versus historical decision. Historical orders apply nothing new; untracked turn endings are explicitly cleaned by the DM. Rare private/transformed-body interactions require a separate DM workflow. Optional component/equipment enforcement and visual polish remain deferred.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Actual catalog canonical Cleric/public-NPC desktop/phone Action/slot casts, ordinary/upcast targets and real-owner pre-payment cancellation pass on source and generated websites. New captures retain one actual word and its reviewed meaning. |
| targeting | dm-guided | Current linked physical creatures enforce60-foot caster range, all-pairs30-foot range and one recipient per slot; native nine-recipient lifecycle passes. The DM records actual caster sight, understood language, creature type and direct harm. Undead/ineligible recipients make no save and leave no effect. |
| rolls | verified | WIS saves use only the confirmed DM-owned original DC and recipient, shared current modifiers/conditions, optional Resistance and one-use consumption. Success cleans only this Command; failure awaits the original next turn. External saves record no invented dice, and unknown bonuses require an actual DM review. |
| damageHealing | not-applicable | Command deals no damage or healing. Casting and save failure do not immediately move a creature, drop possessions or knock it Prone. |
| effects | dm-guided | Normal indexed world Effects retain the original word, save and turn. Halt and ended-turn restrictions project through ordinary action/movement contexts without Incapacitated or concentration loss. Grovel applies ordinary Prone on its actual next turn, retained after Command cleanup. Actual routes, drops, custom meanings and inability use explicit saved DM decisions. |
| resources | verified | Canonical character/public-NPC ordinary/upcast payment spends one actual resource, captures the exact selection and preserves older Bless concentration. Later declaration/save/turn/cleanup spend no additional slot. Replay/tamper/race and full ninth-slot lifecycle checks pass. |
| actionEconomy | verified | Source/generated actual map casting spends one Action and preserves the Bonus Action; real-owner cancellation before payment spends neither. Captured-turn Halt/finished behavior blocks actions, bonus/reactions/free actions and movement only on that turn; this is not Incapacitated. |
| duration | dm-guided | Original payment-time physical recipient starts/ends survive approval delay and reload; a new round does not expire the spell before the real next turn. Waiting cannot execute, ended/missed turns cannot be replayed later, and untracked current/historical timing requires an explicit saved DM decision. |
| cleanup | verified | Ineligibility, successful save, inability, original turn cleanup and explicit corrections remove only this Command and its actor/token/alias indexes. Normal Prone, unrelated conditions, HP and concentration survive. Generic outcome/effect editing cannot bypass the dedicated decision flow. |
| persistence | verified | Final25 native Command/Heroism/SDK cases pass, including Command world capture versus owner proposal edits, fake-DM rejection, two-client saves/turns, original resources and all nine recipients through save/turn/cleanup. Five actual source map and47 generated shared journeys include independent owner synchronization/read-only/reload/cleanup. |
| dmResolution | dm-guided | Actual casting/declaration/save/turn/cleanup controls record the original word and genuine recipient facts, behavior, inability or correction with bounded notes and readable bounded history. Custom and standard movement/drop decisions remain honest DM workflows using normal map/inventory tools. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [data/levelOneCommandProfiles.js](../../data/levelOneCommandProfiles.js), [spells/spellCommandProfile.js](../../spells/spellCommandProfile.js), [spells/spellCommandTurns.js](../../spells/spellCommandTurns.js), [spells/spellCommandRequest.js](../../spells/spellCommandRequest.js), [spells/spellCommandCasting.js](../../spells/spellCommandCasting.js), [spells/spellOutcomeProtocol.js](../../spells/spellOutcomeProtocol.js), [combat/spellRiderTurnCasting.js](../../combat/spellRiderTurnCasting.js), [combat/characterCombatCommands.js](../../combat/characterCombatCommands.js), [combat/monsterSpellcasting.js](../../combat/monsterSpellcasting.js), [tests/command-profile-turns.test.mjs](../../tests/command-profile-turns.test.mjs), [tests/command-request.test.mjs](../../tests/command-request.test.mjs), [tests/command-casting.test.mjs](../../tests/command-casting.test.mjs), [spells/spellCommandDeclaration.js](../../spells/spellCommandDeclaration.js), [spells/spellCommandDeclarationPersistence.js](../../spells/spellCommandDeclarationPersistence.js), [effects/effectModel.js](../../effects/effectModel.js), [tests/command-declaration.test.mjs](../../tests/command-declaration.test.mjs), [tests/command-casting-emulator.test.mjs](../../tests/command-casting-emulator.test.mjs), [spells/spellCommandSave.js](../../spells/spellCommandSave.js), [spells/spellCommandSavePersistence.js](../../spells/spellCommandSavePersistence.js), [spells/spellCommandTurnPersistence.js](../../spells/spellCommandTurnPersistence.js), [spells/spellCommandTurnRecord.js](../../spells/spellCommandTurnRecord.js), [spells/spellCommandCombat.js](../../spells/spellCommandCombat.js), [spells/spellCommandCastingControls.js](../../spells/spellCommandCastingControls.js), [spells/spellCommandApprovalControls.js](../../spells/spellCommandApprovalControls.js), [effects/commandControls.js](../../effects/commandControls.js), [effects/combatEffects.js](../../effects/combatEffects.js), [effects/combatRules.js](../../effects/combatRules.js), [effects/effectPanel.js](../../effects/effectPanel.js), [effects/conditionPersistence.js](../../effects/conditionPersistence.js), [combat/savedSavingThrowValidation.js](../../combat/savedSavingThrowValidation.js), [combat/savingThrows.js](../../combat/savingThrows.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js), [app.js](../../app.js), [tests/command-saves.test.mjs](../../tests/command-saves.test.mjs), [tests/command-next-turn.test.mjs](../../tests/command-next-turn.test.mjs), [tests/command-spells.spec.mjs](../../tests/command-spells.spec.mjs), [tests/mapped-command.spec.mjs](../../tests/mapped-command.spec.mjs). Catalog selector: `getDefaultSpellById("command")`.

### Compelled Duel — Not Started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Resolution:** none. Review: pending-level-review.
- **Essential blockers:** No spell-specific playable casting/control/cleanup workflow yet.
- **Deferred automation / optional features:** Implement the actual target eligibility, saves/contests, behavior restrictions and repeat/ending rules. Typed verbal component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | unreviewed | Spell-specific casting is not implemented. |
| targeting | unreviewed | Spell-specific targeting is not implemented. |
| rolls | unreviewed | Spell-specific rolls is not implemented. |
| damageHealing | unreviewed | Spell-specific damageHealing is not implemented. |
| effects | unreviewed | Spell-specific effects is not implemented. |
| resources | unreviewed | Spell-specific resources is not implemented. |
| actionEconomy | unreviewed | Spell-specific actionEconomy is not implemented. |
| duration | unreviewed | Spell-specific duration is not implemented. |
| cleanup | unreviewed | Spell-specific cleanup is not implemented. |
| persistence | unreviewed | Spell-specific persistence is not implemented. |
| dmResolution | unreviewed | Spell-specific dmResolution is not implemented. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("compelled-duel")`.

### Hideous Laughter — Playable

- **Present:** An executable condition-on-save result recipe is present in the shared public casting/result engine. Local L1I draft adds one-creature target-limit-v1 to fresh ordinary/upcast payment. Four model cases and five native target-contract cases pass, alongside 86 existing native condition cases; older paid declarations remain usable. A bounded save-ending-v1 profile is stored with fresh single-creature casts. Initial success or Intelligence ineligibility ends the original spell; failed saves apply prone, incapacitation and inability to stand. Successful repeat and advantage damage saves atomically remove incapacitation, end only the original source concentration and retain a protected ending receipt. Verified one-minute expiry also finishes the original concentration. Ordinary prone remains until standing. Versioned repeat/damage metadata makes older readers request review instead of silently skipping the new ending. Original source timestamps protect newer concentration; older paid snapshots and renamed custom copies remain usable without being rewritten.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path. Durable turn/event/expiry processing after all DM clients disconnect is unfinished.
- **DM decisions and limits:** The DM confirms sight, range, actual creature eligibility and any unknown Intelligence score. Untracked damage requires the existing recorded-damage review; special/private bodies use DM resolution. Older paid declarations/effects retain their original snapshots and manual original-spell ending. The DM uses the existing caster concentration control only after confirming that the original spell, rather than a newer concentration, is ending. A connected DM reconciles expiry. Saved concentration/time checks already prevent expired effects from continuing to restrict actions or standing while visible cleanup is pending. Very late initial results beyond the full original lifetime require a DM current-state/timing decision using Skip/manual correction and the existing original-concentration controls. Historical correction automation is deferred.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Actual Bard casting from the mapped action bar selects and pays a canonical level-two source in all four tests/mapped-laughter.spec.mjs journeys; Wizard and limited-use monster paths are model/native checked. |
| targeting | dm-guided | One-creature target-limit-v1 rejects inflated/erased fresh contracts before payment. Intelligence below 5 produces no effect and closes the original cast; unknown scores require a recorded DM fact. The DM confirms sight, range and unmodeled facts. |
| rolls | verified | Actual initial Wisdom save, end-turn repeat saves and advantage saves after recorded damage use saved roll controls. Failed/successful saves, optional/one-use modifiers, unknown bonuses, concurrent DMs and physical-body scheduling retain existing native regression coverage. |
| damageHealing | not-applicable | The spell causes no damage or healing. Real externally recorded damage queues a separate advantage save; the mapped damage-save journey verifies 3 actual damage remains 3 after the spell ends. |
| effects | verified | Failure applies prone and incapacitated with a standing restriction. The initial effects and ordinary prone retention are asserted on the actual map. Existing native standing tests reject standing while incapacitated and allow it after the blocking condition ends. |
| resources | verified | Actual Bard upcast pays one level-two slot once, with no extra effect scaling or payment on later saves, expiry or reload. Canonical Wizard owner payment and limited-use monster typed-profile checks reject erased/altered ending declarations before resource mutation. |
| actionEconomy | verified | Actual mapped casting consumes the caster Action. Repeat/damage saves and expiry require no additional caster action or resource. Incapacitation uses the shared action/bonus/reaction and standing restrictions. |
| duration | verified | The one-minute concentration effect is stored with the original spell ID, source actor and start timestamp. Initial/repeat/damage success and verified campaign-time expiry clear only that original instance; premature expiry is rejected and newer same-spell concentration is retained. The shared fresh-cast transaction guard binds duration to actual payment time, not an older preview; an already-paid declaration is never reanchored when its result or another update occurs. |
| cleanup | verified | Four mapped journeys cover initial success, repeat success after reload, damage-save success and actual timer cleanup. Incapacitation/standing lock and original concentration end; ordinary prone survives. Failed saves keep the spell. Legacy declarations stay unchanged and unknown ending metadata blocks automatic resolution. |
| persistence | verified | 98 focused native database cases pass, including two-DM ending races, replay receipts, immutable source binding, actual owner payment, corrupted-version rejection and SDK Timestamp/DocumentReference retention. Source/current map state survives reload in all four mapped journeys. |
| dmResolution | dm-guided | Unknown facts and untracked damage use retained DM decisions. Current and historical metadata remain explicit; older clients reject new initial results and new repeat/damage rules instead of partially resolving them. Actual app callbacks pass on desktop/phone with existing condition and escape controls preserved. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js), [spells/spellSaveEnding.js](../../spells/spellSaveEnding.js), [spells/spellTargetLimits.js](../../spells/spellTargetLimits.js), [spells/spellOutcomeProtocol.js](../../spells/spellOutcomeProtocol.js), [effects/effectModel.js](../../effects/effectModel.js), [effects/conditionRepeatSaves.js](../../effects/conditionRepeatSaves.js), [effects/conditionDamageEvents.js](../../effects/conditionDamageEvents.js), [effects/conditionPersistence.js](../../effects/conditionPersistence.js), [effects/conditionRepeatSavePersistence.js](../../effects/conditionRepeatSavePersistence.js), [effects/conditionSavingThrowPersistence.js](../../effects/conditionSavingThrowPersistence.js), [combat/characterCombatCommands.js](../../combat/characterCombatCommands.js), [combat/monsterSpellcasting.js](../../combat/monsterSpellcasting.js), [tests/level1-laughter.test.mjs](../../tests/level1-laughter.test.mjs), [tests/level1-target-contracts-emulator.test.mjs](../../tests/level1-target-contracts-emulator.test.mjs), [tests/condition-bindings-emulator.test.mjs](../../tests/condition-bindings-emulator.test.mjs), [tests/mapped-laughter.spec.mjs](../../tests/mapped-laughter.spec.mjs), [tests/spell-save-ending.spec.mjs](../../tests/spell-save-ending.spec.mjs), [combat/spellRiderTurnCasting.js](../../combat/spellRiderTurnCasting.js). Catalog selector: `getDefaultSpellById("hideous-laughter")`.

### Sleep — Playable

- **Present:** Canonical one-action casting pays the selected original slot once, captures 5d8 plus 2d8 per higher slot as an HP budget rather than damage, and retains the selected 20-foot-radius area. The complete chosen public roster is reviewed using fresh current HP, physical body identity and actual eligibility. Whole HP are spent from lowest upward. A meaningful equal-HP boundary needs a recorded DM order; character aliases are one creature and distinct monster tokens sharing a template stay separate. No partial HP damage is applied. Unconscious, undead, charm-immune and magic-sleep-immune targets are excluded; unknown facts require a DM choice. Failed eligibility costs no pool. Successful sleep applies ordinary prone plus one minute of unconsciousness from actual payment. Damage, verified expiry or another creature spending an action ends only the original unconscious effect; ordinary prone remains. Protected DM result/wake receipts, fresh-review comparisons, current scope/role/body checks, native actor revisions and unknown-version refusal preserve multiplayer state. Replays do not roll/pay/apply again. UI shows pool allocation, recorded ties, eligibility and wake history. An explicit DM area-membership/condition-immunity budget ruling covers uncertain geometry and immunity exceptions. Acceptance: 31 pool/lifecycle models, eight focused native ownership/concurrency/SDK/action cases and seven actual mapped Wizard desktop/phone casting/reload/wake/damage/expiry/turn/tie journeys pass. Full unit/native release gates are pending.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Implement the actual target eligibility, saves/contests, behavior restrictions and repeat/ending rules. Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **DM decisions and limits:** The DM confirms complete original area membership, walls, unusual footprints, unknown creature facts and whether the flash can be seen. Condition-immunity pool-budget exceptions require an explicit recorded ruling; condition immunity still blocks the condition. Public automation covers at most 24 chosen targets and requires linked current bodies. Private/unlinked/transformed bodies or missing historical targets use an explicit recorded DM resolution and ordinary Effects controls; no hidden facts or story outcomes are fabricated. Unresolved results beyond the original lifetime are blocked for dismissal and a recorded historical correction. Unknown/replaced turn clocks use the existing DM timing-review flow. Older paid/custom/manual declarations retain their original fields. No pool, wake action, duration or targeting contract is silently reconstructed for legacy records.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Actual mapped Wizard casting plus real owner level-two canonical payment; selected shape/targets, action and slot are retained. |
| targeting | dm-guided | Original area and target IDs are saved; fresh linked physical identities and HP are reviewed before applying the whole pool. Explicit original-area and eligibility rulings are recorded; private facts are not copied. |
| rolls | verified | One bounded saved pool roll scales by two dice per higher slot. Every die/formula/total is validated; no attack or saving throw is invented. |
| damageHealing | not-applicable | The roll is an HP budget, not damage/healing. Actual map/native checks preserve HP while applying conditions. |
| effects | verified | Eligible creatures receive ordinary prone and unconscious; unknown eligibility is reviewed. Condition immunity prevents accidental prone or unconscious effects. |
| resources | verified | Canonical selected slots/upcasts are paid once. Result application, damage cleanup and expiry pay nothing again. |
| actionEconomy | verified | Casting spends one action; a different waking creature spends its own action in the protected wake transaction. Replays and invalid/stale/private attempts spend nothing. |
| duration | verified | One minute begins at actual owner payment. Source concentration is unnecessary; affected unconscious creatures lose their own concentration. |
| cleanup | verified | Damage, original expiry and a recorded paid wake action remove the original unconscious effect and retain ordinary prone. Late pending results need dismissal/historical review. |
| persistence | verified | Eight native tests cover real ownership, two concurrent DMs, protected receipts, native SDK values, stale HP review, paid wake/damage, player denial and unknown versions. Seven actual mapped journeys cover reload and desktop/phone lifecycle. |
| dmResolution | dm-guided | The DM records complete area/eligibility facts, meaningful ties and condition-immunity budget choices. Unknown/private/historical cases remain explicitly guided rather than silently invented. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [data/levelOneHitPointProfiles.js](../../data/levelOneHitPointProfiles.js), [spells/spellHitPointPool.js](../../spells/spellHitPointPool.js), [spells/spellHitPointPoolRequest.js](../../spells/spellHitPointPoolRequest.js), [spells/spellHitPointPoolResolution.js](../../spells/spellHitPointPoolResolution.js), [spells/spellHitPointPoolControls.js](../../spells/spellHitPointPoolControls.js), [effects/conditionWake.js](../../effects/conditionWake.js), [effects/conditionWakePersistence.js](../../effects/conditionWakePersistence.js), [combat/spellTurnClock.js](../../combat/spellTurnClock.js), [combat/spellRiderTurnCasting.js](../../combat/spellRiderTurnCasting.js), [battleMap/castingSession.js](../../battleMap/castingSession.js). Catalog selector: `getDefaultSpellById("sleep")`.

## Bonuses and defenses

### Bane — Playable

- **Present:** An executable debuff-on-save result recipe is present in the shared public casting/result engine. Local: versioned shared target-count contract now validates the actual selected creature count against the chosen upcast before payment, rather than relying on the picker count. L1C: real owner payment binds the actual upcast target count or original self-only caster. Four native contract cases pass, including forged-request rejection before payment and competing-DM False Life application; seven buff model cases and 57 target/pool/legacy protocol regressions pass.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Actual class source and canonical create/pay path are exercised in model checks and native owner transactions. |
| targeting | verified | Actual base/upcast count is bound before dice/payment; inflated saved packet bounds are rejected by canonical native payment. |
| rolls | verified | Actual ordinary attack and saving-throw modifiers roll the saved d4 bonus or penalty; same-spell copies do not stack. |
| damageHealing | not-applicable | This buff/debuff does not deal damage or restore HP. |
| effects | verified | Bless/Bane change real attack and save calculations. Bane successful saves apply no penalty. |
| resources | verified | Canonical actual-source slot payment and upcasting pass; invalid target scope fails without spending a slot. Existing paid legacy packets remain readable. |
| actionEconomy | verified | The model fixture and native owner transaction spend one actual casting action with the actor-bound spell-turn ledger. |
| duration | verified | Original one-minute concentration and replaced/expired concentration are checked. |
| cleanup | verified | Shared effect timing/removal filters expire the modifier and remove indexed copies; native shared buff removal evidence is retained. |
| persistence | verified | New native target-contract tests pass alongside existing shared result/effect/pool persistence checks; owner permissions and exact once-only False Life application are retained. |
| dmResolution | dm-guided | Normal saved results retain actual DM-selected targets and Bane saving-throw outcomes. Unknown scene facts remain reviewed choices. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js), [tests/level1-buffs.test.mjs](../../tests/level1-buffs.test.mjs), [spells/selfSpellTargets.js](../../spells/selfSpellTargets.js), [spells/spellTargetLimits.js](../../spells/spellTargetLimits.js), [spells/spellOutcomeProtocol.js](../../spells/spellOutcomeProtocol.js), [tests/level1-target-contracts-emulator.test.mjs](../../tests/level1-target-contracts-emulator.test.mjs). Catalog selector: `getDefaultSpellById("bane")`.

### Bless — Playable

- **Present:** An executable buff result recipe is present in the shared public casting/result engine. Local: versioned shared target-count contract now validates the actual selected creature count against the chosen upcast before payment, rather than relying on the picker count. L1C: real owner payment binds the actual upcast target count or original self-only caster. Four native contract cases pass, including forged-request rejection before payment and competing-DM False Life application; seven buff model cases and 57 target/pool/legacy protocol regressions pass.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Actual class source and canonical create/pay path are exercised in model checks and native owner transactions. |
| targeting | verified | Actual base/upcast count is bound before dice/payment; inflated saved packet bounds are rejected by canonical native payment. |
| rolls | verified | Actual ordinary attack and saving-throw modifiers roll the saved d4 bonus or penalty; same-spell copies do not stack. |
| damageHealing | not-applicable | This buff/debuff does not deal damage or restore HP. |
| effects | verified | Bless/Bane change real attack and save calculations. Bane successful saves apply no penalty. |
| resources | verified | Canonical actual-source slot payment and upcasting pass; invalid target scope fails without spending a slot. Existing paid legacy packets remain readable. |
| actionEconomy | verified | The model fixture and native owner transaction spend one actual casting action with the actor-bound spell-turn ledger. |
| duration | verified | Original one-minute concentration and replaced/expired concentration are checked. |
| cleanup | verified | Shared effect timing/removal filters expire the modifier and remove indexed copies; native shared buff removal evidence is retained. |
| persistence | verified | New native target-contract tests pass alongside existing shared result/effect/pool persistence checks; owner permissions and exact once-only False Life application are retained. |
| dmResolution | dm-guided | Normal saved results retain actual DM-selected targets and Bane saving-throw outcomes. Unknown scene facts remain reviewed choices. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js), [tests/level1-buffs.test.mjs](../../tests/level1-buffs.test.mjs), [spells/selfSpellTargets.js](../../spells/selfSpellTargets.js), [spells/spellTargetLimits.js](../../spells/spellTargetLimits.js), [spells/spellOutcomeProtocol.js](../../spells/spellOutcomeProtocol.js), [tests/level1-target-contracts-emulator.test.mjs](../../tests/level1-target-contracts-emulator.test.mjs). Catalog selector: `getDefaultSpellById("bless")`.

### Faerie Fire — Playable

- **Present:** Preserved prototype evidence: Reusable strict original twenty-foot cube, one-minute concentration, Dexterity save, blue/green/violet color and ten-foot dim-light profile. Custom copies use the same shared mechanics. Preserved prototype evidence: Original failed saves persist source/body-bound outlines. Actual sight determines weapon/spell advantage; invisible-condition benefits are suppressed without deleting saved invisibility. Preserved prototype evidence: Actual selected slot/action and fresh caster/target positions, map/floor, range, original paid time and capability/reaction binding are validated. Object-only areas retain their object/light tasks without creature saves. Preserved prototype evidence: Versioned DM decisions record actual original objects/carried objects, light sources and prior lighting. Cleanup requires original expiry or concentration ending; late original decisions require historical context. No unrelated light or HP is altered. Integrated focused checks pass68 model/legacy cases,176 full recipe/outcome matrix cases,15 cache/map/combat cases and11 actual native permission/concurrency/casting/cleanup cases against unchanged current-main rules. Current-main integration passes11 focused native cases and310 broad permission/old-spell cases,93 desktop/phone creator/map/environment cases and7 prior guided/weapon journeys. No backend rule changes are required. All224 registered local gate commands were exercised:218 passed; the other6 contain only the pre-existing external Firebase.js mirror mismatch for the separate unpublished rules. No test or rule file was weakened. Build and focused cache/audit checks pass; hosted source-owned gates remain mandatory.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Optional components/equipment/ammunition, unusual interactions, private-equivalent automation and visual polish remain later phases.
- **DM decisions and limits:** The DM records actual objects, carried objects, map lighting and its restoration; there is no invented lighting or sight through walls/blindness. The attack engine requires actual sight. Unknown/private/unrepresented bodies and rosters beyond the shared 24-target limit need actual DM effect controls and a retained ruling; later entrants are not added.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Canonical Druid desktop/phone map casting, real original cube placement, chosen color, every original save and successful payment pass. Shared casting-session cancellation, color lock and stale declarations are tested. |
| targeting | verified | Fresh original twenty-foot cube, source/body/range/elevation and public targets validate before payment; objects skip creature saves and the original roster has retained DM review. |
| rolls | verified | Original Dexterity save and success/failure are retained; direct UI records the protected failed save before application. No repeat save is invented. |
| damageHealing | not-applicable | The original spell intrinsically deals no damage or healing. |
| effects | verified | Seen outlined targets grant attack advantage. Nonstacking, invisible roll-perk suppression, saved invisible condition, body scope and unknown sight tests pass. |
| resources | verified | Native canonical slot-one/slot-two and actual map upcasting consume exactly the chosen slot once; original higher slots provide no added effect. Duplicate results and environmental decisions never repay. |
| actionEconomy | verified | Native owner payment spends exactly one action; object/light decisions and cleanup spend no additional resource. |
| duration | verified | Original minute is anchored at fresh payment time and concentration is tied to its original spell/start. Expiry and replacement deny further attack benefit. |
| cleanup | dm-guided | Original minute/concentration expiry removes creature benefits through the effect system. Actual object/ten-foot-light restoration is recorded after that ending, preserving other light and newer casts. Native, direct UI and canonical map expiry/reload checks pass. |
| persistence | verified | Current-main native owner/DM/concurrency/SDK checks pass11/11; broader unchanged-rule permission and prior-spell checks pass310/310.100 desktop/phone integration cases cover original casting, reload, cleanup and prior paid guided/weapon workflows. Older paid records keep their original rules without migration. |
| dmResolution | dm-guided | Actual original objects, carried objects, color and light changes are recorded separately from creature saves, with an original-ending cleanup decision and late historical context safeguards. |

</details>

Reviewed code: [data/levelOneOutlineProfiles.js](../../data/levelOneOutlineProfiles.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellOutlineProfile.js](../../spells/spellOutlineProfile.js), [spells/spellOutlineRequest.js](../../spells/spellOutlineRequest.js), [spells/spellFollowUps.js](../../spells/spellFollowUps.js), [spells/spellFollowUpPersistence.js](../../spells/spellFollowUpPersistence.js), [spells/spellFollowUpPanel.js](../../spells/spellFollowUpPanel.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js), [combat/attackRolls.js](../../combat/attackRolls.js), [battleMap/castingSession.js](../../battleMap/castingSession.js), [combat/spellRiderTurnCasting.js](../../combat/spellRiderTurnCasting.js), [tests/spell-outline-profile.test.mjs](../../tests/spell-outline-profile.test.mjs), [tests/spell-outline-casting.test.mjs](../../tests/spell-outline-casting.test.mjs), [tests/spell-phased-area-follow-ups.test.mjs](../../tests/spell-phased-area-follow-ups.test.mjs), [tests/outline-casting-session.test.mjs](../../tests/outline-casting-session.test.mjs), [tests/outline-spells-emulator.test.mjs](../../tests/outline-spells-emulator.test.mjs), [tests/outline-spells.spec.mjs](../../tests/outline-spells.spec.mjs), [tests/mapped-outline.spec.mjs](../../tests/mapped-outline.spec.mjs). Catalog selector: `getDefaultSpellById("faerie-fire")`.

### Feather Fall — Not Started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Resolution:** none. Review: pending-level-review.
- **Essential blockers:** No spell-specific playable casting/control/cleanup workflow yet.
- **Deferred automation / optional features:** Implement the actual bonuses/defenses, qualifying rolls/damage, consumption/stacking and ending rules. Typed verbal/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | unreviewed | Spell-specific casting is not implemented. |
| targeting | unreviewed | Spell-specific targeting is not implemented. |
| rolls | unreviewed | Spell-specific rolls is not implemented. |
| damageHealing | unreviewed | Spell-specific damageHealing is not implemented. |
| effects | unreviewed | Spell-specific effects is not implemented. |
| resources | unreviewed | Spell-specific resources is not implemented. |
| actionEconomy | unreviewed | Spell-specific actionEconomy is not implemented. |
| duration | unreviewed | Spell-specific duration is not implemented. |
| cleanup | unreviewed | Spell-specific cleanup is not implemented. |
| persistence | unreviewed | Spell-specific persistence is not implemented. |
| dmResolution | unreviewed | Spell-specific dmResolution is not implemented. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("feather-fall")`.

### Mage Armor — Playable

- **Present:** The actual catalog uses an isolated versioned base-armor recipe with one original willing touch creature, canonical class slot/action payment, selected higher slots without extra targets, and fresh recipient/body identity review. Older paid manual declarations and authored custom content are preserved. An actual normalized source-bound buff selects the better ordinary or 13 + current Dexterity + reviewed shield base formula before separate spell AC bonuses. Shared attacks, map tokens and the actual character sheet use that projection without rewriting saved base AC. Known saved Dexterity formats and stronger ordinary alternatives are retained. Protected room history retains initial eligibility, current AC/shield updates and original endings. Caster dismissal spends one actual available caster action, including self-target cleanup; body armor, expiry, dispelling and corrections retain their own causes. Newer effects, unrelated concentration, native database values and original payments are preserved. The eight-hour nonconcentration duration anchors to actual payment. Generic duration parsing preserves hours instead of truncating converted seconds. Expired defenses stop contributing AC, with original effect/mirror cleanup and retained history. Thirty-four focused models, eight focused native cases, seven panel/sheet desktop/phone checks and two actual mapped cast/live-sheet/expiry/cleanup/reload journeys pass. The broader release gates pass: 2,643 summarized model/regression cases plus static/data/phase/Pages checks, all 654 native security/spell cases, 24 browser regressions and three final application module checks. No gameplay guard or assertion was weakened. Additional shared-control regression: a rejected DM ending re-enables its retry button and retains the original draft. The actual exhausted-action failure reproduces before the refresh correction; all eight Mage Armor control/sheet browser cases pass afterward, with action/slot guards intact.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Optional materials, ammunition, free hands and advanced component enforcement remain deferred; future material/ammunition campaign settings default disabled. Advanced private/transformed-body projection, rare rules and disconnected-session recovery remain later work.
- **DM decisions and limits:** Ordinary base AC and current shield are explicit DM-reviewed facts; current known Dexterity uses the saved modifier/score formats shared with the sheet. Refresh a shield/base-AC review when those facts change. Donning body armor stops the benefit and has a recorded ending command. Private/transformed/unusual bodies require separate DM handling. The catalog profile does not reconstruct older paid manual declarations or overwrite authored custom content. Optional component/equipment enforcement stays deferred.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Actual catalog class-source level 1/2 payment and one target are connected; focused canonical models and desktop/phone result controls pass. |
| targeting | verified | One willing touch creature with no body armor is explicitly reviewed; tracked body armor cannot be contradicted, and source/recipient identity and current original public body are bound. |
| rolls | not-applicable | Mage Armor has no attack roll or saving throw. |
| damageHealing | not-applicable | Mage Armor deals no damage and grants no healing. |
| effects | verified | Shared AC chooses the better ordinary/Mage Armor base formula before other AC bonuses. Known saved Dexterity modifiers/imported scores, reviewed shields, stronger alternatives and actual sheet display have model/browser coverage. |
| resources | verified | Selected canonical slot is spent once; upcasting does not add targets or extend the eight-hour duration. Updates and ending commands do not spend another slot. |
| actionEconomy | verified | Casting consumes the normal action. Actual caster dismissal uses one available action; self-target cleanup preserves that turn state. Other ending/review decisions are free. |
| duration | verified | Full eight-hour nonconcentration expiry anchors to actual payment, not preview or delayed results. The generic duration parser preserves original units instead of truncating converted seconds. |
| cleanup | verified | Original-effect armor/expiry/dispelling/action-dismissal/correction paths remove only their bound effect and mirrors, preserve newer effects and unrelated concentration, and retain protected history. |
| persistence | verified | Eight real-permission database cases cover actual owner payment, two-DM result/update/ending races, player forgery rejection, self-target action cleanup, native timestamps/references, unrelated concentration, expiry and unknown versions. Seven panel/sheet and two actual mapped desktop/phone journeys verify live AC, focus preservation, retained history and reload. |
| dmResolution | dm-guided | Usable DM controls record original willingness/touch/armor/AC and current shield/base-AC reviews without extending expiry. Source-bound ending causes retain actual action cost; player views are read-only. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [data/levelOneDefenseProfiles.js](../../data/levelOneDefenseProfiles.js), [spells/spellDefenseProfile.js](../../spells/spellDefenseProfile.js), [spells/spellDefenses.js](../../spells/spellDefenses.js), [spells/spellDefenseRequest.js](../../spells/spellDefenseRequest.js), [combat/spellRiderTurnCasting.js](../../combat/spellRiderTurnCasting.js), [tests/level1-defenses.test.mjs](../../tests/level1-defenses.test.mjs), [tests/level1-defense-request.test.mjs](../../tests/level1-defense-request.test.mjs), [spells/spellDefenseResolution.js](../../spells/spellDefenseResolution.js), [effects/effectModel.js](../../effects/effectModel.js), [combat/attackRolls.js](../../combat/attackRolls.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js), [tests/fixtures/level1-defenses.mjs](../../tests/fixtures/level1-defenses.mjs), [tests/level1-defense-resolution.test.mjs](../../tests/level1-defense-resolution.test.mjs), [effects/armorClass.js](../../effects/armorClass.js), [characterSheet/index.js](../../characterSheet/index.js), [characterCreator/index.js](../../characterCreator/index.js), [app.js](../../app.js), [combat/spellControlAction.js](../../combat/spellControlAction.js), [spells/spellDefenseEvents.js](../../spells/spellDefenseEvents.js), [spells/spellDefensePersistence.js](../../spells/spellDefensePersistence.js), [spells/spellDefenseReviewControls.js](../../spells/spellDefenseReviewControls.js), [spells/spellDefensePanel.js](../../spells/spellDefensePanel.js), [spells/spellOutcomePanel.js](../../spells/spellOutcomePanel.js), [tests/level1-defense-lifecycle.test.mjs](../../tests/level1-defense-lifecycle.test.mjs), [tests/level1-defenses.spec.mjs](../../tests/level1-defenses.spec.mjs), [tests/defense-effects-emulator.test.mjs](../../tests/defense-effects-emulator.test.mjs), [tests/mapped-defenses.spec.mjs](../../tests/mapped-defenses.spec.mjs). Catalog selector: `getDefaultSpellById("mage-armor")`.

### Protection from Evil and Good — Playable

- **Present:** The actual catalog uses an isolated typed-defense recipe with one willing touch creature, armor allowed, actual class slot/action payment and a distinct capability. Higher slots retain one target and the same original ten-minute concentration deadline. Canonical level1/2 class-payment models pass; stale newly paid guided previews remain rejected, while older explicitly manual paid records and authored copies retain their guided declaration. Actual source-bound ward effects and protected history drive qualifying-source attack disadvantage, normal cancellation, saved-result and manual fear/charm prevention, and retained unknown-source reviews. Environmental manual sources can be reviewed without inventing a creature or overriding a known source. Existing conditions are not cured. Existing repeat and damage-triggered condition saves read their original public source and require a retained earlier-condition/opportunity DM review before ward advantage. Shared save rules retain automatic failures, advantage cancellation, modifiers, one-use consumption, original successful cleanup and concurrent receipts. Both app entry points share one bounded review flow. Guided possession decisions retain actual public/external source facts, computed ward protection, an acknowledged actual external save where one is already allowed, DM scene state and later explicit possession ending. No controller, creature action or narrative outcome is invented. Actual possession cleanup can be recorded after the ward itself ends. Ending the sole original ward clears only matching concentration and pending checks; newer concentration and native SDK values remain intact. Actual catalog acceptance passed 30 focused ward models within 241 related catalog/audit cases, all 665 native security/spell cases including 19 defense cases, two full mapped desktop/phone journeys and 37 related browser cases. Current release cache aliases, imports and Pages build pass. This is verified local Playable acceptance, not a live deployment claim.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Optional materials, ammunition, free hands and advanced component enforcement remain deferred; future material/ammunition campaign settings default disabled. Advanced private/transformed-body automation, disconnected-session recovery and rare interactions remain later work.
- **DM decisions and limits:** Willing touch, unknown creature source facts and whether an original condition predates the ward use retained DM review. The ward does not cure an existing condition, create a new saving throw or transfer character control. Guided possession records retain actual external saves, scene state and later endings. Private/transformed/unusual sources require separate DM handling. Older paid manual declarations and custom definitions retain their authored semantics. Optional components, equipment and material enforcement remain deferred.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Actual catalog Wizard level 1/2 payment models and native owner payment pass; a coherent Cleric casts through the real map controls on desktop and phone. |
| targeting | verified | One willing touch recipient is reviewed with fresh public source/recipient identity; body armor is allowed, and unsupported/private/body changes require separate DM handling. |
| rolls | verified | The initial ward has no attack/save. Qualifying attacks gain disadvantage; original old-condition repeat/damage saves gain reviewed advantage with normal cancellation. Guided possession saves retain actual external outcomes and reviews. |
| damageHealing | not-applicable | The ward itself deals no damage and grants no healing; unrelated damage/conditions retain their ordinary results. |
| effects | verified | Saved spell results and actual manual Effects respect qualifying charm/fear prevention, preserve unrelated conditions and retain unknown-source decisions. Possession uses explicit protected DM rulings rather than fabricated control. |
| resources | verified | Canonical selected slots pay once; higher slots keep one target and ten minutes. Subsequent rulings/endings spend no second slot. Older paid explicit manual declarations remain guided. |
| actionEconomy | verified | Casting uses the original actual action; source/concentration decisions are free. Mage Armor-only action dismissal/armor formulas cannot apply to a creature ward. |
| duration | verified | Ten-minute concentration is anchored to actual payment. Effects stop on original source concentration ending or expiry; no later review extends it. |
| cleanup | verified | Original effect/mirror cleanup also clears only its matching concentration and checks. Guided possession endings retain actual scene cleanup after the ward ends, without curing older conditions automatically. |
| persistence | verified | All 665 native rules/spell regressions pass, including 19 defense permission/concurrency/SDK cases. Two canonical desktop/phone map journeys retain actual payment, attack mode, possession ruling, sheet concentration ending and cleanup through reload; 37 related browser cases pass. |
| dmResolution | dm-guided | Original willingness/touch, unknown source facts, real pre-existing save opportunities and possession scene outcomes use retained DM review, source-bound history and explicit later cleanup. Private/unusual bodies remain separate DM handling. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [data/levelOneDefenseProfiles.js](../../data/levelOneDefenseProfiles.js), [spells/spellDefenseProfile.js](../../spells/spellDefenseProfile.js), [spells/spellDefenses.js](../../spells/spellDefenses.js), [spells/spellDefenseRequest.js](../../spells/spellDefenseRequest.js), [combat/spellRiderTurnCasting.js](../../combat/spellRiderTurnCasting.js), [tests/level1-defenses.test.mjs](../../tests/level1-defenses.test.mjs), [tests/level1-defense-request.test.mjs](../../tests/level1-defense-request.test.mjs), [spells/spellCreatureWard.js](../../spells/spellCreatureWard.js), [tests/level1-creature-ward.test.mjs](../../tests/level1-creature-ward.test.mjs), [spells/spellCreatureWardControls.js](../../spells/spellCreatureWardControls.js), [spells/spellCreatureWardPersistence.js](../../spells/spellCreatureWardPersistence.js), [effects/conditionRepeatSavePersistence.js](../../effects/conditionRepeatSavePersistence.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js), [spells/spellDefenseReviewControls.js](../../spells/spellDefenseReviewControls.js), [spells/spellDefensePanel.js](../../spells/spellDefensePanel.js), [spells/spellOutcomePanel.js](../../spells/spellOutcomePanel.js), [app.js](../../app.js), [tests/level1-creature-ward.spec.mjs](../../tests/level1-creature-ward.spec.mjs), [tests/defense-effects-emulator.test.mjs](../../tests/defense-effects-emulator.test.mjs), [spells/spellWardManualReview.js](../../spells/spellWardManualReview.js), [effects/conditionPersistence.js](../../effects/conditionPersistence.js), [effects/effectModel.js](../../effects/effectModel.js), [effects/effectPersistence.js](../../effects/effectPersistence.js), [effects/effectPanel.js](../../effects/effectPanel.js), [spells/spellWardPossessionProfile.js](../../spells/spellWardPossessionProfile.js), [spells/spellWardPossessionPersistence.js](../../spells/spellWardPossessionPersistence.js), [spells/spellWardPossessionPanel.js](../../spells/spellWardPossessionPanel.js), [effects/conditionSaveReview.js](../../effects/conditionSaveReview.js), [effects/conditionSavingThrowPersistence.js](../../effects/conditionSavingThrowPersistence.js), [tests/condition-save-review.test.mjs](../../tests/condition-save-review.test.mjs), [tests/mapped-creature-wards.spec.mjs](../../tests/mapped-creature-wards.spec.mjs), [tests/fixtures/mapped-control-cast.mjs](../../tests/fixtures/mapped-control-cast.mjs), [tests/fixtures/spell-effect-release-cache.mjs](../../tests/fixtures/spell-effect-release-cache.mjs). Catalog selector: `getDefaultSpellById("protection-from-evil-and-good")`.

### Sanctuary — Not Started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Resolution:** none. Review: pending-level-review.
- **Essential blockers:** No spell-specific playable casting/control/cleanup workflow yet.
- **Deferred automation / optional features:** Implement the actual bonuses/defenses, qualifying rolls/damage, consumption/stacking and ending rules. Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | unreviewed | Spell-specific casting is not implemented. |
| targeting | unreviewed | Spell-specific targeting is not implemented. |
| rolls | unreviewed | Spell-specific rolls is not implemented. |
| damageHealing | unreviewed | Spell-specific damageHealing is not implemented. |
| effects | unreviewed | Spell-specific effects is not implemented. |
| resources | unreviewed | Spell-specific resources is not implemented. |
| actionEconomy | unreviewed | Spell-specific actionEconomy is not implemented. |
| duration | unreviewed | Spell-specific duration is not implemented. |
| cleanup | unreviewed | Spell-specific cleanup is not implemented. |
| persistence | unreviewed | Spell-specific persistence is not implemented. |
| dmResolution | unreviewed | Spell-specific dmResolution is not implemented. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("sanctuary")`.

### Shield — Playable

- **Present:** An executable reaction-defense result recipe is present in the shared public casting/result engine. The existing real reaction window pauses the actual hit or Magic Missile, accepts an owner request after reload and requires the DM to approve the canonical class/monster resource. One slot/use and reaction are paid atomically; original dice are retained while AC is recalculated or all force darts at this creature are negated. The +5 AC and force-dart ward remain on the actual reacting creature until its next start, without concentration. Original physical-body timing, alias bindings, expiry cleanup, restrictions, withdrawal and replay guards are retained.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **DM decisions and limits:** Integrated reaction windows require active initiative and a supported public tracked hit/force-dart event. External/unknown facts use the recorded DM adjustment/pass path; unsupported private contexts remain private DM resolution.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Actual prepared Wizard Shield is chosen from the player character sheet into an existing saved defensive reaction after reload. tests/spell-audit-multiplayer.spec.mjs reaction wards passes unchanged in output-level1f-reaction-journeys.log (2/2 actual two-client journeys). |
| targeting | verified | Defense targets the actual reacting creature in the saved triggering attack or force-dart packet; source/target identities, current map, floor and original event signatures are re-read. Character aliases share one creature; separate monster bodies keep their own timing. |
| rolls | verified | No new Shield attack/save is invented. Existing model/native tests retain each original attack die and total, then recalculate the outcome against +5 AC. Critical rules and external DM adjustments remain explicit. |
| damageHealing | not-applicable | Shield causes no damage or healing. It changes the original incoming result; all Magic Missile darts targeting the protected creature deal zero damage while other recipients remain affected. |
| effects | verified | Reaction defense effect applies +5 AC and a force-dart ward to the actual reactor. Current conditions, changing AC, slots, ownership, initiative and original event identity are checked before payment. |
| resources | verified | getReactionSpellOptions and payReactionSpell reuse the canonical class-aware character or monster command. Existing native two-DM races spend one selected slot/use; withdrawn or invalid requests spend nothing. The actual prepared Wizard owner flow verifies one level-one slot. |
| actionEconomy | verified | Reaction spent in the same transaction as the defense and saved revised result. Spent reactions/incapacitation/turn changes reject atomically. Casting is not repeated as an ordinary action and no second slot is paid when the attack resumes. |
| duration | verified | Existing Shield effect captures until-start-source-turn with a physical body anchor and no concentration. Existing model expiry covers character next start; published-turn-expiry-compat.test.mjs covers monster reordering and older connected-client interpretation. |
| cleanup | verified | Existing effect expiry/removal clears the defensive modifier/ward and indexes, without modifying the original protected dice/payment/history. Withdrawal, repeated approval and existing settled outcomes remain idempotent. |
| persistence | verified | Prior checked release full native suite output-mapped-final-native.log passed 569/569 including real two-DM Shield/force-dart and native SDK preservation regressions. Unchanged actual owner/DM reaction and ward journeys now pass 2/2 in this checkout with reload and saved payment assertions. |
| dmResolution | dm-guided | Owner requests do not authorize a defense. The current DM approves the chosen resource or records an external adjustment/pass. Public saved decisions retain the original event and reviewed result; private unsupported contexts remain explicit DM resolution. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js), [combat/reactionSpellOptions.js](../../combat/reactionSpellOptions.js), [combat/reactionDefenses.js](../../combat/reactionDefenses.js), [combat/reactionDefensePersistence.js](../../combat/reactionDefensePersistence.js), [combat/reactionOpportunities.js](../../combat/reactionOpportunities.js), [combat/reactionWindowPersistence.js](../../combat/reactionWindowPersistence.js), [combat/reactionWindows.js](../../combat/reactionWindows.js), [combat/reactionPanel.js](../../combat/reactionPanel.js), [combat/spellTurnClock.js](../../combat/spellTurnClock.js), [effects/effectDuration.js](../../effects/effectDuration.js), [effects/effectPersistence.js](../../effects/effectPersistence.js), [tests/spell-outcomes.test.mjs](../../tests/spell-outcomes.test.mjs), [tests/spell-outcomes-emulator.test.mjs](../../tests/spell-outcomes-emulator.test.mjs), [tests/published-turn-expiry-compat.test.mjs](../../tests/published-turn-expiry-compat.test.mjs), [tests/spell-audit-multiplayer.spec.mjs](../../tests/spell-audit-multiplayer.spec.mjs). Catalog selector: `getDefaultSpellById("shield")`.

### Shield of Faith — Playable

- **Present:** An executable buff result recipe is present in the shared public casting/result engine. L1B local essential review: Actual +2 AC uses shared combat modifiers, exact source concentration, ten-minute duration and protected actor/effect-index cleanup. Canonical class/slot/action, base/upcast damage or defense, retained outcomes and concurrency were verified beyond the recipe flag.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Automatic unknown geometry/sight and rare turn-edit/alias/private/form interactions remain future work; the normal public path and recorded DM fact review are retained.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Actual class source and canonical slot payment were exercised in level1-playability fixtures and protected native public results; base casts/upcasts preserve original statistics. |
| targeting | dm-guided | Saved actual public target and source scope are retained; DM/map casting checks applicable range, sight and unknown scene facts. Private and unusual targets keep manual resolution. |
| rolls | not-applicable | No attack or saving throw is required by this defensive buff. |
| damageHealing | not-applicable | No damage or healing belongs to Shield of Faith. |
| effects | verified | Actual +2 AC uses shared combat modifiers, exact source concentration, ten-minute duration and protected actor/effect-index cleanup. |
| resources | verified | Normal class-owned slots are consumed exactly once at the selected level; DM result application and secondary effects do not spend another cast or slot. |
| actionEconomy | verified | Canonical bonus-action spell economy and later read-only AC bonus use the shared source/action path. |
| duration | verified | Ten-minute concentration expiration and exact source replacement were checked. |
| cleanup | verified | Existing real-permission buff persistence/removal regression removes the actual actor/token effect indexes without changing HP. |
| persistence | verified | The existing exact Shield of Faith native buff persistence/removal case passed in the 543-test cantrip regression. New per-spell AC/concentration/duration model checks supplement it. |
| dmResolution | dm-guided | Normal result controls retain the DM-selected facts and actual outcome. Unknown visibility/geometry and story consequences are never invented. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js), [combat/characterCombatCommands.js](../../combat/characterCombatCommands.js), [combat/attackRollPersistence.js](../../combat/attackRollPersistence.js), [combat/spellRiderTurnCasting.js](../../combat/spellRiderTurnCasting.js), [effects/effectDuration.js](../../effects/effectDuration.js), [tests/level1-riders.test.mjs](../../tests/level1-riders.test.mjs), [tests/level1-buffs.test.mjs](../../tests/level1-buffs.test.mjs), [tests/level1-playability-emulator.test.mjs](../../tests/level1-playability-emulator.test.mjs), [tests/spell-outcomes-emulator.test.mjs](../../tests/spell-outcomes-emulator.test.mjs). Catalog selector: `getDefaultSpellById("shield-of-faith")`.

## Movement and teleportation

### Expeditious Retreat — Not Started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Resolution:** none. Review: pending-level-review.
- **Essential blockers:** No spell-specific playable casting/control/cleanup workflow yet.
- **Deferred automation / optional features:** Implement actual destination/path/distance, passengers, movement modes and ending behavior. Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | unreviewed | Spell-specific casting is not implemented. |
| targeting | unreviewed | Spell-specific targeting is not implemented. |
| rolls | unreviewed | Spell-specific rolls is not implemented. |
| damageHealing | unreviewed | Spell-specific damageHealing is not implemented. |
| effects | unreviewed | Spell-specific effects is not implemented. |
| resources | unreviewed | Spell-specific resources is not implemented. |
| actionEconomy | unreviewed | Spell-specific actionEconomy is not implemented. |
| duration | unreviewed | Spell-specific duration is not implemented. |
| cleanup | unreviewed | Spell-specific cleanup is not implemented. |
| persistence | unreviewed | Spell-specific persistence is not implemented. |
| dmResolution | unreviewed | Spell-specific dmResolution is not implemented. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("expeditious-retreat")`.

### Jump — Playable

- **Present:** One action and the actual selected spell slot pay for the original touch cast. The saved public recipient gains tripled jump distances for the original minute; higher slots do not add speed, movement, damage or healing. Actual Strength and the same active profile drive running/standing long/high limits, including fractional feet and nonstacking duplicate spells. Public monster bodies remain distinct; unknown versions and clocks require review. The map offers an explicit plan, Escape/cancel, passive route preview and owner request or direct DM review. Actual run-up, obstacles, support, landing and any separate falling outcome are recorded. Fresh effect, time, body, turn, position, Strength, terrain and remaining movement are checked again at approval. Protected original-declaration receipts charge normal movement exactly once, retain supported elevation and survive reconnect. Cancellation/rejection spend no movement; neither movement approval nor spell cleanup spends another action/reaction/slot. 693 native security/spell cases,93 related browser cases,51 focused models and2 final actual mapped desktop/phone Druid journeys pass, with9 focused native Jump cases and12 direct UI cases. Full local static/data/unit/phase/source-ownership gates and Pages build pass. Only the Jump fingerprint is re-audited; older paid guided casts and all unrelated catalog evidence remain intact.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Optional material/ammunition/equipment and advanced component enforcement; material/ammunition campaign settings will default disabled. Private/transformed bodies, unusual interactions and visual polish remain later work.
- **DM decisions and limits:** The DM reviews the actual physical arc, obstacles, support, run-up, unusual Athletics requirements and falling consequences; the map line is a proposal, not a simulated flight path. Outside initiative use ordinary map controls with the displayed limits. Airborne frightened-path interactions and nonlinear movement-trigger riders require separate recorded DM resolution through ordinary controls; this batch does not infer these rare interactions automatically. Private/transformed bodies and optional component/equipment enforcement remain later work.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Actual canonical Druid map casts and real owner payment select one normal spell slot and one action; invalid captures reject before spending. |
| targeting | dm-guided | The actual selected touch recipient is confirmed. Running/standing long/high route, paid run-up, obstacles and supported landing receive a recorded DM decision; actual character and public monster body bindings are revalidated. |
| rolls | dm-guided | Jump has no attack or save. Any actual Athletics requirement and falling consequence are included in the DM route ruling and ordinary recorded controls; no fictional roll or automatic arc is invented. |
| damageHealing | not-applicable | Casting Jump changes jump distances, with no intrinsic damage or healing. Separate actual falling consequences remain a DM route ruling and ordinary damage entry. |
| effects | verified | The same original timed profile triples actual Strength-based long/high distances, preserves fractional halves and never adds speed or movement. Duplicate effects choose the strongest multiplier without multiplication. |
| resources | verified | Canonical owner native casts at levels1/2 and all-slot inventory models pass; mapped class payment spends one selected slot. Approval, cancellation, rejection and cleanup spend no additional slot. |
| actionEconomy | verified | Original casting spends one action. Each approved jump spends only its current ordinary movement budget; ten feet of actual run-up must already be paid for running declarations. No bonus action or reaction is minted. |
| duration | verified | Original one-minute campaign time is retained. Late application cannot create a fresh minute; stale boosted approval after expiry rejects without movement. Jump requires no concentration. |
| cleanup | verified | Removing/expiring the owned buff restores ordinary limits and preserves unrelated fields. Actual desktop/phone map journeys confirm automatic effect expiry and retained jump history after reload. |
| persistence | verified | 693 native security/spell cases pass, including9 actual Jump permission/concurrency/SDK/public-monster cases. Two competing DMs charge once; owner cannot forge protected authority.93 related browser cases and2 final full map journeys pass through cancellation, approval, movement, expiry and reconnect. |
| dmResolution | dm-guided | Actual owner requests and DM approvals/rejections retain original intent, review and outcomes. Pending stale requests keep the ruling for retry/reject. Route previews do not capture input or alter map images; focus-safe controls survive background updates. |

</details>

Reviewed code: [data/levelOneMobilityProfiles.js](../../data/levelOneMobilityProfiles.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellMobilityProfile.js](../../spells/spellMobilityProfile.js), [spells/spellMobilityRequest.js](../../spells/spellMobilityRequest.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomeProtocol.js](../../spells/spellOutcomeProtocol.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js), [spells/spellOutcomePanel.js](../../spells/spellOutcomePanel.js), [effects/effectModel.js](../../effects/effectModel.js), [combat/characterCombatCommands.js](../../combat/characterCombatCommands.js), [combat/monsterSpellcasting.js](../../combat/monsterSpellcasting.js), [combat/actionBarModel.js](../../combat/actionBarModel.js), [combat/actionBar.js](../../combat/actionBar.js), [battleMap/castingSession.js](../../battleMap/castingSession.js), [app.js](../../app.js), [tests/spell-mobility-profile.test.mjs](../../tests/spell-mobility-profile.test.mjs), [tests/spell-mobility-casting.test.mjs](../../tests/spell-mobility-casting.test.mjs), [combat/jumpMovement.js](../../combat/jumpMovement.js), [combat/jumpRequests.js](../../combat/jumpRequests.js), [combat/jumpPersistence.js](../../combat/jumpPersistence.js), [combat/jumpMapControls.js](../../combat/jumpMapControls.js), [combat/jumpPlanDialog.js](../../combat/jumpPlanDialog.js), [combat/jumpPanel.js](../../combat/jumpPanel.js), [tests/jump-movement.test.mjs](../../tests/jump-movement.test.mjs), [tests/jump-requests.test.mjs](../../tests/jump-requests.test.mjs), [tests/mobility-spells-emulator.test.mjs](../../tests/mobility-spells-emulator.test.mjs), [tests/level1-mobility.spec.mjs](../../tests/level1-mobility.spec.mjs), [tests/mapped-mobility.spec.mjs](../../tests/mapped-mobility.spec.mjs), [tests/fixtures/mobility-spells.mjs](../../tests/fixtures/mobility-spells.mjs). Catalog selector: `getDefaultSpellById("jump")`.

### Longstrider — Playable

- **Present:** An executable buff result recipe is present in the shared public casting/result engine. Local: versioned shared target-count contract now validates the actual selected creature count against the chosen upcast before payment, rather than relying on the picker count. L1C: real owner payment binds the actual upcast target count or original self-only caster. Four native contract cases pass, including forged-request rejection before payment and competing-DM False Life application; seven buff model cases and 57 target/pool/legacy protocol regressions pass.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Actual class source and canonical create/pay path are exercised in model checks and native owner transactions. |
| targeting | verified | Actual base/upcast count is bound before dice/payment; inflated saved packet bounds are rejected by canonical native payment. |
| rolls | not-applicable | Longstrider requires no attack or saving throw. |
| damageHealing | not-applicable | This buff/debuff does not deal damage or restore HP. |
| effects | verified | Actual walking speed gains 10 feet without changing unrelated statistics. |
| resources | verified | Canonical actual-source slot payment and upcasting pass; invalid target scope fails without spending a slot. Existing paid legacy packets remain readable. |
| actionEconomy | verified | The model fixture and native owner transaction spend one actual casting action with the actor-bound spell-turn ledger. |
| duration | verified | Original one-hour nonconcentration duration is checked; newer concentration remains intact. |
| cleanup | verified | Shared effect timing/removal filters expire the modifier and remove indexed copies; native shared buff removal evidence is retained. |
| persistence | verified | New native target-contract tests pass alongside existing shared result/effect/pool persistence checks; owner permissions and exact once-only False Life application are retained. |
| dmResolution | dm-guided | Normal saved results retain actual DM-selected targets and Bane saving-throw outcomes. Unknown scene facts remain reviewed choices. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js), [tests/level1-buffs.test.mjs](../../tests/level1-buffs.test.mjs), [spells/selfSpellTargets.js](../../spells/selfSpellTargets.js), [spells/spellTargetLimits.js](../../spells/spellTargetLimits.js), [spells/spellOutcomeProtocol.js](../../spells/spellOutcomeProtocol.js), [tests/level1-target-contracts-emulator.test.mjs](../../tests/level1-target-contracts-emulator.test.mjs). Catalog selector: `getDefaultSpellById("longstrider")`.

## Summons and companions

### Find Familiar — Not Started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Resolution:** none. Review: pending-level-review.
- **Essential blockers:** No spell-specific playable casting/control/cleanup workflow yet.
- **Deferred automation / optional features:** Implement creature selection/stat blocks, quantity, placement, authority, initiative/actions and cleanup. Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | unreviewed | Spell-specific casting is not implemented. |
| targeting | unreviewed | Spell-specific targeting is not implemented. |
| rolls | unreviewed | Spell-specific rolls is not implemented. |
| damageHealing | unreviewed | Spell-specific damageHealing is not implemented. |
| effects | unreviewed | Spell-specific effects is not implemented. |
| resources | unreviewed | Spell-specific resources is not implemented. |
| actionEconomy | unreviewed | Spell-specific actionEconomy is not implemented. |
| duration | unreviewed | Spell-specific duration is not implemented. |
| cleanup | unreviewed | Spell-specific cleanup is not implemented. |
| persistence | unreviewed | Spell-specific persistence is not implemented. |
| dmResolution | unreviewed | Spell-specific dmResolution is not implemented. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("find-familiar")`.

### Unseen Servant — Playable

- **Present:** Fixed AC10,1HP,Strength2 invisible non-attacking force with an original source/cast-bound token, original point/map and independent one-hour duration. Actual owner payment has fresh mapped-body and campaign-clock guards; actual DM activation creates one body atomically. Recasts retain separate servants. New commands and out-of-range task commands pay one actual caster bonus action; protected original movement/task-distance reviews, free existing-task progress and actual zero-HP endings are retained. Original-ended cleanup deletes only its exact bound body. A relinked/private/changed body requires actual DM restoration/context and is never automatically deleted. Other servants, creatures, completed tasks, newer concentration and native actor metadata survive. Sixty model and old guided/environment cases plus six real owner/DM/concurrency/SDK/permission cases pass against unchanged backend rules. Three actual Wizard desktop/phone map journeys pass, including normal/upcast/606-second ritual, source/body creation, paid command controls, reload and original expiry/cleanup. A separate18-case mapped/persistent-environment/overlap run also passes actual DM force dragging in combat after fixing its missing creature-turn path. Final independent-context checks pass102 model/legacy/movement cases,16 native cases and7 mapped/old-guided UI journeys. Free task/destruction survives removed caster bodies; actual paid new commands still require the real caster, and changed floor/map requires an explicit DM context review without migrating the original capture. All225 registered local gate commands were exercised:219pass,6 unchanged comparisons to the separate unpublished parent Firebase.js rules remain recorded. Import-helper false-positive and stale generated preset inventory were corrected and their original gates pass. Full broad source checks pass327native and99browser cases; the Pages build passes. Three actual Wizard desktop/phone normal/upcast/ritual map journeys pass against the built Pages artifact itself, including current packaged-source and96-Playable manifest checks, token creation, commands, actual DM movement, reload and cleanup.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Optional material/equipment/ammunition enforcement, automatic invisible-force task judgment, unusual interactions and visual polish remain later phases. Automatic orphan cleanup after deliberate source deletion and automatic geometry/visibility/task adjudication are deferred; exact original-body safeguards and recorded ordinary DM resolution remain. Automatic orphan cleanup after deliberate source deletion and automatic geometry/visibility/task adjudication are deferred; exact original-body safeguards and recorded ordinary DM resolution remain.
- **DM decisions and limits:** Actual ground, occupancy, invisible-force perception, simple tasks and object interactions are genuine DM judgments using ordinary map/object controls. The known marker does not grant sight. No independent creature turn or attack is invented; moving the caster alone is not an out-of-range command. Actual marker paths are DM-managed; bounded command movement/task distances are reviewed and recorded, not automatically inferred from terrain. The force has no ordinary creature movement budget. Private-equivalent automation, automatic orphan recovery after deliberate source-record deletion, special senses and unusual interactions remain later work; use actual DM map/world controls and preserve private facts. Private-equivalent automation, automatic orphan recovery after deliberate source-record deletion, special senses and unusual interactions remain later work; use actual DM map/world controls and preserve private facts.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Three actual Wizard desktop/phone normal/upcast/606-second ritual casting journeys pass, including original point, one selected action/slot and real DM token creation. Final changed-context actual interface journeys also pass. |
| targeting | dm-guided | The original ground point and view are captured; fresh public caster/map guards reject stale bodies before payment. The DM reviews actual ground, occupancy and range. |
| rolls | not-applicable | This spell makes no attack or save, and its force cannot attack. |
| damageHealing | not-applicable | No intrinsic damage/healing. The actual force has1HP and a recorded zero-HP ending. |
| effects | dm-guided | One bound invisible-force marker with actual AC10,1HP andStrength2 is created by DM activation. Simple tasks use actual DM object/world changes and retained commands. |
| resources | verified | Native original selected slot is spent once; commands, task progress, ending and cleanup do not spend another slot. |
| actionEconomy | verified | Casting spends one action. Native competing commands spend one bonus action/receipt; existing task progress and actual destruction/cleanup are free. |
| duration | verified | Fresh authoritative payment time anchors one original hour without concentration. Independent casts do not replace or end each other. |
| cleanup | verified | Native original-expiry/competing cleanup removes only its original body and preserves relinked real actors, newer concentration and other tokens. |
| persistence | verified | 327 broad native and99 desktop/phone creator/map/movement/old-spell cases pass. Final102 model,16 native and7 real interface journeys verify the independent-context fixes, original replay, changed-map review, SDK fields, cleanup and reload. |
| dmResolution | dm-guided | Actual fixed force rules and recorded bounded movement/task distances surround genuine DM ground, occupancy, path, invisible-force, simple-task and world-change decisions. Normal DM marker placement works in combat without creating a creature turn. |

</details>

Reviewed code: [data/levelOneCompanionModes.js](../../data/levelOneCompanionModes.js), [spells/guidedCompanion.js](../../spells/guidedCompanion.js), [spells/guidedCompanionDefinition.js](../../spells/guidedCompanionDefinition.js), [spells/guidedCompanionCasting.js](../../spells/guidedCompanionCasting.js), [spells/guidedCompanionPersistence.js](../../spells/guidedCompanionPersistence.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/controlledCantripPersistence.js](../../spells/controlledCantripPersistence.js), [tests/guided-companion.test.mjs](../../tests/guided-companion.test.mjs), [tests/level1-companions.test.mjs](../../tests/level1-companions.test.mjs), [tests/companions-emulator.test.mjs](../../tests/companions-emulator.test.mjs), [tests/mapped-companions.spec.mjs](../../tests/mapped-companions.spec.mjs), [combat/movementSystem.js](../../combat/movementSystem.js). Catalog selector: `getDefaultSpellById("unseen-servant")`.

## Illusions and disguises

### Disguise Self — Playable

- **Present:** The actual caster declares a bounded apparent disguise, preserving its original body/equipment statistics. One canonical action and selected slot pay for a one-hour nonconcentration record with original spell DC. DM-reviewed physical inspection or external action-based Investigation results are retained for individual observers. Action dismissal spends the caster’s actual action; dispelling and expiry have separate endings.
- **Resolution:** dm-guided. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Automatic visual appearance/image markers, per-observer see-through rendering, observer check/action integration in a single control, private automation and uncommon overlapping/changed-body interactions remain later work. Optional materials/equipment/hands/verbal enforcement and custom animations remain deferred; future materials/ammunition campaign enforcement defaults disabled.
- **DM decisions and limits:** Actual apparent appearance and observer perception are DM-controlled. The DM checks height/limb limits and applies normal appearance/marker changes or descriptions, then records the result; no actor identity, equipment or voice is transformed. An observer examination uses that creature’s actual action and an Intelligence (Investigation) check against the saved original DC, using ordinary action/roll controls or external play. The DM records observer, total, action use and result in the specific observer-review operation. The recording itself is free and never charges the caster. Physical interaction can reveal the illusion without an examination roll; no automatic belief or social outcome is invented. Observer decisions are individual safe shared notes; private observers and perceptions stay in private DM conversation. Automatic per-observer rendering, marker restoration and off-map/private/unusual-body automation remain deferred. Older paid manual declarations retain their original schema, rules, duration and decisions.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Four actual mapped Wizard journeys cover both spells at desktop/phone widths, actual mode and original location, payment, DM activation, later control and reload. Owner native upcasts validate the exact profile before spending. |
| targeting | dm-guided | The actual mapped casting actor is preserved. DM declaration checks self-only apparent appearance, one-foot height difference and limb arrangement; physical statistics and inventory are unchanged. |
| rolls | dm-guided | Neither illusion uses an initial attack or saving throw. Observer Intelligence (Investigation) uses the original saved spell DC; the named observer-review control retains actual external total, observer, action use and outcome. A model spends the real observer Action separately before retaining a failed examination; physical-interaction success requires no roll. |
| damageHealing | not-applicable | These purely visual illusions cause no damage, healing or physical transformation; target HP remains unchanged in model/native/mapped lifecycles. |
| effects | dm-guided | A retained caster-bound appearance declaration and individual examination results are actionable DM decisions. Dismissal or external ending restores the appropriate description/marker; overlapping records retain separate original expirations rather than inventing recast destruction. |
| resources | verified | Actual owner native level-two and model base/upcast payments use the chosen class slot once. Later decisions, controls, no-effect, cancellation, expiry and reload never repay or refund the cast; forged mode costs reject before payment. |
| actionEconomy | verified | Casting spends one actual Action. Dismissal fails on the spent turn and spends one new caster Action; external dispelling is free. Individual observer examination action use is separately DM-recorded, without charging the caster. |
| duration | verified | One-hour nonconcentration timing is identical at base and higher slots and follows the actual caster. Related tests preserve unrelated concentration and independent overlapping disguise records. |
| cleanup | dm-guided | Action/explicit ending, no-effect, cancellation and verified expiry preserve the original paid history. The DM restores/removes the actual appearance/image through normal controls or description and records it; later control is unavailable after settlement. |
| persistence | verified | Four native permission/concurrency cases preserve Firestore timestamps/references and apply one protected decision/control under two DM clients. Forged DM/player room writes reject. Four mapped desktop/phone cast/control/reload journeys and five focused browser controls pass. |
| dmResolution | dm-guided | The complete named checklist and specific observer/movement/dismissal operations are available in the actual shared result UI. Safe summaries, original DC, action costs and retained results are readable by owners, with DM-only approval. Ten lifecycle models and 76 related/cache models pass; no story outcomes are manufactured. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [data/levelOneIllusionModes.js](../../data/levelOneIllusionModes.js), [spells/controlledCantripPersistence.js](../../spells/controlledCantripPersistence.js), [tests/level1-illusions.test.mjs](../../tests/level1-illusions.test.mjs), [tests/fixtures/level1-illusions.mjs](../../tests/fixtures/level1-illusions.mjs), [tests/level1-illusions-emulator.test.mjs](../../tests/level1-illusions-emulator.test.mjs), [tests/level1-illusions.spec.mjs](../../tests/level1-illusions.spec.mjs), [tests/mapped-illusions.spec.mjs](../../tests/mapped-illusions.spec.mjs). Catalog selector: `getDefaultSpellById("disguise-self")`.

### Illusory Script — Playable

- **Present:** A public guided declaration captures the rules, source/resource and intent; DM review/decisions are recorded, with end/cancel and applicable timed/concentration cleanup.
- **Resolution:** dm-guided. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Typed somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **DM decisions and limits:** The DM controls intended readers, the alternate text, truesight and disappearing-script cleanup. Secret text must be delivered outside the shared summary until protected storage exists.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Actual spell declaration/cast is persisted through canonical character or monster payment; reviewed path: spells/guidedSpellCasts.js. |
| targeting | dm-guided | Saved chosen targets or a named scene/object declaration. DM checks facts the map cannot establish; public token identity is retained. No hidden target data is copied into public records. |
| rolls | not-applicable | This spell has no intrinsic attack/save; any examination or narrative contest is a recorded DM decision. |
| damageHealing | not-applicable | No direct damage/healing occurs when this spell is cast; later weapon attacks and damage defenses use their existing recorded paths. |
| effects | dm-guided | A public guided declaration captures the rules, source/resource and intent; DM review/decisions are recorded, with end/cancel and applicable timed/concentration cleanup. |
| resources | verified | Existing guided cast captures actual slot/ritual/free-use selection and source stats through canonical payment; recorded DM answers do not spend again. |
| actionEconomy | verified | Original casting time/action is paid through characterCombatCommands and conditionActionGuard. Long casting uses combat/longCasting.js. Follow-up DM decisions do not pay a second spell slot or cast action; manual ongoing actions use the ordinary action controls. |
| duration | dm-guided | Original captured duration and concentration are retained. Timed effects use world time/physical-turn clocks; special duration or story completion is explicitly DM-tracked, never approximated as a numeric duration. |
| cleanup | dm-guided | Saved effect end/expiry/cancellation or guided decision/end history remains readable. DM world-object edits are restored through normal map controls when the recorded effect ends. Physical-turn exceptions are explicitly recorded manual endings. |
| persistence | verified | Existing protected transaction/receipt handlers preserve native saved data, original cast identity and multiplayer authority. Replays cannot pay/apply the same command twice; permission and reconnect evidence is retained in prior batch history. |
| dmResolution | dm-guided | DM reviews unknown eligibility/geometry or story consequences before applying the result, records the actual resolution, and can end/cancel the effect. Manual map/HP adjustments use existing controls; no fabricated narrative outcome. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("illusory-script")`.

### Silent Image — Playable

- **Present:** The actual caster declares a purely visual image and original point within 60 feet, inside a 15-foot cube, with original spell DC and ten-minute concentration. Canonical action/slot payment, later action-cost movement, natural visual changes, individual observer decisions, concentration loss, expiry and retained cleanup records share the guided engine.
- **Resolution:** dm-guided. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Automatic visual appearance/image markers, per-observer see-through rendering, observer check/action integration in a single control, private automation and uncommon overlapping/changed-body interactions remain later work. Optional materials/equipment/hands/verbal enforcement and custom animations remain deferred; future materials/ammunition campaign enforcement defaults disabled.
- **DM decisions and limits:** The DM applies or describes the actual image/marker and later point changes, checking range, dimensions and purely visual motion. This image never becomes an actual creature, physical barrier, source of damage or global visibility override. An observer examination uses that creature’s actual action and an Intelligence (Investigation) check against the saved original DC, using ordinary action/roll controls or external play. The DM records observer, total, action use and result in the specific observer-review operation. The recording itself is free and never charges the caster. Physical interaction can reveal the illusion without an examination roll; no automatic belief or social outcome is invented. Observer decisions are individual safe shared notes; private observers and perceptions stay in private DM conversation. Automatic per-observer rendering, marker restoration and off-map/private/unusual-body automation remain deferred. Older paid manual declarations retain their original schema, rules, duration and decisions.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Four actual mapped Wizard journeys cover both spells at desktop/phone widths, actual mode and original location, payment, DM activation, later control and reload. Owner native upcasts validate the exact profile before spending. |
| targeting | dm-guided | The mapped original point and 60-foot/15-foot-cube constraints are retained with the original declaration. Actual image extent and moved point use the explicit DM geometry/marker workflow. |
| rolls | dm-guided | Neither illusion uses an initial attack or saving throw. Observer Intelligence (Investigation) uses the original saved spell DC; the named observer-review control retains actual external total, observer, action use and outcome. A model spends the real observer Action separately before retaining a failed examination; physical-interaction success requires no roll. |
| damageHealing | not-applicable | These purely visual illusions cause no damage, healing or physical transformation; target HP remains unchanged in model/native/mapped lifecycles. |
| effects | dm-guided | A retained point/image declaration, actual movement result and individual discernment/see-through decisions are actionable DM records. Other observers are not silently changed. |
| resources | verified | Actual owner native level-two and model base/upcast payments use the chosen class slot once. Later decisions, controls, no-effect, cancellation, expiry and reload never repay or refund the cast; forged mode costs reject before payment. |
| actionEconomy | verified | Casting and later image movement each spend an actual caster Action; a second same-turn spend rejects. Observer examination action use belongs to the observer, with a real-action model and retained result; physical interaction recording is free. |
| duration | verified | Original ten-minute concentration is identical at base and higher slots. Real mapped/native expiry and replacement concentration end this image without clearing a newer spell. |
| cleanup | dm-guided | Action/explicit ending, no-effect, cancellation and verified expiry preserve the original paid history. The DM restores/removes the actual appearance/image through normal controls or description and records it; later control is unavailable after settlement. |
| persistence | verified | Four native permission/concurrency cases preserve Firestore timestamps/references and apply one protected decision/control under two DM clients. Forged DM/player room writes reject. Four mapped desktop/phone cast/control/reload journeys and five focused browser controls pass. |
| dmResolution | dm-guided | The complete named checklist and specific observer/movement/dismissal operations are available in the actual shared result UI. Safe summaries, original DC, action costs and retained results are readable by owners, with DM-only approval. Ten lifecycle models and 76 related/cache models pass; no story outcomes are manufactured. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [data/levelOneIllusionModes.js](../../data/levelOneIllusionModes.js), [spells/controlledCantripPersistence.js](../../spells/controlledCantripPersistence.js), [tests/level1-illusions.test.mjs](../../tests/level1-illusions.test.mjs), [tests/fixtures/level1-illusions.mjs](../../tests/fixtures/level1-illusions.mjs), [tests/level1-illusions-emulator.test.mjs](../../tests/level1-illusions-emulator.test.mjs), [tests/level1-illusions.spec.mjs](../../tests/level1-illusions.spec.mjs), [tests/mapped-illusions.spec.mjs](../../tests/mapped-illusions.spec.mjs). Catalog selector: `getDefaultSpellById("silent-image")`.

## Information and communication

### Comprehend Languages — Playable

- **Present:** A public guided declaration captures the rules, source/resource and intent; DM review/decisions are recorded, with end/cancel and applicable timed/concentration cleanup.
- **Resolution:** dm-guided. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **DM decisions and limits:** The DM supplies literal meaning and checks hearing/touch/page-reading limits; the workflow does not invent translations of codes or non-language glyphs.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Actual spell declaration/cast is persisted through canonical character or monster payment; reviewed path: spells/guidedSpellCasts.js. |
| targeting | dm-guided | Saved chosen targets or a named scene/object declaration. DM checks facts the map cannot establish; public token identity is retained. No hidden target data is copied into public records. |
| rolls | not-applicable | This spell has no intrinsic attack/save; any examination or narrative contest is a recorded DM decision. |
| damageHealing | not-applicable | No direct damage/healing occurs when this spell is cast; later weapon attacks and damage defenses use their existing recorded paths. |
| effects | dm-guided | A public guided declaration captures the rules, source/resource and intent; DM review/decisions are recorded, with end/cancel and applicable timed/concentration cleanup. |
| resources | verified | Existing guided cast captures actual slot/ritual/free-use selection and source stats through canonical payment; recorded DM answers do not spend again. |
| actionEconomy | verified | Original casting time/action is paid through characterCombatCommands and conditionActionGuard. Long casting uses combat/longCasting.js. Follow-up DM decisions do not pay a second spell slot or cast action; manual ongoing actions use the ordinary action controls. |
| duration | dm-guided | Original captured duration and concentration are retained. Timed effects use world time/physical-turn clocks; special duration or story completion is explicitly DM-tracked, never approximated as a numeric duration. |
| cleanup | dm-guided | Saved effect end/expiry/cancellation or guided decision/end history remains readable. DM world-object edits are restored through normal map controls when the recorded effect ends. Physical-turn exceptions are explicitly recorded manual endings. |
| persistence | verified | Existing protected transaction/receipt handlers preserve native saved data, original cast identity and multiplayer authority. Replays cannot pay/apply the same command twice; permission and reconnect evidence is retained in prior batch history. |
| dmResolution | dm-guided | DM reviews unknown eligibility/geometry or story consequences before applying the result, records the actual resolution, and can end/cancel the effect. Manual map/HP adjustments use existing controls; no fabricated narrative outcome. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("comprehend-languages")`.

### Detect Evil and Good — Playable

- **Present:** Local named sensing profile with original class resource/concentration/duration, protected safe DM observation history, actual Detect Magic aura action cost, explicit changed-location review and ritual timing. Model and native role/replay/privacy checks pass; seven desktop/phone observation/aura/cleanup and owner-view browser checks now pass.
- **Resolution:** dm-guided. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Automatic discovery of magic/creature/poison/disease facts and map barrier/sense enforcement are future automation; actual observations remain DM decisions.
- **DM decisions and limits:** The DM supplies real range/barrier, presence and kind/school decisions. Secret details stay in the normal private game conversation; the shared log never reads hidden tokens or private statistics.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Three actual class-bound slot casts and explicit named-mode declarations passed canonical model/native activation. Detect Magic and Detect Poison and Disease also passed full 606-second ritual progression, reload and no-slot completion tests. Actual authenticated map casting now passes in tests/mapped-level1-spells.spec.mjs (11/11, output-mapped-level1-validated.log), covering all three named senses, all four water modes with level-2 payment, purification normal/606-second ritual, and mental/audible Alarm with 60/660-second casting, original mode/source/point, exactly one saved declaration, correct slot cost and panel cleanup. Unchanged original creator/multiclass/reopen/rest journeys also pass 9/9 (output-mapped-all-journeys-validated.log). Prior per-effect/DM/native/cleanup evidence is retained. |
| targeting | dm-guided | Actual public caster and its 30-foot surroundings are declared. The DM checks listed barriers; a changed/off-map location needs an explicit protected context review. Private or relinked sources cannot be overridden by a note. |
| rolls | not-applicable | These sensing spells have no intrinsic attack or saving throw. |
| damageHealing | not-applicable | These sensing spells cause no damage or healing and do not edit creature statistics. |
| effects | dm-guided | Real DM observations use a durable shared control log; no secret aura, creature, location or disease is invented or copied from hidden data. |
| resources | verified | Original class source and slot are consumed once; replaying observations does not pay another spell slot. Rituals spend no slot and only start the effect after casting completes. |
| actionEconomy | verified | Presence/ordinary sensing costs no extra action. Detect Magic visible aura inspection spends one actual action; a second use fails without another action. |
| duration | verified | Original ten-minute concentration duration is retained. Expiry at the exact campaign-time boundary blocks controls, and replacing concentration stops the old sense. |
| cleanup | verified | Native/model end and expiry paths retain history and clear only original concentration, leaving a newer concentrating spell intact. |
| persistence | verified | Four real native tests checked permission, two-client replay, SDK values, privacy and expiration; no target HP or other hidden records are edited. |
| dmResolution | dm-guided | Actual desktop/phone controls retain observations, aura action cost, owner read-only history and exact expiration. Seven Chromium 149 browser checks passed in output-level1-guided-browser.log; model/native privacy and replay evidence is retained. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [data/levelOneGuidedModes.js](../../data/levelOneGuidedModes.js), [spells/controlledCantripPersistence.js](../../spells/controlledCantripPersistence.js), [tests/level1-senses.test.mjs](../../tests/level1-senses.test.mjs), [tests/level1-senses-emulator.test.mjs](../../tests/level1-senses-emulator.test.mjs), [tests/level1-senses.spec.mjs](../../tests/level1-senses.spec.mjs), [app.js](../../app.js), [spells/mappedGuidedDeclaration.js](../../spells/mappedGuidedDeclaration.js), [tests/mapped-guided-declaration.test.mjs](../../tests/mapped-guided-declaration.test.mjs). Catalog selector: `getDefaultSpellById("detect-evil-and-good")`.

### Detect Magic — Playable

- **Present:** Local named sensing profile with original class resource/concentration/duration, protected safe DM observation history, actual Detect Magic aura action cost, explicit changed-location review and ritual timing. Model and native role/replay/privacy checks pass; seven desktop/phone observation/aura/cleanup and owner-view browser checks now pass.
- **Resolution:** dm-guided. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Automatic discovery of magic/creature/poison/disease facts and map barrier/sense enforcement are future automation; actual observations remain DM decisions.
- **DM decisions and limits:** The DM supplies real range/barrier, presence and kind/school decisions. Secret details stay in the normal private game conversation; the shared log never reads hidden tokens or private statistics.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Three actual class-bound slot casts and explicit named-mode declarations passed canonical model/native activation. Detect Magic and Detect Poison and Disease also passed full 606-second ritual progression, reload and no-slot completion tests. Actual authenticated map casting now passes in tests/mapped-level1-spells.spec.mjs (11/11, output-mapped-level1-validated.log), covering all three named senses, all four water modes with level-2 payment, purification normal/606-second ritual, and mental/audible Alarm with 60/660-second casting, original mode/source/point, exactly one saved declaration, correct slot cost and panel cleanup. Unchanged original creator/multiclass/reopen/rest journeys also pass 9/9 (output-mapped-all-journeys-validated.log). Prior per-effect/DM/native/cleanup evidence is retained. |
| targeting | dm-guided | Actual public caster and its 30-foot surroundings are declared. The DM checks listed barriers; a changed/off-map location needs an explicit protected context review. Private or relinked sources cannot be overridden by a note. |
| rolls | not-applicable | These sensing spells have no intrinsic attack or saving throw. |
| damageHealing | not-applicable | These sensing spells cause no damage or healing and do not edit creature statistics. |
| effects | dm-guided | Real DM observations use a durable shared control log; no secret aura, creature, location or disease is invented or copied from hidden data. |
| resources | verified | Original class source and slot are consumed once; replaying observations does not pay another spell slot. Rituals spend no slot and only start the effect after casting completes. |
| actionEconomy | verified | Presence/ordinary sensing costs no extra action. Detect Magic visible aura inspection spends one actual action; a second use fails without another action. |
| duration | verified | Original ten-minute concentration duration is retained. Expiry at the exact campaign-time boundary blocks controls, and replacing concentration stops the old sense. |
| cleanup | verified | Native/model end and expiry paths retain history and clear only original concentration, leaving a newer concentrating spell intact. |
| persistence | verified | Four real native tests checked permission, two-client replay, SDK values, privacy and expiration; no target HP or other hidden records are edited. |
| dmResolution | dm-guided | Actual desktop/phone controls retain observations, aura action cost, owner read-only history and exact expiration. Seven Chromium 149 browser checks passed in output-level1-guided-browser.log; model/native privacy and replay evidence is retained. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [data/levelOneGuidedModes.js](../../data/levelOneGuidedModes.js), [spells/controlledCantripPersistence.js](../../spells/controlledCantripPersistence.js), [tests/level1-senses.test.mjs](../../tests/level1-senses.test.mjs), [tests/level1-senses-emulator.test.mjs](../../tests/level1-senses-emulator.test.mjs), [tests/level1-senses.spec.mjs](../../tests/level1-senses.spec.mjs), [app.js](../../app.js), [spells/mappedGuidedDeclaration.js](../../spells/mappedGuidedDeclaration.js), [tests/mapped-guided-declaration.test.mjs](../../tests/mapped-guided-declaration.test.mjs). Catalog selector: `getDefaultSpellById("detect-magic")`.

### Detect Poison and Disease — Playable

- **Present:** Local named sensing profile with original class resource/concentration/duration, protected safe DM observation history, actual Detect Magic aura action cost, explicit changed-location review and ritual timing. Model and native role/replay/privacy checks pass; seven desktop/phone observation/aura/cleanup and owner-view browser checks now pass.
- **Resolution:** dm-guided. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Automatic discovery of magic/creature/poison/disease facts and map barrier/sense enforcement are future automation; actual observations remain DM decisions.
- **DM decisions and limits:** The DM supplies real range/barrier, presence and kind/school decisions. Secret details stay in the normal private game conversation; the shared log never reads hidden tokens or private statistics.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Three actual class-bound slot casts and explicit named-mode declarations passed canonical model/native activation. Detect Magic and Detect Poison and Disease also passed full 606-second ritual progression, reload and no-slot completion tests. Actual authenticated map casting now passes in tests/mapped-level1-spells.spec.mjs (11/11, output-mapped-level1-validated.log), covering all three named senses, all four water modes with level-2 payment, purification normal/606-second ritual, and mental/audible Alarm with 60/660-second casting, original mode/source/point, exactly one saved declaration, correct slot cost and panel cleanup. Unchanged original creator/multiclass/reopen/rest journeys also pass 9/9 (output-mapped-all-journeys-validated.log). Prior per-effect/DM/native/cleanup evidence is retained. |
| targeting | dm-guided | Actual public caster and its 30-foot surroundings are declared. The DM checks listed barriers; a changed/off-map location needs an explicit protected context review. Private or relinked sources cannot be overridden by a note. |
| rolls | not-applicable | These sensing spells have no intrinsic attack or saving throw. |
| damageHealing | not-applicable | These sensing spells cause no damage or healing and do not edit creature statistics. |
| effects | dm-guided | Real DM observations use a durable shared control log; no secret aura, creature, location or disease is invented or copied from hidden data. |
| resources | verified | Original class source and slot are consumed once; replaying observations does not pay another spell slot. Rituals spend no slot and only start the effect after casting completes. |
| actionEconomy | verified | Presence/ordinary sensing costs no extra action. Detect Magic visible aura inspection spends one actual action; a second use fails without another action. |
| duration | verified | Original ten-minute concentration duration is retained. Expiry at the exact campaign-time boundary blocks controls, and replacing concentration stops the old sense. |
| cleanup | verified | Native/model end and expiry paths retain history and clear only original concentration, leaving a newer concentrating spell intact. |
| persistence | verified | Four real native tests checked permission, two-client replay, SDK values, privacy and expiration; no target HP or other hidden records are edited. |
| dmResolution | dm-guided | Actual desktop/phone controls retain observations, aura action cost, owner read-only history and exact expiration. Seven Chromium 149 browser checks passed in output-level1-guided-browser.log; model/native privacy and replay evidence is retained. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [data/levelOneGuidedModes.js](../../data/levelOneGuidedModes.js), [spells/controlledCantripPersistence.js](../../spells/controlledCantripPersistence.js), [tests/level1-senses.test.mjs](../../tests/level1-senses.test.mjs), [tests/level1-senses-emulator.test.mjs](../../tests/level1-senses-emulator.test.mjs), [tests/level1-senses.spec.mjs](../../tests/level1-senses.spec.mjs), [app.js](../../app.js), [spells/mappedGuidedDeclaration.js](../../spells/mappedGuidedDeclaration.js), [tests/mapped-guided-declaration.test.mjs](../../tests/mapped-guided-declaration.test.mjs). Catalog selector: `getDefaultSpellById("detect-poison-and-disease")`.

### Identify — Playable

- **Present:** A public guided declaration captures the rules, source/resource and intent; DM review/decisions are recorded, with end/cancel and applicable timed/concentration cleanup.
- **Resolution:** dm-guided. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **DM decisions and limits:** The DM supplies the actual item/creature information and checks continuous touch, focus and material requirements. No properties, curses or hidden spell identities are invented.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Actual spell declaration/cast is persisted through canonical character or monster payment; reviewed path: spells/guidedSpellCasts.js. |
| targeting | dm-guided | Saved chosen targets or a named scene/object declaration. DM checks facts the map cannot establish; public token identity is retained. No hidden target data is copied into public records. |
| rolls | not-applicable | This spell has no intrinsic attack/save; any examination or narrative contest is a recorded DM decision. |
| damageHealing | not-applicable | No direct damage/healing occurs when this spell is cast; later weapon attacks and damage defenses use their existing recorded paths. |
| effects | dm-guided | A public guided declaration captures the rules, source/resource and intent; DM review/decisions are recorded, with end/cancel and applicable timed/concentration cleanup. |
| resources | verified | Existing guided cast captures actual slot/ritual/free-use selection and source stats through canonical payment; recorded DM answers do not spend again. |
| actionEconomy | verified | Original casting time/action is paid through characterCombatCommands and conditionActionGuard. Long casting uses combat/longCasting.js. Follow-up DM decisions do not pay a second spell slot or cast action; manual ongoing actions use the ordinary action controls. |
| duration | dm-guided | Original captured duration and concentration are retained. Timed effects use world time/physical-turn clocks; special duration or story completion is explicitly DM-tracked, never approximated as a numeric duration. |
| cleanup | dm-guided | Saved effect end/expiry/cancellation or guided decision/end history remains readable. DM world-object edits are restored through normal map controls when the recorded effect ends. Physical-turn exceptions are explicitly recorded manual endings. |
| persistence | verified | Existing protected transaction/receipt handlers preserve native saved data, original cast identity and multiplayer authority. Replays cannot pay/apply the same command twice; permission and reconnect evidence is retained in prior batch history. |
| dmResolution | dm-guided | DM reviews unknown eligibility/geometry or story consequences before applying the result, records the actual resolution, and can end/cancel the effect. Manual map/HP adjustments use existing controls; no fabricated narrative outcome. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("identify")`.

### Speak with Animals — Playable

- **Present:** A public guided declaration captures the rules, source/resource and intent; DM review/decisions are recorded, with end/cancel and applicable timed/concentration cleanup.
- **Resolution:** dm-guided. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **DM decisions and limits:** The DM supplies beast knowledge and decides favors; duration/end records exist, while conversations and beast judgments remain manual.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Actual spell declaration/cast is persisted through canonical character or monster payment; reviewed path: spells/guidedSpellCasts.js. |
| targeting | dm-guided | Saved chosen targets or a named scene/object declaration. DM checks facts the map cannot establish; public token identity is retained. No hidden target data is copied into public records. |
| rolls | not-applicable | This spell has no intrinsic attack/save; any examination or narrative contest is a recorded DM decision. |
| damageHealing | not-applicable | No direct damage/healing occurs when this spell is cast; later weapon attacks and damage defenses use their existing recorded paths. |
| effects | dm-guided | A public guided declaration captures the rules, source/resource and intent; DM review/decisions are recorded, with end/cancel and applicable timed/concentration cleanup. |
| resources | verified | Existing guided cast captures actual slot/ritual/free-use selection and source stats through canonical payment; recorded DM answers do not spend again. |
| actionEconomy | verified | Original casting time/action is paid through characterCombatCommands and conditionActionGuard. Long casting uses combat/longCasting.js. Follow-up DM decisions do not pay a second spell slot or cast action; manual ongoing actions use the ordinary action controls. |
| duration | dm-guided | Original captured duration and concentration are retained. Timed effects use world time/physical-turn clocks; special duration or story completion is explicitly DM-tracked, never approximated as a numeric duration. |
| cleanup | dm-guided | Saved effect end/expiry/cancellation or guided decision/end history remains readable. DM world-object edits are restored through normal map controls when the recorded effect ends. Physical-turn exceptions are explicitly recorded manual endings. |
| persistence | verified | Existing protected transaction/receipt handlers preserve native saved data, original cast identity and multiplayer authority. Replays cannot pay/apply the same command twice; permission and reconnect evidence is retained in prior batch history. |
| dmResolution | dm-guided | DM reviews unknown eligibility/geometry or story consequences before applying the result, records the actual resolution, and can end/cancel the effect. Manual map/HP adjustments use existing controls; no fabricated narrative outcome. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("speak-with-animals")`.

## Objects, terrain, and creation

### Create or Destroy Water — Playable

- **Present:** Four separately declared water modes preserve paid slot scaling, actual point/container and permanent DM-reviewed before/after changes.
- **Resolution:** dm-guided. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Automatic inventory quantities, fog/terrain editing, secret observations and optional components/equipment remain deferred. Actual changes use the retained DM workflow.
- **DM decisions and limits:** Actual contents, geometry, poison/disease and secret facts are reviewed by the DM. Actual inventory/environment changes use normal DM controls or session records; no creature damage, cure or hidden facts are invented.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Canonical actual Cleric-source slot/action payment and selected mode are tested; altered rules reject before payment. Actual authenticated map casting now passes in tests/mapped-level1-spells.spec.mjs (11/11, output-mapped-level1-validated.log), covering all three named senses, all four water modes with level-2 payment, purification normal/606-second ritual, and mental/audible Alarm with 60/660-second casting, original mode/source/point, exactly one saved declaration, correct slot cost and panel cleanup. Unchanged original creator/multiclass/reopen/rest journeys also pass 9/9 (output-mapped-all-journeys-validated.log). Prior per-effect/DM/native/cleanup evidence is retained. |
| targeting | dm-guided | Actual open container or bounded point/cube within thirty feet is recorded with its original map/floor/point. Creature bodies are not containers. |
| rolls | not-applicable | These environment spells require no attack or saving throw. |
| damageHealing | not-applicable | No creature damage or healing is applied. |
| effects | dm-guided | Four paid modes retain actual water/container/rain/fog scope. The DM applies and records the original-slot gallon/cube changes. |
| resources | verified | Five native owner level-two payments and eight level-one/two water model cases preserve the actual slot and do not charge again on DM replay. Purify ritual pays no slot. |
| actionEconomy | verified | Normal casting spends one real action. Purify ritual cannot complete before 606 seconds and survives a reloaded attempt. |
| duration | verified | Instantaneous outcomes cannot remain active; permanent changes are retained after time advances. |
| cleanup | verified | Resolved/no-effect records complete once, retain payment/history and leave no temporary effect to expire. Unrelated concentration remains intact. |
| persistence | verified | Five native cases verify owner payment, two-DM exact-once decisions, owner denial, room history and native Timestamp/Reference preservation. |
| dmResolution | dm-guided | Ten Chromium 149 desktop/phone cases verify all five modes, actual DM outcome controls, original paid slot and saved history without creature HP changes. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [data/levelOneEnvironmentModes.js](../../data/levelOneEnvironmentModes.js), [combat/longCasting.js](../../combat/longCasting.js), [tests/level1-environment.test.mjs](../../tests/level1-environment.test.mjs), [tests/level1-environment-emulator.test.mjs](../../tests/level1-environment-emulator.test.mjs), [tests/level1-environment.spec.mjs](../../tests/level1-environment.spec.mjs), [app.js](../../app.js), [spells/mappedGuidedDeclaration.js](../../spells/mappedGuidedDeclaration.js), [tests/mapped-guided-declaration.test.mjs](../../tests/mapped-guided-declaration.test.mjs). Catalog selector: `getDefaultSpellById("create-or-destroy-water")`.

### Floating Disk — Playable

- **Present:** Preserved prototype evidence: Version-two guided environment profiles retain an actual selected class resource, original point/map/floor, one-hour duration and source, with typed original size derived from the paid slot. Preserved prototype evidence: Protected DM decision writer supports an original-ending-bound cleanup receipt without changing payment, actions, concentration, ending history or other spell instances. Unknown/unresolved cleanup is retained beyond recent history. Preserved prototype evidence: Canonical placement metadata now routes the actual visible unoccupied disk location through normal map-point placement instead of a creature target or unrelated narrative-only dialog. Integrated focused checks pass68 model/legacy cases,176 full recipe/outcome matrix cases,15 cache/map/combat cases and11 actual native permission/concurrency/casting/cleanup cases against unchanged current-main rules. Current-main integration passes11 focused native cases and310 broad permission/old-spell cases,93 desktop/phone creator/map/environment cases and7 prior guided/weapon journeys. No backend rule changes are required. All224 registered local gate commands were exercised:218 passed; the other6 contain only the pre-existing external Firebase.js mirror mismatch for the separate unpublished rules. No test or rule file was weakened. Build and focused cache/audit checks pass; hosted source-owned gates remain mandatory.
- **Resolution:** dm-guided. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Optional components/equipment/ammunition, automatic environmental geometry/visibility/movement, unusual cases and visual polish remain later phases.
- **DM decisions and limits:** Actual fog/visibility or disk/load/route markers use normal DM map and inventory controls with a recorded before/after ruling. Automatic fog sight, disk movement, loads and falling damage are not invented. Secret facts, unknown geometry, special senses, obstacles and private bodies need an actual DM ruling. Keep private details out of the shared log.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Actual Druid Fog Cloud and Wizard Floating Disk desktop/phone mapped casting pass, including the original point, upcast size and actual disk ritual timing. |
| targeting | dm-guided | The original point and map/floor are retained, and size is derived from the immutable paid slot. The DM reviews actual range, visible/unoccupied disk placement, geometry and affected creatures/objects. |
| rolls | not-applicable | Neither original spell makes an attack or saving throw; later ordinary sight-dependent attacks use actual DM-reviewed visibility. |
| damageHealing | not-applicable | Neither spell intrinsically deals damage or healing. Disk load consequences are actual DM rulings, not invented damage. |
| effects | dm-guided | Actual fog obscurity or disk load/route/position changes are applied with normal DM controls and recorded; original spell limits are exposed in its checklist. The final five canonical mapped casts and nine direct environmental cases pass, including actual paid bounds and cleanup after reload. |
| resources | verified | Native and actual map tests pay the selected slot once. Floating Disk ritual waits606seconds without a slot; controls/cleanup do not repay. |
| actionEconomy | verified | Normal model casting pays one action; actual environment observation, passive disk following and cleanup spend no additional action. Ritual uses existing timed casting. |
| duration | verified | Models preserve the original hour, concentration for Fog Cloud only, wind/load/distance/dispelling endings and replacement concentration safeguards. |
| cleanup | dm-guided | Original-ending-bound actual cleanup survives expiration and reload, preserves unrelated state/newer concentration and rejects premature or conflicting records. Native and actual map/direct UI tests pass. |
| persistence | verified | Current-main native owner/DM/concurrency/SDK checks pass11/11; broader unchanged-rule permission and prior-spell checks pass310/310.100 desktop/phone integration cases cover original casting, reload, cleanup and prior paid guided/weapon workflows. Older paid records keep their original rules without migration. |
| dmResolution | dm-guided | The DM records actual before/after environment and later original-only restoration. Pending cleanup remains actionable after automatic original ending. No narrative or visibility result is invented. |

</details>

Reviewed code: [data/levelOnePersistentEnvironmentModes.js](../../data/levelOnePersistentEnvironmentModes.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [data/spellCatalogRepairs.js](../../data/spellCatalogRepairs.js), [spells/spellGuidedModes.js](../../spells/spellGuidedModes.js), [spells/guidedEnvironmentBounds.js](../../spells/guidedEnvironmentBounds.js), [spells/guidedEnvironmentCleanup.js](../../spells/guidedEnvironmentCleanup.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/spellFollowUps.js](../../spells/spellFollowUps.js), [tests/guided-environment-cleanup.test.mjs](../../tests/guided-environment-cleanup.test.mjs), [tests/level1-persistent-environment.test.mjs](../../tests/level1-persistent-environment.test.mjs), [tests/persistent-environment-emulator.test.mjs](../../tests/persistent-environment-emulator.test.mjs), [tests/persistent-environment.spec.mjs](../../tests/persistent-environment.spec.mjs), [tests/mapped-persistent-environment.spec.mjs](../../tests/mapped-persistent-environment.spec.mjs), [spells/mappedGuidedDeclaration.js](../../spells/mappedGuidedDeclaration.js), [spells/guidedSpellDeclaration.js](../../spells/guidedSpellDeclaration.js), [battleMap/spellTemplates.js](../../battleMap/spellTemplates.js). Catalog selector: `getDefaultSpellById("floating-disk")`.

### Fog Cloud — Playable

- **Present:** Preserved prototype evidence: Version-two guided environment profiles retain an actual selected class resource, original point/map/floor, one-hour duration and source, with typed original size derived from the paid slot. Preserved prototype evidence: Protected DM decision writer supports an original-ending-bound cleanup receipt without changing payment, actions, concentration, ending history or other spell instances. Unknown/unresolved cleanup is retained beyond recent history. Integrated focused checks pass68 model/legacy cases,176 full recipe/outcome matrix cases,15 cache/map/combat cases and11 actual native permission/concurrency/casting/cleanup cases against unchanged current-main rules. Current-main integration passes11 focused native cases and310 broad permission/old-spell cases,93 desktop/phone creator/map/environment cases and7 prior guided/weapon journeys. No backend rule changes are required. All224 registered local gate commands were exercised:218 passed; the other6 contain only the pre-existing external Firebase.js mirror mismatch for the separate unpublished rules. No test or rule file was weakened. Build and focused cache/audit checks pass; hosted source-owned gates remain mandatory.
- **Resolution:** dm-guided. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Optional components/equipment/ammunition, automatic environmental geometry/visibility/movement, unusual cases and visual polish remain later phases.
- **DM decisions and limits:** Actual fog/visibility or disk/load/route markers use normal DM map and inventory controls with a recorded before/after ruling. Automatic fog sight, disk movement, loads and falling damage are not invented. Secret facts, unknown geometry, special senses, obstacles and private bodies need an actual DM ruling. Keep private details out of the shared log.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Actual Druid Fog Cloud and Wizard Floating Disk desktop/phone mapped casting pass, including the original point, upcast size and actual disk ritual timing. |
| targeting | dm-guided | The original point and map/floor are retained, and size is derived from the immutable paid slot. The DM reviews actual range, visible/unoccupied disk placement, geometry and affected creatures/objects. |
| rolls | not-applicable | Neither original spell makes an attack or saving throw; later ordinary sight-dependent attacks use actual DM-reviewed visibility. |
| damageHealing | not-applicable | Neither spell intrinsically deals damage or healing. Disk load consequences are actual DM rulings, not invented damage. |
| effects | dm-guided | Actual fog obscurity or disk load/route/position changes are applied with normal DM controls and recorded; original spell limits are exposed in its checklist. The final five canonical mapped casts and nine direct environmental cases pass, including actual paid bounds and cleanup after reload. |
| resources | verified | Native and actual map tests pay the selected slot once. Floating Disk ritual waits606seconds without a slot; controls/cleanup do not repay. |
| actionEconomy | verified | Normal model casting pays one action; actual environment observation, passive disk following and cleanup spend no additional action. Ritual uses existing timed casting. |
| duration | verified | Models preserve the original hour, concentration for Fog Cloud only, wind/load/distance/dispelling endings and replacement concentration safeguards. |
| cleanup | dm-guided | Original-ending-bound actual cleanup survives expiration and reload, preserves unrelated state/newer concentration and rejects premature or conflicting records. Native and actual map/direct UI tests pass. |
| persistence | verified | Current-main native owner/DM/concurrency/SDK checks pass11/11; broader unchanged-rule permission and prior-spell checks pass310/310.100 desktop/phone integration cases cover original casting, reload, cleanup and prior paid guided/weapon workflows. Older paid records keep their original rules without migration. |
| dmResolution | dm-guided | The DM records actual before/after environment and later original-only restoration. Pending cleanup remains actionable after automatic original ending. No narrative or visibility result is invented. |

</details>

Reviewed code: [data/levelOnePersistentEnvironmentModes.js](../../data/levelOnePersistentEnvironmentModes.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [data/spellCatalogRepairs.js](../../data/spellCatalogRepairs.js), [spells/spellGuidedModes.js](../../spells/spellGuidedModes.js), [spells/guidedEnvironmentBounds.js](../../spells/guidedEnvironmentBounds.js), [spells/guidedEnvironmentCleanup.js](../../spells/guidedEnvironmentCleanup.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/spellFollowUps.js](../../spells/spellFollowUps.js), [tests/guided-environment-cleanup.test.mjs](../../tests/guided-environment-cleanup.test.mjs), [tests/level1-persistent-environment.test.mjs](../../tests/level1-persistent-environment.test.mjs), [tests/persistent-environment-emulator.test.mjs](../../tests/persistent-environment-emulator.test.mjs), [tests/persistent-environment.spec.mjs](../../tests/persistent-environment.spec.mjs), [tests/mapped-persistent-environment.spec.mjs](../../tests/mapped-persistent-environment.spec.mjs), [spells/mappedGuidedDeclaration.js](../../spells/mappedGuidedDeclaration.js), [spells/guidedSpellDeclaration.js](../../spells/guidedSpellDeclaration.js), [battleMap/spellTemplates.js](../../battleMap/spellTemplates.js). Catalog selector: `getDefaultSpellById("fog-cloud")`.

### Purify Food and Drink — Playable

- **Present:** Actual nonmagical food/drink purification preserves its paid source/slot or 606-second ritual and permanent reviewed result.
- **Resolution:** dm-guided. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Automatic inventory quantities, fog/terrain editing, secret observations and optional components/equipment remain deferred. Actual changes use the retained DM workflow.
- **DM decisions and limits:** Actual contents, geometry, poison/disease and secret facts are reviewed by the DM. Actual inventory/environment changes use normal DM controls or session records; no creature damage, cure or hidden facts are invented.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Canonical actual Cleric-source slot/action payment and selected mode are tested; altered rules reject before payment. Actual authenticated map casting now passes in tests/mapped-level1-spells.spec.mjs (11/11, output-mapped-level1-validated.log), covering all three named senses, all four water modes with level-2 payment, purification normal/606-second ritual, and mental/audible Alarm with 60/660-second casting, original mode/source/point, exactly one saved declaration, correct slot cost and panel cleanup. Unchanged original creator/multiclass/reopen/rest journeys also pass 9/9 (output-mapped-all-journeys-validated.log). Prior per-effect/DM/native/cleanup evidence is retained. |
| targeting | dm-guided | Actual point within ten feet and five-foot-radius sphere are reviewed; only real nonmagical food/drink is purified. |
| rolls | not-applicable | These environment spells require no attack or saving throw. |
| damageHealing | not-applicable | No creature damage or healing is applied. |
| effects | dm-guided | Actual poison/disease is removed from appropriate nonmagical food/drink through a recorded DM decision; magical items and creatures are not changed. |
| resources | verified | Five native owner level-two payments and eight level-one/two water model cases preserve the actual slot and do not charge again on DM replay. Purify ritual pays no slot. |
| actionEconomy | verified | Normal casting spends one real action. Purify ritual cannot complete before 606 seconds and survives a reloaded attempt. |
| duration | verified | Instantaneous outcomes cannot remain active; permanent changes are retained after time advances. |
| cleanup | verified | Resolved/no-effect records complete once, retain payment/history and leave no temporary effect to expire. Unrelated concentration remains intact. |
| persistence | verified | Five native cases verify owner payment, two-DM exact-once decisions, owner denial, room history and native Timestamp/Reference preservation. |
| dmResolution | dm-guided | Ten Chromium 149 desktop/phone cases verify all five modes, actual DM outcome controls, original paid slot and saved history without creature HP changes. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [data/levelOneEnvironmentModes.js](../../data/levelOneEnvironmentModes.js), [combat/longCasting.js](../../combat/longCasting.js), [tests/level1-environment.test.mjs](../../tests/level1-environment.test.mjs), [tests/level1-environment-emulator.test.mjs](../../tests/level1-environment-emulator.test.mjs), [tests/level1-environment.spec.mjs](../../tests/level1-environment.spec.mjs), [app.js](../../app.js), [spells/mappedGuidedDeclaration.js](../../spells/mappedGuidedDeclaration.js), [tests/mapped-guided-declaration.test.mjs](../../tests/mapped-guided-declaration.test.mjs). Catalog selector: `getDefaultSpellById("purify-food-and-drink")`.

## Wards and delayed triggers

### Alarm — Playable

- **Present:** Two explicit mental/audible ward modes capture actual fixed location, designated exemptions and original paid slot or ritual. Real 60/660-second casting precedes the eight-hour nonconcentration duration. Protected repeatable DM trigger decisions, multiple independent wards, exact expiry and recorded dispelling preserve history.
- **Resolution:** dm-guided. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Automatic crossing/exemption geometry, secret notifications, sound playback and map marker mutations are deferred; their actual results use retained DM decisions. Optional materials/equipment enforcement remains deferred.
- **DM decisions and limits:** Actual door/window/area, size, touching/entry, exemptions, mental one-mile/audible sixty-foot notifications and marker edits are DM-reviewed; no secret observations or sound/listener outcomes are invented.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Canonical actual-class long-casting completion and reloaded attempt are tested; interrupted or premature casting never produces a ward or spends a slot. Actual authenticated map casting now passes in tests/mapped-level1-spells.spec.mjs (11/11, output-mapped-level1-validated.log), covering all three named senses, all four water modes with level-2 payment, purification normal/606-second ritual, and mental/audible Alarm with 60/660-second casting, original mode/source/point, exactly one saved declaration, correct slot cost and panel cleanup. Unchanged original creator/multiclass/reopen/rest journeys also pass 9/9 (output-mapped-all-journeys-validated.log). Prior per-effect/DM/native/cleanup evidence is retained. |
| targeting | dm-guided | Original door/window or bounded twenty-foot cube within thirty feet and exempt creatures are recorded with original map/floor/point; it does not move with the caster. |
| rolls | not-applicable | Alarm has no attack or saving throw. |
| damageHealing | not-applicable | Alarm causes no damage or healing. |
| effects | dm-guided | Separate mental and audible profiles retain applicable ranges, sleeping wake-up, ten-second bell and repeatable touch/entry review. Multiple wards coexist. |
| resources | verified | Normal casts spend one level-one slot on completion; the 660-second ritual spends no slot. Control replay spends no resource. |
| actionEconomy | verified | Tracked long casting requires its actual elapsed minute (or eleven-minute ritual). Passive notifications do not borrow the caster’s current action or turn. |
| duration | verified | Eight-hour duration begins after actual completion; sleep, caster movement/body changes, recast and unrelated concentration do not end it. |
| cleanup | verified | Exact expiry disables controls and retains the expired record. DM dispelling records actual marker cleanup and preserves another ward/newer concentration. |
| persistence | verified | Three native tests pass for real role denial, concurrent exact-once receipts, native Timestamp/Reference preservation, passive ward privacy and expiry. |
| dmResolution | dm-guided | Four Chromium 149 desktop/phone browser cases pass for both notification modes, actual shared controls/recorded history and exact eight-hour cleanup. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [data/levelOneGuidedModes.js](../../data/levelOneGuidedModes.js), [spells/spellGuidedModes.js](../../spells/spellGuidedModes.js), [spells/controlledCantripPersistence.js](../../spells/controlledCantripPersistence.js), [combat/longCasting.js](../../combat/longCasting.js), [tests/level1-wards.test.mjs](../../tests/level1-wards.test.mjs), [tests/level1-wards-emulator.test.mjs](../../tests/level1-wards-emulator.test.mjs), [tests/level1-wards.spec.mjs](../../tests/level1-wards.spec.mjs), [app.js](../../app.js), [spells/mappedGuidedDeclaration.js](../../spells/mappedGuidedDeclaration.js), [tests/mapped-guided-declaration.test.mjs](../../tests/mapped-guided-declaration.test.mjs). Catalog selector: `getDefaultSpellById("alarm")`.


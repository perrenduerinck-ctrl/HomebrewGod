# Cantrips playability checklist

[All milestones](../SPELL_LEVEL_MILESTONES.md) · 45 spells · Not Started: 1 / Partial: 0 / Playable: 44 / Advanced: 0 / Complete: 0

**Playable or better: 44/45 (97.8%). Fully Complete: 0.0%.** DM-guided resolution is allowed; optional enforcement and polish do not block this milestone.

## Immediate damage

### Acid Splash — Playable

- **Present:** An executable save-damage result recipe is present in the shared public casting/result engine. Dexterity-save acid damage and character-level damage scaling are already configured. An explicit saved two-creature contract checks both mapped target centers within 60 feet and within five feet of each other, without adding a sight requirement. Preview, payment, fresh geometry reads and saved results share the rules; separate monster bodies can share a template.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Finish occupied-space range and adjacency for large or unusual footprints, with a recorded DM geometry workflow when mapped centers do not express the actual targets. Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **DM decisions and limits:** Class/feat interactions, cancellation, reload and two-client outcomes still need the per-spell completion matrix, beyond a supported-result claim. Older saved recipes and already-paid legacy packets retain their declared targeting; they are not silently migrated to the new count contract.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Actual spell declaration/cast is persisted through canonical character or monster payment; reviewed path: spells/spellOutcomes.js. |
| targeting | dm-guided | Saved chosen targets or a named scene/object declaration. DM checks facts the map cannot establish; public token identity is retained. No hidden target data is copied into public records. |
| rolls | verified | Shared public cast/result pipeline: rolls reviewed with the individual cantrip implementation and retained C01–C14a model, native permission and desktop/phone release evidence. |
| damageHealing | verified | Shared public cast/result pipeline: damageHealing reviewed with the individual cantrip implementation and retained C01–C14a model, native permission and desktop/phone release evidence. |
| effects | verified | An executable save-damage result recipe is present in the shared public casting/result engine. Dexterity-save acid damage and character-level damage scaling are already configured. An explicit saved two-creature contract checks both mapped target centers within 60 feet and within five feet of each other, without adding a sight requirement. Preview, payment, fresh geometry reads and saved results share the rules; separate monster bodies can share a template. |
| resources | verified | Canonical cantrip selection costs no slot; source/class statistics and ordinary action payment are preserved. Optional materials/equipment enforcement is deferred. |
| actionEconomy | verified | Original casting time/action is paid through characterCombatCommands and conditionActionGuard. Long casting uses combat/longCasting.js. Follow-up DM decisions do not pay a second spell slot or cast action; manual ongoing actions use the ordinary action controls. |
| duration | verified | Original captured duration and concentration are retained. Timed effects use world time/physical-turn clocks; special duration or story completion is explicitly DM-tracked, never approximated as a numeric duration. |
| cleanup | verified | Saved effect end/expiry/cancellation or guided decision/end history remains readable. DM world-object edits are restored through normal map controls when the recorded effect ends. Physical-turn exceptions are explicitly recorded manual endings. |
| persistence | verified | Existing protected transaction/receipt handlers preserve native saved data, original cast identity and multiplayer authority. Replays cannot pay/apply the same command twice; permission and reconnect evidence is retained in prior batch history. |
| dmResolution | dm-guided | DM reviews unknown eligibility/geometry or story consequences before applying the result, records the actual resolution, and can end/cancel the effect. Manual map/HP adjustments use existing controls; no fabricated narrative outcome. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js), [spells/spellTargetLimits.js](../../spells/spellTargetLimits.js), [spells/spellOutcomeProtocol.js](../../spells/spellOutcomeProtocol.js), [combat/characterCombatCommands.js](../../combat/characterCombatCommands.js), [combat/monsterSpellcasting.js](../../combat/monsterSpellcasting.js), [spells/spellLinkedTargets.js](../../spells/spellLinkedTargets.js), [battleMap/castingSession.js](../../battleMap/castingSession.js). Catalog selector: `getDefaultSpellById("acid-splash")`.

### Chill Touch — Playable

- **Present:** An executable attack-damage result recipe is present in the shared public casting/result engine. Necrotic ranged-hit damage, healing prevention and the undead attacker/source restriction are already configured with saved timed riders. An explicit saved one-creature contract now rejects excess targets before rolling, character/monster resource payment and result application. New timed-rider casts capture verified physical monster turn history before payment, retain character-alias semantics, and pause uncertain legacy or missing histories for a recorded DM decision. Automatic cleanup rechecks the current effect and protected clock inside the removal transaction.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path. Durable turn/event/expiry processing after all DM clients disconnect is unfinished.
- **DM decisions and limits:** Class/feat interactions, cancellation, reload and two-client outcomes still need the per-spell completion matrix, beyond a supported-result claim. Older saved recipes and already-paid legacy packets retain their declared targeting; they are not silently migrated to the new count contract. Shared model and database timing checks cover this rider. Complete the per-spell browser, unusual-turn, private-casting and release acceptance matrix before claiming a complete lifecycle.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Actual spell declaration/cast is persisted through canonical character or monster payment; reviewed path: spells/spellOutcomes.js. |
| targeting | dm-guided | Saved chosen targets or a named scene/object declaration. DM checks facts the map cannot establish; public token identity is retained. No hidden target data is copied into public records. |
| rolls | verified | Shared public cast/result pipeline: rolls reviewed with the individual cantrip implementation and retained C01–C14a model, native permission and desktop/phone release evidence. |
| damageHealing | verified | Shared public cast/result pipeline: damageHealing reviewed with the individual cantrip implementation and retained C01–C14a model, native permission and desktop/phone release evidence. |
| effects | verified | An executable attack-damage result recipe is present in the shared public casting/result engine. Necrotic ranged-hit damage, healing prevention and the undead attacker/source restriction are already configured with saved timed riders. An explicit saved one-creature contract now rejects excess targets before rolling, character/monster resource payment and result application. New timed-rider casts capture verified physical monster turn history before payment, retain character-alias semantics, and pause uncertain legacy or missing histories for a recorded DM decision. Automatic cleanup rechecks the current effect and protected clock inside the removal transaction. |
| resources | verified | Canonical cantrip selection costs no slot; source/class statistics and ordinary action payment are preserved. Optional materials/equipment enforcement is deferred. |
| actionEconomy | verified | Original casting time/action is paid through characterCombatCommands and conditionActionGuard. Long casting uses combat/longCasting.js. Follow-up DM decisions do not pay a second spell slot or cast action; manual ongoing actions use the ordinary action controls. |
| duration | verified | Original captured duration and concentration are retained. Timed effects use world time/physical-turn clocks; special duration or story completion is explicitly DM-tracked, never approximated as a numeric duration. |
| cleanup | verified | Saved effect end/expiry/cancellation or guided decision/end history remains readable. DM world-object edits are restored through normal map controls when the recorded effect ends. Physical-turn exceptions are explicitly recorded manual endings. |
| persistence | verified | Existing protected transaction/receipt handlers preserve native saved data, original cast identity and multiplayer authority. Replays cannot pay/apply the same command twice; permission and reconnect evidence is retained in prior batch history. |
| dmResolution | dm-guided | DM reviews unknown eligibility/geometry or story consequences before applying the result, records the actual resolution, and can end/cancel the effect. Manual map/HP adjustments use existing controls; no fabricated narrative outcome. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js), [combat/attackRolls.js](../../combat/attackRolls.js), [combat/savingThrowConsumption.js](../../combat/savingThrowConsumption.js), [spells/spellTargetLimits.js](../../spells/spellTargetLimits.js), [spells/spellOutcomeProtocol.js](../../spells/spellOutcomeProtocol.js), [combat/characterCombatCommands.js](../../combat/characterCombatCommands.js), [combat/monsterSpellcasting.js](../../combat/monsterSpellcasting.js), [combat/spellTurnClock.js](../../combat/spellTurnClock.js), [effects/effectDuration.js](../../effects/effectDuration.js), [combat/physicalTurnExpiry.js](../../combat/physicalTurnExpiry.js), [combat/spellRiderTurnCasting.js](../../combat/spellRiderTurnCasting.js), [spells/spellRiderTurnCapture.js](../../spells/spellRiderTurnCapture.js), [effects/spellTurnReviewPersistence.js](../../effects/spellTurnReviewPersistence.js), [effects/conditionPersistence.js](../../effects/conditionPersistence.js), [effects/effectRuntime.js](../../effects/effectRuntime.js). Catalog selector: `getDefaultSpellById("chill-touch")`.

### Eldritch Blast — Playable

- **Present:** An executable projectile-attack result recipe is present in the shared public casting/result engine. Independent saved beam attacks and character-level beam counts can distribute beams across creatures.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **DM decisions and limits:** Class/feat interactions, cancellation, reload and two-client outcomes still need the per-spell completion matrix, beyond a supported-result claim.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Actual spell declaration/cast is persisted through canonical character or monster payment; reviewed path: spells/spellOutcomes.js. |
| targeting | dm-guided | Saved chosen targets or a named scene/object declaration. DM checks facts the map cannot establish; public token identity is retained. No hidden target data is copied into public records. |
| rolls | verified | Shared public cast/result pipeline: rolls reviewed with the individual cantrip implementation and retained C01–C14a model, native permission and desktop/phone release evidence. |
| damageHealing | verified | Shared public cast/result pipeline: damageHealing reviewed with the individual cantrip implementation and retained C01–C14a model, native permission and desktop/phone release evidence. |
| effects | verified | An executable projectile-attack result recipe is present in the shared public casting/result engine. Independent saved beam attacks and character-level beam counts can distribute beams across creatures. |
| resources | verified | Canonical cantrip selection costs no slot; source/class statistics and ordinary action payment are preserved. Optional materials/equipment enforcement is deferred. |
| actionEconomy | verified | Original casting time/action is paid through characterCombatCommands and conditionActionGuard. Long casting uses combat/longCasting.js. Follow-up DM decisions do not pay a second spell slot or cast action; manual ongoing actions use the ordinary action controls. |
| duration | verified | Original captured duration and concentration are retained. Timed effects use world time/physical-turn clocks; special duration or story completion is explicitly DM-tracked, never approximated as a numeric duration. |
| cleanup | verified | Saved effect end/expiry/cancellation or guided decision/end history remains readable. DM world-object edits are restored through normal map controls when the recorded effect ends. Physical-turn exceptions are explicitly recorded manual endings. |
| persistence | verified | Existing protected transaction/receipt handlers preserve native saved data, original cast identity and multiplayer authority. Replays cannot pay/apply the same command twice; permission and reconnect evidence is retained in prior batch history. |
| dmResolution | dm-guided | DM reviews unknown eligibility/geometry or story consequences before applying the result, records the actual resolution, and can end/cancel the effect. Manual map/HP adjustments use existing controls; no fabricated narrative outcome. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js). Catalog selector: `getDefaultSpellById("eldritch-blast")`.

### Fire Bolt — Playable

- **Present:** An executable attack-damage result recipe is present in the shared public casting/result engine. Ranged-hit fire damage and character-level scaling are present; object ignition remains an explicit DM limit. An explicit saved one-creature contract now rejects excess targets before rolling, character/monster resource payment and result application.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **DM decisions and limits:** Ignition and object-specific effects remain DM adjudication. Class/feat interactions, cancellation, reload and two-client outcomes still need the per-spell completion matrix, beyond a supported-result claim. Older saved recipes and already-paid legacy packets retain their declared targeting; they are not silently migrated to the new count contract.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Actual spell declaration/cast is persisted through canonical character or monster payment; reviewed path: spells/spellOutcomes.js. |
| targeting | dm-guided | Saved chosen targets or a named scene/object declaration. DM checks facts the map cannot establish; public token identity is retained. No hidden target data is copied into public records. |
| rolls | verified | Shared public cast/result pipeline: rolls reviewed with the individual cantrip implementation and retained C01–C14a model, native permission and desktop/phone release evidence. |
| damageHealing | verified | Shared public cast/result pipeline: damageHealing reviewed with the individual cantrip implementation and retained C01–C14a model, native permission and desktop/phone release evidence. |
| effects | verified | An executable attack-damage result recipe is present in the shared public casting/result engine. Ranged-hit fire damage and character-level scaling are present; object ignition remains an explicit DM limit. An explicit saved one-creature contract now rejects excess targets before rolling, character/monster resource payment and result application. Public unlinked object tokens use their own actual HP/AC in spellOutcomePersistence. Unattended flammable-object ignition is a stated DM adjudication in the retained recipe; the DM records the outcome and edits the actual object. |
| resources | verified | Canonical cantrip selection costs no slot; source/class statistics and ordinary action payment are preserved. Optional materials/equipment enforcement is deferred. |
| actionEconomy | verified | Original casting time/action is paid through characterCombatCommands and conditionActionGuard. Long casting uses combat/longCasting.js. Follow-up DM decisions do not pay a second spell slot or cast action; manual ongoing actions use the ordinary action controls. |
| duration | verified | Original captured duration and concentration are retained. Timed effects use world time/physical-turn clocks; special duration or story completion is explicitly DM-tracked, never approximated as a numeric duration. |
| cleanup | verified | Saved effect end/expiry/cancellation or guided decision/end history remains readable. DM world-object edits are restored through normal map controls when the recorded effect ends. Physical-turn exceptions are explicitly recorded manual endings. |
| persistence | verified | Existing protected transaction/receipt handlers preserve native saved data, original cast identity and multiplayer authority. Replays cannot pay/apply the same command twice; permission and reconnect evidence is retained in prior batch history. |
| dmResolution | dm-guided | DM reviews unknown eligibility/geometry or story consequences before applying the result, records the actual resolution, and can end/cancel the effect. Manual map/HP adjustments use existing controls; no fabricated narrative outcome. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js), [spells/spellTargetLimits.js](../../spells/spellTargetLimits.js), [spells/spellOutcomeProtocol.js](../../spells/spellOutcomeProtocol.js), [combat/characterCombatCommands.js](../../combat/characterCombatCommands.js), [combat/monsterSpellcasting.js](../../combat/monsterSpellcasting.js). Catalog selector: `getDefaultSpellById("fire-bolt")`.

### Frostbite — Playable

- **Present:** An executable save-damage result recipe is present in the shared public casting/result engine. Cold save damage and a consumed weapon-attack-only disadvantage rider are present; attack consumption checks the qualifying category. An explicit saved one-creature contract now rejects excess targets before rolling, character/monster resource payment and result application. New timed-rider casts capture verified physical monster turn history before payment, retain character-alias semantics, and pause uncertain legacy or missing histories for a recorded DM decision. Automatic cleanup rechecks the current effect and protected clock inside the removal transaction.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path. Durable turn/event/expiry processing after all DM clients disconnect is unfinished.
- **DM decisions and limits:** Class/feat interactions, cancellation, reload and two-client outcomes still need the per-spell completion matrix, beyond a supported-result claim. Older saved recipes and already-paid legacy packets retain their declared targeting; they are not silently migrated to the new count contract. Shared model and database timing checks cover this rider. Complete the per-spell browser, unusual-turn, private-casting and release acceptance matrix before claiming a complete lifecycle.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Actual spell declaration/cast is persisted through canonical character or monster payment; reviewed path: spells/spellOutcomes.js. |
| targeting | dm-guided | Saved chosen targets or a named scene/object declaration. DM checks facts the map cannot establish; public token identity is retained. No hidden target data is copied into public records. |
| rolls | verified | Shared public cast/result pipeline: rolls reviewed with the individual cantrip implementation and retained C01–C14a model, native permission and desktop/phone release evidence. |
| damageHealing | verified | Shared public cast/result pipeline: damageHealing reviewed with the individual cantrip implementation and retained C01–C14a model, native permission and desktop/phone release evidence. |
| effects | verified | An executable save-damage result recipe is present in the shared public casting/result engine. Cold save damage and a consumed weapon-attack-only disadvantage rider are present; attack consumption checks the qualifying category. An explicit saved one-creature contract now rejects excess targets before rolling, character/monster resource payment and result application. New timed-rider casts capture verified physical monster turn history before payment, retain character-alias semantics, and pause uncertain legacy or missing histories for a recorded DM decision. Automatic cleanup rechecks the current effect and protected clock inside the removal transaction. |
| resources | verified | Canonical cantrip selection costs no slot; source/class statistics and ordinary action payment are preserved. Optional materials/equipment enforcement is deferred. |
| actionEconomy | verified | Original casting time/action is paid through characterCombatCommands and conditionActionGuard. Long casting uses combat/longCasting.js. Follow-up DM decisions do not pay a second spell slot or cast action; manual ongoing actions use the ordinary action controls. |
| duration | verified | Original captured duration and concentration are retained. Timed effects use world time/physical-turn clocks; special duration or story completion is explicitly DM-tracked, never approximated as a numeric duration. |
| cleanup | verified | Saved effect end/expiry/cancellation or guided decision/end history remains readable. DM world-object edits are restored through normal map controls when the recorded effect ends. Physical-turn exceptions are explicitly recorded manual endings. |
| persistence | verified | Existing protected transaction/receipt handlers preserve native saved data, original cast identity and multiplayer authority. Replays cannot pay/apply the same command twice; permission and reconnect evidence is retained in prior batch history. |
| dmResolution | dm-guided | DM reviews unknown eligibility/geometry or story consequences before applying the result, records the actual resolution, and can end/cancel the effect. Manual map/HP adjustments use existing controls; no fabricated narrative outcome. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js), [combat/attackRolls.js](../../combat/attackRolls.js), [combat/savingThrowConsumption.js](../../combat/savingThrowConsumption.js), [spells/spellTargetLimits.js](../../spells/spellTargetLimits.js), [spells/spellOutcomeProtocol.js](../../spells/spellOutcomeProtocol.js), [combat/characterCombatCommands.js](../../combat/characterCombatCommands.js), [combat/monsterSpellcasting.js](../../combat/monsterSpellcasting.js), [combat/spellTurnClock.js](../../combat/spellTurnClock.js), [effects/effectDuration.js](../../effects/effectDuration.js), [combat/physicalTurnExpiry.js](../../combat/physicalTurnExpiry.js), [combat/spellRiderTurnCasting.js](../../combat/spellRiderTurnCasting.js), [spells/spellRiderTurnCapture.js](../../spells/spellRiderTurnCapture.js), [effects/spellTurnReviewPersistence.js](../../effects/spellTurnReviewPersistence.js), [effects/conditionPersistence.js](../../effects/conditionPersistence.js), [effects/effectRuntime.js](../../effects/effectRuntime.js). Catalog selector: `getDefaultSpellById("frostbite")`.

### Infestation — Playable

- **Present:** An executable save-damage result recipe is present in the shared public casting/result engine. A failed save combines poison damage with one saved cardinal-direction roll and a checked five-foot route without spending turn movement. An explicit saved one-creature contract now rejects excess targets before rolling, character/monster resource payment and result application.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **DM decisions and limits:** After a failed Constitution save, poison damage and a single random 5-foot move resolve together. The DM previews all four routes, then the committed result rolls one d4: north (map top), south, east or west. A blocked route means no movement; it never chooses a different direction or a shorter step. Current speed and movement restrictions are checked, including the original creature’s conditions during a transformation. Turn movement is not spent and no opportunity attack is provoked. The DM confirms sight, map north, occupants, support, elevation and unmarked terrain. Other movement modes, a depleted form, unknown context and private creatures need a recorded DM resolution. Class/feat interactions, cancellation, reload and two-client outcomes still need the per-spell completion matrix, beyond a supported-result claim. Older saved recipes and already-paid legacy packets retain their declared targeting; they are not silently migrated to the new count contract.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Actual spell declaration/cast is persisted through canonical character or monster payment; reviewed path: spells/spellOutcomes.js. |
| targeting | dm-guided | Saved chosen targets or a named scene/object declaration. DM checks facts the map cannot establish; public token identity is retained. No hidden target data is copied into public records. |
| rolls | verified | Shared public cast/result pipeline: rolls reviewed with the individual cantrip implementation and retained C01–C14a model, native permission and desktop/phone release evidence. |
| damageHealing | verified | Shared public cast/result pipeline: damageHealing reviewed with the individual cantrip implementation and retained C01–C14a model, native permission and desktop/phone release evidence. |
| effects | verified | An executable save-damage result recipe is present in the shared public casting/result engine. A failed save combines poison damage with one saved cardinal-direction roll and a checked five-foot route without spending turn movement. An explicit saved one-creature contract now rejects excess targets before rolling, character/monster resource payment and result application. |
| resources | verified | Canonical cantrip selection costs no slot; source/class statistics and ordinary action payment are preserved. Optional materials/equipment enforcement is deferred. |
| actionEconomy | verified | Original casting time/action is paid through characterCombatCommands and conditionActionGuard. Long casting uses combat/longCasting.js. Follow-up DM decisions do not pay a second spell slot or cast action; manual ongoing actions use the ordinary action controls. |
| duration | verified | Original captured duration and concentration are retained. Timed effects use world time/physical-turn clocks; special duration or story completion is explicitly DM-tracked, never approximated as a numeric duration. |
| cleanup | verified | Saved effect end/expiry/cancellation or guided decision/end history remains readable. DM world-object edits are restored through normal map controls when the recorded effect ends. Physical-turn exceptions are explicitly recorded manual endings. |
| persistence | verified | Existing protected transaction/receipt handlers preserve native saved data, original cast identity and multiplayer authority. Replays cannot pay/apply the same command twice; permission and reconnect evidence is retained in prior batch history. |
| dmResolution | dm-guided | DM reviews unknown eligibility/geometry or story consequences before applying the result, records the actual resolution, and can end/cancel the effect. Manual map/HP adjustments use existing controls; no fabricated narrative outcome. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js), [spells/spellTargetLimits.js](../../spells/spellTargetLimits.js), [spells/spellOutcomeProtocol.js](../../spells/spellOutcomeProtocol.js), [combat/characterCombatCommands.js](../../combat/characterCombatCommands.js), [combat/monsterSpellcasting.js](../../combat/monsterSpellcasting.js). Catalog selector: `getDefaultSpellById("infestation")`.

### Lightning Lure — Playable

- **Present:** An executable save-damage result recipe is present in the shared public casting/result engine. A failed save uses a checked pull up to ten feet and deals damage only at the verified ending distance within five feet. An explicit saved one-creature contract now rejects excess targets before rolling, character/monster resource payment and result application.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Typed verbal component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **DM decisions and limits:** Choose a pull distance up to 10 feet. A failed save deals damage only if the target ends within 5 feet of the unchanged caster. Mapped elevation and checked barriers affect movement. The DM confirms sight, support, other occupants, unmarked terrain and any falling; private targets still use DM resolution. Class/feat interactions, cancellation, reload and two-client outcomes still need the per-spell completion matrix, beyond a supported-result claim. Older saved recipes and already-paid legacy packets retain their declared targeting; they are not silently migrated to the new count contract.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Actual spell declaration/cast is persisted through canonical character or monster payment; reviewed path: spells/spellOutcomes.js. |
| targeting | dm-guided | Saved chosen targets or a named scene/object declaration. DM checks facts the map cannot establish; public token identity is retained. No hidden target data is copied into public records. |
| rolls | verified | Shared public cast/result pipeline: rolls reviewed with the individual cantrip implementation and retained C01–C14a model, native permission and desktop/phone release evidence. |
| damageHealing | verified | Shared public cast/result pipeline: damageHealing reviewed with the individual cantrip implementation and retained C01–C14a model, native permission and desktop/phone release evidence. |
| effects | verified | An executable save-damage result recipe is present in the shared public casting/result engine. A failed save uses a checked pull up to ten feet and deals damage only at the verified ending distance within five feet. An explicit saved one-creature contract now rejects excess targets before rolling, character/monster resource payment and result application. |
| resources | verified | Canonical cantrip selection costs no slot; source/class statistics and ordinary action payment are preserved. Optional materials/equipment enforcement is deferred. |
| actionEconomy | verified | Original casting time/action is paid through characterCombatCommands and conditionActionGuard. Long casting uses combat/longCasting.js. Follow-up DM decisions do not pay a second spell slot or cast action; manual ongoing actions use the ordinary action controls. |
| duration | verified | Original captured duration and concentration are retained. Timed effects use world time/physical-turn clocks; special duration or story completion is explicitly DM-tracked, never approximated as a numeric duration. |
| cleanup | verified | Saved effect end/expiry/cancellation or guided decision/end history remains readable. DM world-object edits are restored through normal map controls when the recorded effect ends. Physical-turn exceptions are explicitly recorded manual endings. |
| persistence | verified | Existing protected transaction/receipt handlers preserve native saved data, original cast identity and multiplayer authority. Replays cannot pay/apply the same command twice; permission and reconnect evidence is retained in prior batch history. |
| dmResolution | dm-guided | DM reviews unknown eligibility/geometry or story consequences before applying the result, records the actual resolution, and can end/cancel the effect. Manual map/HP adjustments use existing controls; no fabricated narrative outcome. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js), [spells/spellTargetLimits.js](../../spells/spellTargetLimits.js), [spells/spellOutcomeProtocol.js](../../spells/spellOutcomeProtocol.js), [combat/characterCombatCommands.js](../../combat/characterCombatCommands.js), [combat/monsterSpellcasting.js](../../combat/monsterSpellcasting.js). Catalog selector: `getDefaultSpellById("lightning-lure")`.

### Mind Sliver — Playable

- **Present:** An executable save-damage result recipe is present in the shared public casting/result engine. Psychic save damage and a next-saving-throw d4 penalty share saved, one-use consumption and duration rules. An explicit saved one-creature contract now rejects excess targets before rolling, character/monster resource payment and result application. New timed-rider casts capture verified physical monster turn history before payment, retain character-alias semantics, and pause uncertain legacy or missing histories for a recorded DM decision. Automatic cleanup rechecks the current effect and protected clock inside the removal transaction.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Typed verbal component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path. Durable turn/event/expiry processing after all DM clients disconnect is unfinished.
- **DM decisions and limits:** A failed Intelligence save applies psychic damage and a 1d4 penalty on the next saving throw together. The first actual save consumes the penalty; it ends after the caster’s next turn, or after six campaign seconds outside combat. Recorded saves, repeat and damage saves, and concentration saves share consumption rules. The DM confirms sight and unmodeled circumstances; private targets require DM resolution. Class/feat interactions, cancellation, reload and two-client outcomes still need the per-spell completion matrix, beyond a supported-result claim. Older saved recipes and already-paid legacy packets retain their declared targeting; they are not silently migrated to the new count contract. Shared model and database timing checks cover this rider. Complete the per-spell browser, unusual-turn, private-casting and release acceptance matrix before claiming a complete lifecycle.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Actual spell declaration/cast is persisted through canonical character or monster payment; reviewed path: spells/spellOutcomes.js. |
| targeting | dm-guided | Saved chosen targets or a named scene/object declaration. DM checks facts the map cannot establish; public token identity is retained. No hidden target data is copied into public records. |
| rolls | verified | Shared public cast/result pipeline: rolls reviewed with the individual cantrip implementation and retained C01–C14a model, native permission and desktop/phone release evidence. |
| damageHealing | verified | Shared public cast/result pipeline: damageHealing reviewed with the individual cantrip implementation and retained C01–C14a model, native permission and desktop/phone release evidence. |
| effects | verified | An executable save-damage result recipe is present in the shared public casting/result engine. Psychic save damage and a next-saving-throw d4 penalty share saved, one-use consumption and duration rules. An explicit saved one-creature contract now rejects excess targets before rolling, character/monster resource payment and result application. New timed-rider casts capture verified physical monster turn history before payment, retain character-alias semantics, and pause uncertain legacy or missing histories for a recorded DM decision. Automatic cleanup rechecks the current effect and protected clock inside the removal transaction. |
| resources | verified | Canonical cantrip selection costs no slot; source/class statistics and ordinary action payment are preserved. Optional materials/equipment enforcement is deferred. |
| actionEconomy | verified | Original casting time/action is paid through characterCombatCommands and conditionActionGuard. Long casting uses combat/longCasting.js. Follow-up DM decisions do not pay a second spell slot or cast action; manual ongoing actions use the ordinary action controls. |
| duration | verified | Original captured duration and concentration are retained. Timed effects use world time/physical-turn clocks; special duration or story completion is explicitly DM-tracked, never approximated as a numeric duration. |
| cleanup | verified | Saved effect end/expiry/cancellation or guided decision/end history remains readable. DM world-object edits are restored through normal map controls when the recorded effect ends. Physical-turn exceptions are explicitly recorded manual endings. |
| persistence | verified | Existing protected transaction/receipt handlers preserve native saved data, original cast identity and multiplayer authority. Replays cannot pay/apply the same command twice; permission and reconnect evidence is retained in prior batch history. |
| dmResolution | dm-guided | DM reviews unknown eligibility/geometry or story consequences before applying the result, records the actual resolution, and can end/cancel the effect. Manual map/HP adjustments use existing controls; no fabricated narrative outcome. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js), [combat/attackRolls.js](../../combat/attackRolls.js), [combat/savingThrowConsumption.js](../../combat/savingThrowConsumption.js), [spells/spellTargetLimits.js](../../spells/spellTargetLimits.js), [spells/spellOutcomeProtocol.js](../../spells/spellOutcomeProtocol.js), [combat/characterCombatCommands.js](../../combat/characterCombatCommands.js), [combat/monsterSpellcasting.js](../../combat/monsterSpellcasting.js), [combat/spellTurnClock.js](../../combat/spellTurnClock.js), [effects/effectDuration.js](../../effects/effectDuration.js), [combat/physicalTurnExpiry.js](../../combat/physicalTurnExpiry.js), [combat/spellRiderTurnCasting.js](../../combat/spellRiderTurnCasting.js), [spells/spellRiderTurnCapture.js](../../spells/spellRiderTurnCapture.js), [effects/spellTurnReviewPersistence.js](../../effects/spellTurnReviewPersistence.js), [effects/conditionPersistence.js](../../effects/conditionPersistence.js), [effects/effectRuntime.js](../../effects/effectRuntime.js). Catalog selector: `getDefaultSpellById("mind-sliver")`.

### Poison Spray — Playable

- **Present:** An executable save-damage result recipe is present in the shared public casting/result engine. Constitution-save poison damage and character-level scaling are configured in the existing defense-aware result pipeline. An explicit saved one-creature contract now rejects excess targets before rolling, character/monster resource payment and result application.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **DM decisions and limits:** Class/feat interactions, cancellation, reload and two-client outcomes still need the per-spell completion matrix, beyond a supported-result claim. Older saved recipes and already-paid legacy packets retain their declared targeting; they are not silently migrated to the new count contract.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Actual spell declaration/cast is persisted through canonical character or monster payment; reviewed path: spells/spellOutcomes.js. |
| targeting | dm-guided | Saved chosen targets or a named scene/object declaration. DM checks facts the map cannot establish; public token identity is retained. No hidden target data is copied into public records. |
| rolls | verified | Shared public cast/result pipeline: rolls reviewed with the individual cantrip implementation and retained C01–C14a model, native permission and desktop/phone release evidence. |
| damageHealing | verified | Shared public cast/result pipeline: damageHealing reviewed with the individual cantrip implementation and retained C01–C14a model, native permission and desktop/phone release evidence. |
| effects | verified | An executable save-damage result recipe is present in the shared public casting/result engine. Constitution-save poison damage and character-level scaling are configured in the existing defense-aware result pipeline. An explicit saved one-creature contract now rejects excess targets before rolling, character/monster resource payment and result application. |
| resources | verified | Canonical cantrip selection costs no slot; source/class statistics and ordinary action payment are preserved. Optional materials/equipment enforcement is deferred. |
| actionEconomy | verified | Original casting time/action is paid through characterCombatCommands and conditionActionGuard. Long casting uses combat/longCasting.js. Follow-up DM decisions do not pay a second spell slot or cast action; manual ongoing actions use the ordinary action controls. |
| duration | verified | Original captured duration and concentration are retained. Timed effects use world time/physical-turn clocks; special duration or story completion is explicitly DM-tracked, never approximated as a numeric duration. |
| cleanup | verified | Saved effect end/expiry/cancellation or guided decision/end history remains readable. DM world-object edits are restored through normal map controls when the recorded effect ends. Physical-turn exceptions are explicitly recorded manual endings. |
| persistence | verified | Existing protected transaction/receipt handlers preserve native saved data, original cast identity and multiplayer authority. Replays cannot pay/apply the same command twice; permission and reconnect evidence is retained in prior batch history. |
| dmResolution | dm-guided | DM reviews unknown eligibility/geometry or story consequences before applying the result, records the actual resolution, and can end/cancel the effect. Manual map/HP adjustments use existing controls; no fabricated narrative outcome. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js), [spells/spellTargetLimits.js](../../spells/spellTargetLimits.js), [spells/spellOutcomeProtocol.js](../../spells/spellOutcomeProtocol.js), [combat/characterCombatCommands.js](../../combat/characterCombatCommands.js), [combat/monsterSpellcasting.js](../../combat/monsterSpellcasting.js). Catalog selector: `getDefaultSpellById("poison-spray")`.

### Primal Savagery — Playable

- **Present:** An executable attack-damage result recipe is present in the shared public casting/result engine. The melee spell attack uses acid damage with character-level scaling. An explicit saved one-creature contract now rejects excess targets before rolling, character/monster resource payment and result application.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Typed somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **DM decisions and limits:** Class/feat interactions, cancellation, reload and two-client outcomes still need the per-spell completion matrix, beyond a supported-result claim. Older saved recipes and already-paid legacy packets retain their declared targeting; they are not silently migrated to the new count contract.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Actual spell declaration/cast is persisted through canonical character or monster payment; reviewed path: spells/spellOutcomes.js. |
| targeting | dm-guided | Saved chosen targets or a named scene/object declaration. DM checks facts the map cannot establish; public token identity is retained. No hidden target data is copied into public records. |
| rolls | verified | Shared public cast/result pipeline: rolls reviewed with the individual cantrip implementation and retained C01–C14a model, native permission and desktop/phone release evidence. |
| damageHealing | verified | Shared public cast/result pipeline: damageHealing reviewed with the individual cantrip implementation and retained C01–C14a model, native permission and desktop/phone release evidence. |
| effects | verified | An executable attack-damage result recipe is present in the shared public casting/result engine. The melee spell attack uses acid damage with character-level scaling. An explicit saved one-creature contract now rejects excess targets before rolling, character/monster resource payment and result application. |
| resources | verified | Canonical cantrip selection costs no slot; source/class statistics and ordinary action payment are preserved. Optional materials/equipment enforcement is deferred. |
| actionEconomy | verified | Original casting time/action is paid through characterCombatCommands and conditionActionGuard. Long casting uses combat/longCasting.js. Follow-up DM decisions do not pay a second spell slot or cast action; manual ongoing actions use the ordinary action controls. |
| duration | verified | Original captured duration and concentration are retained. Timed effects use world time/physical-turn clocks; special duration or story completion is explicitly DM-tracked, never approximated as a numeric duration. |
| cleanup | verified | Saved effect end/expiry/cancellation or guided decision/end history remains readable. DM world-object edits are restored through normal map controls when the recorded effect ends. Physical-turn exceptions are explicitly recorded manual endings. |
| persistence | verified | Existing protected transaction/receipt handlers preserve native saved data, original cast identity and multiplayer authority. Replays cannot pay/apply the same command twice; permission and reconnect evidence is retained in prior batch history. |
| dmResolution | dm-guided | DM reviews unknown eligibility/geometry or story consequences before applying the result, records the actual resolution, and can end/cancel the effect. Manual map/HP adjustments use existing controls; no fabricated narrative outcome. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js), [spells/spellTargetLimits.js](../../spells/spellTargetLimits.js), [spells/spellOutcomeProtocol.js](../../spells/spellOutcomeProtocol.js), [combat/characterCombatCommands.js](../../combat/characterCombatCommands.js), [combat/monsterSpellcasting.js](../../combat/monsterSpellcasting.js). Catalog selector: `getDefaultSpellById("primal-savagery")`.

### Ray of Frost — Playable

- **Present:** An executable attack-damage result recipe is present in the shared public casting/result engine. Cold ranged-hit damage and the ten-foot speed penalty use a saved rider ending at the caster’s turn. An explicit saved one-creature contract now rejects excess targets before rolling, character/monster resource payment and result application. New timed-rider casts capture verified physical monster turn history before payment, retain character-alias semantics, and pause uncertain legacy or missing histories for a recorded DM decision. Automatic cleanup rechecks the current effect and protected clock inside the removal transaction.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path. Durable turn/event/expiry processing after all DM clients disconnect is unfinished.
- **DM decisions and limits:** Class/feat interactions, cancellation, reload and two-client outcomes still need the per-spell completion matrix, beyond a supported-result claim. Older saved recipes and already-paid legacy packets retain their declared targeting; they are not silently migrated to the new count contract. Shared model and database timing checks cover this rider. Complete the per-spell browser, unusual-turn, private-casting and release acceptance matrix before claiming a complete lifecycle.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Actual spell declaration/cast is persisted through canonical character or monster payment; reviewed path: spells/spellOutcomes.js. |
| targeting | dm-guided | Saved chosen targets or a named scene/object declaration. DM checks facts the map cannot establish; public token identity is retained. No hidden target data is copied into public records. |
| rolls | verified | Shared public cast/result pipeline: rolls reviewed with the individual cantrip implementation and retained C01–C14a model, native permission and desktop/phone release evidence. |
| damageHealing | verified | Shared public cast/result pipeline: damageHealing reviewed with the individual cantrip implementation and retained C01–C14a model, native permission and desktop/phone release evidence. |
| effects | verified | An executable attack-damage result recipe is present in the shared public casting/result engine. Cold ranged-hit damage and the ten-foot speed penalty use a saved rider ending at the caster’s turn. An explicit saved one-creature contract now rejects excess targets before rolling, character/monster resource payment and result application. New timed-rider casts capture verified physical monster turn history before payment, retain character-alias semantics, and pause uncertain legacy or missing histories for a recorded DM decision. Automatic cleanup rechecks the current effect and protected clock inside the removal transaction. |
| resources | verified | Canonical cantrip selection costs no slot; source/class statistics and ordinary action payment are preserved. Optional materials/equipment enforcement is deferred. |
| actionEconomy | verified | Original casting time/action is paid through characterCombatCommands and conditionActionGuard. Long casting uses combat/longCasting.js. Follow-up DM decisions do not pay a second spell slot or cast action; manual ongoing actions use the ordinary action controls. |
| duration | verified | Original captured duration and concentration are retained. Timed effects use world time/physical-turn clocks; special duration or story completion is explicitly DM-tracked, never approximated as a numeric duration. |
| cleanup | verified | Saved effect end/expiry/cancellation or guided decision/end history remains readable. DM world-object edits are restored through normal map controls when the recorded effect ends. Physical-turn exceptions are explicitly recorded manual endings. |
| persistence | verified | Existing protected transaction/receipt handlers preserve native saved data, original cast identity and multiplayer authority. Replays cannot pay/apply the same command twice; permission and reconnect evidence is retained in prior batch history. |
| dmResolution | dm-guided | DM reviews unknown eligibility/geometry or story consequences before applying the result, records the actual resolution, and can end/cancel the effect. Manual map/HP adjustments use existing controls; no fabricated narrative outcome. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js), [combat/attackRolls.js](../../combat/attackRolls.js), [combat/savingThrowConsumption.js](../../combat/savingThrowConsumption.js), [spells/spellTargetLimits.js](../../spells/spellTargetLimits.js), [spells/spellOutcomeProtocol.js](../../spells/spellOutcomeProtocol.js), [combat/characterCombatCommands.js](../../combat/characterCombatCommands.js), [combat/monsterSpellcasting.js](../../combat/monsterSpellcasting.js), [combat/spellTurnClock.js](../../combat/spellTurnClock.js), [effects/effectDuration.js](../../effects/effectDuration.js), [combat/physicalTurnExpiry.js](../../combat/physicalTurnExpiry.js), [combat/spellRiderTurnCasting.js](../../combat/spellRiderTurnCasting.js), [spells/spellRiderTurnCapture.js](../../spells/spellRiderTurnCapture.js), [effects/spellTurnReviewPersistence.js](../../effects/spellTurnReviewPersistence.js), [effects/conditionPersistence.js](../../effects/conditionPersistence.js), [effects/effectRuntime.js](../../effects/effectRuntime.js). Catalog selector: `getDefaultSpellById("ray-of-frost")`.

### Sacred Flame — Playable

- **Present:** An executable save-damage result recipe is present in the shared public casting/result engine. Radiant Dexterity-save damage and character-level scaling are configured. An explicit saved one-creature contract now rejects excess targets before rolling, character/monster resource payment and result application. Local shared save rules distinguish declared Dexterity cover (+0/+2/+5) from base/effect bonuses. The Sacred Flame contract forces cover benefit to zero, retains other modifiers, requires acknowledgment for external saves, and binds payment and recorded receipts. Actual Cleric 1 / Bard 1 owner/DM desktop and phone journeys pass: cancellation, Wisdom-based DC, automatic and acknowledged external saves, reload after recording, one-time damage, unchanged slots and native browser SDK actor/token data.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Enforce the catalog’s seen-target requirement, including caster blindness and known visibility/senses, with a recorded DM decision when current sight is unknown. Finish the remaining class/feat and private-casting acceptance matrix. Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **DM decisions and limits:** Class/feat interactions, cancellation, reload and two-client outcomes still need the per-spell completion matrix, beyond a supported-result claim. Older saved recipes and already-paid legacy packets retain their declared targeting; they are not silently migrated to the new count contract. Cover geometry and visibility are not inferred from token centers. A general DM bonus must exclude cover; older untyped or independently saved spell profiles retain their original rules.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Actual spell declaration/cast is persisted through canonical character or monster payment; reviewed path: spells/spellOutcomes.js. |
| targeting | dm-guided | Saved chosen targets or a named scene/object declaration. DM checks facts the map cannot establish; public token identity is retained. No hidden target data is copied into public records. |
| rolls | verified | Shared public cast/result pipeline: rolls reviewed with the individual cantrip implementation and retained C01–C14a model, native permission and desktop/phone release evidence. |
| damageHealing | verified | Shared public cast/result pipeline: damageHealing reviewed with the individual cantrip implementation and retained C01–C14a model, native permission and desktop/phone release evidence. |
| effects | verified | An executable save-damage result recipe is present in the shared public casting/result engine. Radiant Dexterity-save damage and character-level scaling are configured. An explicit saved one-creature contract now rejects excess targets before rolling, character/monster resource payment and result application. Local shared save rules distinguish declared Dexterity cover (+0/+2/+5) from base/effect bonuses. The Sacred Flame contract forces cover benefit to zero, retains other modifiers, requires acknowledgment for external saves, and binds payment and recorded receipts. Actual Cleric 1 / Bard 1 owner/DM desktop and phone journeys pass: cancellation, Wisdom-based DC, automatic and acknowledged external saves, reload after recording, one-time damage, unchanged slots and native browser SDK actor/token data. |
| resources | verified | Canonical cantrip selection costs no slot; source/class statistics and ordinary action payment are preserved. Optional materials/equipment enforcement is deferred. |
| actionEconomy | verified | Original casting time/action is paid through characterCombatCommands and conditionActionGuard. Long casting uses combat/longCasting.js. Follow-up DM decisions do not pay a second spell slot or cast action; manual ongoing actions use the ordinary action controls. |
| duration | verified | Original captured duration and concentration are retained. Timed effects use world time/physical-turn clocks; special duration or story completion is explicitly DM-tracked, never approximated as a numeric duration. |
| cleanup | verified | Saved effect end/expiry/cancellation or guided decision/end history remains readable. DM world-object edits are restored through normal map controls when the recorded effect ends. Physical-turn exceptions are explicitly recorded manual endings. |
| persistence | verified | Existing protected transaction/receipt handlers preserve native saved data, original cast identity and multiplayer authority. Replays cannot pay/apply the same command twice; permission and reconnect evidence is retained in prior batch history. |
| dmResolution | dm-guided | DM reviews unknown eligibility/geometry or story consequences before applying the result, records the actual resolution, and can end/cancel the effect. Manual map/HP adjustments use existing controls; no fabricated narrative outcome. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js), [spells/spellTargetLimits.js](../../spells/spellTargetLimits.js), [spells/spellOutcomeProtocol.js](../../spells/spellOutcomeProtocol.js), [combat/characterCombatCommands.js](../../combat/characterCombatCommands.js), [combat/monsterSpellcasting.js](../../combat/monsterSpellcasting.js), [combat/savingThrowCover.js](../../combat/savingThrowCover.js), [spells/spellSaveRules.js](../../spells/spellSaveRules.js), [combat/savingThrowPersistence.js](../../combat/savingThrowPersistence.js), [combat/manualSavingThrowEvents.js](../../combat/manualSavingThrowEvents.js). Catalog selector: `getDefaultSpellById("sacred-flame")`.

### Sapping Sting — Playable

- **Present:** An executable save-damage + condition-on-save result recipe is present in the shared public casting/result engine. Necrotic save damage and prone on a failed save use the shared condition system. An explicit saved one-creature contract now rejects excess targets before rolling, character/monster resource payment and result application.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path. Durable turn/event/expiry processing after all DM clients disconnect is unfinished.
- **DM decisions and limits:** Class/feat interactions, cancellation, reload and two-client outcomes still need the per-spell completion matrix, beyond a supported-result claim. Older saved recipes and already-paid legacy packets retain their declared targeting; they are not silently migrated to the new count contract.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Actual spell declaration/cast is persisted through canonical character or monster payment; reviewed path: spells/spellOutcomes.js. |
| targeting | dm-guided | Saved chosen targets or a named scene/object declaration. DM checks facts the map cannot establish; public token identity is retained. No hidden target data is copied into public records. |
| rolls | verified | Shared public cast/result pipeline: rolls reviewed with the individual cantrip implementation and retained C01–C14a model, native permission and desktop/phone release evidence. |
| damageHealing | verified | Shared public cast/result pipeline: damageHealing reviewed with the individual cantrip implementation and retained C01–C14a model, native permission and desktop/phone release evidence. |
| effects | verified | An executable save-damage + condition-on-save result recipe is present in the shared public casting/result engine. Necrotic save damage and prone on a failed save use the shared condition system. An explicit saved one-creature contract now rejects excess targets before rolling, character/monster resource payment and result application. |
| resources | verified | Canonical cantrip selection costs no slot; source/class statistics and ordinary action payment are preserved. Optional materials/equipment enforcement is deferred. |
| actionEconomy | verified | Original casting time/action is paid through characterCombatCommands and conditionActionGuard. Long casting uses combat/longCasting.js. Follow-up DM decisions do not pay a second spell slot or cast action; manual ongoing actions use the ordinary action controls. |
| duration | verified | Original captured duration and concentration are retained. Timed effects use world time/physical-turn clocks; special duration or story completion is explicitly DM-tracked, never approximated as a numeric duration. |
| cleanup | verified | Saved effect end/expiry/cancellation or guided decision/end history remains readable. DM world-object edits are restored through normal map controls when the recorded effect ends. Physical-turn exceptions are explicitly recorded manual endings. |
| persistence | verified | Existing protected transaction/receipt handlers preserve native saved data, original cast identity and multiplayer authority. Replays cannot pay/apply the same command twice; permission and reconnect evidence is retained in prior batch history. |
| dmResolution | dm-guided | DM reviews unknown eligibility/geometry or story consequences before applying the result, records the actual resolution, and can end/cancel the effect. Manual map/HP adjustments use existing controls; no fabricated narrative outcome. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js), [spells/spellTargetLimits.js](../../spells/spellTargetLimits.js), [spells/spellOutcomeProtocol.js](../../spells/spellOutcomeProtocol.js), [combat/characterCombatCommands.js](../../combat/characterCombatCommands.js), [combat/monsterSpellcasting.js](../../combat/monsterSpellcasting.js). Catalog selector: `getDefaultSpellById("sapping-sting")`.

### Shocking Grasp — Playable

- **Present:** An executable attack-damage result recipe is present in the shared public casting/result engine. Lightning melee-hit damage and reaction denial until the start of the affected target’s next turn match the default catalog. Saved explicit older profiles keep their declared ending. An explicit saved one-creature contract now rejects excess targets before rolling, character/monster resource payment and result application. New timed-rider casts capture verified physical monster turn history before payment, retain character-alias semantics, and pause uncertain legacy or missing histories for a recorded DM decision. Automatic cleanup rechecks the current effect and protected clock inside the removal transaction. Local shared metal-armor eligibility reads explicitly equipped body armor, applies advantage through ordinary cancellation rules, and requires an explicit recorded DM choice for unknown material. External rolls require acknowledgment. Actual owner/DM desktop and phone journeys pass using Wizard 1 / Cleric 1 creation, cancellation, recorded fact decisions, target-only damage, native SDK caster/target data, unchanged slots, reload and physical rider cleanup. Shared actual-permission tests cover competing DMs and denied player decisions.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Finish live verification and the remaining class/feat, unusual-turn and private-casting acceptance matrix; the real reload journey now verifies target-turn cleanup and retained reaction denial on the caster’s return. Finish the remaining class/feat, unusual-turn, private-casting and full lifecycle acceptance matrix. Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path. Durable turn/event/expiry processing after all DM clients disconnect is unfinished.
- **DM decisions and limits:** Class/feat interactions, cancellation, reload and two-client outcomes still need the per-spell completion matrix, beyond a supported-result claim. Older saved recipes and already-paid legacy packets retain their declared targeting; they are not silently migrated to the new count contract. Older saved explicit profiles and already-paid packets retain their original semantics; unknown facts are never inferred from an item or creature name. A full reload retains recorded rolls and their reasons; unknown current hearing or armor facts still require a fresh DM confirmation before final result application.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Actual spell declaration/cast is persisted through canonical character or monster payment; reviewed path: spells/spellOutcomes.js. |
| targeting | dm-guided | Saved chosen targets or a named scene/object declaration. DM checks facts the map cannot establish; public token identity is retained. No hidden target data is copied into public records. |
| rolls | verified | Shared public cast/result pipeline: rolls reviewed with the individual cantrip implementation and retained C01–C14a model, native permission and desktop/phone release evidence. |
| damageHealing | verified | Shared public cast/result pipeline: damageHealing reviewed with the individual cantrip implementation and retained C01–C14a model, native permission and desktop/phone release evidence. |
| effects | verified | An executable attack-damage result recipe is present in the shared public casting/result engine. Lightning melee-hit damage and reaction denial until the start of the affected target’s next turn match the default catalog. Saved explicit older profiles keep their declared ending. An explicit saved one-creature contract now rejects excess targets before rolling, character/monster resource payment and result application. New timed-rider casts capture verified physical monster turn history before payment, retain character-alias semantics, and pause uncertain legacy or missing histories for a recorded DM decision. Automatic cleanup rechecks the current effect and protected clock inside the removal transaction. Local shared metal-armor eligibility reads explicitly equipped body armor, applies advantage through ordinary cancellation rules, and requires an explicit recorded DM choice for unknown material. External rolls require acknowledgment. Actual owner/DM desktop and phone journeys pass using Wizard 1 / Cleric 1 creation, cancellation, recorded fact decisions, target-only damage, native SDK caster/target data, unchanged slots, reload and physical rider cleanup. Shared actual-permission tests cover competing DMs and denied player decisions. |
| resources | verified | Canonical cantrip selection costs no slot; source/class statistics and ordinary action payment are preserved. Optional materials/equipment enforcement is deferred. |
| actionEconomy | verified | Original casting time/action is paid through characterCombatCommands and conditionActionGuard. Long casting uses combat/longCasting.js. Follow-up DM decisions do not pay a second spell slot or cast action; manual ongoing actions use the ordinary action controls. |
| duration | verified | Original captured duration and concentration are retained. Timed effects use world time/physical-turn clocks; special duration or story completion is explicitly DM-tracked, never approximated as a numeric duration. |
| cleanup | verified | Saved effect end/expiry/cancellation or guided decision/end history remains readable. DM world-object edits are restored through normal map controls when the recorded effect ends. Physical-turn exceptions are explicitly recorded manual endings. |
| persistence | verified | Existing protected transaction/receipt handlers preserve native saved data, original cast identity and multiplayer authority. Replays cannot pay/apply the same command twice; permission and reconnect evidence is retained in prior batch history. |
| dmResolution | dm-guided | DM reviews unknown eligibility/geometry or story consequences before applying the result, records the actual resolution, and can end/cancel the effect. Manual map/HP adjustments use existing controls; no fabricated narrative outcome. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js), [combat/attackRolls.js](../../combat/attackRolls.js), [combat/savingThrowConsumption.js](../../combat/savingThrowConsumption.js), [spells/spellTargetLimits.js](../../spells/spellTargetLimits.js), [spells/spellOutcomeProtocol.js](../../spells/spellOutcomeProtocol.js), [combat/characterCombatCommands.js](../../combat/characterCombatCommands.js), [combat/monsterSpellcasting.js](../../combat/monsterSpellcasting.js), [combat/spellTurnClock.js](../../combat/spellTurnClock.js), [effects/effectDuration.js](../../effects/effectDuration.js), [combat/physicalTurnExpiry.js](../../combat/physicalTurnExpiry.js), [combat/spellRiderTurnCasting.js](../../combat/spellRiderTurnCasting.js), [effects/spellTurnReviewPersistence.js](../../effects/spellTurnReviewPersistence.js), [spells/spellRiderTurnCapture.js](../../spells/spellRiderTurnCapture.js), [effects/conditionPersistence.js](../../effects/conditionPersistence.js), [effects/effectRuntime.js](../../effects/effectRuntime.js), [spells/spellTargetFacts.js](../../spells/spellTargetFacts.js), [combat/savingThrowPersistence.js](../../combat/savingThrowPersistence.js), [combat/attackRollPersistence.js](../../combat/attackRollPersistence.js), [characterCreator/steps/equipmentStep.js](../../characterCreator/steps/equipmentStep.js). Catalog selector: `getDefaultSpellById("shocking-grasp")`.

### Sword Burst — Playable

- **Present:** An executable save-damage result recipe is present in the shared public casting/result engine. The self-centered five-foot save area and character-level force damage are configured. Caster and character aliases excluded through preview, capture, payment and stored-result validation; distinct monster bodies remain eligible.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Typed verbal component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **DM decisions and limits:** Class/feat interactions, cancellation, reload and two-client outcomes still need the per-spell completion matrix, beyond a supported-result claim.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Actual spell declaration/cast is persisted through canonical character or monster payment; reviewed path: spells/spellOutcomes.js. |
| targeting | dm-guided | Saved chosen targets or a named scene/object declaration. DM checks facts the map cannot establish; public token identity is retained. No hidden target data is copied into public records. |
| rolls | verified | Shared public cast/result pipeline: rolls reviewed with the individual cantrip implementation and retained C01–C14a model, native permission and desktop/phone release evidence. |
| damageHealing | verified | Shared public cast/result pipeline: damageHealing reviewed with the individual cantrip implementation and retained C01–C14a model, native permission and desktop/phone release evidence. |
| effects | verified | An executable save-damage result recipe is present in the shared public casting/result engine. The self-centered five-foot save area and character-level force damage are configured. Caster and character aliases excluded through preview, capture, payment and stored-result validation; distinct monster bodies remain eligible. |
| resources | verified | Canonical cantrip selection costs no slot; source/class statistics and ordinary action payment are preserved. Optional materials/equipment enforcement is deferred. |
| actionEconomy | verified | Original casting time/action is paid through characterCombatCommands and conditionActionGuard. Long casting uses combat/longCasting.js. Follow-up DM decisions do not pay a second spell slot or cast action; manual ongoing actions use the ordinary action controls. |
| duration | verified | Original captured duration and concentration are retained. Timed effects use world time/physical-turn clocks; special duration or story completion is explicitly DM-tracked, never approximated as a numeric duration. |
| cleanup | verified | Saved effect end/expiry/cancellation or guided decision/end history remains readable. DM world-object edits are restored through normal map controls when the recorded effect ends. Physical-turn exceptions are explicitly recorded manual endings. |
| persistence | verified | Existing protected transaction/receipt handlers preserve native saved data, original cast identity and multiplayer authority. Replays cannot pay/apply the same command twice; permission and reconnect evidence is retained in prior batch history. |
| dmResolution | dm-guided | DM reviews unknown eligibility/geometry or story consequences before applying the result, records the actual resolution, and can end/cancel the effect. Manual map/HP adjustments use existing controls; no fabricated narrative outcome. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js), [spells/spellCasterExclusion.js](../../spells/spellCasterExclusion.js), [tests/spell-caster-exclusion.test.mjs](../../tests/spell-caster-exclusion.test.mjs). Catalog selector: `getDefaultSpellById("sword-burst")`.

### Thunderclap — Playable

- **Present:** An executable save-damage result recipe is present in the shared public casting/result engine. The self-centered five-foot save area and character-level thunder damage are configured. Caster and character aliases excluded through preview, capture, payment and stored-result validation; distinct monster bodies remain eligible.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Record the audible-100-foot event for hearing-dependent consequences when that scene information is available. Typed somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **DM decisions and limits:** Class/feat interactions, cancellation, reload and two-client outcomes still need the per-spell completion matrix, beyond a supported-result claim.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Actual spell declaration/cast is persisted through canonical character or monster payment; reviewed path: spells/spellOutcomes.js. |
| targeting | dm-guided | Saved chosen targets or a named scene/object declaration. DM checks facts the map cannot establish; public token identity is retained. No hidden target data is copied into public records. |
| rolls | verified | Shared public cast/result pipeline: rolls reviewed with the individual cantrip implementation and retained C01–C14a model, native permission and desktop/phone release evidence. |
| damageHealing | verified | Shared public cast/result pipeline: damageHealing reviewed with the individual cantrip implementation and retained C01–C14a model, native permission and desktop/phone release evidence. |
| effects | verified | An executable save-damage result recipe is present in the shared public casting/result engine. The self-centered five-foot save area and character-level thunder damage are configured. Caster and character aliases excluded through preview, capture, payment and stored-result validation; distinct monster bodies remain eligible. |
| resources | verified | Canonical cantrip selection costs no slot; source/class statistics and ordinary action payment are preserved. Optional materials/equipment enforcement is deferred. |
| actionEconomy | verified | Original casting time/action is paid through characterCombatCommands and conditionActionGuard. Long casting uses combat/longCasting.js. Follow-up DM decisions do not pay a second spell slot or cast action; manual ongoing actions use the ordinary action controls. |
| duration | verified | Original captured duration and concentration are retained. Timed effects use world time/physical-turn clocks; special duration or story completion is explicitly DM-tracked, never approximated as a numeric duration. |
| cleanup | verified | Saved effect end/expiry/cancellation or guided decision/end history remains readable. DM world-object edits are restored through normal map controls when the recorded effect ends. Physical-turn exceptions are explicitly recorded manual endings. |
| persistence | verified | Existing protected transaction/receipt handlers preserve native saved data, original cast identity and multiplayer authority. Replays cannot pay/apply the same command twice; permission and reconnect evidence is retained in prior batch history. |
| dmResolution | dm-guided | DM reviews unknown eligibility/geometry or story consequences before applying the result, records the actual resolution, and can end/cancel the effect. Manual map/HP adjustments use existing controls; no fabricated narrative outcome. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js), [spells/spellCasterExclusion.js](../../spells/spellCasterExclusion.js), [tests/spell-caster-exclusion.test.mjs](../../tests/spell-caster-exclusion.test.mjs). Catalog selector: `getDefaultSpellById("thunderclap")`.

### Toll the Dead — Playable

- **Present:** An executable save-damage result recipe is present in the shared public casting/result engine. Fresh target HP selects between separately saved d8/d12 damage components after the Wisdom save. An explicit saved one-creature contract now rejects excess targets before rolling, character/monster resource payment and result application.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **DM decisions and limits:** Class/feat interactions, cancellation, reload and two-client outcomes still need the per-spell completion matrix, beyond a supported-result claim. Older saved recipes and already-paid legacy packets retain their declared targeting; they are not silently migrated to the new count contract.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Actual spell declaration/cast is persisted through canonical character or monster payment; reviewed path: spells/spellOutcomes.js. |
| targeting | dm-guided | Saved chosen targets or a named scene/object declaration. DM checks facts the map cannot establish; public token identity is retained. No hidden target data is copied into public records. |
| rolls | verified | Shared public cast/result pipeline: rolls reviewed with the individual cantrip implementation and retained C01–C14a model, native permission and desktop/phone release evidence. |
| damageHealing | verified | Shared public cast/result pipeline: damageHealing reviewed with the individual cantrip implementation and retained C01–C14a model, native permission and desktop/phone release evidence. |
| effects | verified | An executable save-damage result recipe is present in the shared public casting/result engine. Fresh target HP selects between separately saved d8/d12 damage components after the Wisdom save. An explicit saved one-creature contract now rejects excess targets before rolling, character/monster resource payment and result application. |
| resources | verified | Canonical cantrip selection costs no slot; source/class statistics and ordinary action payment are preserved. Optional materials/equipment enforcement is deferred. |
| actionEconomy | verified | Original casting time/action is paid through characterCombatCommands and conditionActionGuard. Long casting uses combat/longCasting.js. Follow-up DM decisions do not pay a second spell slot or cast action; manual ongoing actions use the ordinary action controls. |
| duration | verified | Original captured duration and concentration are retained. Timed effects use world time/physical-turn clocks; special duration or story completion is explicitly DM-tracked, never approximated as a numeric duration. |
| cleanup | verified | Saved effect end/expiry/cancellation or guided decision/end history remains readable. DM world-object edits are restored through normal map controls when the recorded effect ends. Physical-turn exceptions are explicitly recorded manual endings. |
| persistence | verified | Existing protected transaction/receipt handlers preserve native saved data, original cast identity and multiplayer authority. Replays cannot pay/apply the same command twice; permission and reconnect evidence is retained in prior batch history. |
| dmResolution | dm-guided | DM reviews unknown eligibility/geometry or story consequences before applying the result, records the actual resolution, and can end/cancel the effect. Manual map/HP adjustments use existing controls; no fabricated narrative outcome. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js), [spells/spellTargetLimits.js](../../spells/spellTargetLimits.js), [spells/spellOutcomeProtocol.js](../../spells/spellOutcomeProtocol.js), [combat/characterCombatCommands.js](../../combat/characterCombatCommands.js), [combat/monsterSpellcasting.js](../../combat/monsterSpellcasting.js). Catalog selector: `getDefaultSpellById("toll-the-dead")`.

### Vicious Mockery — Playable

- **Present:** An executable save-damage result recipe is present in the shared public casting/result engine. Psychic save damage and a consumed next-attack disadvantage rider are present. An explicit saved one-creature contract now rejects excess targets before rolling, character/monster resource payment and result application. New timed-rider casts capture verified physical monster turn history before payment, retain character-alias semantics, and pause uncertain legacy or missing histories for a recorded DM decision. Automatic cleanup rechecks the current effect and protected clock inside the removal transaction. Local shared hearing eligibility rejects known deafened targets without rolling or consuming next-save benefits. Unknown sound barriers require an explicit recorded DM decision. Actual owner/DM desktop and phone journeys pass using Bard 1 / Cleric 1 creation, cancellation, recorded fact decisions, target-only damage, native SDK caster/target data, unchanged slots, reload and physical rider cleanup. Shared actual-permission tests cover competing DMs and denied player decisions.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Finish the remaining class/feat, unusual-turn, private-casting and full lifecycle acceptance matrix. Typed verbal component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path. Durable turn/event/expiry processing after all DM clients disconnect is unfinished.
- **DM decisions and limits:** Class/feat interactions, cancellation, reload and two-client outcomes still need the per-spell completion matrix, beyond a supported-result claim. Older saved recipes and already-paid legacy packets retain their declared targeting; they are not silently migrated to the new count contract. Shared model and database timing checks cover this rider. Complete the per-spell browser, unusual-turn, private-casting and release acceptance matrix before claiming a complete lifecycle. Older saved explicit profiles and already-paid packets retain their original semantics; unknown facts are never inferred from an item or creature name. A full reload retains recorded rolls and their reasons; unknown current hearing or armor facts still require a fresh DM confirmation before final result application.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Actual spell declaration/cast is persisted through canonical character or monster payment; reviewed path: spells/spellOutcomes.js. |
| targeting | dm-guided | Saved chosen targets or a named scene/object declaration. DM checks facts the map cannot establish; public token identity is retained. No hidden target data is copied into public records. |
| rolls | verified | Shared public cast/result pipeline: rolls reviewed with the individual cantrip implementation and retained C01–C14a model, native permission and desktop/phone release evidence. |
| damageHealing | verified | Shared public cast/result pipeline: damageHealing reviewed with the individual cantrip implementation and retained C01–C14a model, native permission and desktop/phone release evidence. |
| effects | verified | An executable save-damage result recipe is present in the shared public casting/result engine. Psychic save damage and a consumed next-attack disadvantage rider are present. An explicit saved one-creature contract now rejects excess targets before rolling, character/monster resource payment and result application. New timed-rider casts capture verified physical monster turn history before payment, retain character-alias semantics, and pause uncertain legacy or missing histories for a recorded DM decision. Automatic cleanup rechecks the current effect and protected clock inside the removal transaction. Local shared hearing eligibility rejects known deafened targets without rolling or consuming next-save benefits. Unknown sound barriers require an explicit recorded DM decision. Actual owner/DM desktop and phone journeys pass using Bard 1 / Cleric 1 creation, cancellation, recorded fact decisions, target-only damage, native SDK caster/target data, unchanged slots, reload and physical rider cleanup. Shared actual-permission tests cover competing DMs and denied player decisions. |
| resources | verified | Canonical cantrip selection costs no slot; source/class statistics and ordinary action payment are preserved. Optional materials/equipment enforcement is deferred. |
| actionEconomy | verified | Original casting time/action is paid through characterCombatCommands and conditionActionGuard. Long casting uses combat/longCasting.js. Follow-up DM decisions do not pay a second spell slot or cast action; manual ongoing actions use the ordinary action controls. |
| duration | verified | Original captured duration and concentration are retained. Timed effects use world time/physical-turn clocks; special duration or story completion is explicitly DM-tracked, never approximated as a numeric duration. |
| cleanup | verified | Saved effect end/expiry/cancellation or guided decision/end history remains readable. DM world-object edits are restored through normal map controls when the recorded effect ends. Physical-turn exceptions are explicitly recorded manual endings. |
| persistence | verified | Existing protected transaction/receipt handlers preserve native saved data, original cast identity and multiplayer authority. Replays cannot pay/apply the same command twice; permission and reconnect evidence is retained in prior batch history. |
| dmResolution | dm-guided | DM reviews unknown eligibility/geometry or story consequences before applying the result, records the actual resolution, and can end/cancel the effect. Manual map/HP adjustments use existing controls; no fabricated narrative outcome. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js), [combat/attackRolls.js](../../combat/attackRolls.js), [combat/savingThrowConsumption.js](../../combat/savingThrowConsumption.js), [spells/spellTargetLimits.js](../../spells/spellTargetLimits.js), [spells/spellOutcomeProtocol.js](../../spells/spellOutcomeProtocol.js), [combat/characterCombatCommands.js](../../combat/characterCombatCommands.js), [combat/monsterSpellcasting.js](../../combat/monsterSpellcasting.js), [combat/spellTurnClock.js](../../combat/spellTurnClock.js), [effects/effectDuration.js](../../effects/effectDuration.js), [combat/physicalTurnExpiry.js](../../combat/physicalTurnExpiry.js), [combat/spellRiderTurnCasting.js](../../combat/spellRiderTurnCasting.js), [spells/spellRiderTurnCapture.js](../../spells/spellRiderTurnCapture.js), [effects/spellTurnReviewPersistence.js](../../effects/spellTurnReviewPersistence.js), [effects/conditionPersistence.js](../../effects/conditionPersistence.js), [effects/effectRuntime.js](../../effects/effectRuntime.js), [spells/spellTargetFacts.js](../../spells/spellTargetFacts.js), [combat/savingThrowPersistence.js](../../combat/savingThrowPersistence.js), [combat/attackRollPersistence.js](../../combat/attackRollPersistence.js), [characterCreator/steps/equipmentStep.js](../../characterCreator/steps/equipmentStep.js). Catalog selector: `getDefaultSpellById("vicious-mockery")`.

### Word of Radiance — Playable

- **Present:** An executable save-damage result recipe is present in the shared public casting/result engine. The five-foot area and character-level Constitution-save radiant damage are configured. Explicit empty initial selection and saved chosen creature subset using the shared creature selector.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Enforce and test fresh five-foot geometry and required sight for every chosen creature; the subset selector alone is insufficient. Typed verbal/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **DM decisions and limits:** Class/feat interactions, cancellation, reload and two-client outcomes still need the per-spell completion matrix, beyond a supported-result claim.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Actual spell declaration/cast is persisted through canonical character or monster payment; reviewed path: spells/spellOutcomes.js. |
| targeting | dm-guided | Saved chosen targets or a named scene/object declaration. DM checks facts the map cannot establish; public token identity is retained. No hidden target data is copied into public records. |
| rolls | verified | Shared public cast/result pipeline: rolls reviewed with the individual cantrip implementation and retained C01–C14a model, native permission and desktop/phone release evidence. |
| damageHealing | verified | Shared public cast/result pipeline: damageHealing reviewed with the individual cantrip implementation and retained C01–C14a model, native permission and desktop/phone release evidence. |
| effects | verified | An executable save-damage result recipe is present in the shared public casting/result engine. The five-foot area and character-level Constitution-save radiant damage are configured. Explicit empty initial selection and saved chosen creature subset using the shared creature selector. |
| resources | verified | Canonical cantrip selection costs no slot; source/class statistics and ordinary action payment are preserved. Optional materials/equipment enforcement is deferred. |
| actionEconomy | verified | Original casting time/action is paid through characterCombatCommands and conditionActionGuard. Long casting uses combat/longCasting.js. Follow-up DM decisions do not pay a second spell slot or cast action; manual ongoing actions use the ordinary action controls. |
| duration | verified | Original captured duration and concentration are retained. Timed effects use world time/physical-turn clocks; special duration or story completion is explicitly DM-tracked, never approximated as a numeric duration. |
| cleanup | verified | Saved effect end/expiry/cancellation or guided decision/end history remains readable. DM world-object edits are restored through normal map controls when the recorded effect ends. Physical-turn exceptions are explicitly recorded manual endings. |
| persistence | verified | Existing protected transaction/receipt handlers preserve native saved data, original cast identity and multiplayer authority. Replays cannot pay/apply the same command twice; permission and reconnect evidence is retained in prior batch history. |
| dmResolution | dm-guided | DM reviews unknown eligibility/geometry or story consequences before applying the result, records the actual resolution, and can end/cancel the effect. Manual map/HP adjustments use existing controls; no fabricated narrative outcome. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js), [tests/cantrip-guided-modes.test.mjs](../../tests/cantrip-guided-modes.test.mjs). Catalog selector: `getDefaultSpellById("word-of-radiance")`.

## Weapon and hit riders

### Booming Blade — Playable

- **Present:** Dedicated casting selects the actual equipped held melee weapon, explicit weapon-value/grip/range review and class source before payment. Canonical payment verifies current source, weapon and enchanted statistics; fresh transaction reads bind the caster and one public creature to the reviewed map positions. Casting spends one spell action without creating an Extra Attack sequence. Initial weapon and character-level on-hit thunder/fire damage reuse the shared weapon calculator, signed-modifier critical arithmetic, defenses and ordinary HP/temporary-HP/concentration handling. Weapon and spell packets use independent conditional-defense categories and DM adjustments. Protected DM receipts bind the recorded initial hit; the new cast remains interruptible before the attack. Both initial paths have passing model and actual database permission/concurrency/native-value tests. Interface and saved notes identify handled mechanics and remaining manual facts. Cancellation/manual fallback preserves the existing guided declaration route. New version-three casts retain 1/2/3/4d8 movement thunder at total character levels 1/5/11/17 before payment. Initial hits atomically create a durable protected follow-up. A DM records at least five feet of willing travel before expiry and the current original public body, queues one automatic thunder result, confirms expiry without an earlier trigger, or records manual resolution. Forced travel, teleportation and movement costs are explicitly excluded from the willing-distance review. Source-next-start counters determine combat expiry, including character aliases. Outside combat the original six-second duration applies. Missing or rewound combat clocks require review; already-earned pre-expiry damage can be recorded after reconnect. Queued thunder survives later expiry, spends no new action/slot/attack and gains no critical dice. Saved results reuse ordinary defenses, HP, temporary HP and concentration. Resolution/dismissal/expiry/manual notes retain history; old version-one paid hits remain manual. The protected follow-up survives owner pruning of recent primary results. Stale token/map/body reviews and unauthorized decisions fail without consuming it. Duplicate commands/applications cannot repeat damage. Overlapping pending copies cannot independently queue thunder without a recorded non-stacking decision. Green-Flame Blade and Booming Blade reuse one strict secondary-damage request builder/validator/signature rather than separate damage arithmetic. Version-four casts opt into automatic normal-turn movement. Committed owner/DM moves atomically save actor-scoped, ordered physical-distance observations with original turn/world-time context and movement stamps. Two short segments and out-and-back travel accumulate; crawling/terrain costs do not become physical distance. Known ordinary spell pushes use excluded forced-movement observations in the real result handler. The connected DM replays receipts and checkpoints acknowledged segments, then queues one saved thunder result or expires a verified quiet effect. Earlier pre-expiry triggers survive later caster turns/reconnects. Changed frames/stamps, free moves, missing/rewound/overflowed receipts, unknown clocks, aliases and overlap remain visible recorded review cases. Bounded journals retain unprocessed history and record overflow instead of silently trimming it. Separate monster bodies sharing a template do not borrow each other’s travel. Older paid version-three casts keep their manual semantics. A genuine owner-movement/DM-HP revision race was reproduced in the real database emulator and fixed using opt-in ownership-verified revision recovery. Fresh revision/ownership/scope checks preserve the DM update; unchanged revisions, other owners, monster authority and ordinary permission failures do not gain player retries. The shared observer coalesces snapshots, retries failed synchronization explicitly and catches changes that arrived during in-flight processing.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Ordinary tracked turn movement now has automatic cumulative five-foot triggers and verified quiet expiry. Complete other movement paths and recovery: free/exploration movement needs explicit intent, teleport/map/floor/elevation edits and random/other movement handlers need consistent excluded or reviewed observations, character aliases need a canonical physical path, and overlapping copies need non-stacking trigger ordering. Existing gaps produce recorded DM review; magical compulsion/willingness remains a DM judgment where the action does not establish it. Automate weapon price, grip/hands, range/geometry and environmental facts where mapped data is sufficient; the current bound review checks these explicitly. Private, monster, transformed and unlinked creature cases need equivalent handling. Additional class/feat hit riders, consumed/ammunition resources and special materials remain manual. Finish desktop/phone full-app acceptance, reload/two-client cancellation/cleanup, animations and live release verification. The new browser test has not run because automatic approval review reported an account usage limit. The protected movement-thunder history stops safely at 64 events / 250 KB. Actor journals retain at most 96 unprocessed observations / 180 KB and flag overflow for DM review. Complete retained session archival, recorded corrections, broader missed-event recovery and production browser/lifecycle verification. Typed somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **DM decisions and limits:** Partial lifecycle coverage: initial hit and ordinary tracked willing-movement thunder now have automatic saved results and verified expiry. Other movement paths, overlapping/alias decisions and remaining shared/private/equipment/browser/live gates prevent Complete classification. Rules checked against the official Sword Coast Adventurer’s Guide errata: https://media.wizards.com/2020/dnd/downloads/SCAG-Errata.pdf . The catalog matches these corrected legacy weapon-cantrip rules. These dedicated manual-profile workflows do not increase the secondary generic-result-recipe count. Pending attack positions must still match their paid frame; changed positions require explicit DM resolution instead of inventing a replacement attack.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Actual spell declaration/cast is persisted through canonical character or monster payment; reviewed path: spells/weaponCantrips.js. |
| targeting | dm-guided | Saved chosen targets or a named scene/object declaration. DM checks facts the map cannot establish; public token identity is retained. No hidden target data is copied into public records. |
| rolls | verified | Shared public cast/result pipeline: rolls reviewed with the individual cantrip implementation and retained C01–C14a model, native permission and desktop/phone release evidence. |
| damageHealing | verified | Shared public cast/result pipeline: damageHealing reviewed with the individual cantrip implementation and retained C01–C14a model, native permission and desktop/phone release evidence. |
| effects | verified | Dedicated casting selects the actual equipped held melee weapon, explicit weapon-value/grip/range review and class source before payment. Canonical payment verifies current source, weapon and enchanted statistics; fresh transaction reads bind the caster and one public creature to the reviewed map positions. Casting spends one spell action without creating an Extra Attack sequence. Initial weapon and character-level on-hit thunder/fire damage reuse the shared weapon calculator, signed-modifier critical arithmetic, defenses and ordinary HP/temporary-HP/concentration handling. Weapon and spell packets use independent conditional-defense categories and DM adjustments. Protected DM receipts bind the recorded initial hit; the new cast remains interruptible before the attack. Both initial paths have passing model and actual database permission/concurrency/native-value tests. Interface and saved notes identify handled mechanics and remaining manual facts. Cancellation/manual fallback preserves the existing guided declaration route. New version-three casts retain 1/2/3/4d8 movement thunder at total character levels 1/5/11/17 before payment. Initial hits atomically create a durable protected follow-up. A DM records at least five feet of willing travel before expiry and the current original public body, queues one automatic thunder result, confirms expiry without an earlier trigger, or records manual resolution. Forced travel, teleportation and movement costs are explicitly excluded from the willing-distance review. Source-next-start counters determine combat expiry, including character aliases. Outside combat the original six-second duration applies. Missing or rewound combat clocks require review; already-earned pre-expiry damage can be recorded after reconnect. Queued thunder survives later expiry, spends no new action/slot/attack and gains no critical dice. Saved results reuse ordinary defenses, HP, temporary HP and concentration. Resolution/dismissal/expiry/manual notes retain history; old version-one paid hits remain manual. The protected follow-up survives owner pruning of recent primary results. Stale token/map/body reviews and unauthorized decisions fail without consuming it. Duplicate commands/applications cannot repeat damage. Overlapping pending copies cannot independently queue thunder without a recorded non-stacking decision. Green-Flame Blade and Booming Blade reuse one strict secondary-damage request builder/validator/signature rather than separate damage arithmetic. Version-four casts opt into automatic normal-turn movement. Committed owner/DM moves atomically save actor-scoped, ordered physical-distance observations with original turn/world-time context and movement stamps. Two short segments and out-and-back travel accumulate; crawling/terrain costs do not become physical distance. Known ordinary spell pushes use excluded forced-movement observations in the real result handler. The connected DM replays receipts and checkpoints acknowledged segments, then queues one saved thunder result or expires a verified quiet effect. Earlier pre-expiry triggers survive later caster turns/reconnects. Changed frames/stamps, free moves, missing/rewound/overflowed receipts, unknown clocks, aliases and overlap remain visible recorded review cases. Bounded journals retain unprocessed history and record overflow instead of silently trimming it. Separate monster bodies sharing a template do not borrow each other’s travel. Older paid version-three casts keep their manual semantics. A genuine owner-movement/DM-HP revision race was reproduced in the real database emulator and fixed using opt-in ownership-verified revision recovery. Fresh revision/ownership/scope checks preserve the DM update; unchanged revisions, other owners, monster authority and ordinary permission failures do not gain player retries. The shared observer coalesces snapshots, retries failed synchronization explicitly and catches changes that arrived during in-flight processing. |
| resources | verified | Canonical cantrip selection costs no slot; source/class statistics and ordinary action payment are preserved. Optional materials/equipment enforcement is deferred. |
| actionEconomy | verified | Original casting time/action is paid through characterCombatCommands and conditionActionGuard. Long casting uses combat/longCasting.js. Follow-up DM decisions do not pay a second spell slot or cast action; manual ongoing actions use the ordinary action controls. |
| duration | verified | Original captured duration and concentration are retained. Timed effects use world time/physical-turn clocks; special duration or story completion is explicitly DM-tracked, never approximated as a numeric duration. |
| cleanup | verified | Saved effect end/expiry/cancellation or guided decision/end history remains readable. DM world-object edits are restored through normal map controls when the recorded effect ends. Physical-turn exceptions are explicitly recorded manual endings. |
| persistence | verified | Existing protected transaction/receipt handlers preserve native saved data, original cast identity and multiplayer authority. Replays cannot pay/apply the same command twice; permission and reconnect evidence is retained in prior batch history. |
| dmResolution | dm-guided | DM reviews unknown eligibility/geometry or story consequences before applying the result, records the actual resolution, and can end/cancel the effect. Manual map/HP adjustments use existing controls; no fabricated narrative outcome. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [app.js](../../app.js), [spells/weaponCantrips.js](../../spells/weaponCantrips.js), [spells/weaponCantripDialog.js](../../spells/weaponCantripDialog.js), [combat/weaponDamageCapture.js](../../combat/weaponDamageCapture.js), [combat/weaponStatistics.js](../../combat/weaponStatistics.js), [combat/weaponHitDamage.js](../../combat/weaponHitDamage.js), [combat/characterCombatCommands.js](../../combat/characterCombatCommands.js), [combat/attackRollPersistence.js](../../combat/attackRollPersistence.js), [combat/castInterruptions.js](../../combat/castInterruptions.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePanel.js](../../spells/spellOutcomePanel.js), [tests/weapon-cantrips.test.mjs](../../tests/weapon-cantrips.test.mjs), [tests/weapon-cantrips-emulator.test.mjs](../../tests/weapon-cantrips-emulator.test.mjs), [tests/weapon-cantrips.spec.mjs](../../tests/weapon-cantrips.spec.mjs), [spells/weaponCantripBoom.js](../../spells/weaponCantripBoom.js), [spells/weaponCantripBoomPersistence.js](../../spells/weaponCantripBoomPersistence.js), [spells/weaponCantripBoomPanel.js](../../spells/weaponCantripBoomPanel.js), [spells/weaponCantripSecondaryDamage.js](../../spells/weaponCantripSecondaryDamage.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js), [combat/spellTurnClock.js](../../combat/spellTurnClock.js), [tests/weapon-cantrip-boom.test.mjs](../../tests/weapon-cantrip-boom.test.mjs), [tests/weapon-cantrip-boom-emulator.test.mjs](../../tests/weapon-cantrip-boom-emulator.test.mjs), [tests/weapon-cantrip-boom.spec.mjs](../../tests/weapon-cantrip-boom.spec.mjs), [combat/spellMovementJournal.js](../../combat/spellMovementJournal.js), [combat/movementSystem.js](../../combat/movementSystem.js), [combat/actorTransaction.js](../../combat/actorTransaction.js), [spells/weaponCantripBoomMovement.js](../../spells/weaponCantripBoomMovement.js), [spells/weaponCantripBoomMovementPersistence.js](../../spells/weaponCantripBoomMovementPersistence.js), [spells/weaponCantripBoomObserver.js](../../spells/weaponCantripBoomObserver.js), [tests/fixtures/booming-movement.mjs](../../tests/fixtures/booming-movement.mjs), [tests/booming-movement.test.mjs](../../tests/booming-movement.test.mjs). Catalog selector: `getDefaultSpellById("booming-blade")`.

### Green-Flame Blade — Playable

- **Present:** Dedicated casting selects the actual equipped held melee weapon, explicit weapon-value/grip/range review and class source before payment. Canonical payment verifies current source, weapon and enchanted statistics; fresh transaction reads bind the caster and one public creature to the reviewed map positions. Casting spends one spell action without creating an Extra Attack sequence. Initial weapon and character-level on-hit thunder/fire damage reuse the shared weapon calculator, signed-modifier critical arithmetic, defenses and ordinary HP/temporary-HP/concentration handling. Weapon and spell packets use independent conditional-defense categories and DM adjustments. Protected DM receipts bind the recorded initial hit; the new cast remains interruptible before the attack. Both initial paths have passing model and actual database permission/concurrency/native-value tests. The interface and saved result notes identify handled mechanics and remaining manual facts. Cancellation/manual fallback preserves the old guided declaration route. New version-two casts retain secondary fire dice and the original casting modifier before payment. A successful initial hit atomically creates one protected optional leap. The DM chooses a different visible public creature within five feet, declines, or records a manual resolution; review is bound to live original/secondary token positions. Approval queues one automatic fire result through the existing HP/temporary-HP/concentration flow without another attack/action/slot or critical dice. Duplicate commands cannot repeat the damage; resolution, dismissal and decline retain history. The original caster can be the different secondary creature. Character aliases cannot count as a second creature. Source-bound charm restrictions apply to the optional harmful choice. Native saved timestamps, references, bytes and geography remain intact across competing DM clients. Already-paid version-one casts retain their manual follow-up instead of silently gaining mechanics. The protected room event survives pruning of the caster’s short recent-result list, so a later owner save does not strand the pending leap. Weapon-cantrip profiles reject incompatible healing, conditions and damage types before payment, and protected initial-hit receipts reject a changed casting actor.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** The public secondary-target selection, original-modifier fire roll, optional decline and retained result cleanup now have implementations. Finish automatic sight, range/geometry and special footprint checks where map data supports them; current choices require an explicit bound DM review. Private/transformed/unlinked bodies use a recorded manual resolution without automatic HP changes. Automate weapon price, grip/hands, range/geometry and environmental facts where mapped data is sufficient; the current bound review checks these explicitly. Private, monster, transformed and unlinked creature cases need equivalent handling. Additional class/feat hit riders, consumed/ammunition resources and special materials remain manual. Finish desktop/phone full-app acceptance, real-app reload and broad lifecycle/animation/live release verification. Prepared browser tests have not run because automatic approval review reported an account usage limit. The protected leap history stops safely at 64 events / 250 KB; retained archival and recorded corrections remain unfinished. Typed somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **DM decisions and limits:** Partial lifecycle coverage. Initial hit and public optional secondary fire now work through separate saved results; remaining equipment, private/context and release gates prevent a Complete claim. Narrative outcomes are not invented. Rules checked against the official Sword Coast Adventurer’s Guide errata: https://media.wizards.com/2020/dnd/downloads/SCAG-Errata.pdf . The catalog matches these corrected legacy weapon-cantrip rules. These dedicated manual-profile workflows do not increase the secondary generic-result-recipe count. Pending attack positions must still match their paid frame; changed positions require explicit DM resolution instead of inventing a replacement attack.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Actual spell declaration/cast is persisted through canonical character or monster payment; reviewed path: spells/weaponCantrips.js. |
| targeting | dm-guided | Saved chosen targets or a named scene/object declaration. DM checks facts the map cannot establish; public token identity is retained. No hidden target data is copied into public records. |
| rolls | verified | Shared public cast/result pipeline: rolls reviewed with the individual cantrip implementation and retained C01–C14a model, native permission and desktop/phone release evidence. |
| damageHealing | verified | Shared public cast/result pipeline: damageHealing reviewed with the individual cantrip implementation and retained C01–C14a model, native permission and desktop/phone release evidence. |
| effects | verified | Dedicated casting selects the actual equipped held melee weapon, explicit weapon-value/grip/range review and class source before payment. Canonical payment verifies current source, weapon and enchanted statistics; fresh transaction reads bind the caster and one public creature to the reviewed map positions. Casting spends one spell action without creating an Extra Attack sequence. Initial weapon and character-level on-hit thunder/fire damage reuse the shared weapon calculator, signed-modifier critical arithmetic, defenses and ordinary HP/temporary-HP/concentration handling. Weapon and spell packets use independent conditional-defense categories and DM adjustments. Protected DM receipts bind the recorded initial hit; the new cast remains interruptible before the attack. Both initial paths have passing model and actual database permission/concurrency/native-value tests. The interface and saved result notes identify handled mechanics and remaining manual facts. Cancellation/manual fallback preserves the old guided declaration route. New version-two casts retain secondary fire dice and the original casting modifier before payment. A successful initial hit atomically creates one protected optional leap. The DM chooses a different visible public creature within five feet, declines, or records a manual resolution; review is bound to live original/secondary token positions. Approval queues one automatic fire result through the existing HP/temporary-HP/concentration flow without another attack/action/slot or critical dice. Duplicate commands cannot repeat the damage; resolution, dismissal and decline retain history. The original caster can be the different secondary creature. Character aliases cannot count as a second creature. Source-bound charm restrictions apply to the optional harmful choice. Native saved timestamps, references, bytes and geography remain intact across competing DM clients. Already-paid version-one casts retain their manual follow-up instead of silently gaining mechanics. The protected room event survives pruning of the caster’s short recent-result list, so a later owner save does not strand the pending leap. Weapon-cantrip profiles reject incompatible healing, conditions and damage types before payment, and protected initial-hit receipts reject a changed casting actor. |
| resources | verified | Canonical cantrip selection costs no slot; source/class statistics and ordinary action payment are preserved. Optional materials/equipment enforcement is deferred. |
| actionEconomy | verified | Original casting time/action is paid through characterCombatCommands and conditionActionGuard. Long casting uses combat/longCasting.js. Follow-up DM decisions do not pay a second spell slot or cast action; manual ongoing actions use the ordinary action controls. |
| duration | verified | Original captured duration and concentration are retained. Timed effects use world time/physical-turn clocks; special duration or story completion is explicitly DM-tracked, never approximated as a numeric duration. |
| cleanup | verified | Saved effect end/expiry/cancellation or guided decision/end history remains readable. DM world-object edits are restored through normal map controls when the recorded effect ends. Physical-turn exceptions are explicitly recorded manual endings. |
| persistence | verified | Existing protected transaction/receipt handlers preserve native saved data, original cast identity and multiplayer authority. Replays cannot pay/apply the same command twice; permission and reconnect evidence is retained in prior batch history. |
| dmResolution | dm-guided | DM reviews unknown eligibility/geometry or story consequences before applying the result, records the actual resolution, and can end/cancel the effect. Manual map/HP adjustments use existing controls; no fabricated narrative outcome. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [app.js](../../app.js), [spells/weaponCantrips.js](../../spells/weaponCantrips.js), [spells/weaponCantripDialog.js](../../spells/weaponCantripDialog.js), [combat/weaponDamageCapture.js](../../combat/weaponDamageCapture.js), [combat/weaponStatistics.js](../../combat/weaponStatistics.js), [combat/weaponHitDamage.js](../../combat/weaponHitDamage.js), [combat/characterCombatCommands.js](../../combat/characterCombatCommands.js), [combat/attackRollPersistence.js](../../combat/attackRollPersistence.js), [combat/castInterruptions.js](../../combat/castInterruptions.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePanel.js](../../spells/spellOutcomePanel.js), [tests/weapon-cantrips.test.mjs](../../tests/weapon-cantrips.test.mjs), [tests/weapon-cantrips-emulator.test.mjs](../../tests/weapon-cantrips-emulator.test.mjs), [tests/weapon-cantrips.spec.mjs](../../tests/weapon-cantrips.spec.mjs), [spells/weaponCantripLeap.js](../../spells/weaponCantripLeap.js), [spells/weaponCantripLeapPersistence.js](../../spells/weaponCantripLeapPersistence.js), [spells/weaponCantripLeapPanel.js](../../spells/weaponCantripLeapPanel.js), [tests/weapon-cantrip-leap.test.mjs](../../tests/weapon-cantrip-leap.test.mjs), [tests/weapon-cantrip-leap-emulator.test.mjs](../../tests/weapon-cantrip-leap-emulator.test.mjs), [tests/weapon-cantrip-leap.spec.mjs](../../tests/weapon-cantrip-leap.spec.mjs), [spells/weaponCantripSecondaryDamage.js](../../spells/weaponCantripSecondaryDamage.js). Catalog selector: `getDefaultSpellById("green-flame-blade")`.

### Magic Stone — Playable

- **Present:** Dedicated pre-payment casting names one to three actual touched pebbles and the actual class source. The canonical bonus-action cast records original character/source/ability, fixed d6/modifier and one-minute duration without attacking immediately, spending a slot, or replacing another concentration spell. DM-approved physical transfers and later throws/standard-sling launches use the actual holder, original caster modifier and thrower proficiency. Each launch atomically consumes one stone and the explicit action cost, records current position/range/path review and a protected replay-safe receipt, and queues the normal saved ranged spell attack/damage flow. Long sling range has disadvantage; existing attack effects, critical dice, defenses, temporary HP and damage processing are reused. Recasts end unused earlier stones while preserving launched attacks. Expiry cleanup retains history; spent stones cannot be restored through ordinary character saves. Production draft copying ends the copied enchantment without changing the source. Explicit guided/private manual casts remain usable without creating shared automatic pebbles. Native saved values survive. Known unlinked creature/object tokens with actual HP and AC use the existing authoritative token damage pool; linked public characters, monsters and transformed targets reuse their existing damage paths. The ordinary weapon queue also preserves native database references after removing an unsafe extra structured clone.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Player-owned launch/transfer request-and-approval controls are unfinished; the current working launch and handoff controls require the DM. Private/monster holders and transformed attackers require manual handling. Range, sight/cover/walls, unusual footprints/elevation and actual physical handoffs use an explicit bound DM review; finish automatic checks wherever sufficient map data exists. Linked map-object records and unlinked tokens without actual HP/AC still need manual handling. Physical pebble inventory/map movement, recovery after throwing and equipment interactions remain manual. Magical/custom sling ranges/bonuses and weapon-triggered class/feat riders beyond the shared attack-effect flow require manual resolution. The launch action interpretation is explicit per command; campaign-wide consistent settings remain unfinished. Finish cast/attack animation and class/free-use/current-body/reload/multiplayer acceptance across every entry point. The abbreviated generic catalog still describes a creature target/attack, while the dedicated profile correctly separates touched objects from later attacks; finish generic editor/preview metadata consistency. History is bounded at 32 casts per caster, 64 commands per cast and 128 room receipts / 250 KB. It stops rather than trimming; a retained archival/correction flow remains required before full lifecycle completion. Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **DM decisions and limits:** This is a dedicated charged-projectile workflow, separate from generic direct-cast result recipes. Secondary recipe support is unchanged. Deterministic remaining mechanics are kept Partial, rather than labeling the whole spell narrative DM-guided. Rules reference: https://www.dndbeyond.com/spells/2391-magic-stone . No cantrip-tier damage scaling is invented. The original class modifier is retained, while the actual thrower supplies proficiency. Launches spend a stone even when the later attack misses or the DM dismisses the result; retrying the identical committed command never spends it twice.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Actual spell declaration/cast is persisted through canonical character or monster payment; reviewed path: spells/chargedProjectiles.js. |
| targeting | dm-guided | Saved chosen targets or a named scene/object declaration. DM checks facts the map cannot establish; public token identity is retained. No hidden target data is copied into public records. |
| rolls | verified | Shared public cast/result pipeline: rolls reviewed with the individual cantrip implementation and retained C01–C14a model, native permission and desktop/phone release evidence. |
| damageHealing | verified | Shared public cast/result pipeline: damageHealing reviewed with the individual cantrip implementation and retained C01–C14a model, native permission and desktop/phone release evidence. |
| effects | verified | Dedicated pre-payment casting names one to three actual touched pebbles and the actual class source. The canonical bonus-action cast records original character/source/ability, fixed d6/modifier and one-minute duration without attacking immediately, spending a slot, or replacing another concentration spell. DM-approved physical transfers and later throws/standard-sling launches use the actual holder, original caster modifier and thrower proficiency. Each launch atomically consumes one stone and the explicit action cost, records current position/range/path review and a protected replay-safe receipt, and queues the normal saved ranged spell attack/damage flow. Long sling range has disadvantage; existing attack effects, critical dice, defenses, temporary HP and damage processing are reused. Recasts end unused earlier stones while preserving launched attacks. Expiry cleanup retains history; spent stones cannot be restored through ordinary character saves. Production draft copying ends the copied enchantment without changing the source. Explicit guided/private manual casts remain usable without creating shared automatic pebbles. Native saved values survive. Known unlinked creature/object tokens with actual HP and AC use the existing authoritative token damage pool; linked public characters, monsters and transformed targets reuse their existing damage paths. The ordinary weapon queue also preserves native database references after removing an unsafe extra structured clone. |
| resources | verified | Canonical cantrip selection costs no slot; source/class statistics and ordinary action payment are preserved. Optional materials/equipment enforcement is deferred. |
| actionEconomy | verified | Original casting time/action is paid through characterCombatCommands and conditionActionGuard. Long casting uses combat/longCasting.js. Follow-up DM decisions do not pay a second spell slot or cast action; manual ongoing actions use the ordinary action controls. |
| duration | verified | Original captured duration and concentration are retained. Timed effects use world time/physical-turn clocks; special duration or story completion is explicitly DM-tracked, never approximated as a numeric duration. |
| cleanup | verified | Saved effect end/expiry/cancellation or guided decision/end history remains readable. DM world-object edits are restored through normal map controls when the recorded effect ends. Physical-turn exceptions are explicitly recorded manual endings. |
| persistence | verified | Existing protected transaction/receipt handlers preserve native saved data, original cast identity and multiplayer authority. Replays cannot pay/apply the same command twice; permission and reconnect evidence is retained in prior batch history. |
| dmResolution | dm-guided | DM reviews unknown eligibility/geometry or story consequences before applying the result, records the actual resolution, and can end/cancel the effect. Manual map/HP adjustments use existing controls; no fabricated narrative outcome. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/chargedProjectiles.js](../../spells/chargedProjectiles.js), [spells/chargedProjectilePersistence.js](../../spells/chargedProjectilePersistence.js), [spells/chargedProjectileDialog.js](../../spells/chargedProjectileDialog.js), [spells/chargedProjectilePanel.js](../../spells/chargedProjectilePanel.js), [combat/characterCombatCommands.js](../../combat/characterCombatCommands.js), [combat/actorDocumentMutation.js](../../combat/actorDocumentMutation.js), [combat/attackRollPersistence.js](../../combat/attackRollPersistence.js), [combat/manualAttackEvents.js](../../combat/manualAttackEvents.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js), [spells/spellDice.js](../../spells/spellDice.js), [characterCreator/draftValues.js](../../characterCreator/draftValues.js), [tests/charged-projectiles.test.mjs](../../tests/charged-projectiles.test.mjs), [tests/charged-projectiles-emulator.test.mjs](../../tests/charged-projectiles-emulator.test.mjs), [tests/charged-projectiles.spec.mjs](../../tests/charged-projectiles.spec.mjs). Catalog selector: `getDefaultSpellById("magic-stone")`.

### Shillelagh — Playable

- **Present:** A dedicated held-weapon casting dialog binds one equipped wooden club/quarterstaff, confirms holding/material and chooses the actual class source before payment. Cancellation spends nothing; changed items or sources fail before writes. Canonical casting registers original source/ability, one-minute timing and character-scoped history without rewriting inventory or using a spell slot/concentration. Shared weapon statistics supply the permitted higher ability, d8 and magical flag while retaining existing proficiency/magic contributions; ordinary saved weapon attacks identify the actual item and use fresh enchanted attack statistics. Versioned captures are rejected by older readers. Recasts retain ended receipts, release/unequip/removal is irreversible, expiry stops mechanics, and copied characters cannot inherit the active enchantment. Native saved Firestore values are preserved. The production draft-copy path now ends copied held-weapon enchantments while retaining history and native saved content. Invalid declared enchantment profiles cannot silently downgrade to a successful ordinary cast; explicit validated guided/private manual casts are preserved. The ordinary weapon queue preserves native database references after removing an unsafe extra structured clone; a real-permission regression covers the owned-actor queue. The creator, sheet weapon list/actions and saved attacks now reuse one calculator for actual ability, proficiency, finesse, Monk dice, Rage and conditional class/feat bonuses. Explicit homebrew attack totals are retained. Opt-in base weapon damage is captured with the recorded hit, uses the actual enchanted die/modifier/magical flag, critical dice and weapon-category defenses, and applies through the ordinary HP/temporary-HP/concentration flow. Protected room receipts prevent changed targets, dice or rolls from borrowing the original hit; legitimate recorded DM reaction adjustments remain usable. The casting dialog and recipe inventory now describe the existing opt-in base weapon-damage flow instead of retaining an outdated all-manual damage label.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Base weapon damage now has an opt-in public-character path. Finish monster/private/current-form weapon damage, automatic ammunition/material and grip/hand checks, on-hit class/feat riders and reroll mechanics. Conditional or unparsed defenses require a fresh recorded DM adjustment; automatic magical/nonmagical/material distinctions remain unfinished. Expose choosing a lower permitted ability on an individual attack and finish acceptance for every class/feat and weapon feature. The shared calculator now removes the prior creator/sheet/saved-attack divergence for implemented proficiency, finesse, Monk, Rage and numeric weapon modifiers; extra-hit riders remain separate. Finish idle expiration cleanup/history archival and all inventory/release entry points. Mechanics stop at known expiry, and ordinary actor/inventory mutations persist endings; untracked hand changes still need an inventory update/DM resolution. Complete private/monster casting, component/campaign settings, casting animations and full real-app/reload/live acceptance before promotion to Complete. Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **DM decisions and limits:** This is a dedicated held-weapon workflow, not a generic automatic result recipe. Secondary result-recipe coverage is unchanged. Greatclubs, stacks, containers, known metal weapons and unheld items are rejected; split stacked weapons before selecting a physical item. The current automatic choice favors the higher available attack ability. Damage defaults to the existing manual flow unless the DM chooses a supported base-weapon mode before recording the attack. Older unbound weapon attacks still require a fresh attack or manual DM resolution while this enchantment is active. Room weapon-hit history stops safely at 128 receipts / 250 KB and needs retained archival/corrections.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Actual spell declaration/cast is persisted through canonical character or monster payment; reviewed path: spells/heldWeaponEnchantments.js. |
| targeting | dm-guided | Saved chosen targets or a named scene/object declaration. DM checks facts the map cannot establish; public token identity is retained. No hidden target data is copied into public records. |
| rolls | dm-guided | Applicable saves or later attacks use the shared recorded roll/effect path; the initial buff declaration does not invent a roll. |
| damageHealing | not-applicable | No direct damage/healing occurs when this spell is cast; later weapon attacks and damage defenses use their existing recorded paths. |
| effects | verified | A dedicated held-weapon casting dialog binds one equipped wooden club/quarterstaff, confirms holding/material and chooses the actual class source before payment. Cancellation spends nothing; changed items or sources fail before writes. Canonical casting registers original source/ability, one-minute timing and character-scoped history without rewriting inventory or using a spell slot/concentration. Shared weapon statistics supply the permitted higher ability, d8 and magical flag while retaining existing proficiency/magic contributions; ordinary saved weapon attacks identify the actual item and use fresh enchanted attack statistics. Versioned captures are rejected by older readers. Recasts retain ended receipts, release/unequip/removal is irreversible, expiry stops mechanics, and copied characters cannot inherit the active enchantment. Native saved Firestore values are preserved. The production draft-copy path now ends copied held-weapon enchantments while retaining history and native saved content. Invalid declared enchantment profiles cannot silently downgrade to a successful ordinary cast; explicit validated guided/private manual casts are preserved. The ordinary weapon queue preserves native database references after removing an unsafe extra structured clone; a real-permission regression covers the owned-actor queue. The creator, sheet weapon list/actions and saved attacks now reuse one calculator for actual ability, proficiency, finesse, Monk dice, Rage and conditional class/feat bonuses. Explicit homebrew attack totals are retained. Opt-in base weapon damage is captured with the recorded hit, uses the actual enchanted die/modifier/magical flag, critical dice and weapon-category defenses, and applies through the ordinary HP/temporary-HP/concentration flow. Protected room receipts prevent changed targets, dice or rolls from borrowing the original hit; legitimate recorded DM reaction adjustments remain usable. The casting dialog and recipe inventory now describe the existing opt-in base weapon-damage flow instead of retaining an outdated all-manual damage label. |
| resources | verified | Canonical cantrip selection costs no slot; source/class statistics and ordinary action payment are preserved. Optional materials/equipment enforcement is deferred. |
| actionEconomy | verified | Original casting time/action is paid through characterCombatCommands and conditionActionGuard. Long casting uses combat/longCasting.js. Follow-up DM decisions do not pay a second spell slot or cast action; manual ongoing actions use the ordinary action controls. |
| duration | verified | Original captured duration and concentration are retained. Timed effects use world time/physical-turn clocks; special duration or story completion is explicitly DM-tracked, never approximated as a numeric duration. |
| cleanup | verified | Saved effect end/expiry/cancellation or guided decision/end history remains readable. DM world-object edits are restored through normal map controls when the recorded effect ends. Physical-turn exceptions are explicitly recorded manual endings. |
| persistence | verified | Existing protected transaction/receipt handlers preserve native saved data, original cast identity and multiplayer authority. Replays cannot pay/apply the same command twice; permission and reconnect evidence is retained in prior batch history. |
| dmResolution | dm-guided | DM reviews unknown eligibility/geometry or story consequences before applying the result, records the actual resolution, and can end/cancel the effect. Manual map/HP adjustments use existing controls; no fabricated narrative outcome. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/heldWeaponEnchantments.js](../../spells/heldWeaponEnchantments.js), [spells/heldWeaponDialog.js](../../spells/heldWeaponDialog.js), [combat/characterCombatCommands.js](../../combat/characterCombatCommands.js), [combat/actorDocumentMutation.js](../../combat/actorDocumentMutation.js), [combat/weaponAttackRequests.js](../../combat/weaponAttackRequests.js), [combat/attackRollPersistence.js](../../combat/attackRollPersistence.js), [characterCreator/index.js](../../characterCreator/index.js), [characterCreator/persistence.base.js](../../characterCreator/persistence.base.js), [tests/held-weapon-enchantments.test.mjs](../../tests/held-weapon-enchantments.test.mjs), [tests/held-weapon-enchantments-emulator.test.mjs](../../tests/held-weapon-enchantments-emulator.test.mjs), [tests/held-weapon-casting.spec.mjs](../../tests/held-weapon-casting.spec.mjs), [characterCreator/draftValues.js](../../characterCreator/draftValues.js), [combat/weaponStatistics.js](../../combat/weaponStatistics.js), [combat/weaponHitDamage.js](../../combat/weaponHitDamage.js), [characterSheet/index.js](../../characterSheet/index.js), [combat/reactionWindowPersistence.js](../../combat/reactionWindowPersistence.js), [combat/reactionOpportunities.js](../../combat/reactionOpportunities.js), [tests/weapon-statistics.test.mjs](../../tests/weapon-statistics.test.mjs), [tests/weapon-hit-damage.test.mjs](../../tests/weapon-hit-damage.test.mjs), [tests/weapon-hit-damage-emulator.test.mjs](../../tests/weapon-hit-damage-emulator.test.mjs), [tests/weapon-hit-damage.spec.mjs](../../tests/weapon-hit-damage.spec.mjs). Catalog selector: `getDefaultSpellById("shillelagh")`.

## Persistent areas and turn triggers

### Create Bonfire — Playable

- **Present:** An executable recurring-area result recipe is present in the shared public casting/result engine. The saved cube, concentration lifetime and appearance/entry/end-turn damage triggers already use the recurring-area engine.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Verify ground-supported placement and the appearance/entry/end-turn event sequence after disconnects; autonomous recovery still depends on a connected DM. Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path. Durable turn/event/expiry processing after all DM clients disconnect is unfinished. Automatic whole-cast processing still needs grouped handling beyond 24 targets.
- **DM decisions and limits:** Class/feat interactions, cancellation, reload and two-client outcomes still need the per-spell completion matrix, beyond a supported-result claim.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Actual spell declaration/cast is persisted through canonical character or monster payment; reviewed path: spells/spellOutcomes.js. |
| targeting | dm-guided | Saved chosen targets or a named scene/object declaration. DM checks facts the map cannot establish; public token identity is retained. No hidden target data is copied into public records. |
| rolls | dm-guided | Applicable saves or later attacks use the shared recorded roll/effect path; the initial buff declaration does not invent a roll. |
| damageHealing | verified | Shared public cast/result pipeline: damageHealing reviewed with the individual cantrip implementation and retained C01–C14a model, native permission and desktop/phone release evidence. |
| effects | verified | An executable recurring-area result recipe is present in the shared public casting/result engine. The saved cube, concentration lifetime and appearance/entry/end-turn damage triggers already use the recurring-area engine. |
| resources | verified | Canonical cantrip selection costs no slot; source/class statistics and ordinary action payment are preserved. Optional materials/equipment enforcement is deferred. |
| actionEconomy | verified | Original casting time/action is paid through characterCombatCommands and conditionActionGuard. Long casting uses combat/longCasting.js. Follow-up DM decisions do not pay a second spell slot or cast action; manual ongoing actions use the ordinary action controls. |
| duration | verified | Original captured duration and concentration are retained. Timed effects use world time/physical-turn clocks; special duration or story completion is explicitly DM-tracked, never approximated as a numeric duration. |
| cleanup | verified | Saved effect end/expiry/cancellation or guided decision/end history remains readable. DM world-object edits are restored through normal map controls when the recorded effect ends. Physical-turn exceptions are explicitly recorded manual endings. |
| persistence | verified | Existing protected transaction/receipt handlers preserve native saved data, original cast identity and multiplayer authority. Replays cannot pay/apply the same command twice; permission and reconnect evidence is retained in prior batch history. |
| dmResolution | dm-guided | DM reviews unknown eligibility/geometry or story consequences before applying the result, records the actual resolution, and can end/cancel the effect. Manual map/HP adjustments use existing controls; no fabricated narrative outcome. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js). Catalog selector: `getDefaultSpellById("create-bonfire")`.

## Repeated actions and delayed damage

### Produce Flame — Not Started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Resolution:** none. Review: reviewed.
- **Essential blockers:** No spell-specific playable casting/control/cleanup workflow yet.
- **Deferred automation / optional features:** Track the held flame/light, optional initial or later ranged attack, 30-foot attack range and scaling; hurling, recasting, action dismissal or expiry must remove the flame. Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("produce-flame")`.

## Healing and restoration

### Spare the Dying — Playable

- **Present:** An executable stabilization result recipe is present in the shared public casting/result engine. Known eligible living zero-HP creatures stabilize without healing or removing unconsciousness; saved death-save counters reset and known exclusions are checked. An explicit saved one-creature contract now rejects excess targets before rolling, character/monster resource payment and result application.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Finish stable-state ordinary death-save/natural-recovery handling, including the recorded 1d4-hour recovery rule; current recipe guidance leaves those steps to the DM. Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **DM decisions and limits:** Stabilization does not restore HP or remove unconsciousness. The DM tracks ordinary death saves and the 1d4-hour natural recovery rule. Private/unlinked targets and active forms require DM review. Class/feat interactions, cancellation, reload and two-client outcomes still need the per-spell completion matrix, beyond a supported-result claim. Older saved recipes and already-paid legacy packets retain their declared targeting; they are not silently migrated to the new count contract.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Actual spell declaration/cast is persisted through canonical character or monster payment; reviewed path: spells/spellOutcomes.js. |
| targeting | dm-guided | Saved chosen targets or a named scene/object declaration. DM checks facts the map cannot establish; public token identity is retained. No hidden target data is copied into public records. |
| rolls | not-applicable | This spell has no intrinsic attack/save; any examination or narrative contest is a recorded DM decision. |
| damageHealing | not-applicable | Stabilizes a living zero-HP target without healing. Later damage/healing reconciles stability; ordinary natural recovery remains a DM roll. |
| effects | verified | An executable stabilization result recipe is present in the shared public casting/result engine. Known eligible living zero-HP creatures stabilize without healing or removing unconsciousness; saved death-save counters reset and known exclusions are checked. An explicit saved one-creature contract now rejects excess targets before rolling, character/monster resource payment and result application. |
| resources | verified | Canonical cantrip selection costs no slot; source/class statistics and ordinary action payment are preserved. Optional materials/equipment enforcement is deferred. |
| actionEconomy | verified | Original casting time/action is paid through characterCombatCommands and conditionActionGuard. Long casting uses combat/longCasting.js. Follow-up DM decisions do not pay a second spell slot or cast action; manual ongoing actions use the ordinary action controls. |
| duration | verified | Original captured duration and concentration are retained. Timed effects use world time/physical-turn clocks; special duration or story completion is explicitly DM-tracked, never approximated as a numeric duration. |
| cleanup | verified | Saved effect end/expiry/cancellation or guided decision/end history remains readable. DM world-object edits are restored through normal map controls when the recorded effect ends. Physical-turn exceptions are explicitly recorded manual endings. |
| persistence | verified | Existing protected transaction/receipt handlers preserve native saved data, original cast identity and multiplayer authority. Replays cannot pay/apply the same command twice; permission and reconnect evidence is retained in prior batch history. |
| dmResolution | dm-guided | DM reviews unknown eligibility/geometry or story consequences before applying the result, records the actual resolution, and can end/cancel the effect. Manual map/HP adjustments use existing controls; no fabricated narrative outcome. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js), [spells/spellTargetLimits.js](../../spells/spellTargetLimits.js), [spells/spellOutcomeProtocol.js](../../spells/spellOutcomeProtocol.js), [combat/characterCombatCommands.js](../../combat/characterCombatCommands.js), [combat/monsterSpellcasting.js](../../combat/monsterSpellcasting.js). Catalog selector: `getDefaultSpellById("spare-the-dying")`.

## Bonuses and defenses

### Blade Ward — Playable

- **Present:** Versioned self-only casting validates the actual character or physical monster caster through resource payment and interruption capture. No slot, concentration or damage is invented. Saved scoped B/P/S weapon resistance survives normalization/reload and has actor/physical-body end-of-next-caster-turn expiry with fresh transaction-guarded cleanup. Native saved content and explicit manual homebrew copies are retained. The saved-character sheet now exposes typed damage: choose amount/type/weapon-or-spell-or-other; a fresh transaction reads defenses before temporary HP, concentration and damage events. Owners and DM can record one bounded receipt; replay is idempotent. Recent results are readable and the panel remains open after saving.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Connect typed damage to physical monster/map damage workflows and automatic weapon-hit aftermath; ordinary damage/absolute HP controls remain explicitly manual adjustments. The new sheet control handles one known damage type/source at a time, not mixed damage or critical attack dice. Preserve bounded damage receipts and add archival/correction handling. Complete all applicable casting components/campaign settings, private paths, disconnected processing and full class/homebrew/browser/live lifecycle acceptance before promoting to Complete. Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **DM decisions and limits:** Existing HP edits do not infer damage type or weapon/spell source. The shared typed resolver rejects an unknown source rather than guessing whether this resistance applies. Older clients reject the new cast capability and ignore the unknown scoped modifier instead of granting blanket resistance.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Actual spell declaration/cast is persisted through canonical character or monster payment; reviewed path: spells/spellOutcomes.js. |
| targeting | dm-guided | Saved chosen targets or a named scene/object declaration. DM checks facts the map cannot establish; public token identity is retained. No hidden target data is copied into public records. |
| rolls | not-applicable | This spell has no intrinsic attack/save; any examination or narrative contest is a recorded DM decision. |
| damageHealing | not-applicable | No direct damage/healing occurs when this spell is cast; later weapon attacks and damage defenses use their existing recorded paths. |
| effects | verified | Versioned self-only casting validates the actual character or physical monster caster through resource payment and interruption capture. No slot, concentration or damage is invented. Saved scoped B/P/S weapon resistance survives normalization/reload and has actor/physical-body end-of-next-caster-turn expiry with fresh transaction-guarded cleanup. Native saved content and explicit manual homebrew copies are retained. The saved-character sheet now exposes typed damage: choose amount/type/weapon-or-spell-or-other; a fresh transaction reads defenses before temporary HP, concentration and damage events. Owners and DM can record one bounded receipt; replay is idempotent. Recent results are readable and the panel remains open after saving. |
| resources | verified | Canonical cantrip selection costs no slot; source/class statistics and ordinary action payment are preserved. Optional materials/equipment enforcement is deferred. |
| actionEconomy | verified | Original casting time/action is paid through characterCombatCommands and conditionActionGuard. Long casting uses combat/longCasting.js. Follow-up DM decisions do not pay a second spell slot or cast action; manual ongoing actions use the ordinary action controls. |
| duration | verified | Original captured duration and concentration are retained. Timed effects use world time/physical-turn clocks; special duration or story completion is explicitly DM-tracked, never approximated as a numeric duration. |
| cleanup | verified | Saved effect end/expiry/cancellation or guided decision/end history remains readable. DM world-object edits are restored through normal map controls when the recorded effect ends. Physical-turn exceptions are explicitly recorded manual endings. |
| persistence | verified | Existing protected transaction/receipt handlers preserve native saved data, original cast identity and multiplayer authority. Replays cannot pay/apply the same command twice; permission and reconnect evidence is retained in prior batch history. |
| dmResolution | dm-guided | DM reviews unknown eligibility/geometry or story consequences before applying the result, records the actual resolution, and can end/cancel the effect. Manual map/HP adjustments use existing controls; no fabricated narrative outcome. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [combat/damageResponses.js](../../combat/damageResponses.js), [effects/effectModifiers.js](../../effects/effectModifiers.js), [tests/typed-damage-responses.test.mjs](../../tests/typed-damage-responses.test.mjs), [spells/selfSpellTargets.js](../../spells/selfSpellTargets.js), [spells/spellRiderTurnCapture.js](../../spells/spellRiderTurnCapture.js), [combat/spellRiderTurnCasting.js](../../combat/spellRiderTurnCasting.js), [combat/spellTurnClock.js](../../combat/spellTurnClock.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js), [effects/effectModel.js](../../effects/effectModel.js), [tests/spell-self-defense.test.mjs](../../tests/spell-self-defense.test.mjs), [tests/spell-rider-turns-emulator.test.mjs](../../tests/spell-rider-turns-emulator.test.mjs), [combat/typedDamagePersistence.js](../../combat/typedDamagePersistence.js), [characterSheet/index.js](../../characterSheet/index.js), [characterCreator/index.js](../../characterCreator/index.js), [tests/typed-damage-persistence.test.mjs](../../tests/typed-damage-persistence.test.mjs), [tests/typed-sheet-damage.spec.mjs](../../tests/typed-sheet-damage.spec.mjs). Catalog selector: `getDefaultSpellById("blade-ward")`.

### Friends — Playable

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present. A shared bound-recipient Charisma-check reducer and serialized effect scope are implemented and tested. This foundation is not connected to Friends casting, authoritative saved checks or aftermath controls, so the spell remains Not started. Local Friends casting binds a public nonhostile recipient, protects scoped Charisma checks, ends original concentration, and records awareness plus the DM attitude ruling. Model, real-permission emulator and desktop/phone panel checks are retained in SPELL_SWEEP_LOCAL_CHECKPOINT.md.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Bind one nonhostile creature and qualifying Charisma checks; end concentration correctly and record the target’s awareness/hostility ruling without inventing its reaction. Typed somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **DM decisions and limits:** Friends checks currently use its dedicated DM panel and an entered full skill bonus. Off-map/private/form targets use manual play; NPC attitude is a recorded DM judgment, never an invented automatic reaction.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Actual spell declaration/cast is persisted through canonical character or monster payment; reviewed path: spells/socialInfluencePersistence.js. |
| targeting | dm-guided | Saved chosen targets or a named scene/object declaration. DM checks facts the map cannot establish; public token identity is retained. No hidden target data is copied into public records. |
| rolls | dm-guided | Dedicated scoped Charisma-check panel records rolls, disadvantage cancellation and optional Guidance without consuming the persistent Friends benefit. |
| damageHealing | not-applicable | No direct damage/healing occurs when this spell is cast; later weapon attacks and damage defenses use their existing recorded paths. |
| effects | verified | Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present. A shared bound-recipient Charisma-check reducer and serialized effect scope are implemented and tested. This foundation is not connected to Friends casting, authoritative saved checks or aftermath controls, so the spell remains Not started. Local Friends casting binds a public nonhostile recipient, protects scoped Charisma checks, ends original concentration, and records awareness plus the DM attitude ruling. Model, real-permission emulator and desktop/phone panel checks are retained in SPELL_SWEEP_LOCAL_CHECKPOINT.md. |
| resources | verified | Canonical cantrip selection costs no slot; source/class statistics and ordinary action payment are preserved. Optional materials/equipment enforcement is deferred. |
| actionEconomy | verified | Original casting time/action is paid through characterCombatCommands and conditionActionGuard. Long casting uses combat/longCasting.js. Follow-up DM decisions do not pay a second spell slot or cast action; manual ongoing actions use the ordinary action controls. |
| duration | verified | Original captured duration and concentration are retained. Timed effects use world time/physical-turn clocks; special duration or story completion is explicitly DM-tracked, never approximated as a numeric duration. |
| cleanup | verified | Saved effect end/expiry/cancellation or guided decision/end history remains readable. DM world-object edits are restored through normal map controls when the recorded effect ends. Physical-turn exceptions are explicitly recorded manual endings. |
| persistence | verified | Existing protected transaction/receipt handlers preserve native saved data, original cast identity and multiplayer authority. Replays cannot pay/apply the same command twice; permission and reconnect evidence is retained in prior batch history. |
| dmResolution | dm-guided | DM reviews unknown eligibility/geometry or story consequences before applying the result, records the actual resolution, and can end/cancel the effect. Manual map/HP adjustments use existing controls; no fabricated narrative outcome. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellSocialInfluence.js](../../spells/spellSocialInfluence.js), [combat/abilityChecks.js](../../combat/abilityChecks.js), [effects/effectModel.js](../../effects/effectModel.js), [tests/social-check-scope.test.mjs](../../tests/social-check-scope.test.mjs), [spells/socialInfluencePersistence.js](../../spells/socialInfluencePersistence.js), [spells/socialInfluenceEvents.js](../../spells/socialInfluenceEvents.js), [spells/socialInfluencePanel.js](../../spells/socialInfluencePanel.js), [tests/social-influences.test.mjs](../../tests/social-influences.test.mjs), [tests/social-influences-emulator.test.mjs](../../tests/social-influences-emulator.test.mjs), [tests/social-influences.spec.mjs](../../tests/social-influences.spec.mjs). Catalog selector: `getDefaultSpellById("friends")`.

### Guidance — Playable

- **Present:** One-linked-creature optional-bonus recipe, DM-confirmed willing touch, immutable character/monster payment and interruption capture; original class access and sources are retained. Choose one d4 before or after app-generated or externally rolled checks. Same-spell copies do not stack. The bonus is not added or consumed automatically. Public ability checks record their description, bonus, ability, condition-aware mode, actual dice, total and decision. Using the bonus atomically ends the original spell concentration, removes its effect and cleans character/token aliases. Expired or replaced concentration cannot authorize another use. Explicit older manual copies remain independent.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Move touch/willing eligibility into the before-payment targeting gate, with fresh geometry and a recorded branch for facts the map cannot establish; this batch confirms them when the DM applies the effect. Connect direct automatic initiative, Counterspell and other specialized ability-check entry points. They currently use the clearly labeled recorded external-total route rather than spending Guidance automatically. Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **DM decisions and limits:** The DM supplies the full skill/tool or standalone save bonus; skill proficiency selection is not derived by this dialog. Public standalone-check history is retained up to 128 entries / 250 KB; archiving and a full session ledger remain unfinished. Preview rolls are drafts until confirmed; cancellation records no roll and spends no effect. Components, private automation, disconnected cleanup and complete class-owned/reload/multiplayer acceptance remain unverified or incomplete. No Complete or confirmed-live claim.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Actual spell declaration/cast is persisted through canonical character or monster payment; reviewed path: spells/spellOutcomes.js. |
| targeting | dm-guided | Saved chosen targets or a named scene/object declaration. DM checks facts the map cannot establish; public token identity is retained. No hidden target data is copied into public records. |
| rolls | dm-guided | Protected optional d4 receipts and shared app/external checks preserve actual rolled totals and consume the original effect. |
| damageHealing | not-applicable | No direct damage/healing occurs when this spell is cast; later weapon attacks and damage defenses use their existing recorded paths. |
| effects | verified | One-linked-creature optional-bonus recipe, DM-confirmed willing touch, immutable character/monster payment and interruption capture; original class access and sources are retained. Choose one d4 before or after app-generated or externally rolled checks. Same-spell copies do not stack. The bonus is not added or consumed automatically. Public ability checks record their description, bonus, ability, condition-aware mode, actual dice, total and decision. Using the bonus atomically ends the original spell concentration, removes its effect and cleans character/token aliases. Expired or replaced concentration cannot authorize another use. Explicit older manual copies remain independent. |
| resources | verified | Canonical cantrip selection costs no slot; source/class statistics and ordinary action payment are preserved. Optional materials/equipment enforcement is deferred. |
| actionEconomy | verified | Original casting time/action is paid through characterCombatCommands and conditionActionGuard. Long casting uses combat/longCasting.js. Follow-up DM decisions do not pay a second spell slot or cast action; manual ongoing actions use the ordinary action controls. |
| duration | verified | Original captured duration and concentration are retained. Timed effects use world time/physical-turn clocks; special duration or story completion is explicitly DM-tracked, never approximated as a numeric duration. |
| cleanup | verified | Saved effect end/expiry/cancellation or guided decision/end history remains readable. DM world-object edits are restored through normal map controls when the recorded effect ends. Physical-turn exceptions are explicitly recorded manual endings. |
| persistence | verified | Existing protected transaction/receipt handlers preserve native saved data, original cast identity and multiplayer authority. Replays cannot pay/apply the same command twice; permission and reconnect evidence is retained in prior batch history. |
| dmResolution | dm-guided | DM reviews unknown eligibility/geometry or story consequences before applying the result, records the actual resolution, and can end/cancel the effect. Manual map/HP adjustments use existing controls; no fabricated narrative outcome. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOptionalBonus.js](../../spells/spellOptionalBonus.js), [combat/optionalRollBonuses.js](../../combat/optionalRollBonuses.js), [combat/abilityChecks.js](../../combat/abilityChecks.js), [combat/optionalCheckPersistence.js](../../combat/optionalCheckPersistence.js), [combat/optionalRollDialog.js](../../combat/optionalRollDialog.js), [combat/optionalCheckDialog.js](../../combat/optionalCheckDialog.js), [combat/savingThrowConsumption.js](../../combat/savingThrowConsumption.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js), [tests/spell-optional-bonuses.test.mjs](../../tests/spell-optional-bonuses.test.mjs), [tests/spell-optional-bonuses-emulator.test.mjs](../../tests/spell-optional-bonuses-emulator.test.mjs), [tests/spell-optional-bonuses.spec.mjs](../../tests/spell-optional-bonuses.spec.mjs), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("guidance")`.

### Resistance — Playable

- **Present:** One-linked-creature optional-bonus recipe, DM-confirmed willing touch, immutable character/monster payment and interruption capture; original class access and sources are retained. Choose one d4 before or after app-generated or externally rolled checks. Same-spell copies do not stack. The bonus is not added or consumed automatically. Public spell, concentration, condition repeat and damage-triggered saving throws share the choice and consume it in the original result transaction. Using the bonus atomically ends the original spell concentration, removes its effect and cleans character/token aliases. Expired or replaced concentration cannot authorize another use. Explicit older manual copies remain independent. Local: Resistance death-save external total records the selected d4 once, ends original concentration, preserves HP/death-save counters, and leaves natural-1/20 outcomes to the DM. Existing version-two external ability/save receipts remain valid.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Move touch/willing eligibility into the before-payment targeting gate, with fresh geometry and a recorded branch for facts the map cannot establish; this batch confirms them when the DM applies the effect. Connect death-save and other remaining saving-throw entry points under the chosen rules. External saved spell outcomes require a separate recorded bonus use or an explicit declined-bonus acknowledgment. Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **DM decisions and limits:** The DM supplies the full skill/tool or standalone save bonus; skill proficiency selection is not derived by this dialog. Public standalone-check history is retained up to 128 entries / 250 KB; archiving and a full session ledger remain unfinished. Preview rolls are drafts until confirmed; cancellation records no roll and spends no effect. Components, private automation, disconnected cleanup and complete class-owned/reload/multiplayer acceptance remain unverified or incomplete. No Complete or confirmed-live claim.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Actual spell declaration/cast is persisted through canonical character or monster payment; reviewed path: spells/spellOutcomes.js. |
| targeting | dm-guided | Saved chosen targets or a named scene/object declaration. DM checks facts the map cannot establish; public token identity is retained. No hidden target data is copied into public records. |
| rolls | dm-guided | combat/externalOptionalChecks.js and optionalCheckPersistence.js now accept a version-three external death-save receipt only with explicit natural-1/20/counter acknowledgement, actual zero HP, no ability/DC inference and protected optional d4 consumption. Model cases, real-permission replay/race checks and desktop/phone UI checks passed locally; actual HP and death-save counters remain unchanged for DM resolution. |
| damageHealing | not-applicable | No direct damage/healing occurs when this spell is cast; later weapon attacks and damage defenses use their existing recorded paths. |
| effects | verified | One-linked-creature optional-bonus recipe, DM-confirmed willing touch, immutable character/monster payment and interruption capture; original class access and sources are retained. Choose one d4 before or after app-generated or externally rolled checks. Same-spell copies do not stack. The bonus is not added or consumed automatically. Public spell, concentration, condition repeat and damage-triggered saving throws share the choice and consume it in the original result transaction. Using the bonus atomically ends the original spell concentration, removes its effect and cleans character/token aliases. Expired or replaced concentration cannot authorize another use. Explicit older manual copies remain independent. |
| resources | verified | Canonical cantrip selection costs no slot; source/class statistics and ordinary action payment are preserved. Optional materials/equipment enforcement is deferred. |
| actionEconomy | verified | Original casting time/action is paid through characterCombatCommands and conditionActionGuard. Long casting uses combat/longCasting.js. Follow-up DM decisions do not pay a second spell slot or cast action; manual ongoing actions use the ordinary action controls. |
| duration | verified | Original captured duration and concentration are retained. Timed effects use world time/physical-turn clocks; special duration or story completion is explicitly DM-tracked, never approximated as a numeric duration. |
| cleanup | verified | Saved effect end/expiry/cancellation or guided decision/end history remains readable. DM world-object edits are restored through normal map controls when the recorded effect ends. Physical-turn exceptions are explicitly recorded manual endings. |
| persistence | verified | Existing protected transaction/receipt handlers preserve native saved data, original cast identity and multiplayer authority. Replays cannot pay/apply the same command twice; permission and reconnect evidence is retained in prior batch history. |
| dmResolution | dm-guided | DM reviews unknown eligibility/geometry or story consequences before applying the result, records the actual resolution, and can end/cancel the effect. Manual map/HP adjustments use existing controls; no fabricated narrative outcome. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOptionalBonus.js](../../spells/spellOptionalBonus.js), [combat/optionalRollBonuses.js](../../combat/optionalRollBonuses.js), [combat/abilityChecks.js](../../combat/abilityChecks.js), [combat/optionalCheckPersistence.js](../../combat/optionalCheckPersistence.js), [combat/optionalRollDialog.js](../../combat/optionalRollDialog.js), [combat/optionalCheckDialog.js](../../combat/optionalCheckDialog.js), [combat/savingThrowConsumption.js](../../combat/savingThrowConsumption.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js), [tests/spell-optional-bonuses.test.mjs](../../tests/spell-optional-bonuses.test.mjs), [tests/spell-optional-bonuses-emulator.test.mjs](../../tests/spell-optional-bonuses-emulator.test.mjs), [tests/spell-optional-bonuses.spec.mjs](../../tests/spell-optional-bonuses.spec.mjs), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [combat/externalOptionalChecks.js](../../combat/externalOptionalChecks.js). Catalog selector: `getDefaultSpellById("resistance")`.

### True Strike — Playable

- **Present:** An isolated timed-rider recipe makes no attack or damage when cast, binds one target and the original class/source concentration, and negotiates versioned delayed activation. Canonical owner action payment uses fresh protected caster-turn history before any database write. Only the original caster’s first attack against the chosen target during that caster’s next turn gains advantage. Casting-turn attacks, other targets and other attackers do not consume it. Character aliases share actor timing; monster casters use physical body counters. Missing or rewound activation data requires explicit review. A distinct modifier prevents older readers from treating the deferred benefit as ordinary immediate advantage. Saved weapon/spell attacks and acknowledged external hits/misses share one-use consumption, including when disadvantage cancels advantage. Benefit use finishes its original concentration. End-of-next-caster-turn expiry removes indexes and ends the original concentration; replacement/loss cleanup never clears a newer concentration. Native database fields and concurrent DM commands have real-permission regressions. An explicit special-target/untracked-timing guided alternative retains casting/resource selection, DM decision, outcome and cleanup without inventing an attack or advantage. Renamed homebrew copies retain activation metadata; older explicitly manual spell copies remain independent.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Complete automatic range, visibility/path and special-footprint checks where map facts suffice. The chosen public target and fresh timing are bound; unmapped facts remain DM-reviewed. Object/untracked-turn cases have a declared guided mode, while private/transformed casting needs equivalent protected handling. Finish desktop/phone full-app, reload/cancellation/animation and live-release acceptance. Three isolated results-panel browser checks are prepared but have not run under the existing automatic approval service account usage limit. Broader turn edits, delayed resolution, concentration cleanup and editor/migration acceptance remain part of the shared final sweep. Integrate activation reanchoring with the general turn-edit/recovery controls. Existing end-turn review can end an uncertain effect, but cannot reconstruct a lost next-turn start anchor; use recorded DM resolution rather than inventing a replacement window. Typed somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **DM decisions and limits:** Partial lifecycle coverage; result recipe support alone does not make True Strike Complete. Legacy 2014 next-turn behavior is retained, with the existing next-caster-turn ending profile. The one-use preset explicitly finishes the original concentration when spent. Automatic next-turn handling requires tracked initiative. The declared guided alternative handles untracked timing or special targets with recorded DM decisions; no automatic attack, HP change or story outcome is invented.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Actual spell declaration/cast is persisted through canonical character or monster payment; reviewed path: spells/spellOutcomes.js. |
| targeting | dm-guided | Saved chosen targets or a named scene/object declaration. DM checks facts the map cannot establish; public token identity is retained. No hidden target data is copied into public records. |
| rolls | dm-guided | Applicable saves or later attacks use the shared recorded roll/effect path; the initial buff declaration does not invent a roll. |
| damageHealing | not-applicable | No direct damage/healing occurs when this spell is cast; later weapon attacks and damage defenses use their existing recorded paths. |
| effects | verified | An isolated timed-rider recipe makes no attack or damage when cast, binds one target and the original class/source concentration, and negotiates versioned delayed activation. Canonical owner action payment uses fresh protected caster-turn history before any database write. Only the original caster’s first attack against the chosen target during that caster’s next turn gains advantage. Casting-turn attacks, other targets and other attackers do not consume it. Character aliases share actor timing; monster casters use physical body counters. Missing or rewound activation data requires explicit review. A distinct modifier prevents older readers from treating the deferred benefit as ordinary immediate advantage. Saved weapon/spell attacks and acknowledged external hits/misses share one-use consumption, including when disadvantage cancels advantage. Benefit use finishes its original concentration. End-of-next-caster-turn expiry removes indexes and ends the original concentration; replacement/loss cleanup never clears a newer concentration. Native database fields and concurrent DM commands have real-permission regressions. An explicit special-target/untracked-timing guided alternative retains casting/resource selection, DM decision, outcome and cleanup without inventing an attack or advantage. Renamed homebrew copies retain activation metadata; older explicitly manual spell copies remain independent. |
| resources | verified | Canonical cantrip selection costs no slot; source/class statistics and ordinary action payment are preserved. Optional materials/equipment enforcement is deferred. |
| actionEconomy | verified | Original casting time/action is paid through characterCombatCommands and conditionActionGuard. Long casting uses combat/longCasting.js. Follow-up DM decisions do not pay a second spell slot or cast action; manual ongoing actions use the ordinary action controls. |
| duration | verified | Original captured duration and concentration are retained. Timed effects use world time/physical-turn clocks; special duration or story completion is explicitly DM-tracked, never approximated as a numeric duration. |
| cleanup | verified | Saved effect end/expiry/cancellation or guided decision/end history remains readable. DM world-object edits are restored through normal map controls when the recorded effect ends. Physical-turn exceptions are explicitly recorded manual endings. |
| persistence | verified | Existing protected transaction/receipt handlers preserve native saved data, original cast identity and multiplayer authority. Replays cannot pay/apply the same command twice; permission and reconnect evidence is retained in prior batch history. |
| dmResolution | dm-guided | DM reviews unknown eligibility/geometry or story consequences before applying the result, records the actual resolution, and can end/cancel the effect. Manual map/HP adjustments use existing controls; no fabricated narrative outcome. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellRiderActivation.js](../../spells/spellRiderActivation.js), [spells/spellRiders.js](../../spells/spellRiders.js), [spells/spellRiderTurnCapture.js](../../spells/spellRiderTurnCapture.js), [combat/spellRiderTurnCasting.js](../../combat/spellRiderTurnCasting.js), [combat/spellTurnClock.js](../../combat/spellTurnClock.js), [combat/attackRolls.js](../../combat/attackRolls.js), [combat/attackRollPersistence.js](../../combat/attackRollPersistence.js), [combat/manualAttackEvents.js](../../combat/manualAttackEvents.js), [effects/effectModel.js](../../effects/effectModel.js), [effects/spellTurnReviewModel.js](../../effects/spellTurnReviewModel.js), [effects/conditionPersistence.js](../../effects/conditionPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js), [tests/true-strike.test.mjs](../../tests/true-strike.test.mjs), [tests/true-strike-emulator.test.mjs](../../tests/true-strike-emulator.test.mjs), [tests/true-strike.spec.mjs](../../tests/true-strike.spec.mjs). Catalog selector: `getDefaultSpellById("true-strike")`.

## Movement and teleportation

### Gust — Playable

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present. One saved Strength save and a five-foot failed-save push using shared size, barrier, route-confirmation, atomic position and duplicate-receipt handlers; no damage or healing is invented. Explicit paid guided alternatives record unattended-object and harmless-air rulings without rolling a creature save.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Complete fresh range/target eligibility and lifecycle acceptance; unknown size, support, occupants and unmodeled environmental facts require a recorded DM route decision. Bind the object alternative to actual object identity, weight, ownership and allowed movement; its physical map edit is currently a DM operation. Verify the abbreviated catalog’s exact object and sensory limits before automating them. Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **DM decisions and limits:** Local batch only. Components, private casting and other shared blockers remain; supported push results are not full completion.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Actual spell declaration/cast is persisted through canonical character or monster payment; reviewed path: spells/guidedSpellCasts.js. |
| targeting | dm-guided | Saved chosen targets or a named scene/object declaration. DM checks facts the map cannot establish; public token identity is retained. No hidden target data is copied into public records. |
| rolls | dm-guided | Creature branch has a Strength save; named unattended-object/harmless-air modes have recorded DM decisions. |
| damageHealing | not-applicable | No direct damage/healing occurs when this spell is cast; later weapon attacks and damage defenses use their existing recorded paths. |
| effects | dm-guided | Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present. One saved Strength save and a five-foot failed-save push using shared size, barrier, route-confirmation, atomic position and duplicate-receipt handlers; no damage or healing is invented. Explicit paid guided alternatives record unattended-object and harmless-air rulings without rolling a creature save. |
| resources | verified | Canonical cantrip selection costs no slot; source/class statistics and ordinary action payment are preserved. Optional materials/equipment enforcement is deferred. |
| actionEconomy | verified | Original casting time/action is paid through characterCombatCommands and conditionActionGuard. Long casting uses combat/longCasting.js. Follow-up DM decisions do not pay a second spell slot or cast action; manual ongoing actions use the ordinary action controls. |
| duration | dm-guided | Original captured duration and concentration are retained. Timed effects use world time/physical-turn clocks; special duration or story completion is explicitly DM-tracked, never approximated as a numeric duration. |
| cleanup | dm-guided | Saved effect end/expiry/cancellation or guided decision/end history remains readable. DM world-object edits are restored through normal map controls when the recorded effect ends. Physical-turn exceptions are explicitly recorded manual endings. |
| persistence | verified | Existing protected transaction/receipt handlers preserve native saved data, original cast identity and multiplayer authority. Replays cannot pay/apply the same command twice; permission and reconnect evidence is retained in prior batch history. |
| dmResolution | dm-guided | DM reviews unknown eligibility/geometry or story consequences before applying the result, records the actual resolution, and can end/cancel the effect. Manual map/HP adjustments use existing controls; no fabricated narrative outcome. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellForcedMovement.js](../../spells/spellForcedMovement.js), [spells/spellForcedMovementPersistence.js](../../spells/spellForcedMovementPersistence.js), [tests/gust.test.mjs](../../tests/gust.test.mjs), [tests/spell-outcomes-emulator.test.mjs](../../tests/spell-outcomes-emulator.test.mjs). Catalog selector: `getDefaultSpellById("gust")`.

## Illusions and disguises

### Minor Illusion — Playable

- **Present:** A public image/sound declaration, DM review/decision, duration record and manual end/expiry workflow already exist. Named mode selection, immutable paid capture, per-mode duration, recorded DM decision and end/expiry history. Lasting-effect caps are enforced at DM activation; Minor Illusion replaces the previous active record only after the new outcome resolves.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Bind action-cost dismissal to the actual caster; map/sense representation and per-observer examination/physical-interaction history are not automated. Recast replacement currently occurs when the DM resolves the new mode as active, after reactions; exact spellcasting timing still needs rules acceptance. Typed somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **DM decisions and limits:** Local implementation batch; no automatic object/terrain edits or story outcomes. World-time cleanup needs the existing connected DM path. Not promoted to Complete or DM-guided completion.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Actual spell declaration/cast is persisted through canonical character or monster payment; reviewed path: spells/guidedSpellCasts.js. |
| targeting | dm-guided | Saved chosen targets or a named scene/object declaration. DM checks facts the map cannot establish; public token identity is retained. No hidden target data is copied into public records. |
| rolls | not-applicable | This spell has no intrinsic attack/save; any examination or narrative contest is a recorded DM decision. |
| damageHealing | not-applicable | No direct damage/healing occurs when this spell is cast; later weapon attacks and damage defenses use their existing recorded paths. |
| effects | dm-guided | A public image/sound declaration, DM review/decision, duration record and manual end/expiry workflow already exist. Named mode selection, immutable paid capture, per-mode duration, recorded DM decision and end/expiry history. Lasting-effect caps are enforced at DM activation; Minor Illusion replaces the previous active record only after the new outcome resolves. |
| resources | verified | Canonical cantrip selection costs no slot; source/class statistics and ordinary action payment are preserved. Optional materials/equipment enforcement is deferred. |
| actionEconomy | verified | Original casting time/action is paid through characterCombatCommands and conditionActionGuard. Long casting uses combat/longCasting.js. Follow-up DM decisions do not pay a second spell slot or cast action; manual ongoing actions use the ordinary action controls. |
| duration | dm-guided | Original captured duration and concentration are retained. Timed effects use world time/physical-turn clocks; special duration or story completion is explicitly DM-tracked, never approximated as a numeric duration. |
| cleanup | dm-guided | Saved effect end/expiry/cancellation or guided decision/end history remains readable. DM world-object edits are restored through normal map controls when the recorded effect ends. Physical-turn exceptions are explicitly recorded manual endings. |
| persistence | verified | Existing protected transaction/receipt handlers preserve native saved data, original cast identity and multiplayer authority. Replays cannot pay/apply the same command twice; permission and reconnect evidence is retained in prior batch history. |
| dmResolution | dm-guided | DM reviews unknown eligibility/geometry or story consequences before applying the result, records the actual resolution, and can end/cancel the effect. Manual map/HP adjustments use existing controls; no fabricated narrative outcome. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [data/cantripGuidedModes.js](../../data/cantripGuidedModes.js), [spells/spellGuidedModes.js](../../spells/spellGuidedModes.js), [spells/guidedSpellDeclaration.js](../../spells/guidedSpellDeclaration.js), [tests/cantrip-guided-modes.test.mjs](../../tests/cantrip-guided-modes.test.mjs). Catalog selector: `getDefaultSpellById("minor-illusion")`.

## Information and communication

### Encode Thoughts — Playable

- **Present:** A public guided declaration captures the rules, source/resource and intent; DM review/decisions are recorded, with end/cancel and applicable timed/concentration cleanup.
- **Resolution:** dm-guided. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Typed somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **DM decisions and limits:** The DM supplies memory/idea contents and manages the thought strand as a story object; secret contents must not be written into the public decision summary. No automatic inventory transfer or mind reading is claimed.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Actual spell declaration/cast is persisted through canonical character or monster payment; reviewed path: spells/guidedSpellCasts.js. |
| targeting | dm-guided | Saved chosen targets or a named scene/object declaration. DM checks facts the map cannot establish; public token identity is retained. No hidden target data is copied into public records. |
| rolls | not-applicable | This spell has no intrinsic attack/save; any examination or narrative contest is a recorded DM decision. |
| damageHealing | not-applicable | No direct damage/healing occurs when this spell is cast; later weapon attacks and damage defenses use their existing recorded paths. |
| effects | dm-guided | A public guided declaration captures the rules, source/resource and intent; DM review/decisions are recorded, with end/cancel and applicable timed/concentration cleanup. |
| resources | verified | Canonical cantrip selection costs no slot; source/class statistics and ordinary action payment are preserved. Optional materials/equipment enforcement is deferred. |
| actionEconomy | verified | Original casting time/action is paid through characterCombatCommands and conditionActionGuard. Long casting uses combat/longCasting.js. Follow-up DM decisions do not pay a second spell slot or cast action; manual ongoing actions use the ordinary action controls. |
| duration | dm-guided | Original captured duration and concentration are retained. Timed effects use world time/physical-turn clocks; special duration or story completion is explicitly DM-tracked, never approximated as a numeric duration. |
| cleanup | dm-guided | Saved effect end/expiry/cancellation or guided decision/end history remains readable. DM world-object edits are restored through normal map controls when the recorded effect ends. Physical-turn exceptions are explicitly recorded manual endings. |
| persistence | verified | Existing protected transaction/receipt handlers preserve native saved data, original cast identity and multiplayer authority. Replays cannot pay/apply the same command twice; permission and reconnect evidence is retained in prior batch history. |
| dmResolution | dm-guided | DM reviews unknown eligibility/geometry or story consequences before applying the result, records the actual resolution, and can end/cancel the effect. Manual map/HP adjustments use existing controls; no fabricated narrative outcome. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("encode-thoughts")`.

### Message — Playable

- **Present:** A public guided declaration captures the rules, source/resource and intent; DM review/decisions are recorded, with end/cancel and applicable timed/concentration cleanup.
- **Resolution:** dm-guided. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **DM decisions and limits:** The DM confirms range, familiarity when relevant, silence and the listed barrier materials, and delivers the whisper/reply privately. A shared public summary is not a private message channel.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Actual spell declaration/cast is persisted through canonical character or monster payment; reviewed path: spells/guidedSpellCasts.js. |
| targeting | dm-guided | Saved chosen targets or a named scene/object declaration. DM checks facts the map cannot establish; public token identity is retained. No hidden target data is copied into public records. |
| rolls | not-applicable | This spell has no intrinsic attack/save; any examination or narrative contest is a recorded DM decision. |
| damageHealing | not-applicable | No direct damage/healing occurs when this spell is cast; later weapon attacks and damage defenses use their existing recorded paths. |
| effects | dm-guided | A public guided declaration captures the rules, source/resource and intent; DM review/decisions are recorded, with end/cancel and applicable timed/concentration cleanup. |
| resources | verified | Canonical cantrip selection costs no slot; source/class statistics and ordinary action payment are preserved. Optional materials/equipment enforcement is deferred. |
| actionEconomy | verified | Original casting time/action is paid through characterCombatCommands and conditionActionGuard. Long casting uses combat/longCasting.js. Follow-up DM decisions do not pay a second spell slot or cast action; manual ongoing actions use the ordinary action controls. |
| duration | dm-guided | Original captured duration and concentration are retained. Timed effects use world time/physical-turn clocks; special duration or story completion is explicitly DM-tracked, never approximated as a numeric duration. |
| cleanup | dm-guided | Saved effect end/expiry/cancellation or guided decision/end history remains readable. DM world-object edits are restored through normal map controls when the recorded effect ends. Physical-turn exceptions are explicitly recorded manual endings. |
| persistence | verified | Existing protected transaction/receipt handlers preserve native saved data, original cast identity and multiplayer authority. Replays cannot pay/apply the same command twice; permission and reconnect evidence is retained in prior batch history. |
| dmResolution | dm-guided | DM reviews unknown eligibility/geometry or story consequences before applying the result, records the actual resolution, and can end/cancel the effect. Manual map/HP adjustments use existing controls; no fabricated narrative outcome. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("message")`.

## Objects, terrain, and creation

### Control Flames — Playable

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present. Named mode selection, immutable paid capture, per-mode duration, recorded DM decision and end/expiry history. Lasting-effect caps are enforced at DM activation; Minor Illusion replaces the previous active record only after the new outcome resolves.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Bind the chosen flame and 5-foot cube to actual map objects; enforce nonmagical flame, fuel and allowed expansion/light limits. Apply and restore map light, fire and shape changes, and charge actual-caster action dismissal. Typed somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **DM decisions and limits:** Local implementation batch; no automatic object/terrain edits or story outcomes. World-time cleanup needs the existing connected DM path. Not promoted to Complete or DM-guided completion.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Actual spell declaration/cast is persisted through canonical character or monster payment; reviewed path: spells/guidedSpellCasts.js. |
| targeting | dm-guided | Saved chosen targets or a named scene/object declaration. DM checks facts the map cannot establish; public token identity is retained. No hidden target data is copied into public records. |
| rolls | not-applicable | This spell has no intrinsic attack/save; any examination or narrative contest is a recorded DM decision. |
| damageHealing | not-applicable | No direct damage/healing occurs when this spell is cast; later weapon attacks and damage defenses use their existing recorded paths. |
| effects | dm-guided | Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present. Named mode selection, immutable paid capture, per-mode duration, recorded DM decision and end/expiry history. Lasting-effect caps are enforced at DM activation; Minor Illusion replaces the previous active record only after the new outcome resolves. |
| resources | verified | Canonical cantrip selection costs no slot; source/class statistics and ordinary action payment are preserved. Optional materials/equipment enforcement is deferred. |
| actionEconomy | verified | Original casting time/action is paid through characterCombatCommands and conditionActionGuard. Long casting uses combat/longCasting.js. Follow-up DM decisions do not pay a second spell slot or cast action; manual ongoing actions use the ordinary action controls. |
| duration | dm-guided | Original captured duration and concentration are retained. Timed effects use world time/physical-turn clocks; special duration or story completion is explicitly DM-tracked, never approximated as a numeric duration. |
| cleanup | dm-guided | Saved effect end/expiry/cancellation or guided decision/end history remains readable. DM world-object edits are restored through normal map controls when the recorded effect ends. Physical-turn exceptions are explicitly recorded manual endings. |
| persistence | verified | Existing protected transaction/receipt handlers preserve native saved data, original cast identity and multiplayer authority. Replays cannot pay/apply the same command twice; permission and reconnect evidence is retained in prior batch history. |
| dmResolution | dm-guided | DM reviews unknown eligibility/geometry or story consequences before applying the result, records the actual resolution, and can end/cancel the effect. Manual map/HP adjustments use existing controls; no fabricated narrative outcome. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [data/cantripGuidedModes.js](../../data/cantripGuidedModes.js), [spells/spellGuidedModes.js](../../spells/spellGuidedModes.js), [spells/guidedSpellDeclaration.js](../../spells/guidedSpellDeclaration.js), [tests/cantrip-guided-modes.test.mjs](../../tests/cantrip-guided-modes.test.mjs). Catalog selector: `getDefaultSpellById("control-flames")`.

### Dancing Lights — Playable

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present. Local shared persistent-control profile: named location/object declaration, retained action-costed control receipts, concentration/duration, recast and dismissal. Map light/object edits remain explicitly DM-managed.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Automatic map light/marker attachment and movement, geometry/range enforcement and sensory rendering remain DM-managed using normal map controls. Private/transformed automation, retained session archival/corrections, optional components/equipment and visual polish remain later work.
- **DM decisions and limits:** The DM identifies the actual object/location, applies and restores map lights/markers, records subsequent moves and checks range/limits. This is a working recorded control workflow, not automatic map editing. Control history stops safely at 128 receipts / 250 KB and must be retained/archived before adding more. A connected DM synchronizes expiry; existing manual endings remain available.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Named mode and actual class-bound declaration use canonical paid casting. The 60-case guided/mode regression set passed locally, including existing paid declarations. |
| targeting | dm-guided | Saved object/location and starting state identify the actual target. The DM checks spell-specific distance, object/weight/light-count/separation limits and applies real map controls; unknown scene facts are never guessed. |
| rolls | not-applicable | This spell has no attack or saving throw. |
| damageHealing | not-applicable | No damage or healing belongs to this spell. |
| effects | dm-guided | Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present. Local shared persistent-control profile: named location/object declaration, retained action-costed control receipts, concentration/duration, recast and dismissal. Map light/object edits remain explicitly DM-managed. |
| resources | verified | Canonical cantrip payment consumes no spell slot and preserves actual casting-source statistics; later operations do not cast or pay another spell slot. |
| actionEconomy | verified | Original action plus profile-specific free/action/bonus controls share the ordinary turn economy and condition restrictions. Six model cases and three real-permission multiplayer cases verified actual action costs and replay protection. |
| duration | verified | Original one-minute/hour duration and Dancing Lights concentration are captured. Expiry/replaced concentration stop further controls; existing guided reconciliation records the ending. |
| cleanup | verified | Recorded dismissal ends the active cast and clears only its original concentration; action dismissal pays its action. DM restores the recorded original map state. Recast replacement and normal expiry use the shared guided lifecycle. |
| persistence | verified | Protected room control receipts, native-data-preserving actor transactions and retained location/result history survive reload; competing DM clients produce one receipt/cost. Owner impersonation fails under real database rules. |
| dmResolution | dm-guided | Dedicated operation selection, explicit rules review, current location/interaction summary and recorded endings are available in desktop/phone results panels. Seven browser cases passed, including consecutive control/dismiss and player read-only access. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/controlledCantripProfiles.js](../../spells/controlledCantripProfiles.js), [spells/controlledCantripPersistence.js](../../spells/controlledCantripPersistence.js), [tests/controlled-cantrips.test.mjs](../../tests/controlled-cantrips.test.mjs), [tests/controlled-cantrips-emulator.test.mjs](../../tests/controlled-cantrips-emulator.test.mjs), [tests/controlled-cantrips.spec.mjs](../../tests/controlled-cantrips.spec.mjs). Catalog selector: `getDefaultSpellById("dancing-lights")`.

### Druidcraft — Playable

- **Present:** Harmless sensory, plant and weather descriptions can already be declared and recorded through the guided workflow. Named mode selection, immutable paid capture, per-mode duration, recorded DM decision and end/expiry history. Lasting-effect caps are enforced at DM activation; Minor Illusion replaces the previous active record only after the new outcome resolves.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Bind candle/flame and plant changes to actual objects. The weather sign uses recorded world-time expiry; physical combat-round acceptance is still required. Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **DM decisions and limits:** Local implementation batch; no automatic object/terrain edits or story outcomes. World-time cleanup needs the existing connected DM path. Not promoted to Complete or DM-guided completion.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Actual spell declaration/cast is persisted through canonical character or monster payment; reviewed path: spells/guidedSpellCasts.js. |
| targeting | dm-guided | Saved chosen targets or a named scene/object declaration. DM checks facts the map cannot establish; public token identity is retained. No hidden target data is copied into public records. |
| rolls | not-applicable | This spell has no intrinsic attack/save; any examination or narrative contest is a recorded DM decision. |
| damageHealing | not-applicable | No direct damage/healing occurs when this spell is cast; later weapon attacks and damage defenses use their existing recorded paths. |
| effects | dm-guided | Harmless sensory, plant and weather descriptions can already be declared and recorded through the guided workflow. Named mode selection, immutable paid capture, per-mode duration, recorded DM decision and end/expiry history. Lasting-effect caps are enforced at DM activation; Minor Illusion replaces the previous active record only after the new outcome resolves. |
| resources | verified | Canonical cantrip selection costs no slot; source/class statistics and ordinary action payment are preserved. Optional materials/equipment enforcement is deferred. |
| actionEconomy | verified | Original casting time/action is paid through characterCombatCommands and conditionActionGuard. Long casting uses combat/longCasting.js. Follow-up DM decisions do not pay a second spell slot or cast action; manual ongoing actions use the ordinary action controls. |
| duration | dm-guided | Original captured duration and concentration are retained. Timed effects use world time/physical-turn clocks; special duration or story completion is explicitly DM-tracked, never approximated as a numeric duration. |
| cleanup | dm-guided | Saved effect end/expiry/cancellation or guided decision/end history remains readable. DM world-object edits are restored through normal map controls when the recorded effect ends. Physical-turn exceptions are explicitly recorded manual endings. |
| persistence | verified | Existing protected transaction/receipt handlers preserve native saved data, original cast identity and multiplayer authority. Replays cannot pay/apply the same command twice; permission and reconnect evidence is retained in prior batch history. |
| dmResolution | dm-guided | DM reviews unknown eligibility/geometry or story consequences before applying the result, records the actual resolution, and can end/cancel the effect. Manual map/HP adjustments use existing controls; no fabricated narrative outcome. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [data/cantripGuidedModes.js](../../data/cantripGuidedModes.js), [spells/spellGuidedModes.js](../../spells/spellGuidedModes.js), [spells/guidedSpellDeclaration.js](../../spells/guidedSpellDeclaration.js), [tests/cantrip-guided-modes.test.mjs](../../tests/cantrip-guided-modes.test.mjs). Catalog selector: `getDefaultSpellById("druidcraft")`.

### Light — Playable

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present. Local shared persistent-control profile: named location/object declaration, retained action-costed control receipts, concentration/duration, recast and dismissal. Map light/object edits remain explicitly DM-managed.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Automatic map light/marker attachment and movement, geometry/range enforcement and sensory rendering remain DM-managed using normal map controls. Private/transformed automation, retained session archival/corrections, optional components/equipment and visual polish remain later work.
- **DM decisions and limits:** The DM identifies the actual object/location, applies and restores map lights/markers, records subsequent moves and checks range/limits. This is a working recorded control workflow, not automatic map editing. Control history stops safely at 128 receipts / 250 KB and must be retained/archived before adding more. A connected DM synchronizes expiry; existing manual endings remain available.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Named mode and actual class-bound declaration use canonical paid casting. The 60-case guided/mode regression set passed locally, including existing paid declarations. |
| targeting | dm-guided | Saved object/location and starting state identify the actual target. The DM checks spell-specific distance, object/weight/light-count/separation limits and applies real map controls; unknown scene facts are never guessed. |
| rolls | dm-guided | For a hostile holder, the DM resolves the required Dexterity save against the captured spell DC before choosing active or no-effect, then records the actual decision. |
| damageHealing | not-applicable | No damage or healing belongs to this spell. |
| effects | dm-guided | Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present. Local shared persistent-control profile: named location/object declaration, retained action-costed control receipts, concentration/duration, recast and dismissal. Map light/object edits remain explicitly DM-managed. |
| resources | verified | Canonical cantrip payment consumes no spell slot and preserves actual casting-source statistics; later operations do not cast or pay another spell slot. |
| actionEconomy | verified | Original action plus profile-specific free/action/bonus controls share the ordinary turn economy and condition restrictions. Six model cases and three real-permission multiplayer cases verified actual action costs and replay protection. |
| duration | verified | Original one-minute/hour duration and Dancing Lights concentration are captured. Expiry/replaced concentration stop further controls; existing guided reconciliation records the ending. |
| cleanup | verified | Recorded dismissal ends the active cast and clears only its original concentration; action dismissal pays its action. DM restores the recorded original map state. Recast replacement and normal expiry use the shared guided lifecycle. |
| persistence | verified | Protected room control receipts, native-data-preserving actor transactions and retained location/result history survive reload; competing DM clients produce one receipt/cost. Owner impersonation fails under real database rules. |
| dmResolution | dm-guided | Dedicated operation selection, explicit rules review, current location/interaction summary and recorded endings are available in desktop/phone results panels. Seven browser cases passed, including consecutive control/dismiss and player read-only access. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/controlledCantripProfiles.js](../../spells/controlledCantripProfiles.js), [spells/controlledCantripPersistence.js](../../spells/controlledCantripPersistence.js), [tests/controlled-cantrips.test.mjs](../../tests/controlled-cantrips.test.mjs), [tests/controlled-cantrips-emulator.test.mjs](../../tests/controlled-cantrips-emulator.test.mjs), [tests/controlled-cantrips.spec.mjs](../../tests/controlled-cantrips.spec.mjs). Catalog selector: `getDefaultSpellById("light")`.

### Mage Hand — Playable

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present. Local shared persistent-control profile: named location/object declaration, retained action-costed control receipts, concentration/duration, recast and dismissal. Map light/object edits remain explicitly DM-managed.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Automatic map light/marker attachment and movement, geometry/range enforcement and sensory rendering remain DM-managed using normal map controls. Private/transformed automation, retained session archival/corrections, optional components/equipment and visual polish remain later work.
- **DM decisions and limits:** The DM identifies the actual object/location, applies and restores map lights/markers, records subsequent moves and checks range/limits. This is a working recorded control workflow, not automatic map editing. Control history stops safely at 128 receipts / 250 KB and must be retained/archived before adding more. A connected DM synchronizes expiry; existing manual endings remain available.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Named mode and actual class-bound declaration use canonical paid casting. The 60-case guided/mode regression set passed locally, including existing paid declarations. |
| targeting | dm-guided | Saved object/location and starting state identify the actual target. The DM checks spell-specific distance, object/weight/light-count/separation limits and applies real map controls; unknown scene facts are never guessed. |
| rolls | not-applicable | This spell has no attack or saving throw. |
| damageHealing | not-applicable | No damage or healing belongs to this spell. |
| effects | dm-guided | Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present. Local shared persistent-control profile: named location/object declaration, retained action-costed control receipts, concentration/duration, recast and dismissal. Map light/object edits remain explicitly DM-managed. |
| resources | verified | Canonical cantrip payment consumes no spell slot and preserves actual casting-source statistics; later operations do not cast or pay another spell slot. |
| actionEconomy | verified | Original action plus profile-specific free/action/bonus controls share the ordinary turn economy and condition restrictions. Six model cases and three real-permission multiplayer cases verified actual action costs and replay protection. |
| duration | verified | Original one-minute/hour duration and Dancing Lights concentration are captured. Expiry/replaced concentration stop further controls; existing guided reconciliation records the ending. |
| cleanup | verified | Recorded dismissal ends the active cast and clears only its original concentration; action dismissal pays its action. DM restores the recorded original map state. Recast replacement and normal expiry use the shared guided lifecycle. |
| persistence | verified | Protected room control receipts, native-data-preserving actor transactions and retained location/result history survive reload; competing DM clients produce one receipt/cost. Owner impersonation fails under real database rules. |
| dmResolution | dm-guided | Dedicated operation selection, explicit rules review, current location/interaction summary and recorded endings are available in desktop/phone results panels. Seven browser cases passed, including consecutive control/dismiss and player read-only access. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/controlledCantripProfiles.js](../../spells/controlledCantripProfiles.js), [spells/controlledCantripPersistence.js](../../spells/controlledCantripPersistence.js), [tests/controlled-cantrips.test.mjs](../../tests/controlled-cantrips.test.mjs), [tests/controlled-cantrips-emulator.test.mjs](../../tests/controlled-cantrips-emulator.test.mjs), [tests/controlled-cantrips.spec.mjs](../../tests/controlled-cantrips.spec.mjs). Catalog selector: `getDefaultSpellById("mage-hand")`.

### Mending — Playable

- **Present:** A public guided declaration captures the rules, source/resource and intent; DM review/decisions are recorded, with end/cancel and applicable timed/concentration cleanup. The timed-casting and guided-decision actor paths preserve native database values rather than copying the actor through JSON or structuredClone.
- **Resolution:** dm-guided. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **DM decisions and limits:** The DM confirms a single eligible break/tear, its one-foot limit and the absence of restored magic. Physical repair is a recorded ruling, not automatic creature healing; the one-minute cast uses the shared timed-casting path.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Actual spell declaration/cast is persisted through canonical character or monster payment; reviewed path: spells/guidedSpellCasts.js. |
| targeting | dm-guided | Saved chosen targets or a named scene/object declaration. DM checks facts the map cannot establish; public token identity is retained. No hidden target data is copied into public records. |
| rolls | not-applicable | This spell has no intrinsic attack/save; any examination or narrative contest is a recorded DM decision. |
| damageHealing | not-applicable | No direct damage/healing occurs when this spell is cast; later weapon attacks and damage defenses use their existing recorded paths. |
| effects | dm-guided | A public guided declaration captures the rules, source/resource and intent; DM review/decisions are recorded, with end/cancel and applicable timed/concentration cleanup. The timed-casting and guided-decision actor paths preserve native database values rather than copying the actor through JSON or structuredClone. |
| resources | verified | Canonical cantrip selection costs no slot; source/class statistics and ordinary action payment are preserved. Optional materials/equipment enforcement is deferred. |
| actionEconomy | verified | Original casting time/action is paid through characterCombatCommands and conditionActionGuard. Long casting uses combat/longCasting.js. Follow-up DM decisions do not pay a second spell slot or cast action; manual ongoing actions use the ordinary action controls. |
| duration | dm-guided | Original captured duration and concentration are retained. Timed effects use world time/physical-turn clocks; special duration or story completion is explicitly DM-tracked, never approximated as a numeric duration. |
| cleanup | dm-guided | Saved effect end/expiry/cancellation or guided decision/end history remains readable. DM world-object edits are restored through normal map controls when the recorded effect ends. Physical-turn exceptions are explicitly recorded manual endings. |
| persistence | verified | Existing protected transaction/receipt handlers preserve native saved data, original cast identity and multiplayer authority. Replays cannot pay/apply the same command twice; permission and reconnect evidence is retained in prior batch history. |
| dmResolution | dm-guided | DM reviews unknown eligibility/geometry or story consequences before applying the result, records the actual resolution, and can end/cancel the effect. Manual map/HP adjustments use existing controls; no fabricated narrative outcome. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [combat/longCasting.js](../../combat/longCasting.js). Catalog selector: `getDefaultSpellById("mending")`.

### Mold Earth — Playable

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present. Named mode selection, immutable paid capture, per-mode duration, recorded DM decision and end/expiry history. Lasting-effect caps are enforced at DM activation; Minor Illusion replaces the previous active record only after the new outcome resolves.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Bind the 5-foot cube, material, support and excavation limits to actual map objects; resolve the abbreviated catalog’s material/duration ambiguities before enabling physical changes. Apply and restore temporary terrain and surface changes, and charge actual-caster action dismissal. Typed somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **DM decisions and limits:** Local implementation batch; no automatic object/terrain edits or story outcomes. World-time cleanup needs the existing connected DM path. Not promoted to Complete or DM-guided completion.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Actual spell declaration/cast is persisted through canonical character or monster payment; reviewed path: spells/guidedSpellCasts.js. |
| targeting | dm-guided | Saved chosen targets or a named scene/object declaration. DM checks facts the map cannot establish; public token identity is retained. No hidden target data is copied into public records. |
| rolls | not-applicable | This spell has no intrinsic attack/save; any examination or narrative contest is a recorded DM decision. |
| damageHealing | not-applicable | No direct damage/healing occurs when this spell is cast; later weapon attacks and damage defenses use their existing recorded paths. |
| effects | dm-guided | Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present. Named mode selection, immutable paid capture, per-mode duration, recorded DM decision and end/expiry history. Lasting-effect caps are enforced at DM activation; Minor Illusion replaces the previous active record only after the new outcome resolves. |
| resources | verified | Canonical cantrip selection costs no slot; source/class statistics and ordinary action payment are preserved. Optional materials/equipment enforcement is deferred. |
| actionEconomy | verified | Original casting time/action is paid through characterCombatCommands and conditionActionGuard. Long casting uses combat/longCasting.js. Follow-up DM decisions do not pay a second spell slot or cast action; manual ongoing actions use the ordinary action controls. |
| duration | dm-guided | Original captured duration and concentration are retained. Timed effects use world time/physical-turn clocks; special duration or story completion is explicitly DM-tracked, never approximated as a numeric duration. |
| cleanup | dm-guided | Saved effect end/expiry/cancellation or guided decision/end history remains readable. DM world-object edits are restored through normal map controls when the recorded effect ends. Physical-turn exceptions are explicitly recorded manual endings. |
| persistence | verified | Existing protected transaction/receipt handlers preserve native saved data, original cast identity and multiplayer authority. Replays cannot pay/apply the same command twice; permission and reconnect evidence is retained in prior batch history. |
| dmResolution | dm-guided | DM reviews unknown eligibility/geometry or story consequences before applying the result, records the actual resolution, and can end/cancel the effect. Manual map/HP adjustments use existing controls; no fabricated narrative outcome. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [data/cantripGuidedModes.js](../../data/cantripGuidedModes.js), [spells/spellGuidedModes.js](../../spells/spellGuidedModes.js), [spells/guidedSpellDeclaration.js](../../spells/guidedSpellDeclaration.js), [tests/cantrip-guided-modes.test.mjs](../../tests/cantrip-guided-modes.test.mjs). Catalog selector: `getDefaultSpellById("mold-earth")`.

### Prestidigitation — Playable

- **Present:** The narrative trick can be declared and recorded; the current one-hour outer duration is not a complete mode implementation. Named mode selection, immutable paid capture, per-mode duration, recorded DM decision and end/expiry history. Lasting-effect caps are enforced at DM activation; Minor Illusion replaces the previous active record only after the new outcome resolves.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Bind the trinket/image end to the actual caster’s next turn; this mode is explicitly special and manually ended, never approximated as six seconds. Apply and restore actual world-object changes and charge actual-caster action dismissal. Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **DM decisions and limits:** Local implementation batch; no automatic object/terrain edits or story outcomes. World-time cleanup needs the existing connected DM path. Not promoted to Complete or DM-guided completion.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Actual spell declaration/cast is persisted through canonical character or monster payment; reviewed path: spells/guidedSpellCasts.js. |
| targeting | dm-guided | Saved chosen targets or a named scene/object declaration. DM checks facts the map cannot establish; public token identity is retained. No hidden target data is copied into public records. |
| rolls | not-applicable | This spell has no intrinsic attack/save; any examination or narrative contest is a recorded DM decision. |
| damageHealing | not-applicable | No direct damage/healing occurs when this spell is cast; later weapon attacks and damage defenses use their existing recorded paths. |
| effects | dm-guided | The narrative trick can be declared and recorded; the current one-hour outer duration is not a complete mode implementation. Named mode selection, immutable paid capture, per-mode duration, recorded DM decision and end/expiry history. Lasting-effect caps are enforced at DM activation; Minor Illusion replaces the previous active record only after the new outcome resolves. |
| resources | verified | Canonical cantrip selection costs no slot; source/class statistics and ordinary action payment are preserved. Optional materials/equipment enforcement is deferred. |
| actionEconomy | verified | Original casting time/action is paid through characterCombatCommands and conditionActionGuard. Long casting uses combat/longCasting.js. Follow-up DM decisions do not pay a second spell slot or cast action; manual ongoing actions use the ordinary action controls. |
| duration | dm-guided | Original captured duration and concentration are retained. Timed effects use world time/physical-turn clocks; special duration or story completion is explicitly DM-tracked, never approximated as a numeric duration. |
| cleanup | dm-guided | Saved effect end/expiry/cancellation or guided decision/end history remains readable. DM world-object edits are restored through normal map controls when the recorded effect ends. Physical-turn exceptions are explicitly recorded manual endings. |
| persistence | verified | Existing protected transaction/receipt handlers preserve native saved data, original cast identity and multiplayer authority. Replays cannot pay/apply the same command twice; permission and reconnect evidence is retained in prior batch history. |
| dmResolution | dm-guided | DM reviews unknown eligibility/geometry or story consequences before applying the result, records the actual resolution, and can end/cancel the effect. Manual map/HP adjustments use existing controls; no fabricated narrative outcome. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [data/cantripGuidedModes.js](../../data/cantripGuidedModes.js), [spells/spellGuidedModes.js](../../spells/spellGuidedModes.js), [spells/guidedSpellDeclaration.js](../../spells/guidedSpellDeclaration.js), [tests/cantrip-guided-modes.test.mjs](../../tests/cantrip-guided-modes.test.mjs). Catalog selector: `getDefaultSpellById("prestidigitation")`.

### Shape Water — Playable

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present. Named mode selection, immutable paid capture, per-mode duration, recorded DM decision and end/expiry history. Lasting-effect caps are enforced at DM activation; Minor Illusion replaces the previous active record only after the new outcome resolves.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Bind the chosen 5-foot cube and water to actual geometry; enforce movement limits and the no-creature freezing prerequisite instead of relying on the recorded DM checklist. Apply and restore water geometry/appearance/freezing changes and charge actual-caster action dismissal. Typed somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **DM decisions and limits:** Local implementation batch; no automatic object/terrain edits or story outcomes. World-time cleanup needs the existing connected DM path. Not promoted to Complete or DM-guided completion.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Actual spell declaration/cast is persisted through canonical character or monster payment; reviewed path: spells/guidedSpellCasts.js. |
| targeting | dm-guided | Saved chosen targets or a named scene/object declaration. DM checks facts the map cannot establish; public token identity is retained. No hidden target data is copied into public records. |
| rolls | not-applicable | This spell has no intrinsic attack/save; any examination or narrative contest is a recorded DM decision. |
| damageHealing | not-applicable | No direct damage/healing occurs when this spell is cast; later weapon attacks and damage defenses use their existing recorded paths. |
| effects | dm-guided | Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present. Named mode selection, immutable paid capture, per-mode duration, recorded DM decision and end/expiry history. Lasting-effect caps are enforced at DM activation; Minor Illusion replaces the previous active record only after the new outcome resolves. |
| resources | verified | Canonical cantrip selection costs no slot; source/class statistics and ordinary action payment are preserved. Optional materials/equipment enforcement is deferred. |
| actionEconomy | verified | Original casting time/action is paid through characterCombatCommands and conditionActionGuard. Long casting uses combat/longCasting.js. Follow-up DM decisions do not pay a second spell slot or cast action; manual ongoing actions use the ordinary action controls. |
| duration | dm-guided | Original captured duration and concentration are retained. Timed effects use world time/physical-turn clocks; special duration or story completion is explicitly DM-tracked, never approximated as a numeric duration. |
| cleanup | dm-guided | Saved effect end/expiry/cancellation or guided decision/end history remains readable. DM world-object edits are restored through normal map controls when the recorded effect ends. Physical-turn exceptions are explicitly recorded manual endings. |
| persistence | verified | Existing protected transaction/receipt handlers preserve native saved data, original cast identity and multiplayer authority. Replays cannot pay/apply the same command twice; permission and reconnect evidence is retained in prior batch history. |
| dmResolution | dm-guided | DM reviews unknown eligibility/geometry or story consequences before applying the result, records the actual resolution, and can end/cancel the effect. Manual map/HP adjustments use existing controls; no fabricated narrative outcome. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [data/cantripGuidedModes.js](../../data/cantripGuidedModes.js), [spells/spellGuidedModes.js](../../spells/spellGuidedModes.js), [spells/guidedSpellDeclaration.js](../../spells/guidedSpellDeclaration.js), [tests/cantrip-guided-modes.test.mjs](../../tests/cantrip-guided-modes.test.mjs). Catalog selector: `getDefaultSpellById("shape-water")`.

### Thaumaturgy — Playable

- **Present:** Harmless wonders can be declared and recorded with a timed DM decision; active-effect counting/dismissal is not yet spell-specific. Named mode selection, immutable paid capture, per-mode duration, recorded DM decision and end/expiry history. Lasting-effect caps are enforced at DM activation; Minor Illusion replaces the previous active record only after the new outcome resolves.
- **Resolution:** mixed. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Bind and restore actual flame, door and appearance changes; enforce the unlocked-door prerequisite and charge actual-caster action dismissal. Typed verbal component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **DM decisions and limits:** Local implementation batch; no automatic object/terrain edits or story outcomes. World-time cleanup needs the existing connected DM path. Not promoted to Complete or DM-guided completion.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | verified | Actual spell declaration/cast is persisted through canonical character or monster payment; reviewed path: spells/guidedSpellCasts.js. |
| targeting | dm-guided | Saved chosen targets or a named scene/object declaration. DM checks facts the map cannot establish; public token identity is retained. No hidden target data is copied into public records. |
| rolls | not-applicable | This spell has no intrinsic attack/save; any examination or narrative contest is a recorded DM decision. |
| damageHealing | not-applicable | No direct damage/healing occurs when this spell is cast; later weapon attacks and damage defenses use their existing recorded paths. |
| effects | dm-guided | Harmless wonders can be declared and recorded with a timed DM decision; active-effect counting/dismissal is not yet spell-specific. Named mode selection, immutable paid capture, per-mode duration, recorded DM decision and end/expiry history. Lasting-effect caps are enforced at DM activation; Minor Illusion replaces the previous active record only after the new outcome resolves. |
| resources | verified | Canonical cantrip selection costs no slot; source/class statistics and ordinary action payment are preserved. Optional materials/equipment enforcement is deferred. |
| actionEconomy | verified | Original casting time/action is paid through characterCombatCommands and conditionActionGuard. Long casting uses combat/longCasting.js. Follow-up DM decisions do not pay a second spell slot or cast action; manual ongoing actions use the ordinary action controls. |
| duration | dm-guided | Original captured duration and concentration are retained. Timed effects use world time/physical-turn clocks; special duration or story completion is explicitly DM-tracked, never approximated as a numeric duration. |
| cleanup | dm-guided | Saved effect end/expiry/cancellation or guided decision/end history remains readable. DM world-object edits are restored through normal map controls when the recorded effect ends. Physical-turn exceptions are explicitly recorded manual endings. |
| persistence | verified | Existing protected transaction/receipt handlers preserve native saved data, original cast identity and multiplayer authority. Replays cannot pay/apply the same command twice; permission and reconnect evidence is retained in prior batch history. |
| dmResolution | dm-guided | DM reviews unknown eligibility/geometry or story consequences before applying the result, records the actual resolution, and can end/cancel the effect. Manual map/HP adjustments use existing controls; no fabricated narrative outcome. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [data/cantripGuidedModes.js](../../data/cantripGuidedModes.js), [spells/spellGuidedModes.js](../../spells/spellGuidedModes.js), [spells/guidedSpellDeclaration.js](../../spells/guidedSpellDeclaration.js), [tests/cantrip-guided-modes.test.mjs](../../tests/cantrip-guided-modes.test.mjs). Catalog selector: `getDefaultSpellById("thaumaturgy")`.


# Cantrips completion checklist

[All milestones](../SPELL_LEVEL_MILESTONES.md) · 45 spells · Complete: 0 / Partial: 25 / DM-guided: 3 / Not started: 17

Every entry comes from the actual catalog and reviewed execution profile. Shared support is retained. No supported recipe is treated as full completion.

## Immediate damage

### Acid Splash — Partial

- **Present:** An executable save-damage result recipe is present in the shared public casting/result engine. Dexterity-save acid damage and character-level damage scaling are already configured. An explicit saved two-creature contract checks both mapped target centers within 60 feet and within five feet of each other, without adding a sight requirement. Preview, payment, fresh geometry reads and saved results share the rules; separate monster bodies can share a template.
- **Missing mechanics:** Finish occupied-space range and adjacency for large or unusual footprints, with a recorded DM geometry workflow when mapped centers do not express the actual targets.
- **Shared blockers:** Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **DM limits / verification:** Class/feat interactions, cancellation, reload and two-client outcomes still need the per-spell completion matrix, beyond a supported-result claim. Older saved recipes and already-paid legacy packets retain their declared targeting; they are not silently migrated to the new count contract.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js), [spells/spellTargetLimits.js](../../spells/spellTargetLimits.js), [spells/spellOutcomeProtocol.js](../../spells/spellOutcomeProtocol.js), [combat/characterCombatCommands.js](../../combat/characterCombatCommands.js), [combat/monsterSpellcasting.js](../../combat/monsterSpellcasting.js), [spells/spellLinkedTargets.js](../../spells/spellLinkedTargets.js), [battleMap/castingSession.js](../../battleMap/castingSession.js). Catalog selector: `getDefaultSpellById("acid-splash")`.

### Chill Touch — Partial

- **Present:** An executable attack-damage result recipe is present in the shared public casting/result engine. Necrotic ranged-hit damage, healing prevention and the undead attacker/source restriction are already configured with saved timed riders. An explicit saved one-creature contract now rejects excess targets before rolling, character/monster resource payment and result application.
- **Missing mechanics:** Use the casting physical monster token's turn for caster-anchored riders; another caster using the same library template can currently advance the shared counter and end this effect early.
- **Shared blockers:** Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path. Durable turn/event/expiry processing after all DM clients disconnect is unfinished.
- **DM limits / verification:** Class/feat interactions, cancellation, reload and two-client outcomes still need the per-spell completion matrix, beyond a supported-result claim. Older saved recipes and already-paid legacy packets retain their declared targeting; they are not silently migrated to the new count contract.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js), [combat/attackRolls.js](../../combat/attackRolls.js), [combat/savingThrowConsumption.js](../../combat/savingThrowConsumption.js), [spells/spellTargetLimits.js](../../spells/spellTargetLimits.js), [spells/spellOutcomeProtocol.js](../../spells/spellOutcomeProtocol.js), [combat/characterCombatCommands.js](../../combat/characterCombatCommands.js), [combat/monsterSpellcasting.js](../../combat/monsterSpellcasting.js), [combat/spellTurnClock.js](../../combat/spellTurnClock.js), [effects/effectDuration.js](../../effects/effectDuration.js). Catalog selector: `getDefaultSpellById("chill-touch")`.

### Eldritch Blast — Partial

- **Present:** An executable projectile-attack result recipe is present in the shared public casting/result engine. Independent saved beam attacks and character-level beam counts can distribute beams across creatures.
- **Shared blockers:** Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **DM limits / verification:** Class/feat interactions, cancellation, reload and two-client outcomes still need the per-spell completion matrix, beyond a supported-result claim.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js). Catalog selector: `getDefaultSpellById("eldritch-blast")`.

### Fire Bolt — Partial

- **Present:** An executable attack-damage result recipe is present in the shared public casting/result engine. Ranged-hit fire damage and character-level scaling are present; object ignition remains an explicit DM limit. An explicit saved one-creature contract now rejects excess targets before rolling, character/monster resource payment and result application.
- **Shared blockers:** Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **DM limits / verification:** Ignition and object-specific effects remain DM adjudication. Class/feat interactions, cancellation, reload and two-client outcomes still need the per-spell completion matrix, beyond a supported-result claim. Older saved recipes and already-paid legacy packets retain their declared targeting; they are not silently migrated to the new count contract.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js), [spells/spellTargetLimits.js](../../spells/spellTargetLimits.js), [spells/spellOutcomeProtocol.js](../../spells/spellOutcomeProtocol.js), [combat/characterCombatCommands.js](../../combat/characterCombatCommands.js), [combat/monsterSpellcasting.js](../../combat/monsterSpellcasting.js). Catalog selector: `getDefaultSpellById("fire-bolt")`.

### Frostbite — Partial

- **Present:** An executable save-damage result recipe is present in the shared public casting/result engine. Cold save damage and a consumed weapon-attack-only disadvantage rider are present; attack consumption checks the qualifying category. An explicit saved one-creature contract now rejects excess targets before rolling, character/monster resource payment and result application.
- **Missing mechanics:** Use the affected physical monster token's turn for timed rider expiration; another monster using the same library template can currently advance the shared counter and end this effect early.
- **Shared blockers:** Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path. Durable turn/event/expiry processing after all DM clients disconnect is unfinished.
- **DM limits / verification:** Class/feat interactions, cancellation, reload and two-client outcomes still need the per-spell completion matrix, beyond a supported-result claim. Older saved recipes and already-paid legacy packets retain their declared targeting; they are not silently migrated to the new count contract.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js), [combat/attackRolls.js](../../combat/attackRolls.js), [combat/savingThrowConsumption.js](../../combat/savingThrowConsumption.js), [spells/spellTargetLimits.js](../../spells/spellTargetLimits.js), [spells/spellOutcomeProtocol.js](../../spells/spellOutcomeProtocol.js), [combat/characterCombatCommands.js](../../combat/characterCombatCommands.js), [combat/monsterSpellcasting.js](../../combat/monsterSpellcasting.js), [combat/spellTurnClock.js](../../combat/spellTurnClock.js), [effects/effectDuration.js](../../effects/effectDuration.js). Catalog selector: `getDefaultSpellById("frostbite")`.

### Infestation — Partial

- **Present:** An executable save-damage result recipe is present in the shared public casting/result engine. A failed save combines poison damage with one saved cardinal-direction roll and a checked five-foot route without spending turn movement. An explicit saved one-creature contract now rejects excess targets before rolling, character/monster resource payment and result application.
- **Shared blockers:** Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **DM limits / verification:** After a failed Constitution save, poison damage and a single random 5-foot move resolve together. The DM previews all four routes, then the committed result rolls one d4: north (map top), south, east or west. A blocked route means no movement; it never chooses a different direction or a shorter step. Current speed and movement restrictions are checked, including the original creature’s conditions during a transformation. Turn movement is not spent and no opportunity attack is provoked. The DM confirms sight, map north, occupants, support, elevation and unmarked terrain. Other movement modes, a depleted form, unknown context and private creatures need a recorded DM resolution. Class/feat interactions, cancellation, reload and two-client outcomes still need the per-spell completion matrix, beyond a supported-result claim. Older saved recipes and already-paid legacy packets retain their declared targeting; they are not silently migrated to the new count contract.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js), [spells/spellTargetLimits.js](../../spells/spellTargetLimits.js), [spells/spellOutcomeProtocol.js](../../spells/spellOutcomeProtocol.js), [combat/characterCombatCommands.js](../../combat/characterCombatCommands.js), [combat/monsterSpellcasting.js](../../combat/monsterSpellcasting.js). Catalog selector: `getDefaultSpellById("infestation")`.

### Lightning Lure — Partial

- **Present:** An executable save-damage result recipe is present in the shared public casting/result engine. A failed save uses a checked pull up to ten feet and deals damage only at the verified ending distance within five feet. An explicit saved one-creature contract now rejects excess targets before rolling, character/monster resource payment and result application.
- **Shared blockers:** Typed verbal component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **DM limits / verification:** Choose a pull distance up to 10 feet. A failed save deals damage only if the target ends within 5 feet of the unchanged caster. Mapped elevation and checked barriers affect movement. The DM confirms sight, support, other occupants, unmarked terrain and any falling; private targets still use DM resolution. Class/feat interactions, cancellation, reload and two-client outcomes still need the per-spell completion matrix, beyond a supported-result claim. Older saved recipes and already-paid legacy packets retain their declared targeting; they are not silently migrated to the new count contract.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js), [spells/spellTargetLimits.js](../../spells/spellTargetLimits.js), [spells/spellOutcomeProtocol.js](../../spells/spellOutcomeProtocol.js), [combat/characterCombatCommands.js](../../combat/characterCombatCommands.js), [combat/monsterSpellcasting.js](../../combat/monsterSpellcasting.js). Catalog selector: `getDefaultSpellById("lightning-lure")`.

### Mind Sliver — Partial

- **Present:** An executable save-damage result recipe is present in the shared public casting/result engine. Psychic save damage and a next-saving-throw d4 penalty share saved, one-use consumption and duration rules. An explicit saved one-creature contract now rejects excess targets before rolling, character/monster resource payment and result application.
- **Missing mechanics:** Use the casting physical monster token's turn for caster-anchored riders; another caster using the same library template can currently advance the shared counter and end this effect early.
- **Shared blockers:** Typed verbal component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path. Durable turn/event/expiry processing after all DM clients disconnect is unfinished.
- **DM limits / verification:** A failed Intelligence save applies psychic damage and a 1d4 penalty on the next saving throw together. The first actual save consumes the penalty; it ends after the caster’s next turn, or after six campaign seconds outside combat. Recorded saves, repeat and damage saves, and concentration saves share consumption rules. The DM confirms sight and unmodeled circumstances; private targets require DM resolution. Class/feat interactions, cancellation, reload and two-client outcomes still need the per-spell completion matrix, beyond a supported-result claim. Older saved recipes and already-paid legacy packets retain their declared targeting; they are not silently migrated to the new count contract.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js), [combat/attackRolls.js](../../combat/attackRolls.js), [combat/savingThrowConsumption.js](../../combat/savingThrowConsumption.js), [spells/spellTargetLimits.js](../../spells/spellTargetLimits.js), [spells/spellOutcomeProtocol.js](../../spells/spellOutcomeProtocol.js), [combat/characterCombatCommands.js](../../combat/characterCombatCommands.js), [combat/monsterSpellcasting.js](../../combat/monsterSpellcasting.js), [combat/spellTurnClock.js](../../combat/spellTurnClock.js), [effects/effectDuration.js](../../effects/effectDuration.js). Catalog selector: `getDefaultSpellById("mind-sliver")`.

### Poison Spray — Partial

- **Present:** An executable save-damage result recipe is present in the shared public casting/result engine. Constitution-save poison damage and character-level scaling are configured in the existing defense-aware result pipeline. An explicit saved one-creature contract now rejects excess targets before rolling, character/monster resource payment and result application.
- **Shared blockers:** Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **DM limits / verification:** Class/feat interactions, cancellation, reload and two-client outcomes still need the per-spell completion matrix, beyond a supported-result claim. Older saved recipes and already-paid legacy packets retain their declared targeting; they are not silently migrated to the new count contract.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js), [spells/spellTargetLimits.js](../../spells/spellTargetLimits.js), [spells/spellOutcomeProtocol.js](../../spells/spellOutcomeProtocol.js), [combat/characterCombatCommands.js](../../combat/characterCombatCommands.js), [combat/monsterSpellcasting.js](../../combat/monsterSpellcasting.js). Catalog selector: `getDefaultSpellById("poison-spray")`.

### Primal Savagery — Partial

- **Present:** An executable attack-damage result recipe is present in the shared public casting/result engine. The melee spell attack uses acid damage with character-level scaling. An explicit saved one-creature contract now rejects excess targets before rolling, character/monster resource payment and result application.
- **Shared blockers:** Typed somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **DM limits / verification:** Class/feat interactions, cancellation, reload and two-client outcomes still need the per-spell completion matrix, beyond a supported-result claim. Older saved recipes and already-paid legacy packets retain their declared targeting; they are not silently migrated to the new count contract.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js), [spells/spellTargetLimits.js](../../spells/spellTargetLimits.js), [spells/spellOutcomeProtocol.js](../../spells/spellOutcomeProtocol.js), [combat/characterCombatCommands.js](../../combat/characterCombatCommands.js), [combat/monsterSpellcasting.js](../../combat/monsterSpellcasting.js). Catalog selector: `getDefaultSpellById("primal-savagery")`.

### Ray of Frost — Partial

- **Present:** An executable attack-damage result recipe is present in the shared public casting/result engine. Cold ranged-hit damage and the ten-foot speed penalty use a saved rider ending at the caster’s turn. An explicit saved one-creature contract now rejects excess targets before rolling, character/monster resource payment and result application.
- **Missing mechanics:** Use the casting physical monster token's turn for caster-anchored riders; another caster using the same library template can currently advance the shared counter and end this effect early.
- **Shared blockers:** Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path. Durable turn/event/expiry processing after all DM clients disconnect is unfinished.
- **DM limits / verification:** Class/feat interactions, cancellation, reload and two-client outcomes still need the per-spell completion matrix, beyond a supported-result claim. Older saved recipes and already-paid legacy packets retain their declared targeting; they are not silently migrated to the new count contract.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js), [combat/attackRolls.js](../../combat/attackRolls.js), [combat/savingThrowConsumption.js](../../combat/savingThrowConsumption.js), [spells/spellTargetLimits.js](../../spells/spellTargetLimits.js), [spells/spellOutcomeProtocol.js](../../spells/spellOutcomeProtocol.js), [combat/characterCombatCommands.js](../../combat/characterCombatCommands.js), [combat/monsterSpellcasting.js](../../combat/monsterSpellcasting.js), [combat/spellTurnClock.js](../../combat/spellTurnClock.js), [effects/effectDuration.js](../../effects/effectDuration.js). Catalog selector: `getDefaultSpellById("ray-of-frost")`.

### Sacred Flame — Partial

- **Present:** An executable save-damage result recipe is present in the shared public casting/result engine. Radiant Dexterity-save damage and character-level scaling are configured. An explicit saved one-creature contract now rejects excess targets before rolling, character/monster resource payment and result application.
- **Missing mechanics:** Declare and verify the no-cover-benefit saving-throw exception; it is not represented in the recipe.
- **Shared blockers:** Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **DM limits / verification:** Class/feat interactions, cancellation, reload and two-client outcomes still need the per-spell completion matrix, beyond a supported-result claim. Older saved recipes and already-paid legacy packets retain their declared targeting; they are not silently migrated to the new count contract.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js), [spells/spellTargetLimits.js](../../spells/spellTargetLimits.js), [spells/spellOutcomeProtocol.js](../../spells/spellOutcomeProtocol.js), [combat/characterCombatCommands.js](../../combat/characterCombatCommands.js), [combat/monsterSpellcasting.js](../../combat/monsterSpellcasting.js). Catalog selector: `getDefaultSpellById("sacred-flame")`.

### Sapping Sting — Partial

- **Present:** An executable save-damage + condition-on-save result recipe is present in the shared public casting/result engine. Necrotic save damage and prone on a failed save use the shared condition system. An explicit saved one-creature contract now rejects excess targets before rolling, character/monster resource payment and result application.
- **Shared blockers:** Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path. Durable turn/event/expiry processing after all DM clients disconnect is unfinished.
- **DM limits / verification:** Class/feat interactions, cancellation, reload and two-client outcomes still need the per-spell completion matrix, beyond a supported-result claim. Older saved recipes and already-paid legacy packets retain their declared targeting; they are not silently migrated to the new count contract.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js), [spells/spellTargetLimits.js](../../spells/spellTargetLimits.js), [spells/spellOutcomeProtocol.js](../../spells/spellOutcomeProtocol.js), [combat/characterCombatCommands.js](../../combat/characterCombatCommands.js), [combat/monsterSpellcasting.js](../../combat/monsterSpellcasting.js). Catalog selector: `getDefaultSpellById("sapping-sting")`.

### Shocking Grasp — Partial

- **Present:** An executable attack-damage result recipe is present in the shared public casting/result engine. Lightning melee-hit damage and a reaction-restriction rider exist; its timing and metal-armor rule are listed below for correction. An explicit saved one-creature contract now rejects excess targets before rolling, character/monster resource payment and result application.
- **Missing mechanics:** Resolve the catalog/recipe timing mismatch: the catalog ends reaction denial at the target’s next turn, while the rider uses the caster’s next turn. Make any house-rule choice visible. Check known metal armor or obtain an explicit DM ruling for the attack advantage; current guidance leaves this manual. Use the casting physical monster token's turn for caster-anchored riders; another caster using the same library template can currently advance the shared counter and end this effect early.
- **Shared blockers:** Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path. Durable turn/event/expiry processing after all DM clients disconnect is unfinished.
- **DM limits / verification:** Advantage against metal armor remains DM adjudication. Class/feat interactions, cancellation, reload and two-client outcomes still need the per-spell completion matrix, beyond a supported-result claim. Older saved recipes and already-paid legacy packets retain their declared targeting; they are not silently migrated to the new count contract.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js), [combat/attackRolls.js](../../combat/attackRolls.js), [combat/savingThrowConsumption.js](../../combat/savingThrowConsumption.js), [spells/spellTargetLimits.js](../../spells/spellTargetLimits.js), [spells/spellOutcomeProtocol.js](../../spells/spellOutcomeProtocol.js), [combat/characterCombatCommands.js](../../combat/characterCombatCommands.js), [combat/monsterSpellcasting.js](../../combat/monsterSpellcasting.js), [combat/spellTurnClock.js](../../combat/spellTurnClock.js), [effects/effectDuration.js](../../effects/effectDuration.js). Catalog selector: `getDefaultSpellById("shocking-grasp")`.

### Sword Burst — Partial

- **Present:** An executable save-damage result recipe is present in the shared public casting/result engine. The self-centered five-foot save area and character-level force damage are configured.
- **Missing mechanics:** Enforce and test the catalog’s other-creature exclusion through preview, capture and results; the current catalog entry has excludeCaster=false.
- **Shared blockers:** Typed verbal component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **DM limits / verification:** Class/feat interactions, cancellation, reload and two-client outcomes still need the per-spell completion matrix, beyond a supported-result claim.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js). Catalog selector: `getDefaultSpellById("sword-burst")`.

### Thunderclap — Partial

- **Present:** An executable save-damage result recipe is present in the shared public casting/result engine. The self-centered five-foot save area and character-level thunder damage are configured.
- **Missing mechanics:** Enforce and test the catalog’s other-creature exclusion through preview, capture and results; the current catalog entry has excludeCaster=false. Record the audible-100-foot event for hearing-dependent consequences when that scene information is available.
- **Shared blockers:** Typed somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **DM limits / verification:** Class/feat interactions, cancellation, reload and two-client outcomes still need the per-spell completion matrix, beyond a supported-result claim.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js). Catalog selector: `getDefaultSpellById("thunderclap")`.

### Toll the Dead — Partial

- **Present:** An executable save-damage result recipe is present in the shared public casting/result engine. Fresh target HP selects between separately saved d8/d12 damage components after the Wisdom save. An explicit saved one-creature contract now rejects excess targets before rolling, character/monster resource payment and result application.
- **Shared blockers:** Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **DM limits / verification:** Class/feat interactions, cancellation, reload and two-client outcomes still need the per-spell completion matrix, beyond a supported-result claim. Older saved recipes and already-paid legacy packets retain their declared targeting; they are not silently migrated to the new count contract.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js), [spells/spellTargetLimits.js](../../spells/spellTargetLimits.js), [spells/spellOutcomeProtocol.js](../../spells/spellOutcomeProtocol.js), [combat/characterCombatCommands.js](../../combat/characterCombatCommands.js), [combat/monsterSpellcasting.js](../../combat/monsterSpellcasting.js). Catalog selector: `getDefaultSpellById("toll-the-dead")`.

### Vicious Mockery — Partial

- **Present:** An executable save-damage result recipe is present in the shared public casting/result engine. Psychic save damage and a consumed next-attack disadvantage rider are present. An explicit saved one-creature contract now rejects excess targets before rolling, character/monster resource payment and result application.
- **Missing mechanics:** Require that the target can hear the caster, with an explicit decision for unknown hearing/silence facts; the current recipe has no hearing-eligibility contract. Use the affected physical monster token's turn for timed rider expiration; another monster using the same library template can currently advance the shared counter and end this effect early.
- **Shared blockers:** Typed verbal component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path. Durable turn/event/expiry processing after all DM clients disconnect is unfinished.
- **DM limits / verification:** Class/feat interactions, cancellation, reload and two-client outcomes still need the per-spell completion matrix, beyond a supported-result claim. Older saved recipes and already-paid legacy packets retain their declared targeting; they are not silently migrated to the new count contract.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js), [combat/attackRolls.js](../../combat/attackRolls.js), [combat/savingThrowConsumption.js](../../combat/savingThrowConsumption.js), [spells/spellTargetLimits.js](../../spells/spellTargetLimits.js), [spells/spellOutcomeProtocol.js](../../spells/spellOutcomeProtocol.js), [combat/characterCombatCommands.js](../../combat/characterCombatCommands.js), [combat/monsterSpellcasting.js](../../combat/monsterSpellcasting.js), [combat/spellTurnClock.js](../../combat/spellTurnClock.js), [effects/effectDuration.js](../../effects/effectDuration.js). Catalog selector: `getDefaultSpellById("vicious-mockery")`.

### Word of Radiance — Partial

- **Present:** An executable save-damage result recipe is present in the shared public casting/result engine. The five-foot area and character-level Constitution-save radiant damage are configured.
- **Missing mechanics:** Bind the caster’s chosen subset of creatures within five feet to the saved result; the current profile has no explicit creature-selection contract.
- **Shared blockers:** Typed verbal/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **DM limits / verification:** Class/feat interactions, cancellation, reload and two-client outcomes still need the per-spell completion matrix, beyond a supported-result claim.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js). Catalog selector: `getDefaultSpellById("word-of-radiance")`.

## Weapon and hit riders

### Booming Blade — Not started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Missing mechanics:** Link the priced melee weapon, its normal attack/damage, separate level scaling and the once-only willing-movement trigger/expiry; do not apply damage simply on casting.
- **Shared blockers:** Typed somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("booming-blade")`.

### Green-Flame Blade — Not started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Missing mechanics:** Link one qualifying weapon attack, primary weapon damage, the chosen adjacent secondary creature, original casting ability and independent scaling.
- **Shared blockers:** Typed somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("green-flame-blade")`.

### Magic Stone — Not started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Missing mechanics:** Track one to three pebbles and their consumption/recast/expiry, and preserve the original caster’s statistics when another creature attacks. Complete the later-attack range/damage declaration before enabling it.
- **Shared blockers:** Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("magic-stone")`.

### Shillelagh — Not started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Missing mechanics:** Bind a held club/quarterstaff, original casting ability, d8 damage and magical-weapon flag; end on dropping, recasting or expiry.
- **Shared blockers:** Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("shillelagh")`.

## Persistent areas and turn triggers

### Create Bonfire — Partial

- **Present:** An executable recurring-area result recipe is present in the shared public casting/result engine. The saved cube, concentration lifetime and appearance/entry/end-turn damage triggers already use the recurring-area engine.
- **Missing mechanics:** Verify ground-supported placement and the appearance/entry/end-turn event sequence after disconnects; autonomous recovery still depends on a connected DM.
- **Shared blockers:** Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path. Durable turn/event/expiry processing after all DM clients disconnect is unfinished. Automatic whole-cast processing still needs grouped handling beyond 24 targets.
- **DM limits / verification:** Class/feat interactions, cancellation, reload and two-client outcomes still need the per-spell completion matrix, beyond a supported-result claim.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js). Catalog selector: `getDefaultSpellById("create-bonfire")`.

## Repeated actions and delayed damage

### Produce Flame — Not started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Missing mechanics:** Track the held flame/light, optional initial or later ranged attack, 30-foot attack range and scaling; hurling, recasting, action dismissal or expiry must remove the flame.
- **Shared blockers:** Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("produce-flame")`.

## Healing and restoration

### Spare the Dying — Partial

- **Present:** An executable stabilization result recipe is present in the shared public casting/result engine. Known eligible living zero-HP creatures stabilize without healing or removing unconsciousness; saved death-save counters reset and known exclusions are checked. An explicit saved one-creature contract now rejects excess targets before rolling, character/monster resource payment and result application.
- **Missing mechanics:** Finish stable-state ordinary death-save/natural-recovery handling, including the recorded 1d4-hour recovery rule; current recipe guidance leaves those steps to the DM.
- **Shared blockers:** Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **DM limits / verification:** Stabilization does not restore HP or remove unconsciousness. The DM tracks ordinary death saves and the 1d4-hour natural recovery rule. Private/unlinked targets and active forms require DM review. Class/feat interactions, cancellation, reload and two-client outcomes still need the per-spell completion matrix, beyond a supported-result claim. Older saved recipes and already-paid legacy packets retain their declared targeting; they are not silently migrated to the new count contract.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js), [spells/spellTargetLimits.js](../../spells/spellTargetLimits.js), [spells/spellOutcomeProtocol.js](../../spells/spellOutcomeProtocol.js), [combat/characterCombatCommands.js](../../combat/characterCombatCommands.js), [combat/monsterSpellcasting.js](../../combat/monsterSpellcasting.js). Catalog selector: `getDefaultSpellById("spare-the-dying")`.

## Bonuses and defenses

### Blade Ward — Not started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Missing mechanics:** Apply weapon-attack-only bludgeoning/piercing/slashing resistance until the end of the caster’s next turn.
- **Shared blockers:** Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("blade-ward")`.

### Friends — Not started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Missing mechanics:** Bind one nonhostile creature and qualifying Charisma checks; end concentration correctly and record the target’s awareness/hostility ruling without inventing its reaction.
- **Shared blockers:** Typed somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("friends")`.

### Guidance — Not started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Missing mechanics:** Apply a willing-touch, optional one-use d4 ability-check benefit, support the before/after-roll choice, and end it on use/concentration/expiry.
- **Shared blockers:** Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("guidance")`.

### Resistance — Not started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Missing mechanics:** Apply a willing-touch, optional one-use d4 saving-throw benefit with before/after-roll choice, and end it on use/concentration/expiry.
- **Shared blockers:** Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("resistance")`.

### True Strike — Not started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Missing mechanics:** Bind the chosen target and next-turn activation; give advantage only on the caster’s first qualifying next-turn attack, then consume/end on concentration/expiry.
- **Shared blockers:** Typed somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("true-strike")`.

## Movement and teleportation

### Gust — Not started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Missing mechanics:** Implement the creature-size/Strength-save/push mode, unattended-light-object mode and harmless-air mode with correct spatial checks.
- **Shared blockers:** Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("gust")`.

## Illusions and disguises

### Minor Illusion — Partial

- **Present:** A public image/sound declaration, DM review/decision, duration record and manual end/expiry workflow already exist.
- **Missing mechanics:** End the previous same-caster illusion on recast and bind action-cost dismissal to the actual caster; the generic record currently offers DM end/expiry rather than those spell-specific rules.
- **Shared blockers:** Typed somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("minor-illusion")`.

## Information and communication

### Encode Thoughts — DM-guided

- **Present:** A public guided declaration captures the rules, source/resource and intent; DM review/decisions are recorded, with end/cancel and applicable timed/concentration cleanup.
- **Shared blockers:** Typed somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **DM limits / verification:** The DM supplies memory/idea contents and manages the thought strand as a story object; secret contents must not be written into the public decision summary. No automatic inventory transfer or mind reading is claimed.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("encode-thoughts")`.

### Message — DM-guided

- **Present:** A public guided declaration captures the rules, source/resource and intent; DM review/decisions are recorded, with end/cancel and applicable timed/concentration cleanup.
- **Shared blockers:** Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **DM limits / verification:** The DM confirms range, familiarity when relevant, silence and the listed barrier materials, and delivers the whisper/reply privately. A shared public summary is not a private message channel.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("message")`.

## Objects, terrain, and creation

### Control Flames — Not started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Missing mechanics:** Implement nonmagical-flame/cube eligibility, the selected fuel/light/extinguish/shape mode, its duration and the catalog’s three-ongoing-effect cap.
- **Shared blockers:** Typed somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("control-flames")`.

### Dancing Lights — Not started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Missing mechanics:** Create/control up to four dim lights or the combined form, enforce light separation/range and bonus-action movement, and remove them on concentration/range/expiry.
- **Shared blockers:** Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("dancing-lights")`.

### Druidcraft — Partial

- **Present:** Harmless sensory, plant and weather descriptions can already be declared and recorded through the guided workflow.
- **Missing mechanics:** Capture the selected effect mode and its cleanup: the weather sign lasts one round although the outer catalog duration is Instantaneous. Bind any candle/flame or plant-state change to its actual object, keeping the weather answer and harmless description as DM judgments.
- **Shared blockers:** Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("druidcraft")`.

### Light — Not started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Missing mechanics:** Bind the touched object and size limit, bright/dim radii/color, opaque covering, hostile-holder save and recast/action-dismissal/expiry cleanup.
- **Shared blockers:** Typed verbal/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("light")`.

### Mage Hand — Not started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Missing mechanics:** Track the hand’s location, 30-foot control action/range, allowed interactions and ten-pound/no-attack/no-magic-item limits; clean up on range/recast/dismissal/expiry.
- **Shared blockers:** Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("mage-hand")`.

### Mending — DM-guided

- **Present:** A public guided declaration captures the rules, source/resource and intent; DM review/decisions are recorded, with end/cancel and applicable timed/concentration cleanup. The timed-casting and guided-decision actor paths preserve native database values rather than copying the actor through JSON or structuredClone.
- **Shared blockers:** Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **DM limits / verification:** The DM confirms a single eligible break/tear, its one-foot limit and the absence of restored magic. Physical repair is a recorded ruling, not automatic creature healing; the one-minute cast uses the shared timed-casting path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [combat/longCasting.js](../../combat/longCasting.js). Catalog selector: `getDefaultSpellById("mending")`.

### Mold Earth — Not started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Missing mechanics:** Implement the cube/material/mode choices, excavation versus surface changes, temporary terrain and the two-ongoing-effect cap; resolve ambiguous abbreviated rule text before enabling physical changes.
- **Shared blockers:** Typed somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("mold-earth")`.

### Prestidigitation — Partial

- **Present:** The narrative trick can be declared and recorded; the current one-hour outer duration is not a complete mode implementation.
- **Missing mechanics:** Represent the instantaneous, one-hour and end-of-next-turn modes separately; the outer one-hour duration cannot describe all of them. Track at most three ongoing effects, action-cost dismissal and world-object changes without creating fictional automatic story outcomes.
- **Shared blockers:** Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("prestidigitation")`.

### Shape Water — Not started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Missing mechanics:** Implement cube/mode choices, movement/appearance/freezing eligibility, the no-creature freezing check and two-ongoing-effect duration/cleanup.
- **Shared blockers:** Typed somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("shape-water")`.

### Thaumaturgy — Partial

- **Present:** Harmless wonders can be declared and recorded with a timed DM decision; active-effect counting/dismissal is not yet spell-specific.
- **Missing mechanics:** Track the selected instantaneous or one-minute mode, the three-ongoing-effect limit and action-cost dismissal.
- **Shared blockers:** Typed verbal component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("thaumaturgy")`.


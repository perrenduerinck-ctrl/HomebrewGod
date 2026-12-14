# Level 8 completion checklist

[All milestones](../SPELL_LEVEL_MILESTONES.md) · 16 spells · Complete: 0 / Partial: 2 / DM-guided: 0 / Not started: 14

Every entry comes from the actual catalog and reviewed execution profile. Shared support is retained. No supported recipe is treated as full completion.

## Immediate damage

### Feeblemind — Not started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Missing mechanics:** Implement the actual damage targeting, defenses, scaling and listed secondary branches in an executable recipe.
- **Shared blockers:** Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("feeblemind")`.

### Sunburst — Partial

- **Present:** An executable save-damage + condition-on-save result recipe is present in the shared public casting/result engine.
- **Shared blockers:** Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path. Durable turn/event/expiry processing after all DM clients disconnect is unfinished.
- **DM limits / verification:** Creature damage, initial undead/ooze save disadvantage, one-minute blindness and end-turn Constitution saves are supported. Spell-created darkness is a retained guided secondary task; map lighting is not edited automatically. Larger groups and private targets still need DM resolution.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js). Catalog selector: `getDefaultSpellById("sunburst")`.

## Persistent areas and turn triggers

### Earthquake — Not started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Missing mechanics:** Implement the exact area, affected-creature policy, appearance/entry/turn/exit triggers, damage/conditions and area cleanup.
- **Shared blockers:** Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("earthquake")`.

### Incendiary Cloud — Partial

- **Present:** An executable recurring-area result recipe is present in the shared public casting/result engine.
- **Shared blockers:** Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path. Durable turn/event/expiry processing after all DM clients disconnect is unfinished. Automatic whole-cast processing still needs grouped handling beyond 24 targets.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js). Catalog selector: `getDefaultSpellById("incendiary-cloud")`.

## Conditions and creature control

### Antipathy/Sympathy — Not started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Missing mechanics:** Implement the actual target eligibility, saves/contests, behavior restrictions and repeat/ending rules.
- **Shared blockers:** Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("antipathy-sympathy")`.

### Dominate Monster — Not started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Missing mechanics:** Implement the actual target eligibility, saves/contests, behavior restrictions and repeat/ending rules.
- **Shared blockers:** Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("dominate-monster")`.

### Maze — Not started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Missing mechanics:** Implement the actual target eligibility, saves/contests, behavior restrictions and repeat/ending rules.
- **Shared blockers:** Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("maze")`.

### Power Word Stun — Not started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Missing mechanics:** Implement the actual target eligibility, saves/contests, behavior restrictions and repeat/ending rules.
- **Shared blockers:** Typed verbal component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("power-word-stun")`.

## Bonuses and defenses

### Glibness — Not started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Missing mechanics:** Implement the actual bonuses/defenses, qualifying rolls/damage, consumption/stacking and ending rules.
- **Shared blockers:** Typed verbal component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("glibness")`.

### Mind Blank — Not started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Missing mechanics:** Implement the actual bonuses/defenses, qualifying rolls/damage, consumption/stacking and ending rules.
- **Shared blockers:** Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("mind-blank")`.

## Protective and healing auras

### Antimagic Field — Not started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Missing mechanics:** Implement moving membership, exclusions, qualifying events/modifiers and cleanup.
- **Shared blockers:** Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("antimagic-field")`.

### Holy Aura — Not started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Missing mechanics:** Implement moving membership, exclusions, qualifying events/modifiers and cleanup.
- **Shared blockers:** Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("holy-aura")`.

## Creature transformations

### Animal Shapes — Not started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Missing mechanics:** Implement form eligibility, retained/replaced statistics, HP/resource interactions and restoration.
- **Shared blockers:** Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("animal-shapes")`.

## Objects, terrain, and creation

### Control Weather — Not started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Missing mechanics:** Implement the actual objects/terrain/light, mode limits, persistence and cleanup.
- **Shared blockers:** Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("control-weather")`.

### Demiplane — Not started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Missing mechanics:** Implement the actual objects/terrain/light, mode limits, persistence and cleanup.
- **Shared blockers:** Typed somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("demiplane")`.

## Special rule sequences

### Clone — Not started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Missing mechanics:** Implement the stated mechanical sequence, exceptions and cleanup; keep genuine narrative outcomes DM-guided.
- **Shared blockers:** Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("clone")`.


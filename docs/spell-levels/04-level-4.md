# Level 4 completion checklist

[All milestones](../SPELL_LEVEL_MILESTONES.md) · 39 spells · Complete: 0 / Partial: 7 / DM-guided: 1 / Not started: 31

Every entry comes from the actual catalog and reviewed execution profile. Shared support is retained. No supported recipe is treated as full completion.

## Immediate damage

### Blight — Partial

- **Present:** An executable save-damage result recipe is present in the shared public casting/result engine.
- **Shared blockers:** Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **DM limits / verification:** Creature damage uses current type rules; plant objects use the explicitly selected guided mode. The DM resolves object saves and changes; no object HP is changed automatically.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js). Catalog selector: `getDefaultSpellById("blight")`.

### Ice Storm — Partial

- **Present:** An executable save-damage result recipe is present in the shared public casting/result engine.
- **Shared blockers:** Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **DM limits / verification:** Creature saves and mixed bludgeoning/cold damage are supported, with additional bludgeoning dice at higher slots. The DM confirms the mapped ground surface and elevation before damage and difficult terrain resolve together. Ground movement uses center-path distances; overlapping difficult terrain does not stack and crawling adds its cost. Other surfaces, unusual footprints and private targets require DM review.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js). Catalog selector: `getDefaultSpellById("ice-storm")`.

## Weapon and hit riders

### Staggering Smite — Not started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Missing mechanics:** Implement weapon/item linkage, hit or later triggers, original casting statistics, consumption and end/unequip/recast cleanup.
- **Shared blockers:** Typed verbal component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("staggering-smite")`.

## Persistent areas and turn triggers

### Black Tentacles — Not started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Missing mechanics:** Implement the exact area, affected-creature policy, appearance/entry/turn/exit triggers, damage/conditions and area cleanup.
- **Shared blockers:** Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("black-tentacles")`.

### Guardian of Faith — Not started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Missing mechanics:** Implement the exact area, affected-creature policy, appearance/entry/turn/exit triggers, damage/conditions and area cleanup.
- **Shared blockers:** Typed verbal component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("guardian-of-faith")`.

### Wall of Fire — Not started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Missing mechanics:** Implement the exact area, affected-creature policy, appearance/entry/turn/exit triggers, damage/conditions and area cleanup.
- **Shared blockers:** Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("wall-of-fire")`.

## Repeated actions and delayed damage

### Faithful Hound — Not started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Missing mechanics:** Implement the continuing entity/effect, later action costs, repeat attacks/saves and duration/concentration cleanup.
- **Shared blockers:** Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("faithful-hound")`.

### Grasping Vine — Not started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Missing mechanics:** Implement the continuing entity/effect, later action costs, repeat attacks/saves and duration/concentration cleanup.
- **Shared blockers:** Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("grasping-vine")`.

### Phantasmal Killer — Not started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Missing mechanics:** Implement the continuing entity/effect, later action costs, repeat attacks/saves and duration/concentration cleanup.
- **Shared blockers:** Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("phantasmal-killer")`.

## Conditions and creature control

### Banishment — Not started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Missing mechanics:** Implement the actual target eligibility, saves/contests, behavior restrictions and repeat/ending rules.
- **Shared blockers:** Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("banishment")`.

### Compulsion — Not started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Missing mechanics:** Implement the actual target eligibility, saves/contests, behavior restrictions and repeat/ending rules.
- **Shared blockers:** Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("compulsion")`.

### Confusion — Not started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Missing mechanics:** Implement the actual target eligibility, saves/contests, behavior restrictions and repeat/ending rules.
- **Shared blockers:** Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("confusion")`.

### Dominate Beast — Not started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Missing mechanics:** Implement the actual target eligibility, saves/contests, behavior restrictions and repeat/ending rules.
- **Shared blockers:** Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("dominate-beast")`.

### Resilient Sphere — Not started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Missing mechanics:** Implement the actual target eligibility, saves/contests, behavior restrictions and repeat/ending rules.
- **Shared blockers:** Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("resilient-sphere")`.

## Bonuses and defenses

### Death Ward — Not started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Missing mechanics:** Implement the actual bonuses/defenses, qualifying rolls/damage, consumption/stacking and ending rules.
- **Shared blockers:** Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("death-ward")`.

### Freedom of Movement — Not started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Missing mechanics:** Implement the actual bonuses/defenses, qualifying rolls/damage, consumption/stacking and ending rules.
- **Shared blockers:** Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("freedom-of-movement")`.

### Greater Invisibility — Partial

- **Present:** An executable condition-always result recipe is present in the shared public casting/result engine.
- **Shared blockers:** Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path. Durable turn/event/expiry processing after all DM clients disconnect is unfinished.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js). Catalog selector: `getDefaultSpellById("greater-invisibility")`.

### Stoneskin — Not started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Missing mechanics:** Implement the actual bonuses/defenses, qualifying rolls/damage, consumption/stacking and ending rules.
- **Shared blockers:** Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("stoneskin")`.

## Protective and healing auras

### Aura of Life — Not started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Missing mechanics:** Implement moving membership, exclusions, qualifying events/modifiers and cleanup.
- **Shared blockers:** Typed verbal component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("aura-of-life")`.

### Aura of Purity — Not started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Missing mechanics:** Implement moving membership, exclusions, qualifying events/modifiers and cleanup.
- **Shared blockers:** Typed verbal component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("aura-of-purity")`.

## Reactive damage

### Fire Shield — Not started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Missing mechanics:** Implement qualifying incoming-hit events, retaliation amounts and ordering with defenses/expiry.
- **Shared blockers:** Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("fire-shield")`.

## Movement and teleportation

### Dimension Door — Not started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Missing mechanics:** Implement actual destination/path/distance, passengers, movement modes and ending behavior.
- **Shared blockers:** Typed verbal component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("dimension-door")`.

## Summons and companions

### Conjure Minor Elementals — Not started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Missing mechanics:** Implement creature selection/stat blocks, quantity, placement, authority, initiative/actions and cleanup.
- **Shared blockers:** Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("conjure-minor-elementals")`.

### Conjure Woodland Beings — Not started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Missing mechanics:** Implement creature selection/stat blocks, quantity, placement, authority, initiative/actions and cleanup.
- **Shared blockers:** Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("conjure-woodland-beings")`.

### Giant Insect — Not started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Missing mechanics:** Implement creature selection/stat blocks, quantity, placement, authority, initiative/actions and cleanup.
- **Shared blockers:** Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("giant-insect")`.

### Summon Aberration — Not started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Missing mechanics:** Implement creature selection/stat blocks, quantity, placement, authority, initiative/actions and cleanup.
- **Shared blockers:** Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("summon-aberration")`.

### Summon Construct — Not started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Missing mechanics:** Implement creature selection/stat blocks, quantity, placement, authority, initiative/actions and cleanup.
- **Shared blockers:** Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("summon-construct")`.

### Summon Elemental — Not started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Missing mechanics:** Implement creature selection/stat blocks, quantity, placement, authority, initiative/actions and cleanup.
- **Shared blockers:** Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("summon-elemental")`.

## Creature transformations

### Polymorph — Partial

- **Present:** An executable transform-save result recipe is present in the shared public casting/result engine.
- **Shared blockers:** Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js). Catalog selector: `getDefaultSpellById("polymorph")`.

## Illusions and disguises

### Hallucinatory Terrain — DM-guided

- **Present:** A public guided declaration captures the rules, source/resource and intent; DM review/decisions are recorded, with end/cancel and applicable timed/concentration cleanup.
- **Shared blockers:** Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **DM limits / verification:** The DM judges appearance, touch and disbelief in the declared natural-terrain cube. The record does not change real tactile terrain or automatically determine what every observer believes.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("hallucinatory-terrain")`.

## Information and communication

### Arcane Eye — Partial

- **Present:** The shared guided declaration, source/resource snapshot, DM decision and duration/end records are available; the listed mechanical branches remain incomplete.
- **Missing mechanics:** Track the sensor, 30-foot darkvision and move-action range/opening/plane restrictions, with protected observations.
- **Shared blockers:** Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("arcane-eye")`.

### Divination — Partial

- **Present:** The shared guided declaration, source/resource snapshot, DM decision and duration/end records are available; the listed mechanical branches remain incomplete.
- **Missing mechanics:** Track the cumulative secret repeat-cast chance until long rest; preserve the truthful narrative reply as a DM ruling.
- **Shared blockers:** Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("divination")`.

### Locate Creature — Partial

- **Present:** The shared guided declaration, source/resource snapshot, DM decision and duration/end records are available; the listed mechanical branches remain incomplete.
- **Missing mechanics:** Track the known creature/kind, movement direction, changed-form exclusion and ten-foot running-water barrier.
- **Shared blockers:** Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("locate-creature")`.

## Objects, terrain, and creation

### Control Water — Not started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Missing mechanics:** Implement the actual objects/terrain/light, mode limits, persistence and cleanup.
- **Shared blockers:** Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("control-water")`.

### Fabricate — Not started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Missing mechanics:** Implement the actual objects/terrain/light, mode limits, persistence and cleanup.
- **Shared blockers:** Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("fabricate")`.

### Secret Chest — Not started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Missing mechanics:** Implement the actual objects/terrain/light, mode limits, persistence and cleanup.
- **Shared blockers:** Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("secret-chest")`.

### Stone Shape — Not started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Missing mechanics:** Implement the actual objects/terrain/light, mode limits, persistence and cleanup.
- **Shared blockers:** Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("stone-shape")`.

## Wards and delayed triggers

### Private Sanctum — Not started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Missing mechanics:** Implement stored trigger conditions, event evaluation, repeat/one-shot effects and end/dispelling cleanup.
- **Shared blockers:** Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("private-sanctum")`.

## Special rule sequences

### Elemental Bane — Not started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Missing mechanics:** Implement the stated mechanical sequence, exceptions and cleanup; keep genuine narrative outcomes DM-guided.
- **Shared blockers:** Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("elemental-bane")`.


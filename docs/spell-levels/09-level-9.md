# Level 9 completion checklist

[All milestones](../SPELL_LEVEL_MILESTONES.md) · 15 spells · Complete: 0 / Partial: 2 / DM-guided: 0 / Not started: 13

Every entry comes from the actual catalog and reviewed execution profile. Shared support is retained. No supported recipe is treated as full completion.

## Immediate damage

### Meteor Swarm — Not started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Missing mechanics:** Implement the actual damage targeting, defenses, scaling and listed secondary branches in an executable recipe.
- **Shared blockers:** Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("meteor-swarm")`.

## Persistent areas and turn triggers

### Prismatic Wall — Not started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Missing mechanics:** Implement the exact area, affected-creature policy, appearance/entry/turn/exit triggers, damage/conditions and area cleanup.
- **Shared blockers:** Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("prismatic-wall")`.

### Storm of Vengeance — Not started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Missing mechanics:** Implement the exact area, affected-creature policy, appearance/entry/turn/exit triggers, damage/conditions and area cleanup.
- **Shared blockers:** Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("storm-of-vengeance")`.

## Repeated actions and delayed damage

### Weird — Not started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Missing mechanics:** Implement the continuing entity/effect, later action costs, repeat attacks/saves and duration/concentration cleanup.
- **Shared blockers:** Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("weird")`.

## Healing and restoration

### Mass Heal — Partial

- **Present:** An executable healing-pool + restoration result recipe is present in the shared public casting/result engine.
- **Shared blockers:** Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **DM limits / verification:** Private casters and targets use manual DM resolution without a shared automated result. Distribute one 700-point healing pool across selected targets. Tracked blindness and deafness end only for creatures that actually regain HP. Eligible disease-linked HP reductions restore the maximum before healing is allocated. Disease recovery and tracked blindness/deafness apply only to creatures that regain HP. Untracked diseases and causes require a DM decision. Casts beyond the current 24-target limit need grouped DM resolution.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js). Catalog selector: `getDefaultSpellById("mass-heal")`.

## Revival and resurrection

### True Resurrection — Not started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Missing mechanics:** Implement death/body/time/soul eligibility, costs, restored state and recovery penalties.
- **Shared blockers:** Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("true-resurrection")`.

## Conditions and creature control

### Imprisonment — Not started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Missing mechanics:** Implement the actual target eligibility, saves/contests, behavior restrictions and repeat/ending rules.
- **Shared blockers:** Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("imprisonment")`.

### Power Word Kill — Not started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Missing mechanics:** Implement the actual target eligibility, saves/contests, behavior restrictions and repeat/ending rules.
- **Shared blockers:** Typed verbal component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("power-word-kill")`.

## Bonuses and defenses

### Foresight — Not started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Missing mechanics:** Implement the actual bonuses/defenses, qualifying rolls/damage, consumption/stacking and ending rules.
- **Shared blockers:** Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("foresight")`.

## Movement and teleportation

### Astral Projection — Not started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Missing mechanics:** Implement actual destination/path/distance, passengers, movement modes and ending behavior.
- **Shared blockers:** Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("astral-projection")`.

### Gate — Not started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Missing mechanics:** Implement actual destination/path/distance, passengers, movement modes and ending behavior.
- **Shared blockers:** Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("gate")`.

## Creature transformations

### Shapechange — Not started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Missing mechanics:** Implement form eligibility, retained/replaced statistics, HP/resource interactions and restoration.
- **Shared blockers:** Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("shapechange")`.

### True Polymorph — Not started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Missing mechanics:** Implement form eligibility, retained/replaced statistics, HP/resource interactions and restoration.
- **Shared blockers:** Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("true-polymorph")`.

## Special rule sequences

### Time Stop — Not started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Missing mechanics:** Implement the stated mechanical sequence, exceptions and cleanup; keep genuine narrative outcomes DM-guided.
- **Shared blockers:** Typed verbal component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("time-stop")`.

### Wish — Partial

- **Present:** The shared guided declaration, source/resource snapshot, DM decision and duration/end records are available; the listed mechanical branches remain incomplete.
- **Missing mechanics:** Separate spell replication from open-ended wishes and fixed mechanical alternatives. Implement replication requirements/resource exceptions, restoration/resistance/immunity alternatives and recorded rerolls. Track stress damage, Strength reduction/recovery and the permanent re-use risk; the open-ended outcome remains a recorded DM decision.
- **Shared blockers:** Typed verbal component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **Reviewed code:** [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("wish")`.


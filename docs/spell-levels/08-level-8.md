# Level 8 playability checklist

[All milestones](../SPELL_LEVEL_MILESTONES.md) · 16 spells · Not Started: 14 / Partial: 2 / Playable: 0 / Advanced: 0 / Complete: 0

**Playable or better: 0/16 (0.0%). Fully Complete: 0.0%.** DM-guided resolution is allowed; optional enforcement and polish do not block this milestone.

## Immediate damage

### Feeblemind — Not Started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Resolution:** none. Review: pending-level-review.
- **Essential blockers:** No spell-specific playable casting/control/cleanup workflow yet.
- **Deferred automation / optional features:** Implement the actual damage targeting, defenses, scaling and listed secondary branches in an executable recipe. Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("feeblemind")`.

### Sunburst — Partial

- **Present:** An executable save-damage + condition-on-save result recipe is present in the shared public casting/result engine.
- **Resolution:** mixed. Review: pending-level-review.
- **Essential blockers:** Per-spell essential gameplay acceptance remains queued at this spell level; generic recipe/profile evidence is insufficient.
- **Deferred automation / optional features:** Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path. Durable turn/event/expiry processing after all DM clients disconnect is unfinished.
- **DM decisions and limits:** Creature damage, initial undead/ooze save disadvantage, one-minute blindness and end-turn Constitution saves are supported. Spell-created darkness is a retained guided secondary task; map lighting is not edited automatically. Larger groups and private targets still need DM resolution.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | unreviewed | Existing implementation retained; casting needs level-specific acceptance review. |
| targeting | unreviewed | Existing implementation retained; targeting needs level-specific acceptance review. |
| rolls | unreviewed | Existing implementation retained; rolls needs level-specific acceptance review. |
| damageHealing | unreviewed | Existing implementation retained; damageHealing needs level-specific acceptance review. |
| effects | unreviewed | Existing implementation retained; effects needs level-specific acceptance review. |
| resources | unreviewed | Existing implementation retained; resources needs level-specific acceptance review. |
| actionEconomy | unreviewed | Existing implementation retained; actionEconomy needs level-specific acceptance review. |
| duration | unreviewed | Existing implementation retained; duration needs level-specific acceptance review. |
| cleanup | unreviewed | Existing implementation retained; cleanup needs level-specific acceptance review. |
| persistence | unreviewed | Existing implementation retained; persistence needs level-specific acceptance review. |
| dmResolution | unreviewed | Existing implementation retained; dmResolution needs level-specific acceptance review. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js). Catalog selector: `getDefaultSpellById("sunburst")`.

## Persistent areas and turn triggers

### Earthquake — Not Started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Resolution:** none. Review: pending-level-review.
- **Essential blockers:** No spell-specific playable casting/control/cleanup workflow yet.
- **Deferred automation / optional features:** Implement the exact area, affected-creature policy, appearance/entry/turn/exit triggers, damage/conditions and area cleanup. Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("earthquake")`.

### Incendiary Cloud — Partial

- **Present:** An executable recurring-area result recipe is present in the shared public casting/result engine.
- **Resolution:** mixed. Review: pending-level-review.
- **Essential blockers:** Per-spell essential gameplay acceptance remains queued at this spell level; generic recipe/profile evidence is insufficient.
- **Deferred automation / optional features:** Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path. Durable turn/event/expiry processing after all DM clients disconnect is unfinished. Automatic whole-cast processing still needs grouped handling beyond 24 targets.

<details>
<summary>Essential gameplay evidence</summary>

| Requirement | State | Evidence / not-applicable reason |
| --- | --- | --- |
| casting | unreviewed | Existing implementation retained; casting needs level-specific acceptance review. |
| targeting | unreviewed | Existing implementation retained; targeting needs level-specific acceptance review. |
| rolls | unreviewed | Existing implementation retained; rolls needs level-specific acceptance review. |
| damageHealing | unreviewed | Existing implementation retained; damageHealing needs level-specific acceptance review. |
| effects | unreviewed | Existing implementation retained; effects needs level-specific acceptance review. |
| resources | unreviewed | Existing implementation retained; resources needs level-specific acceptance review. |
| actionEconomy | unreviewed | Existing implementation retained; actionEconomy needs level-specific acceptance review. |
| duration | unreviewed | Existing implementation retained; duration needs level-specific acceptance review. |
| cleanup | unreviewed | Existing implementation retained; cleanup needs level-specific acceptance review. |
| persistence | unreviewed | Existing implementation retained; persistence needs level-specific acceptance review. |
| dmResolution | unreviewed | Existing implementation retained; dmResolution needs level-specific acceptance review. |

</details>

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js). Catalog selector: `getDefaultSpellById("incendiary-cloud")`.

## Conditions and creature control

### Antipathy/Sympathy — Not Started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Resolution:** none. Review: pending-level-review.
- **Essential blockers:** No spell-specific playable casting/control/cleanup workflow yet.
- **Deferred automation / optional features:** Implement the actual target eligibility, saves/contests, behavior restrictions and repeat/ending rules. Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("antipathy-sympathy")`.

### Dominate Monster — Not Started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Resolution:** none. Review: pending-level-review.
- **Essential blockers:** No spell-specific playable casting/control/cleanup workflow yet.
- **Deferred automation / optional features:** Implement the actual target eligibility, saves/contests, behavior restrictions and repeat/ending rules. Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("dominate-monster")`.

### Maze — Not Started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Resolution:** none. Review: pending-level-review.
- **Essential blockers:** No spell-specific playable casting/control/cleanup workflow yet.
- **Deferred automation / optional features:** Implement the actual target eligibility, saves/contests, behavior restrictions and repeat/ending rules. Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("maze")`.

### Power Word Stun — Not Started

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("power-word-stun")`.

## Bonuses and defenses

### Glibness — Not Started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Resolution:** none. Review: pending-level-review.
- **Essential blockers:** No spell-specific playable casting/control/cleanup workflow yet.
- **Deferred automation / optional features:** Implement the actual bonuses/defenses, qualifying rolls/damage, consumption/stacking and ending rules. Typed verbal component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("glibness")`.

### Mind Blank — Not Started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Resolution:** none. Review: pending-level-review.
- **Essential blockers:** No spell-specific playable casting/control/cleanup workflow yet.
- **Deferred automation / optional features:** Implement the actual bonuses/defenses, qualifying rolls/damage, consumption/stacking and ending rules. Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("mind-blank")`.

## Protective and healing auras

### Antimagic Field — Not Started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Resolution:** none. Review: pending-level-review.
- **Essential blockers:** No spell-specific playable casting/control/cleanup workflow yet.
- **Deferred automation / optional features:** Implement moving membership, exclusions, qualifying events/modifiers and cleanup. Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("antimagic-field")`.

### Holy Aura — Not Started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Resolution:** none. Review: pending-level-review.
- **Essential blockers:** No spell-specific playable casting/control/cleanup workflow yet.
- **Deferred automation / optional features:** Implement moving membership, exclusions, qualifying events/modifiers and cleanup. Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("holy-aura")`.

## Creature transformations

### Animal Shapes — Not Started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Resolution:** none. Review: pending-level-review.
- **Essential blockers:** No spell-specific playable casting/control/cleanup workflow yet.
- **Deferred automation / optional features:** Implement form eligibility, retained/replaced statistics, HP/resource interactions and restoration. Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("animal-shapes")`.

## Objects, terrain, and creation

### Control Weather — Not Started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Resolution:** none. Review: pending-level-review.
- **Essential blockers:** No spell-specific playable casting/control/cleanup workflow yet.
- **Deferred automation / optional features:** Implement the actual objects/terrain/light, mode limits, persistence and cleanup. Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("control-weather")`.

### Demiplane — Not Started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Resolution:** none. Review: pending-level-review.
- **Essential blockers:** No spell-specific playable casting/control/cleanup workflow yet.
- **Deferred automation / optional features:** Implement the actual objects/terrain/light, mode limits, persistence and cleanup. Typed somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("demiplane")`.

## Special rule sequences

### Clone — Not Started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Resolution:** none. Review: pending-level-review.
- **Essential blockers:** No spell-specific playable casting/control/cleanup workflow yet.
- **Deferred automation / optional features:** Implement the stated mechanical sequence, exceptions and cleanup; keep genuine narrative outcomes DM-guided. Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("clone")`.


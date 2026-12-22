# Level 4 playability checklist

[All milestones](../SPELL_LEVEL_MILESTONES.md) · 39 spells · Not Started: 31 / Partial: 7 / Playable: 1 / Advanced: 0 / Complete: 0

**Playable or better: 1/39 (2.6%). Fully Complete: 0.0%.** DM-guided resolution is allowed; optional enforcement and polish do not block this milestone.

## Immediate damage

### Blight — Partial

- **Present:** An executable save-damage result recipe is present in the shared public casting/result engine.
- **Resolution:** mixed. Review: pending-level-review.
- **Essential blockers:** Per-spell essential gameplay acceptance remains queued at this spell level; generic recipe/profile evidence is insufficient.
- **Deferred automation / optional features:** Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **DM decisions and limits:** Creature damage uses current type rules; plant objects use the explicitly selected guided mode. The DM resolves object saves and changes; no object HP is changed automatically.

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js). Catalog selector: `getDefaultSpellById("blight")`.

### Ice Storm — Partial

- **Present:** An executable save-damage result recipe is present in the shared public casting/result engine.
- **Resolution:** mixed. Review: pending-level-review.
- **Essential blockers:** Per-spell essential gameplay acceptance remains queued at this spell level; generic recipe/profile evidence is insufficient.
- **Deferred automation / optional features:** Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **DM decisions and limits:** Creature saves and mixed bludgeoning/cold damage are supported, with additional bludgeoning dice at higher slots. The DM confirms the mapped ground surface and elevation before damage and difficult terrain resolve together. Ground movement uses center-path distances; overlapping difficult terrain does not stack and crawling adds its cost. Other surfaces, unusual footprints and private targets require DM review.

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js). Catalog selector: `getDefaultSpellById("ice-storm")`.

## Weapon and hit riders

### Staggering Smite — Not Started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Resolution:** none. Review: pending-level-review.
- **Essential blockers:** No spell-specific playable casting/control/cleanup workflow yet.
- **Deferred automation / optional features:** Implement weapon/item linkage, hit or later triggers, original casting statistics, consumption and end/unequip/recast cleanup. Typed verbal component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("staggering-smite")`.

## Persistent areas and turn triggers

### Black Tentacles — Not Started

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("black-tentacles")`.

### Guardian of Faith — Not Started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Resolution:** none. Review: pending-level-review.
- **Essential blockers:** No spell-specific playable casting/control/cleanup workflow yet.
- **Deferred automation / optional features:** Implement the exact area, affected-creature policy, appearance/entry/turn/exit triggers, damage/conditions and area cleanup. Typed verbal component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("guardian-of-faith")`.

### Wall of Fire — Not Started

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("wall-of-fire")`.

## Repeated actions and delayed damage

### Faithful Hound — Not Started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Resolution:** none. Review: pending-level-review.
- **Essential blockers:** No spell-specific playable casting/control/cleanup workflow yet.
- **Deferred automation / optional features:** Implement the continuing entity/effect, later action costs, repeat attacks/saves and duration/concentration cleanup. Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("faithful-hound")`.

### Grasping Vine — Not Started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Resolution:** none. Review: pending-level-review.
- **Essential blockers:** No spell-specific playable casting/control/cleanup workflow yet.
- **Deferred automation / optional features:** Implement the continuing entity/effect, later action costs, repeat attacks/saves and duration/concentration cleanup. Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("grasping-vine")`.

### Phantasmal Killer — Not Started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Resolution:** none. Review: pending-level-review.
- **Essential blockers:** No spell-specific playable casting/control/cleanup workflow yet.
- **Deferred automation / optional features:** Implement the continuing entity/effect, later action costs, repeat attacks/saves and duration/concentration cleanup. Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("phantasmal-killer")`.

## Conditions and creature control

### Banishment — Not Started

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("banishment")`.

### Compulsion — Not Started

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("compulsion")`.

### Confusion — Not Started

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("confusion")`.

### Dominate Beast — Not Started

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("dominate-beast")`.

### Resilient Sphere — Not Started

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("resilient-sphere")`.

## Bonuses and defenses

### Death Ward — Not Started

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("death-ward")`.

### Freedom of Movement — Not Started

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("freedom-of-movement")`.

### Greater Invisibility — Partial

- **Present:** An executable condition-always result recipe is present in the shared public casting/result engine.
- **Resolution:** mixed. Review: pending-level-review.
- **Essential blockers:** Per-spell essential gameplay acceptance remains queued at this spell level; generic recipe/profile evidence is insufficient.
- **Deferred automation / optional features:** Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path. Durable turn/event/expiry processing after all DM clients disconnect is unfinished.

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js). Catalog selector: `getDefaultSpellById("greater-invisibility")`.

### Stoneskin — Not Started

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("stoneskin")`.

## Protective and healing auras

### Aura of Life — Not Started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Resolution:** none. Review: pending-level-review.
- **Essential blockers:** No spell-specific playable casting/control/cleanup workflow yet.
- **Deferred automation / optional features:** Implement moving membership, exclusions, qualifying events/modifiers and cleanup. Typed verbal component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("aura-of-life")`.

### Aura of Purity — Not Started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Resolution:** none. Review: pending-level-review.
- **Essential blockers:** No spell-specific playable casting/control/cleanup workflow yet.
- **Deferred automation / optional features:** Implement moving membership, exclusions, qualifying events/modifiers and cleanup. Typed verbal component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("aura-of-purity")`.

## Reactive damage

### Fire Shield — Not Started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Resolution:** none. Review: pending-level-review.
- **Essential blockers:** No spell-specific playable casting/control/cleanup workflow yet.
- **Deferred automation / optional features:** Implement qualifying incoming-hit events, retaliation amounts and ordering with defenses/expiry. Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("fire-shield")`.

## Movement and teleportation

### Dimension Door — Not Started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Resolution:** none. Review: pending-level-review.
- **Essential blockers:** No spell-specific playable casting/control/cleanup workflow yet.
- **Deferred automation / optional features:** Implement actual destination/path/distance, passengers, movement modes and ending behavior. Typed verbal component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("dimension-door")`.

## Summons and companions

### Conjure Minor Elementals — Not Started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Resolution:** none. Review: pending-level-review.
- **Essential blockers:** No spell-specific playable casting/control/cleanup workflow yet.
- **Deferred automation / optional features:** Implement creature selection/stat blocks, quantity, placement, authority, initiative/actions and cleanup. Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("conjure-minor-elementals")`.

### Conjure Woodland Beings — Not Started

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("conjure-woodland-beings")`.

### Giant Insect — Not Started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Resolution:** none. Review: pending-level-review.
- **Essential blockers:** No spell-specific playable casting/control/cleanup workflow yet.
- **Deferred automation / optional features:** Implement creature selection/stat blocks, quantity, placement, authority, initiative/actions and cleanup. Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("giant-insect")`.

### Summon Aberration — Not Started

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("summon-aberration")`.

### Summon Construct — Not Started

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("summon-construct")`.

### Summon Elemental — Not Started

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("summon-elemental")`.

## Creature transformations

### Polymorph — Partial

- **Present:** An executable transform-save result recipe is present in the shared public casting/result engine.
- **Resolution:** mixed. Review: pending-level-review.
- **Essential blockers:** Per-spell essential gameplay acceptance remains queued at this spell level; generic recipe/profile evidence is insufficient.
- **Deferred automation / optional features:** Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js). Catalog selector: `getDefaultSpellById("polymorph")`.

## Illusions and disguises

### Hallucinatory Terrain — Playable

- **Present:** A public guided declaration captures the rules, source/resource and intent; DM review/decisions are recorded, with end/cancel and applicable timed/concentration cleanup.
- **Resolution:** dm-guided. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **DM decisions and limits:** The DM judges appearance, touch and disbelief in the declared natural-terrain cube. The record does not change real tactile terrain or automatically determine what every observer believes.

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("hallucinatory-terrain")`.

## Information and communication

### Arcane Eye — Partial

- **Present:** The shared guided declaration, source/resource snapshot, DM decision and duration/end records are available; the listed mechanical branches remain incomplete.
- **Resolution:** mixed. Review: pending-level-review.
- **Essential blockers:** Per-spell essential gameplay acceptance remains queued at this spell level; generic recipe/profile evidence is insufficient.
- **Deferred automation / optional features:** Track the sensor, 30-foot darkvision and move-action range/opening/plane restrictions, with protected observations. Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("arcane-eye")`.

### Divination — Partial

- **Present:** The shared guided declaration, source/resource snapshot, DM decision and duration/end records are available; the listed mechanical branches remain incomplete.
- **Resolution:** mixed. Review: pending-level-review.
- **Essential blockers:** Per-spell essential gameplay acceptance remains queued at this spell level; generic recipe/profile evidence is insufficient.
- **Deferred automation / optional features:** Track the cumulative secret repeat-cast chance until long rest; preserve the truthful narrative reply as a DM ruling. Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("divination")`.

### Locate Creature — Partial

- **Present:** The shared guided declaration, source/resource snapshot, DM decision and duration/end records are available; the listed mechanical branches remain incomplete.
- **Resolution:** mixed. Review: pending-level-review.
- **Essential blockers:** Per-spell essential gameplay acceptance remains queued at this spell level; generic recipe/profile evidence is insufficient.
- **Deferred automation / optional features:** Track the known creature/kind, movement direction, changed-form exclusion and ten-foot running-water barrier. Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("locate-creature")`.

## Objects, terrain, and creation

### Control Water — Not Started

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("control-water")`.

### Fabricate — Not Started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Resolution:** none. Review: pending-level-review.
- **Essential blockers:** No spell-specific playable casting/control/cleanup workflow yet.
- **Deferred automation / optional features:** Implement the actual objects/terrain/light, mode limits, persistence and cleanup. Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("fabricate")`.

### Secret Chest — Not Started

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("secret-chest")`.

### Stone Shape — Not Started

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("stone-shape")`.

## Wards and delayed triggers

### Private Sanctum — Not Started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Resolution:** none. Review: pending-level-review.
- **Essential blockers:** No spell-specific playable casting/control/cleanup workflow yet.
- **Deferred automation / optional features:** Implement stored trigger conditions, event evaluation, repeat/one-shot effects and end/dispelling cleanup. Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("private-sanctum")`.

## Special rule sequences

### Elemental Bane — Not Started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Resolution:** none. Review: pending-level-review.
- **Essential blockers:** No spell-specific playable casting/control/cleanup workflow yet.
- **Deferred automation / optional features:** Implement the stated mechanical sequence, exceptions and cleanup; keep genuine narrative outcomes DM-guided. Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("elemental-bane")`.


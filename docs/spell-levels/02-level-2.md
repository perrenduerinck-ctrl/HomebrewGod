# Level 2 playability checklist

[All milestones](../SPELL_LEVEL_MILESTONES.md) · 57 spells · Not Started: 38 / Partial: 17 / Playable: 2 / Advanced: 0 / Complete: 0

**Playable or better: 2/57 (3.5%). Fully Complete: 0.0%.** DM-guided resolution is allowed; optional enforcement and polish do not block this milestone.

## Immediate damage

### Scorching Ray — Partial

- **Present:** An executable projectile-attack result recipe is present in the shared public casting/result engine.
- **Resolution:** mixed. Review: pending-level-review.
- **Essential blockers:** Per-spell essential gameplay acceptance remains queued at this spell level; generic recipe/profile evidence is insufficient.
- **Deferred automation / optional features:** Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js). Catalog selector: `getDefaultSpellById("scorching-ray")`.

### Shatter — Partial

- **Present:** An executable save-damage result recipe is present in the shared public casting/result engine.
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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js). Catalog selector: `getDefaultSpellById("shatter")`.

## Weapon and hit riders

### Branding Smite — Not Started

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("branding-smite")`.

### Magic Weapon — Not Started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Resolution:** none. Review: pending-level-review.
- **Essential blockers:** No spell-specific playable casting/control/cleanup workflow yet.
- **Deferred automation / optional features:** Implement weapon/item linkage, hit or later triggers, original casting statistics, consumption and end/unequip/recast cleanup. Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("magic-weapon")`.

## Persistent areas and turn triggers

### Flaming Sphere — Partial

- **Present:** An executable recurring-area result recipe is present in the shared public casting/result engine.
- **Resolution:** mixed. Review: pending-level-review.
- **Essential blockers:** Per-spell essential gameplay acceptance remains queued at this spell level; generic recipe/profile evidence is insufficient.
- **Deferred automation / optional features:** Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path. Durable turn/event/expiry processing after all DM clients disconnect is unfinished. Automatic whole-cast processing still needs grouped handling beyond 24 targets.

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js). Catalog selector: `getDefaultSpellById("flaming-sphere")`.

### Moonbeam — Partial

- **Present:** An executable recurring-area result recipe is present in the shared public casting/result engine.
- **Resolution:** mixed. Review: pending-level-review.
- **Essential blockers:** Per-spell essential gameplay acceptance remains queued at this spell level; generic recipe/profile evidence is insufficient.
- **Deferred automation / optional features:** Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path. Durable turn/event/expiry processing after all DM clients disconnect is unfinished. Automatic whole-cast processing still needs grouped handling beyond 24 targets.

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js). Catalog selector: `getDefaultSpellById("moonbeam")`.

### Spike Growth — Not Started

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("spike-growth")`.

### Web — Not Started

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("web")`.

## Repeated actions and delayed damage

### Acid Arrow — Partial

- **Present:** An executable attack-damage result recipe is present in the shared public casting/result engine.
- **Resolution:** mixed. Review: pending-level-review.
- **Essential blockers:** Per-spell essential gameplay acceptance remains queued at this spell level; generic recipe/profile evidence is insufficient.
- **Deferred automation / optional features:** Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **DM decisions and limits:** Hits deal initial damage and retain one saved later acid roll for the end of the target’s next turn. A miss deals half the initial roll with no later hit; a critical doubles only the initial damage dice. Higher slots add one d4 to both rolls. Separate hits retain separate later damage. The DM applies each due hit after checking current defenses; no second action or resource is spent. Outside initiative, missed turns, changed bodies, private or unlinked creatures need an explicit DM decision.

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js). Catalog selector: `getDefaultSpellById("acid-arrow")`.

### Flame Blade — Not Started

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("flame-blade")`.

### Heat Metal — Not Started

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("heat-metal")`.

### Phantasmal Force — Not Started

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("phantasmal-force")`.

### Spiritual Weapon — Partial

- **Present:** An executable attack-damage result recipe is present in the shared public casting/result engine.
- **Resolution:** mixed. Review: pending-level-review.
- **Essential blockers:** Per-spell essential gameplay acceptance remains queued at this spell level; generic recipe/profile evidence is insufficient.
- **Deferred automation / optional features:** Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path. Durable turn/event/expiry processing after all DM clients disconnect is unfinished.
- **DM decisions and limits:** Place the weapon within the original casting range and optionally choose its first attack. Later moves and optional attacks use one bonus action, the saved weapon position and original class statistics, without another spell slot. The visible campaign rule selects weapon or caster distance for close-range effects. Sight, unknown vertical reach, unmodeled circumstances, components and private creatures need DM review. Public cleanup needs a connected DM.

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js). Catalog selector: `getDefaultSpellById("spiritual-weapon")`.

## Healing and restoration

### Lesser Restoration — Partial

- **Present:** An executable restoration result recipe is present in the shared public casting/result engine.
- **Resolution:** mixed. Review: pending-level-review.
- **Essential blockers:** Per-spell essential gameplay acceptance remains queued at this spell level; generic recipe/profile evidence is insufficient.
- **Deferred automation / optional features:** Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **DM decisions and limits:** Private casters and targets use manual DM resolution without a shared automated result. Choose one condition or disease removal. Disease removal ends eligible tracked HP-maximum reductions without healing wounds; untracked diseases require a DM decision.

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js). Catalog selector: `getDefaultSpellById("lesser-restoration")`.

### Prayer of Healing — Partial

- **Present:** An executable healing result recipe is present in the shared public casting/result engine.
- **Resolution:** mixed. Review: pending-level-review.
- **Essential blockers:** Per-spell essential gameplay acceptance remains queued at this spell level; generic recipe/profile evidence is insufficient.
- **Deferred automation / optional features:** Typed verbal component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js). Catalog selector: `getDefaultSpellById("prayer-of-healing")`.

### Protection from Poison — Not Started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Resolution:** none. Review: pending-level-review.
- **Essential blockers:** No spell-specific playable casting/control/cleanup workflow yet.
- **Deferred automation / optional features:** Implement the actual healing/consumption/restoration choices, eligibility and recovery state. Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("protection-from-poison")`.

## Temporary and maximum HP

### Aid — Not Started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Resolution:** none. Review: pending-level-review.
- **Essential blockers:** No spell-specific playable casting/control/cleanup workflow yet.
- **Deferred automation / optional features:** Implement the exact current/temporary/maximum-HP rules, overlap, refresh/retaliation and cleanup. Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("aid")`.

## Conditions and creature control

### Blindness/Deafness — Partial

- **Present:** An executable condition-on-save result recipe is present in the shared public casting/result engine.
- **Resolution:** mixed. Review: pending-level-review.
- **Essential blockers:** Per-spell essential gameplay acceptance remains queued at this spell level; generic recipe/profile evidence is insufficient.
- **Deferred automation / optional features:** Typed verbal component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path. Durable turn/event/expiry processing after all DM clients disconnect is unfinished.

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js). Catalog selector: `getDefaultSpellById("blindness-deafness")`.

### Calm Emotions — Not Started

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("calm-emotions")`.

### Crown of Madness — Not Started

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("crown-of-madness")`.

### Enthrall — Not Started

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("enthrall")`.

### Hold Person — Partial

- **Present:** An executable condition-on-save result recipe is present in the shared public casting/result engine.
- **Resolution:** mixed. Review: pending-level-review.
- **Essential blockers:** Per-spell essential gameplay acceptance remains queued at this spell level; generic recipe/profile evidence is insufficient.
- **Deferred automation / optional features:** Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path. Durable turn/event/expiry processing after all DM clients disconnect is unfinished.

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js). Catalog selector: `getDefaultSpellById("hold-person")`.

### Levitate — Not Started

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("levitate")`.

### Ray of Enfeeblement — Not Started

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("ray-of-enfeeblement")`.

### Suggestion — Not Started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Resolution:** none. Review: pending-level-review.
- **Essential blockers:** No spell-specific playable casting/control/cleanup workflow yet.
- **Deferred automation / optional features:** Implement the actual target eligibility, saves/contests, behavior restrictions and repeat/ending rules. Typed verbal/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("suggestion")`.

### Zone of Truth — Not Started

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("zone-of-truth")`.

## Bonuses and defenses

### Barkskin — Partial

- **Present:** An executable buff result recipe is present in the shared public casting/result engine.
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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js). Catalog selector: `getDefaultSpellById("barkskin")`.

### Blur — Not Started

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("blur")`.

### Darkvision — Not Started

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("darkvision")`.

### Enhance Ability — Not Started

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("enhance-ability")`.

### Invisibility — Not Started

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("invisibility")`.

### Mirror Image — Not Started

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("mirror-image")`.

### Pass Without Trace — Not Started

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("pass-without-trace")`.

### See Invisibility — Not Started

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("see-invisibility")`.

### Warding Bond — Not Started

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("warding-bond")`.

## Movement and teleportation

### Misty Step — Not Started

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("misty-step")`.

### Spider Climb — Not Started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Resolution:** none. Review: pending-level-review.
- **Essential blockers:** No spell-specific playable casting/control/cleanup workflow yet.
- **Deferred automation / optional features:** Implement actual destination/path/distance, passengers, movement modes and ending behavior. Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("spider-climb")`.

## Summons and companions

### Find Steed — Not Started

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("find-steed")`.

## Creature transformations

### Alter Self — Not Started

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("alter-self")`.

### Enlarge/Reduce — Not Started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Resolution:** none. Review: pending-level-review.
- **Essential blockers:** No spell-specific playable casting/control/cleanup workflow yet.
- **Deferred automation / optional features:** Implement form eligibility, retained/replaced statistics, HP/resource interactions and restoration. Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("enlarge-reduce")`.

## Illusions and disguises

### Arcanist's Magic Aura — Partial

- **Present:** The shared guided declaration, source/resource snapshot, DM decision and duration/end records are available; the listed mechanical branches remain incomplete.
- **Resolution:** mixed. Review: pending-level-review.
- **Essential blockers:** Per-spell essential gameplay acceptance remains queued at this spell level; generic recipe/profile evidence is insufficient.
- **Deferred automation / optional features:** Bind false-aura/mask choices to the actual target and sensing/trigger readers. Track repeated identical daily casts and the 30-day until-dispelled rule. Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("arcanists-magic-aura")`.

### Magic Mouth — Partial

- **Present:** The shared guided declaration, source/resource snapshot, DM decision and duration/end records are available; the listed mechanical branches remain incomplete.
- **Resolution:** mixed. Review: pending-level-review.
- **Essential blockers:** Per-spell essential gameplay acceptance remains queued at this spell level; generic recipe/profile evidence is insufficient.
- **Deferred automation / optional features:** Persist the actual object, 25-word message and visual/audible trigger conditions. Resolve one-shot/repeating delivery and trigger replay/cleanup instead of only recording a story decision. Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("magic-mouth")`.

## Information and communication

### Animal Messenger — Partial

- **Present:** The shared guided declaration, source/resource snapshot, DM decision and duration/end records are available; the listed mechanical branches remain incomplete.
- **Resolution:** mixed. Review: pending-level-review.
- **Essential blockers:** Per-spell essential gameplay acceptance remains queued at this spell level; generic recipe/profile evidence is insufficient.
- **Deferred automation / optional features:** Track the selected Tiny beast, destination/familiarity, recipient and 25-word message. Track delivery/travel/failure/return; retain the implemented higher-slot duration scaling. Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("animal-messenger")`.

### Augury — Partial

- **Present:** The shared guided declaration, source/resource snapshot, DM decision and duration/end records are available; the listed mechanical branches remain incomplete.
- **Resolution:** mixed. Review: pending-level-review.
- **Essential blockers:** Per-spell essential gameplay acceptance remains queued at this spell level; generic recipe/profile evidence is insufficient.
- **Deferred automation / optional features:** Track the cumulative secret 25-percent repeat-cast chance until long rest; keep the actual omen as a DM decision. Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("augury")`.

### Detect Thoughts — Partial

- **Present:** The shared guided declaration, source/resource snapshot, DM decision and duration/end records are available; the listed mechanical branches remain incomplete.
- **Resolution:** mixed. Review: pending-level-review.
- **Essential blockers:** Per-spell essential gameplay acceptance remains queued at this spell level; generic recipe/profile evidence is insufficient.
- **Deferred automation / optional features:** Enforce Intelligence/language eligibility, shift/probe actions, Wisdom saves and contested Intelligence endings. Protect private thought delivery and apply the specified sensing/barrier rules. Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("detect-thoughts")`.

### Find Traps — Playable

- **Present:** A public guided declaration captures the rules, source/resource and intent; DM review/decisions are recorded, with end/cancel and applicable timed/concentration cleanup.
- **Resolution:** dm-guided. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **DM decisions and limits:** The DM decides intentional-trap eligibility and reveals presence/general danger only. It does not invent hidden locations or automatically scan unpublished DM objects.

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("find-traps")`.

### Locate Animals or Plants — Playable

- **Present:** A public guided declaration captures the rules, source/resource and intent; DM review/decisions are recorded, with end/cancel and applicable timed/concentration cleanup.
- **Resolution:** dm-guided. Review: reviewed.
- **Essential blockers:** None identified in the reviewed essential path; see its DM decisions and limits.
- **Deferred automation / optional features:** Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **DM decisions and limits:** The DM identifies the nearest qualifying kind and supplies direction/distance from the actual world. Unknown off-map populations are not fabricated.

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js). Catalog selector: `getDefaultSpellById("locate-animals-or-plants")`.

### Locate Object — Partial

- **Present:** The shared guided declaration, source/resource snapshot, DM decision and duration/end records are available; the listed mechanical branches remain incomplete.
- **Resolution:** mixed. Review: pending-level-review.
- **Essential blockers:** Per-spell essential gameplay acceptance remains queued at this spell level; generic recipe/profile evidence is insufficient.
- **Deferred automation / optional features:** Track the chosen known object/kind, its changing direction, the 1,000-foot limit and lead obstruction. Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("locate-object")`.

## Objects, terrain, and creation

### Continual Flame — Not Started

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("continual-flame")`.

### Darkness — Not Started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Resolution:** none. Review: pending-level-review.
- **Essential blockers:** No spell-specific playable casting/control/cleanup workflow yet.
- **Deferred automation / optional features:** Implement the actual objects/terrain/light, mode limits, persistence and cleanup. Typed verbal/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("darkness")`.

### Gust of Wind — Not Started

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("gust-of-wind")`.

### Knock — Not Started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Resolution:** none. Review: pending-level-review.
- **Essential blockers:** No spell-specific playable casting/control/cleanup workflow yet.
- **Deferred automation / optional features:** Implement the actual objects/terrain/light, mode limits, persistence and cleanup. Typed verbal component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("knock")`.

### Rope Trick — Not Started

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("rope-trick")`.

### Silence — Not Started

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("silence")`.

## Wards and delayed triggers

### Arcane Lock — Not Started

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("arcane-lock")`.

### Gentle Repose — Not Started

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("gentle-repose")`.

## Special rule sequences

### Dragon's Breath — Not Started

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("dragons-breath")`.


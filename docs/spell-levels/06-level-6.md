# Level 6 playability checklist

[All milestones](../SPELL_LEVEL_MILESTONES.md) · 31 spells · Not Started: 25 / Partial: 6 / Playable: 0 / Advanced: 0 / Complete: 0

**Playable or better: 0/31 (0.0%). Fully Complete: 0.0%.** DM-guided resolution is allowed; optional enforcement and polish do not block this milestone.

## Immediate damage

### Chain Lightning — Partial

- **Present:** An executable save-damage result recipe is present in the shared public casting/result engine.
- **Resolution:** mixed. Review: pending-level-review.
- **Essential blockers:** Per-spell essential gameplay acceptance remains queued at this spell level; generic recipe/profile evidence is insufficient.
- **Deferred automation / optional features:** Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **DM decisions and limits:** Creature chains check primary/secondary range, elevation, distinct creature identities and slot-scaled target counts. Distances use mapped token centers; the DM confirms sight and unmapped facts. Use the guided objects/special-geometry mode for an object or a footprint needing a different distance ruling. Private targets require the private DM workflow.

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js). Catalog selector: `getDefaultSpellById("chain-lightning")`.

### Circle of Death — Partial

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js). Catalog selector: `getDefaultSpellById("circle-of-death")`.

### Disintegrate — Not Started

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("disintegrate")`.

### Freezing Sphere — Not Started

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("freezing-sphere")`.

### Harm — Partial

- **Present:** An executable save-damage result recipe is present in the shared public casting/result engine.
- **Resolution:** mixed. Review: pending-level-review.
- **Essential blockers:** Per-spell essential gameplay acceptance remains queued at this spell level; generic recipe/profile evidence is insufficient.
- **Deferred automation / optional features:** Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **DM decisions and limits:** One public original-body creature makes a Constitution save. Saved necrotic damage respects current defenses and the 1-HP floor; only a failed save reduces its maximum for one campaign hour. Temporary HP does not remove the recorded damage used by this reduction. Known disease immunity prevents the spell; unknown immunity requires the DM decision shown in results. Tracked disease-removing recovery can end the reduction without healing wounds. Higher slots keep the same 14d6 damage. The DM confirms sight and any untracked facts. Private creatures, transformations and ambiguous shared monster-library resources need DM review. A connected DM handles idle expiration and missed display synchronization.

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js). Catalog selector: `getDefaultSpellById("harm")`.

## Persistent areas and turn triggers

### Blade Barrier — Not Started

- **Present:** Catalog/class-access data, animation assets and the generic guided-declaration framework are retained; no executable spell-specific mechanical recipe is present.
- **Resolution:** none. Review: pending-level-review.
- **Essential blockers:** No spell-specific playable casting/control/cleanup workflow yet.
- **Deferred automation / optional features:** Implement the exact area, affected-creature policy, appearance/entry/turn/exit triggers, damage/conditions and area cleanup. Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("blade-barrier")`.

### Forbiddance — Not Started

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("forbiddance")`.

### Wall of Ice — Not Started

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("wall-of-ice")`.

### Wall of Thorns — Not Started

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("wall-of-thorns")`.

## Repeated actions and delayed damage

### Eyebite — Not Started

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("eyebite")`.

### Sunbeam — Not Started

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("sunbeam")`.

## Healing and restoration

### Heal — Partial

- **Present:** An executable healing + restoration result recipe is present in the shared public casting/result engine.
- **Resolution:** mixed. Review: pending-level-review.
- **Essential blockers:** Per-spell essential gameplay acceptance remains queued at this spell level; generic recipe/profile evidence is insufficient.
- **Deferred automation / optional features:** Typed verbal/somatic component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.
- **DM decisions and limits:** Private casters and targets use manual DM resolution without a shared automated result. Disease-removing magic ends tracked eligible HP-maximum reductions without healing wounds by itself. Untracked diseases and causes require a DM decision.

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js), [spells/spellOutcomePersistence.js](../../spells/spellOutcomePersistence.js). Catalog selector: `getDefaultSpellById("heal")`.

## Temporary and maximum HP

### Heroes' Feast — Not Started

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("heroes-feast")`.

## Conditions and creature control

### Flesh to Stone — Not Started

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("flesh-to-stone")`.

### Irresistible Dance — Not Started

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("irresistible-dance")`.

### Mass Suggestion — Not Started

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("mass-suggestion")`.

## Bonuses and defenses

### True Seeing — Not Started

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("true-seeing")`.

## Protective and healing auras

### Globe of Invulnerability — Not Started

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("globe-of-invulnerability")`.

## Movement and teleportation

### Transport via Plants — Not Started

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("transport-via-plants")`.

### Wind Walk — Not Started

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("wind-walk")`.

### Word of Recall — Not Started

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("word-of-recall")`.

## Summons and companions

### Conjure Fey — Not Started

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("conjure-fey")`.

### Create Undead — Not Started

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("create-undead")`.

### Planar Ally — Not Started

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("planar-ally")`.

## Illusions and disguises

### Programmed Illusion — Partial

- **Present:** The shared guided declaration, source/resource snapshot, DM decision and duration/end records are available; the listed mechanical branches remain incomplete.
- **Resolution:** mixed. Review: pending-level-review.
- **Essential blockers:** Per-spell essential gameplay acceptance remains queued at this spell level; generic recipe/profile evidence is insufficient.
- **Deferred automation / optional features:** Persist/evaluate the declared trigger, five-minute performance and ten-minute dormant interval. Track repeating activations and end/dispelling cleanup against the actual anchored illusion. Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("programmed-illusion")`.

## Information and communication

### Find the Path — Partial

- **Present:** The shared guided declaration, source/resource snapshot, DM decision and duration/end records are available; the listed mechanical branches remain incomplete.
- **Resolution:** mixed. Review: pending-level-review.
- **Essential blockers:** Per-spell essential gameplay acceptance remains queued at this spell level; generic recipe/profile evidence is insufficient.
- **Deferred automation / optional features:** Validate the fixed familiar same-plane destination and track physical route, distance and direction as travel changes. Typed verbal/somatic/material component and equipment requirements, with an explicit campaign simplification policy, remain unenforced. Protected private-caster/target execution and records are not equivalent to the public path.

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("find-the-path")`.

## Objects, terrain, and creation

### Move Earth — Not Started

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("move-earth")`.

## Wards and delayed triggers

### Contingency — Not Started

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("contingency")`.

### Guards and Wards — Not Started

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("guards-and-wards")`.

### Instant Summons — Not Started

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("instant-summons")`.

## Special rule sequences

### Magic Jar — Not Started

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

Reviewed code: [data/defaultSpells.js](../../data/defaultSpells.js), [data/spellExecutionRecipes.js](../../data/spellExecutionRecipes.js), [spells/spellBehaviorPresets.js](../../spells/spellBehaviorPresets.js), [spells/guidedSpellCasts.js](../../spells/guidedSpellCasts.js), [spells/guidedSpellPanel.js](../../spells/guidedSpellPanel.js), [spells/guidedSpellPersistence.js](../../spells/guidedSpellPersistence.js), [spells/spellOutcomes.js](../../spells/spellOutcomes.js). Catalog selector: `getDefaultSpellById("magic-jar")`.


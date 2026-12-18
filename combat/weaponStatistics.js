import {applyHeldWeaponAttack} from '../spells/heldWeaponEnchantments.js';
import {getProgressionValueByLevel} from '../characterCreator/classProgression.js';
const cleanString = value => typeof value === 'string' ? value.trim() : '';
const safeNumber = (value, fallback = 0) => value == null || String(value).trim() === '' || !Number.isFinite(Number(value)) ? fallback : Number(value);
const makeSafeId = (value, fallback = '') => cleanString(value).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || fallback;
const formatSignedNumber = value => value >= 0 ? '+' + value : String(value);
const getAbilityScore = (actor, ability) => { const value = actor.abilities?.scores?.[ability] ?? actor.stats?.[ability] ?? actor.abilities?.[ability]; return safeNumber(value && typeof value === 'object' ? value.score : value, 10); };
const calculateAbilityModifier = score => Math.floor((score - 10) / 2);
export function weaponProficiencyBonus(actor = {}) {
 const saved = actor.combat?.proficiencyBonus ?? actor.derived?.proficiencyBonus;
 if (Number.isInteger(saved) && saved >= 0) return saved;
 const level = Number(actor.classProgression?.totalLevel ?? actor.level ?? 1);
 return 2 + Math.floor((Math.max(1, Math.min(20, level)) - 1) / 4);
}
export function isWeaponProficient(actor = {}, item = {}) {
 if (item.proficient === true) return true;
 const proficiencies = (Array.isArray(actor.proficiencies?.weapons) ? actor.proficiencies.weapons : []).map(value => cleanString(value).toLowerCase());
 const type = cleanString(item.weaponType).toLowerCase();
 return proficiencies.includes(cleanString(item.name).toLowerCase()) || type.includes('simple') && proficiencies.includes('simple weapons') || type.includes('martial') && proficiencies.includes('martial weapons');
}
// Shared inventory-weapon calculator. Conditional on-hit riders stay separate.
export function formatWeaponDamage(stats) {
  return stats.damageDice ? stats.damageDice + (stats.damageModifier > 0 ? '+' + stats.damageModifier : stats.damageModifier < 0 ? String(stats.damageModifier) : '') : '';
}
export function calculateWeaponStatistics(character, item, options = {}) {
  const getCharacterProficiencyBonus = () => options.proficiencyBonus ?? weaponProficiencyBonus(character);
  const strengthModifier =
    calculateAbilityModifier(
      getAbilityScore(character, "str")
    );

  const dexterityModifier =
    calculateAbilityModifier(
      getAbilityScore(character, "dex")
    );

  const inventory = Array.isArray(
    character?.equipment?.items
  )
    ? character.equipment.items
    : [];
  const equippedArmor = inventory.filter((candidate) => {
    return (
      candidate.equipped === true &&
      !cleanString(candidate.containerId) &&
      candidate.isShield !== true &&
      Boolean(
        candidate.baseArmorClass ||
        cleanString(candidate.armorCategory)
      )
    );
  });
  const equippedShields = inventory.filter((candidate) => {
    return (
      candidate.equipped === true &&
      !cleanString(candidate.containerId) &&
      candidate.isShield === true
    );
  });
  const wearingHeavyArmor = equippedArmor.some((candidate) => {
    return cleanString(
      candidate.armorCategory ||
      candidate.category
    ).toLowerCase().includes("heavy");
  });

  const martialArtsProfile = (
    Array.isArray(
      character?.classMechanics?.combatProfiles
    )
      ? character.classMechanics.combatProfiles
      : []
  ).find((profile) => profile.type === "martialArts");
  const weaponTypeText = cleanString(
    item.weaponType
  ).toLowerCase();
  const martialArtsRequirementsMet = Boolean(
    martialArtsProfile &&
    equippedArmor.length === 0 &&
    equippedShields.length === 0
  );
  const isMonkWeapon = Boolean(
    martialArtsRequirementsMet &&
    (
      makeSafeId(item.name, "") === "unarmed-strike" ||
      makeSafeId(item.name, "") === "shortsword" ||
      (
        weaponTypeText.includes("simple melee") &&
        item.heavy !== true &&
        item.twoHanded !== true
      )
    )
  );
  const sneakAttackProfile = (
    Array.isArray(
      character?.classMechanics?.combatProfiles
    )
      ? character.classMechanics.combatProfiles
      : []
  ).find((profile) => profile.type === "sneakAttack");
  const sneakAttackEligible = Boolean(
    sneakAttackProfile &&
    (
      item.finesse === true ||
      item.ranged === true
    )
  );
  const rageProfile = (
    Array.isArray(
      character?.classMechanics?.combatProfiles
    )
      ? character.classMechanics.combatProfiles
      : []
  ).find((profile) => profile.type === "rage");
  const rageActive = Boolean(
    rageProfile &&
    character?.combat?.classFeatureStates?.rageActive === true
  );
  let abilityId =
    cleanString(item.attackAbility);

  if (!abilityId) {
    if (item.finesse === true || isMonkWeapon) {
      abilityId =
        dexterityModifier >= strengthModifier
          ? "dex"
          : "str";
    } else if (item.ranged === true) {
      abilityId = "dex";
    } else {
      abilityId = "str";
    }
  }

  const abilityModifier =
    calculateAbilityModifier(getAbilityScore(character, abilityId));
  const rageDamageBonus =
    rageActive &&
    abilityId === "str" &&
    item.ranged !== true &&
    !wearingHeavyArmor
      ? safeNumber(
          getProgressionValueByLevel(
            rageProfile.damageBonusByLevel,
            rageProfile.classLevel,
            0
          ),
          0
        )
      : 0;

  const proficient =
    isWeaponProficient(character, item);

  const proficiencyBonus =
    proficient
      ? getCharacterProficiencyBonus(character)
      : 0;

  const magicalAttackBonus =
    safeNumber(
      item.magicalAttackBonus ??
      item.magicalBonus,
      0
    );

  const magicalDamageBonus =
    safeNumber(
      item.magicalDamageBonus ??
      item.magicalBonus,
      0
    );
  const equippedWeapons = inventory.filter((candidate) => {
    return (
      candidate.equipped === true &&
      !cleanString(candidate.containerId) &&
      (
        candidate.category === "weapon" ||
        candidate.weaponType ||
        candidate.damageDice
      )
    );
  });
  const attackModifiers = [
    ...(
      Array.isArray(
        character?.classMechanics?.attackModifiers
      )
        ? character.classMechanics.attackModifiers
        : []
    ),
    ...(
      Array.isArray(
        character?.featMechanics?.attackModifiers
      )
        ? character.featMechanics.attackModifiers
        : []
    )
  ];
  const featureBonuses = attackModifiers
    .reduce((totals, modifier) => {
    const requires = modifier.requires || {};
    const targetItemId = cleanString(
      modifier.targetItemId
    );

    if (
      modifier.requiresItemTarget === true &&
      targetItemId !== item.id
    ) {
      return totals;
    }

    if (
      modifier.target === "weapon" &&
      targetItemId &&
      targetItemId !== item.id
    ) {
      return totals;
    }

    if (
      requires.rangedWeapon === true &&
      item.ranged !== true
    ) {
      return totals;
    }

    if (
      requires.oneHandedMeleeWeapon === true &&
      (
        item.ranged === true ||
        item.twoHanded === true
      )
    ) {
      return totals;
    }

    if (
      requires.noOtherWeapon === true &&
      equippedWeapons.some((candidate) => {
        return candidate.id !== item.id;
      })
    ) {
      return totals;
    }

    if (modifier.type === "weaponAttackBonus") {
      totals.attack += safeNumber(modifier.value, 0);
    }

    if (modifier.type === "weaponDamageBonus") {
      totals.damage += safeNumber(modifier.value, 0);
    }

    if (modifier.type === "weaponMagicBonus") {
      totals.attack += safeNumber(modifier.value, 0);
      totals.damage += safeNumber(modifier.value, 0);
      totals.magic = true;
    }

    return totals;
    }, { attack: 0, damage: 0 });

  const martialArtsDie = isMonkWeapon
    ? cleanString(
        getProgressionValueByLevel(
          martialArtsProfile.dieByLevel,
          martialArtsProfile.classLevel,
          "d4"
        ),
        "d4"
      )
    : "";
  const featUnarmedDie =
    makeSafeId(
      item.name || item.id,
      ""
    ) === "unarmed-strike"
      ? cleanString(
          (
            Array.isArray(
              character?.featMechanics
                ?.combatProfiles
            )
              ? character.featMechanics
                  .combatProfiles
              : []
          ).find((profile) => {
            return profile.type ===
              "unarmedDamage";
          })?.die
        )
      : "";
  const baseDamageDice = cleanString(item.damageDice);
  const getPrimaryDieSize = (dice) => {
    const match = cleanString(dice).match(/(?:\d+)?d(\d+)/i);
    return match ? safeNumber(match[1], 0) : 0;
  };
  const bestUnarmedDieSize =
    Math.max(
      getPrimaryDieSize(
        martialArtsDie
      ),
      getPrimaryDieSize(
        featUnarmedDie
      )
    );
  const damageDice =
    bestUnarmedDieSize >
      getPrimaryDieSize(baseDamageDice)
      ? `1d${bestUnarmedDieSize}`
      : baseDamageDice ||
        (
          bestUnarmedDieSize
            ? `1d${bestUnarmedDieSize}`
            : ""
        );

  const result = {
    itemId: item.id,
    name: item.name,
    abilityId,
    proficient,
    attacksPerAction: Math.max(
      1,
      safeNumber(
        character?.classMechanics?.attackAction?.attacks ??
        character?.combat?.attacksPerAction,
        1
      )
    ),
    attackBonus:
      abilityModifier +
      proficiencyBonus +
      magicalAttackBonus +
      featureBonuses.attack,
    damageModifier:
      abilityModifier +
      magicalDamageBonus +
      featureBonuses.damage +
      rageDamageBonus,
    damageDice:
      damageDice,
    versatileDamageDice:
      cleanString(item.versatileDamageDice),
    martialArtsEligible: isMonkWeapon,
    martialArtsApplied:
      Boolean(martialArtsDie) &&
      damageDice !== baseDamageDice,
    martialArtsRestriction:
      martialArtsProfile &&
      !martialArtsRequirementsMet
        ? "Martial Arts is unavailable while wearing armor or wielding a shield."
        : martialArtsProfile &&
          !isMonkWeapon
            ? "Martial Arts requires an unarmed strike, shortsword, or eligible simple melee weapon."
            : "",
    sneakAttackEligible,
    sneakAttackDice: sneakAttackEligible
      ? getProgressionValueByLevel(
          sneakAttackProfile.diceByLevel,
          sneakAttackProfile.classLevel,
          "1d6"
        )
      : "",
    sneakAttackRestriction:
      sneakAttackProfile &&
      !sneakAttackEligible
        ? "Sneak Attack requires a finesse or ranged weapon."
        : "",
    rageDamageBonus,
    rageRestriction:
      rageActive && !rageDamageBonus
        ? "Rage damage requires a Strength-based melee attack and no heavy armor."
        : "",
    breakdown:
      `${abilityId.toUpperCase()} ${formatSignedNumber(abilityModifier)}${proficient ? ` + proficiency ${formatSignedNumber(proficiencyBonus)}` : ""}${magicalAttackBonus ? ` + magic ${formatSignedNumber(magicalAttackBonus)}` : ""}${featureBonuses.attack ? ` + feature ${formatSignedNumber(featureBonuses.attack)}` : ""}${rageDamageBonus ? `; rage damage ${formatSignedNumber(rageDamageBonus)}` : ""}`
  };
  const explicit = item.attackBonus ?? item.toHit ?? item.bonus;
  if (explicit != null && String(explicit).trim() !== "" && Number.isFinite(Number(explicit))) result.attackBonus = Math.round(Number(explicit));
  result.magical = item.isMagical === true || item.magical === true || magicalAttackBonus !== 0 || magicalDamageBonus !== 0 || featureBonuses.magic === true;
  return applyHeldWeaponAttack(character, item, result, options);
}

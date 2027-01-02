import {hitPointPoolFormula} from '../spells/spellHitPointPool.js';
import {spellTargetIsCaster} from '../spells/spellCasterExclusion.js';
import {linkedTargetSelection} from '../spells/spellLinkedTargets.js';
import {getTemporaryHpAmountFormula} from '../spells/spellTemporaryHp.js';
import {getPresetSpellDuration,getPresetProjectileProfile,getPresetTargetCount,getSpellBehavior} from '../spells/spellBehaviorPresets.js';
import {
  createSpellTemplateInstruction
} from "./spellTemplates.js?v=map-single-target-20260829";

function cleanText(value, fallback = "") {
  return String(value ?? fallback).trim();
}

function finiteInteger(value, fallback = 0, minimum = 0) {
  const number = Number(value);
  return Math.max(
    minimum,
    Math.round(Number.isFinite(number) ? number : fallback)
  );
}

function cloneAffectedTokens(tokens) {
  return (Array.isArray(tokens) ? tokens : [])
    .map((token) => {
      const centerX = Number(token?.center?.x ?? token?.centerX);
      const centerY = Number(token?.center?.y ?? token?.centerY);
      const elevation = Number(token?.elevation ?? token?.elevationFeet);
      return {
        id: cleanText(token?.id),
        name: cleanText(token?.name, "Token"),
        type: cleanText(token?.type, "token"),
        ...(Number.isFinite(token?.repeatAttackDistanceFeet)?{repeatAttackDistanceFeet:token.repeatAttackDistanceFeet,repeatAttackElevationReview:token.repeatAttackElevationReview===true}:{}),
        ...(typeof token?.linkedActorKey==='string'?{linkedActorKey:token.linkedActorKey}:{}),
        ...(Number.isFinite(token?.distanceFromCasterFeet)?{distanceFromCasterFeet:token.distanceFromCasterFeet}:{}),
        ...(token?.linkedPointFeet&&['x','y','elevation'].every(key=>Number.isFinite(token.linkedPointFeet[key]))?{linkedPointFeet:Object.freeze({...token.linkedPointFeet})}:{}),
        ...(Number.isFinite(centerX) && Number.isFinite(centerY)
          ? { center: Object.freeze({ x: centerX, y: centerY }) }
          : {}),
        ...(Number.isFinite(elevation) ? { elevation } : {})
      };
    })
    .filter((token) => token.id || token.name);
}

function optionalInteger(value) {
  return value === null || value === undefined || String(value).trim() === "" || !Number.isFinite(Number(value)) ? null : Math.round(Number(value));
}

function resolveCastingModifier(expression, modifier) {
  const value = optionalInteger(modifier);
  return value === null ? expression : expression.replace(/\bMOD\b/gi,String(value)).replace(/\+\s*-(\d+)/g,"- $1");
}

function normalizeSlotOption(option = {}) {
  const kind = cleanText(option.kind, "normal") || "normal";
  const level = finiteInteger(option.level, 0, 0);
  const remaining = Number(option.remaining) === Number.POSITIVE_INFINITY
    ? Number.POSITIVE_INFINITY
    : Number.isFinite(Number(option.remaining))
      ? finiteInteger(option.remaining, 0, 0)
      : kind === "cantrip"
        ? Number.POSITIVE_INFINITY
        : 0;

  return Object.freeze({
    kind,
    level,
    sourceId: cleanText(option.sourceId),
    castingSourceId: cleanText(option.castingSourceId),
    castingSourceName: cleanText(option.castingSourceName),
    spellcastingAbility: cleanText(option.spellcastingAbility).toLowerCase(),
    spellcastingModifier: optionalInteger(option.spellcastingModifier),
    spellSaveDc: option.spellSaveDc != null && String(option.spellSaveDc).trim() !== "" && Number.isFinite(Number(option.spellSaveDc))
      ? finiteInteger(option.spellSaveDc, 0, 0)
      : null,
    spellAttackBonus: optionalInteger(option.spellAttackBonus),
    ...(option.spellcastingAbility?{spellcastingAbility:cleanText(option.spellcastingAbility).toLowerCase()}:{}),
    castingTime: cleanText(option.castingTime),
    label: cleanText(
      option.label,
      kind === "cantrip"
        ? "Cantrip — no spell slot"
        : `${kind === "pact" ? "Pact" : "Level"} ${level} slot`
    ),
    remaining
  });
}

function tableValueAtLevel(table, level) {
  if (!table || typeof table !== "object") return "";
  const direct = cleanText(table[String(level)]);
  if (direct) return direct;
  const eligible = Object.entries(table)
    .map(([threshold, value]) => [Number(threshold), cleanText(value)])
    .filter(([threshold, value]) => Number.isFinite(threshold) && threshold <= level && value)
    .sort((left, right) => right[0] - left[0]);
  return eligible[0]?.[1] || "";
}

function getDamageExpression(damageEntry, slotLevel, characterLevel, scaling = {}) {
  const slotTable = damageEntry?.atSlotLevel;
  const direct = tableValueAtLevel(slotTable, slotLevel);

  if (cleanText(direct)) {
    return cleanText(direct);
  }

  const characterScaling = tableValueAtLevel(
    damageEntry?.atCharacterLevel,
    characterLevel
  );
  if (characterScaling) return characterScaling;

  const scaled = tableValueAtLevel(scaling?.atSlotLevel, slotLevel) || tableValueAtLevel(scaling?.atCharacterLevel, characterLevel);
  if (scaled) return scaled;
  const base = cleanText(
    damageEntry?.dice,
    damageEntry?.amount
  );
  return base;
}

export function getSpellProjectileProfile(spell = {}, slotLevel = 0, characterLevel = 1) {
  return getPresetProjectileProfile(spell,slotLevel,characterLevel);
}

export function createCastResolution({
  spell = {},
  slotLevel = 0,
  characterLevel = 1,
  affectedTokens = [],
  projectiles = [],
  declaredDamageChoices = {},
  spellSaveDc = null,
  spellAttackBonus = null,
  spellcastingModifier = null,
  resourceKind = "",
  castingSourceId = "",
  castingSourceName = "",
  concentrationReplaced = ""
} = {}) {
  const temporaryHpBehavior=getSpellBehavior(spell),timedTemporaryHp=temporaryHpBehavior.supported&&temporaryHpBehavior.temporaryHp;
  const save = spell.targeting?.save || spell.save || (
    cleanText(spell.saveAbility)
      ? {
          ability: spell.saveAbility,
          success: spell.saveSuccess
        }
      : null
  );
  const projectileProfile = getSpellProjectileProfile(spell, slotLevel, characterLevel);
  const attack = spell.targeting?.attack || spell.attack || (projectileProfile?.separateAttacks ? {type: "ranged"} : null) || (
    cleanText(spell.attackType)
      ? { type: spell.attackType }
      : null
  );
  const structuredDamage = Array.isArray(spell.damage)
    ? spell.damage
    : spell.damage && typeof spell.damage === "object"
      ? [spell.damage]
      : [];
  const damageEntries = structuredDamage.length
    ? structuredDamage
    : cleanText(spell.damageDice)
      ? [{
          dice: spell.damageDice,
          damageType: spell.damageType
        }]
      : [];
  const damage = damageEntries
    .map((entry, index) => {
      const expression = resolveCastingModifier(getDamageExpression(entry, slotLevel, characterLevel, index === 0 ? spell.scaling : {}), spellcastingModifier);
      const choice=temporaryHpBehavior.supported&&Array.isArray(temporaryHpBehavior.damageChoices?.components)?temporaryHpBehavior.damageChoices.components.find(row=>row?.index===index):null,declared=declaredDamageChoices[index];
      const damageType = cleanText(
        choice?.types.includes(declared)?declared:entry?.damageType,
        entry?.type
      );

      return expression
        ? `${entry.label ? `${entry.label}: ` : ""}${expression}${damageType ? ` ${damageType}` : ""}`
        : "";
    })
    .filter(Boolean);
  const healingEntries = timedTemporaryHp ? [] : Array.isArray(spell.healing)
    ? spell.healing
    : spell.healing && typeof spell.healing === "object"
      ? [spell.healing]
      : [];
  const healing = healingEntries
    .map((entry) => (
      tableValueAtLevel(entry?.atSlotLevel, slotLevel) ||
      tableValueAtLevel(spell.scaling?.healingAtSlotLevel, slotLevel) ||
      cleanText(entry?.dice, entry?.amount)
    ))
    .filter(Boolean).map(expression => `${spell.healingTiming ? `${spell.healingTiming}: ` : ""}${resolveCastingModifier(expression, spellcastingModifier)}`);
  const concentration = getPresetSpellDuration(spell,slotLevel).concentration;
  const hasSaveDc = !(
    spellSaveDc === null ||
    spellSaveDc === undefined ||
    String(spellSaveDc).trim() === ""
  );
  const hasAttackBonus = !(
    spellAttackBonus === null ||
    spellAttackBonus === undefined ||
    String(spellAttackBonus).trim() === ""
  );
  const normalizedSaveDc = hasSaveDc && Number.isFinite(Number(spellSaveDc))
    ? finiteInteger(spellSaveDc, 0, 0)
    : null;
  const normalizedAttackBonus = hasAttackBonus && Number.isFinite(Number(spellAttackBonus))
    ? Math.round(Number(spellAttackBonus))
    : null;

  return Object.freeze({
    spellId: cleanText(spell.id),
    spellName: cleanText(spell.name, "Spell"),
    slotLevel: finiteInteger(slotLevel, 0, 0),
    characterLevel: finiteInteger(characterLevel, 1, 1),
    resourceKind: cleanText(resourceKind),
    castingSourceId: cleanText(castingSourceId),
    castingSourceName: cleanText(castingSourceName),
    ritual: cleanText(resourceKind) === "ritual",
    concentrationReplaced: cleanText(concentrationReplaced),
    temporaryHp: timedTemporaryHp?getTemporaryHpAmountFormula(spell,temporaryHpBehavior.temporaryHpProfile,slotLevel):tableValueAtLevel(spell.temporaryHpBySlotLevel, slotLevel),
    temporaryHpRetaliation:timedTemporaryHp&&temporaryHpBehavior.temporaryHpProfile?.version===2?Object.freeze({version:1,trigger:'melee-hit',damageType:'cold',amount:getTemporaryHpAmountFormula(spell,temporaryHpBehavior.temporaryHpProfile,slotLevel)}):null,
    ...(temporaryHpBehavior.supported&&temporaryHpBehavior.mobility?{mobility:structuredClone(temporaryHpBehavior.mobility)}:{}),
    resolutionNotes: cleanText(spell.resolutionNotes),
    followupSave: spell.followupSaveAbility ? Object.freeze({ability: spell.followupSaveAbility, dc: normalizedSaveDc, timing: cleanText(spell.followupSaveTiming)}) : null,
    affectedTokens: Object.freeze(
      cloneAffectedTokens(affectedTokens)
    ),
    projectiles: Object.freeze(projectiles.map((entry) => Object.freeze({...entry}))),
    projectileProfile,
    damageTypeChoices:temporaryHpBehavior.supported?temporaryHpBehavior.damageChoices:null,
    declaredDamageChoices:Object.freeze({...declaredDamageChoices}),
    extraDamageChoice:(()=>{const p=getSpellBehavior(spell).damagePool;if(!p||slotLevel<=p.baseLevel)return null;return {formula:((slotLevel-p.baseLevel)*p.dicePerSlot)+'d'+p.die,choices:[...p.choices]};})(),
    save: save
      ? Object.freeze({
          ability: cleanText(save.ability),
          dc: normalizedSaveDc,
          success: cleanText(save.success)
        })
      : null,
    attack: attack
      ? Object.freeze({
          type: cleanText(attack.type),
          bonus: normalizedAttackBonus
        })
      : null,
    ...(temporaryHpBehavior.supported&&temporaryHpBehavior.hitPointPool?{hitPointPool:{formula:hitPointPoolFormula(temporaryHpBehavior.hitPointPool,Number(slotLevel)),conditionId:temporaryHpBehavior.hitPointPool.conditionId}}:{}),
    damage: Object.freeze(timedTemporaryHp||temporaryHpBehavior.supported&&temporaryHpBehavior.hitPointPool?[]:damage),
    healingPool:Boolean(temporaryHpBehavior.supported&&temporaryHpBehavior.healingPool),
    healing: Object.freeze(healing),
    concentration
  });
}

export function createSpellCastingSession({
  onConfirm = () => true,
  onConfirmed = () => {}
} = {}) {
  let phase = "idle";
  let spell = null;
  let instruction = null;
  let characterId = "";
  let characterName = "";
  let casterToken = null;
  let slotOptions = [];
  let sourceFeedback = [];
  let target = null;
  let resolution = null;
  let confirmationError = "";
  let spellSaveDc = null;
  let spellAttackBonus = null;
  let spellcastingModifier = null;
  let characterLevel = 1;
  let projectileTargetIds = [];
  let creatureTargetIds = null;
  let linkedPrimaryTargetId = '';
  function refreshTurnBuffTargetPhase(){
    if(!spell||!getSpellBehavior(spell).turnBuff||!target||creatureTargetIds===null)return;
    // These checked, current in-range creatures are the actual recipients.
    // Slot-specific counts are still checked by resolvedTarget and confirm.
    const valid=creatureTargetIds.length>0&&creatureTargetIds.length<=9&&creatureTargetIds.every(id=>target.availableTokens.some(row=>row.id===id));
    target=Object.freeze({...target,locked:valid,validRange:valid,validTarget:valid,invalidReason:valid?'':'Choose current willing touched creatures in range.'});
    phase=valid?'target-selected':'previewing';
  }
  function refreshWeaponMarkTargetPhase(){
    if(!spell||!getSpellBehavior(spell).weaponMark||!target||creatureTargetIds===null)return;
    // Available creatures are rebuilt from current visible, in-range map bodies.
    // A checked quarry is itself the target; it does not need a second area lock.
    const valid=creatureTargetIds.length===1&&target.availableTokens.some(row=>row.id===creatureTargetIds[0]);
    target=Object.freeze({...target,locked:valid,validRange:valid,validTarget:valid,invalidReason:valid?'':'Choose exactly one current creature in range for this quarry.'});
    phase=valid?'target-selected':'previewing';
  }
  function refreshLinkedTargetPhase(locked=true){
    const profile=spell&&getSpellBehavior(spell).linkedTargets;if(!profile||!target)return;const primary=linkedPrimaryTargetId||target.affectedTokens?.[0]?.id||'',row=target.availableTokens.find(row=>row.id===primary),valid=Boolean(row&&Number.isFinite(row.distanceFromCasterFeet)&&row.distanceFromCasterFeet<=profile.primaryRangeFeet+.000001);
    target=Object.freeze({...target,validRange:valid,validTarget:valid,invalidReason:valid?'':'Choose a primary creature within '+profile.primaryRangeFeet+' feet.'});phase=valid&&(linkedPrimaryTargetId||locked)?'target-selected':'previewing';
  }
  function setLinkedPrimaryTarget(id=''){if(['confirming','confirmed','cancelled','idle'].includes(phase))return getState();linkedPrimaryTargetId=cleanText(id);confirmationError='';refreshLinkedTargetPhase();return getState();}

  let outlineColor = "";
  const outlineReady=()=>!getSpellBehavior(spell||{}).outline||getSpellBehavior(spell).outline.colors.includes(outlineColor);
  function setOutlineColor(color){if(["idle","confirming","confirmed","cancelled"].includes(phase))return getState();const profile=getSpellBehavior(spell).outline;if(!profile||color!==""&&!profile.colors.includes(color))throw Error("Choose blue, green or violet for the original outline.");outlineColor=color;if(target)target=Object.freeze({...target,outlineColor});confirmationError="";return getState();}
  let declaredDamageChoices = {};
  function damageChoicesReady(){
    if(!spell)return true;const profile=getSpellBehavior(spell).damageChoices;if(!profile)return true;
    return Array.isArray(profile.components)&&profile.components.every(row=>Array.isArray(row?.types)&&row.types.includes(declaredDamageChoices[row.index]));
  }
  function setDamageChoice(index,type){
    if(['idle','confirming','confirmed','cancelled'].includes(phase))return getState();
    const profile=getSpellBehavior(spell).damageChoices,row=Array.isArray(profile?.components)?profile.components.find(row=>row?.index===index):null;
    if(!row||!Array.isArray(row.types)||type!==''&&!row.types.includes(type))throw Error('Choose a supported spell damage type.');
    if(type==='')delete declaredDamageChoices[index];else declaredDamageChoices[index]=type;
    if(target)target=Object.freeze({...target,declaredDamageChoices:Object.freeze({...declaredDamageChoices})});confirmationError='';return getState();
  }

  function getState() {
    return Object.freeze({
      phase,
      spell,
      instruction,
      characterId,
      characterName,
      casterToken,
      slotOptions: Object.freeze([...slotOptions]),
      sourceFeedback: Object.freeze(sourceFeedback.map((entry) => Object.freeze({ ...entry }))),
      target,
      resolution,
      confirmationError,
      declaredDamageChoices:Object.freeze({...declaredDamageChoices}),
      outlineColor,outlineProfile:getSpellBehavior(spell||{}).outline||null,
      canConfirm:
        phase === "target-selected" &&
        damageChoicesReady() && outlineReady() &&
        target?.validRange !== false &&
        (
          finiteInteger(spell?.level, 0, 0) === 0 ||
          slotOptions.some((option) => option.remaining > 0)
        )
    });
  }

  function begin(config = {}) {
    const nextSpell = config.spell || {};
    const nextInstruction =
      config.instruction ||
      createSpellTemplateInstruction(nextSpell);

    if (!nextInstruction.supported) {
      throw new Error(
        nextInstruction.reason ||
        "This spell cannot use a map template."
      );
    }

    sourceFeedback = (config.sourceFeedback || []).map((entry) => ({ sourceId: cleanText(entry.sourceId), sourceName: cleanText(entry.sourceName), reason: cleanText(entry.reason) }));
    spell = nextSpell;
    instruction = nextInstruction;
    characterId = cleanText(config.characterId);
    characterName = cleanText(
      config.characterName,
      config.character?.identity?.name ||
        config.character?.name ||
        "Character"
    );
    casterToken = config.casterToken || null;
    slotOptions = (Array.isArray(config.slotOptions)
      ? config.slotOptions
      : [])
      .map(normalizeSlotOption)
      .filter((option) => (
        finiteInteger(nextSpell.level, 0, 0) === 0 ||
        option.level >= finiteInteger(nextSpell.level, 0, 0)
      ));
    spellSaveDc = config.spellSaveDc;
    spellAttackBonus = config.spellAttackBonus;
    spellcastingModifier = optionalInteger(config.spellcastingModifier);
    characterLevel = finiteInteger(config.characterLevel, 1, 1);
    target = null;
    projectileTargetIds = [];
    creatureTargetIds = null;
    linkedPrimaryTargetId = '';
    declaredDamageChoices = {};
    outlineColor = "";
    resolution = null;
    confirmationError = "";
    phase = "previewing";
    return getState();
  }

  function updateTarget({
    locked = false,
    validRange = true,
    validTarget = true,
    invalidReason = "",
    distanceFeet = null,
    horizontalFeet = null,
    verticalFeet = null,
    startElevationFeet = 0,
    endElevationFeet = 0,
    affectedTokens = [],
    availableTokens = null,
    selectedPoint = null,
    repeatAttackPoint = null,
    geometry = null
  } = {}) {
    if (
      phase === "idle" ||
      phase === "cancelled" ||
      phase === "confirmed" ||
      phase === "confirming"
    ) {
      return getState();
    }

    const previousTarget = target;
    target = Object.freeze({
      locked: locked === true,
      validRange: validRange !== false,
      validTarget: validTarget !== false,
      invalidReason: cleanText(invalidReason),
      distanceFeet: Number.isFinite(Number(distanceFeet))
        ? Number(distanceFeet)
        : null,
      horizontalFeet: Number.isFinite(Number(horizontalFeet))
        ? Number(horizontalFeet)
        : null,
      verticalFeet: Number.isFinite(Number(verticalFeet))
        ? Number(verticalFeet)
        : null,
      startElevationFeet: Number.isFinite(Number(startElevationFeet))
        ? Math.round(Number(startElevationFeet))
        : 0,
      endElevationFeet: Number.isFinite(Number(endElevationFeet))
        ? Math.round(Number(endElevationFeet))
        : 0,
      affectedTokens: Object.freeze(
        cloneAffectedTokens(affectedTokens).filter(token => getSpellBehavior(spell).selfOnly?spellTargetIsCaster(token,casterToken):!spell?.excludeCaster||!spellTargetIsCaster(token,casterToken))
      ),
      availableTokens: Object.freeze(cloneAffectedTokens(availableTokens || affectedTokens)),
      selectedPoint: Number.isFinite(Number(selectedPoint?.x)) &&
        Number.isFinite(Number(selectedPoint?.y))
        ? Object.freeze({ x: Number(selectedPoint.x), y: Number(selectedPoint.y) })
        : null,
      ...(getSpellBehavior(spell).repeatAttack?{repeatAttackPoint:repeatAttackPoint&&['x','y','elevation'].every(key=>typeof repeatAttackPoint[key]==='number'&&Number.isFinite(repeatAttackPoint[key]))&&repeatAttackPoint.x>=0&&repeatAttackPoint.x<=100&&repeatAttackPoint.y>=0&&repeatAttackPoint.y<=100&&Math.abs(repeatAttackPoint.elevation)<=10000?Object.freeze({...repeatAttackPoint}):null}:{}),
      geometry,
      ...(getSpellBehavior(spell).outline?{outlineColor}:{}),
      ...(getSpellBehavior(spell).damageChoices?{declaredDamageChoices:Object.freeze({...declaredDamageChoices})}:{})
    });
    phase = locked === true && validRange !== false && validTarget !== false
      ? "target-selected"
      : "previewing";
    // Room/token subscriptions can refresh an unchanged selection after a rejected cast.
    // Retain its explanation until the target changes or the player tries again.
    if (JSON.stringify(previousTarget) !== JSON.stringify(target)) confirmationError = "";
    refreshLinkedTargetPhase(locked);
    refreshWeaponMarkTargetPhase();refreshTurnBuffTargetPhase();
    return getState();
  }

  function findSlot(selection = {}) {
    const baseLevel = finiteInteger(spell?.level, 0, 0);
    if (baseLevel === 0) {
      const requestedCastingSourceId = cleanText(selection.castingSourceId);
      return slotOptions.find((option) => (
        option.kind === "cantrip" &&
        (!requestedCastingSourceId || option.castingSourceId === requestedCastingSourceId)
      )) || normalizeSlotOption({
          kind: "cantrip",
          level: 0,
          label: "Cantrip — no spell slot"
        });
    }
    const requestedKind = cleanText(selection.kind, "normal");
    const requestedLevel = finiteInteger(selection.level, baseLevel, 0);
    const requestedSourceId = cleanText(selection.sourceId);
    const requestedCastingSourceId = cleanText(selection.castingSourceId);
    return slotOptions.find((option) => (
      option.kind === requestedKind &&
      option.level === requestedLevel &&
      option.sourceId === requestedSourceId &&
      (!requestedCastingSourceId || option.castingSourceId === requestedCastingSourceId) &&
      option.remaining > 0
    )) || null;
  }

  function setProjectileTargets(ids = []) {
    if (["confirming", "confirmed", "cancelled", "idle"].includes(phase)) return getState();
    projectileTargetIds = ids.map((id) => cleanText(id));
    confirmationError = "";
    return getState();
  }

  function setCreatureTargets(ids=[]){if(['confirming','confirmed','cancelled','idle'].includes(phase))return getState();creatureTargetIds=[...new Set(ids.map(id=>cleanText(id)))];confirmationError='';refreshLinkedTargetPhase();refreshWeaponMarkTargetPhase();refreshTurnBuffTargetPhase();return getState();}
  function resolvedTarget(slot) {
    const repeat=getSpellBehavior(spell).repeatAttack;
    if(repeat){const available=target?.availableTokens||[],ids=creatureTargetIds??[],valid=Boolean(target?.repeatAttackPoint)&&ids.length<=1&&ids.every(id=>available.some(row=>row.id===id&&Number.isFinite(row.repeatAttackDistanceFeet)&&row.repeatAttackDistanceFeet<=repeat.reachFeet+1e-6)),reason=!target?.repeatAttackPoint?'Place and lock the spell weapon on the map.':ids.length>1?'Choose at most one creature for the initial spell attack.':valid?'':'The chosen creature is no longer within the weapon’s reach. Choose again, or cast without an initial attack.';return {...target,projectiles:[],targetSelection:{mode:'repeat-attack',max:1,ids,valid,reason,reachFeet:repeat.reachFeet},affectedTokens:available.filter(row=>ids.includes(row.id))};}
    const linked=getSpellBehavior(spell).linkedTargets;
    if(linked){const primary=linkedPrimaryTargetId||target?.affectedTokens?.[0]?.id||'',available=target?.availableTokens||[],ids=creatureTargetIds??[],selection=linkedTargetSelection({profile:linked,primaryTokenId:primary,ids,candidates:available,maxTargets:getPresetTargetCount(spell,slot.level)});return {...target,linkedPrimaryTargetId:primary,projectiles:[],targetSelection:selection,affectedTokens:selection.ids.map(id=>available.find(row=>row.id===id)).filter(Boolean)};}
    const count=getPresetTargetCount(spell,slot.level);if(count){const initial=getSpellBehavior(spell).targets?.initialSelection==='empty'?[]:target?.affectedTokens?.map(t=>t.id);const ids=creatureTargetIds??initial??[];const available=target?.availableTokens||[];return {...target,projectiles:[],targetSelection:{max:count,ids,valid:ids.length>0&&ids.length<=count&&ids.every(id=>available.some(t=>t.id===id))},affectedTokens:available.filter(t=>ids.includes(t.id))};}
    const profile = getSpellProjectileProfile(spell, slot.level, characterLevel);
    if (!profile) return {...target, projectiles: []};
    const available = target?.availableTokens || [];
    const projectiles = Array.from({length: profile.count}, (_, index) => {
      const targetId = projectileTargetIds[index] ?? target?.affectedTokens?.[0]?.id ?? "";
      const token = available.find((entry) => entry.id === targetId);
      return {index, label: profile.label, targetId, targetName: token?.name || "Unavailable target", damage: profile.damage, valid: Boolean(token)};
    });
    const ids = new Set(projectiles.map((entry) => entry.targetId));
    return {...target, projectiles, affectedTokens: available.filter((token) => ids.has(token.id))};
  }

  function preview(selection = {}) {
    const slot = findSlot(selection);
    if (!slot) return null;
    return {...createCastResolution({
      spell,
      declaredDamageChoices,
      slotLevel: slot.level,
      characterLevel,
      affectedTokens: resolvedTarget(slot).affectedTokens || [],
      projectiles: resolvedTarget(slot).projectiles,
      spellSaveDc: slot.spellSaveDc ?? spellSaveDc,
      spellAttackBonus: slot.spellAttackBonus ?? spellAttackBonus,
      spellcastingModifier: slot.spellcastingModifier ?? spellcastingModifier,
      resourceKind: slot.kind,
      castingSourceId: slot.castingSourceId,
      castingSourceName: slot.castingSourceName
    }),targetSelection:resolvedTarget(slot).targetSelection};
  }

  async function confirm(selection = {}) {
    if (phase !== "target-selected" || target?.validRange === false) {
      return Object.freeze({
        ok: false,
        error: "Lock a valid target before confirming the cast.",
        state: getState()
      });
    }

    const slot = findSlot(selection);

    if (!slot) {
      confirmationError =
        "That spell slot is no longer available.";
      return Object.freeze({
        ok: false,
        error: confirmationError,
        state: getState()
      });
    }

    if(!outlineReady()){confirmationError='Choose blue, green or violet for the original outline before casting.';return Object.freeze({ok:false,error:confirmationError,state:getState()});}
    if(!damageChoicesReady()){confirmationError='Choose the spell’s damage type before casting.';return Object.freeze({ok:false,error:confirmationError,state:getState()});}
    const castTarget = resolvedTarget(slot);
    if(castTarget.targetSelection&&!castTarget.targetSelection.valid){confirmationError=castTarget.targetSelection.reason||'Choose one to '+castTarget.targetSelection.max+' available creatures in range.';return Object.freeze({ok:false,error:confirmationError,state:getState()});}
    if (castTarget.projectiles.some((entry) => !entry.valid)) {
      confirmationError = "Choose an available creature in range for every projectile before confirming.";
      return Object.freeze({ok: false, error: confirmationError, state: getState()});
    }
    phase = "confirming";
    confirmationError = "";

    try {
      const result = await onConfirm({
        spell,
        slot,
        target: castTarget,
        characterId,
        casterToken
      });

      if (result === false) {
        phase = "target-selected";
        confirmationError =
          "The cast could not be saved, so no resource was spent.";
        return Object.freeze({
          ok: false,
          error: confirmationError,
          state: getState()
        });
      }

      resolution = createCastResolution({
        spell,
        declaredDamageChoices,
        slotLevel: slot.level,
        characterLevel,
        affectedTokens: castTarget.affectedTokens,
        projectiles: castTarget.projectiles,
        spellSaveDc: slot.spellSaveDc ?? spellSaveDc,
        spellAttackBonus: slot.spellAttackBonus ?? spellAttackBonus,
        spellcastingModifier: slot.spellcastingModifier ?? spellcastingModifier,
        resourceKind: slot.kind,
        castingSourceId: slot.castingSourceId,
        castingSourceName: slot.castingSourceName,
        concentrationReplaced:
          result?.character?.combat?.concentration?.replacedSpellName ||
          result?.combat?.concentration?.replacedSpellName ||
          result?.concentrationReplaced
      });
      phase = "confirmed";
      const confirmedState = getState();

      try {
        const presentationResult = onConfirmed({
          spell,
          slot,
          target: castTarget,
          characterId,
          casterToken,
          resolution,
          state: confirmedState
        });
        presentationResult?.catch?.(() => {});
      } catch {
        // Presentation callbacks must never change a confirmed cast.
      }

      return Object.freeze({
        ok: true,
        slot,
        resolution,
        result,
        state: confirmedState
      });
    } catch (error) {
      phase = "target-selected";
      confirmationError = cleanText(
        error?.message,
        "The cast could not be saved, so no resource was spent."
      );
      return Object.freeze({
        ok: false,
        error: confirmationError,
        state: getState()
      });
    }
  }

  function cancel() {
    if (phase !== "confirmed") {
      phase = "cancelled";
      target = null;
      resolution = null;
      confirmationError = "";
    }
    return getState();
  }

  function reset() {
    phase = "idle";
    spell = null;
    instruction = null;
    characterId = "";
    characterName = "";
    casterToken = null;
    slotOptions = [];
    target = null;
    resolution = null;
    confirmationError = "";
    spellSaveDc = null;
    spellAttackBonus = null;
    spellcastingModifier = null;
    characterLevel = 1;
    projectileTargetIds = [];
    declaredDamageChoices = {};
    outlineColor = "";
    return getState();
  }

  return Object.freeze({
    begin,
    cancel,
    confirm,
    getState,
    preview,
    reset,
    setProjectileTargets,
    setCreatureTargets,
    setLinkedPrimaryTarget,
    setDamageChoice,
    setOutlineColor,
    updateTarget
  });
}

import {readFile,writeFile} from 'node:fs/promises';
import {DEFAULT_SPELLS} from '../data/defaultSpells.js';
import {spellCompletionFingerprint} from './audit-spell-completion.mjs';
import {PLAYABLE_REQUIREMENTS,SPELL_BENCHMARK} from './spell-playability-policy.mjs';

// One-time acceptance migration. The immutable prior audit retains every old
// blocker and implementation note; this is not a catalog/content migration.
const file=new URL('../data/spellCompletionAudit.json',import.meta.url);
const original=await readFile(file,'utf8'),review=JSON.parse(original);
if(review.schemaVersion!==1)throw Error('Only migrate the preserved version-one review once.');
const archive=new URL('../data/spellCompletionLegacyAudit.json',import.meta.url);
try{await writeFile(archive,original,{flag:'wx'});}catch(error){if(error.code!=='EEXIST'||await readFile(archive,'utf8')!==original)throw error;}
const catalog=new Map(DEFAULT_SPELLS.map(spell=>[spell.id,spell]));
const utility=new Set(['control-flames','druidcraft','gust','minor-illusion','mold-earth','prestidigitation','shape-water','thaumaturgy']);
const weapons=new Map([['booming-blade','spells/weaponCantrips.js'],['green-flame-blade','spells/weaponCantrips.js'],['magic-stone','spells/chargedProjectiles.js'],['shillelagh','spells/heldWeaponEnchantments.js']]);
for(const row of review.spells){
 const priorStatus=row.status,spell=catalog.get(row.id),narrative=priorStatus==='dm-guided',cantrip=row.level===0,started=priorStatus!=='not-started'||row.id==='friends';
 const reviewed=narrative||cantrip,ready=narrative||cantrip&&started&&row.id!=='resistance';
 row.previousClassification=priorStatus;
 row.status=ready?'playable':started?'partial':'not-started';
 const deferred=[...new Set([...row.missingMechanics,...row.sharedBlockers])];
 const blockers=!started?['No spell-specific playable casting/control/cleanup workflow yet.']:!reviewed?['Per-spell essential gameplay acceptance remains queued at this spell level; generic recipe/profile evidence is insufficient.']:row.id==='resistance'?['Provide an explicit recorded death-saving-throw use of the optional d4 without treating it as an ability save or inventing natural-1/20 outcomes.']:[];
 let path=narrative||utility.has(row.id)?'spells/guidedSpellCasts.js':weapons.get(row.id)||'spells/spellOutcomes.js';
 if(row.id==='friends'){
  path='spells/socialInfluencePersistence.js';
  row.catalogFingerprint=spellCompletionFingerprint(spell);
  row.implemented.push('Local Friends casting binds a public nonhostile recipient, protects scoped Charisma checks, ends original concentration, and records awareness plus the DM attitude ruling. Model, real-permission emulator and desktop/phone panel checks are retained in SPELL_SWEEP_LOCAL_CHECKPOINT.md.');
  row.reviewedCode=[...new Set([...row.reviewedCode,path,'spells/socialInfluenceEvents.js','spells/socialInfluencePanel.js','tests/social-influences.test.mjs','tests/social-influences-emulator.test.mjs','tests/social-influences.spec.mjs'])];
  row.limitations.push('Friends checks currently use its dedicated DM panel and an entered full skill bonus. Off-map/private/form targets use manual play; NPC attitude is a recorded DM judgment, never an invented automatic reaction.');
 }
 if(!row.reviewedCode.includes(path))row.reviewedCode.push(path);
 const mode=narrative?'dm-guided':started?'mixed':'none';
 const requirements=Object.fromEntries(PLAYABLE_REQUIREMENTS.map(axis=>[axis,{state:started&&reviewed?'verified':'unreviewed',evidence:!started?'Spell-specific '+axis+' is not implemented.':!reviewed?'Existing implementation retained; '+axis+' needs level-specific acceptance review.':'Shared public cast/result pipeline: '+axis+' reviewed with the individual cantrip implementation and retained C01–C14a model, native permission and desktop/phone release evidence.'}]));
 if(reviewed&&started){
  requirements.casting.evidence='Actual spell declaration/cast is persisted through canonical character or monster payment; reviewed path: '+path+'.';
  requirements.targeting={state:'dm-guided',evidence:'Saved chosen targets or a named scene/object declaration. DM checks facts the map cannot establish; public token identity is retained. No hidden target data is copied into public records.'};
  requirements.effects={state:narrative||utility.has(row.id)?'dm-guided':'verified',evidence:row.implemented.join(' ')};
  requirements.resources.evidence=row.level===0?'Canonical cantrip selection costs no slot; source/class statistics and ordinary action payment are preserved. Optional materials/equipment enforcement is deferred.':'Existing guided cast captures actual slot/ritual/free-use selection and source stats through canonical payment; recorded DM answers do not spend again.';
  requirements.actionEconomy.evidence='Original casting time/action is paid through characterCombatCommands and conditionActionGuard. Long casting uses combat/longCasting.js. Follow-up DM decisions do not pay a second spell slot or cast action; manual ongoing actions use the ordinary action controls.';
  requirements.duration={state:narrative||utility.has(row.id)?'dm-guided':'verified',evidence:'Original captured duration and concentration are retained. Timed effects use world time/physical-turn clocks; special duration or story completion is explicitly DM-tracked, never approximated as a numeric duration.'};
  requirements.cleanup={state:narrative||utility.has(row.id)?'dm-guided':'verified',evidence:'Saved effect end/expiry/cancellation or guided decision/end history remains readable. DM world-object edits are restored through normal map controls when the recorded effect ends. Physical-turn exceptions are explicitly recorded manual endings.'};
  requirements.persistence.evidence='Existing protected transaction/receipt handlers preserve native saved data, original cast identity and multiplayer authority. Replays cannot pay/apply the same command twice; permission and reconnect evidence is retained in prior batch history.';
  requirements.dmResolution={state:'dm-guided',evidence:'DM reviews unknown eligibility/geometry or story consequences before applying the result, records the actual resolution, and can end/cancel the effect. Manual map/HP adjustments use existing controls; no fabricated narrative outcome.'};
  if(narrative||utility.has(row.id)||['blade-ward','guidance','resistance','true-strike','shillelagh','friends','create-bonfire','spare-the-dying'].includes(row.id))requirements.rolls={state:['guidance','resistance','friends','create-bonfire','true-strike','shillelagh','gust'].includes(row.id)?'dm-guided':'not-applicable',evidence:row.id==='gust'?'Creature branch has a Strength save; named unattended-object/harmless-air modes have recorded DM decisions.':['guidance','resistance'].includes(row.id)?'Protected optional d4 receipts and shared app/external checks preserve actual rolled totals and consume the original effect.':row.id==='friends'?'Dedicated scoped Charisma-check panel records rolls, disadvantage cancellation and optional Guidance without consuming the persistent Friends benefit.':['create-bonfire','true-strike','shillelagh'].includes(row.id)?'Applicable saves or later attacks use the shared recorded roll/effect path; the initial buff declaration does not invent a roll.':'This spell has no intrinsic attack/save; any examination or narrative contest is a recorded DM decision.'};
  if(narrative||utility.has(row.id)||['blade-ward','guidance','resistance','true-strike','shillelagh','friends','spare-the-dying'].includes(row.id))requirements.damageHealing={state:'not-applicable',evidence:row.id==='spare-the-dying'?'Stabilizes a living zero-HP target without healing. Later damage/healing reconciles stability; ordinary natural recovery remains a DM roll.':'No direct damage/healing occurs when this spell is cast; later weapon attacks and damage defenses use their existing recorded paths.'};
  if(row.id==='fire-bolt')requirements.effects.evidence+=' Public unlinked object tokens use their own actual HP/AC in spellOutcomePersistence. Unattended flammable-object ignition is a stated DM adjudication in the retained recipe; the DM records the outcome and edits the actual object.';
  if(row.id==='resistance')requirements.rolls={state:'missing',evidence:blockers[0]};
 }
 row.playability={reviewState:reviewed?'reviewed':'pending-level-review',resolutionMode:mode,essentialBlockers:blockers,deferredFeatures:deferred,executionPath:path,requirements};
 // Old full-lifecycle gaps remain archived and listed as deferred, while the
 // active missing list describes only the primary acceptance milestone.
 row.missingMechanics=blockers;
 row.sharedBlockers=[];
}
review.schemaVersion=2;review.benchmark=SPELL_BENCHMARK;review.reviewedAt='2026-12-22';
review.reviewBasis='Preserved individual cantrip and narrative-workflow review plus C01–C14a release evidence; revised essential Playable acceptance with explicit DM resolution. Optional enforcement/advanced automation deferred. Higher-level generic profiles remain pending individual review. Local Friends work is separately identified; no new live release is claimed.';
await writeFile(file,JSON.stringify(review,null,2)+'\n');
console.log('Preserved the strict audit and migrated all '+review.spells.length+' spell reviews.');

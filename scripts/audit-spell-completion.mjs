import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {DEFAULT_SPELLS} from '../data/defaultSpells.js';
import {getSpellBehavior,getPresetSpellDuration} from '../spells/spellBehaviorPresets.js';
import {SPELL_BEHAVIOR_FAMILIES} from '../data/spellBehaviorCatalog.js';
import {canDeclareGuidedSpell} from '../spells/guidedSpellCasts.js';
import {SPELL_BENCHMARK,SPELL_STATUSES,SPELL_STATUS_LABELS,PLAYABLE_STATUSES,OPTIONAL_SPELL_FEATURES,playableRequirementIssues} from './spell-playability-policy.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const statuses=SPELL_STATUSES,labels=SPELL_STATUS_LABELS;
const canonical=value=>Array.isArray(value)?value.map(canonical):value&&typeof value==='object'?Object.fromEntries(Object.keys(value).sort().map(key=>[key,canonical(value[key])])):value;
export function spellCompletionFingerprint(spell){
 const levels=spell.level===0?[0]:Array.from({length:10-spell.level},(_,i)=>i+spell.level);
 return createHash('sha256').update(JSON.stringify(canonical({spell,behavior:getSpellBehavior(spell),durations:levels.map(level=>getPresetSpellDuration(spell,level))}))).digest('hex');
}
export function auditSpellCompletion(spells,review){
 if(review?.schemaVersion!==2||review.benchmark!==SPELL_BENCHMARK||!Array.isArray(review.spells))throw Error('Use the versioned Playable-first spell review; preserve the earlier audit separately.');
 const catalog=new Map(spells.map(spell=>[spell.id,spell])),entries=new Map();
 for(const row of review.spells){
  if(!catalog.has(row.id)||entries.has(row.id))throw Error('Unknown or repeated audited spell: '+row.id);
  const spell=catalog.get(row.id),behavior=getSpellBehavior(spell);
  if(row.level!==spell.level||row.catalogFingerprint!==spellCompletionFingerprint(spell))throw Error('Re-audit the changed catalog or implementation profile: '+row.id);
  if(!statuses.includes(row.status)||!SPELL_BEHAVIOR_FAMILIES[row.group])throw Error('Use a named status and shared mechanic group: '+row.id);
  for(const field of ['implemented','missingMechanics','limitations','sharedBlockers','reviewedCode'])if(!Array.isArray(row[field])||row[field].some(value=>typeof value!=='string'||!value.trim()))throw Error('List the actual '+field+' for '+row.id);
  if(!row.reviewedCode.length)throw Error('Inspect the implementation before classifying '+row.id);
  const issues=playableRequirementIssues(row);
  if(row.status==='partial'&&!issues.length)throw Error('A reviewed spell with no essential blockers must be at least Playable: '+row.id);
  if(PLAYABLE_STATUSES.has(row.status)){
   if(issues.length)throw Error('Playable requires every applicable essential mechanic: '+row.id+' — '+issues.join('; '));
   if(!behavior.supported&&!(typeof row.playability.executionPath==='string'&&row.reviewedCode.includes(row.playability.executionPath)))throw Error('Playable needs an explicitly reviewed dedicated execution path: '+row.id);
   if(row.playability.resolutionMode==='dm-guided'&&(!canDeclareGuidedSpell(spell)||row.guidedJudgmentReviewed!==true||!row.limitations.length))throw Error('A guided spell needs a working declaration/decision/cleanup path and explicit limits: '+row.id);
  }
  if(row.status==='not-started'&&(behavior.supported||behavior.guidedModes||behavior.socialInfluence||behavior.weaponCantrip||behavior.heldWeapon||behavior.chargedProjectiles||behavior.weaponMark||behavior.weaponHitSpell||behavior.nextHitSpell||behavior.turnBuff))throw Error('Retain existing executable work instead of marking it Not started: '+row.id);
  if(row.status==='advanced'&&(!Array.isArray(row.advancedEvidence)||!row.advancedEvidence.length))throw Error('Advanced requires additional reviewed automation evidence: '+row.id);
  if(row.status==='complete'){
   if(!behavior.supported&&!(typeof row.verification?.executionPath==='string'&&/\.js$/.test(row.verification.executionPath)&&row.reviewedCode.includes(row.verification.executionPath)))throw Error('A spell without a generic result recipe needs an explicitly reviewed dedicated execution path: '+row.id);
   if(row.missingMechanics.length||row.sharedBlockers.length||row.playability.deferredFeatures.length)throw Error('A blocked spell cannot be Complete: '+row.id);
   for(const axis of ['casting','resources','targeting','effects','duration','cleanup'])if(typeof row.verification?.[axis]!=='string'||!row.verification[axis].trim())throw Error('Independent lifecycle evidence is missing for '+row.id+': '+axis);
   if(!row.verification.release)throw Error('Complete requires checked live-release evidence: '+row.id);
  }
  entries.set(row.id,{...row,name:spell.name,recipeSupported:behavior.supported});
 }
 for(const spell of spells)if(!entries.has(spell.id))throw Error('No spell may be silently skipped: '+spell.id);
 const levels=Array.from({length:10},(_,level)=>{
  const rows=[...entries.values()].filter(row=>row.level===level).sort((a,b)=>a.name.localeCompare(b.name));
  const counts=Object.fromEntries(statuses.map(status=>[status,rows.filter(row=>row.status===status).length]));
  const playableOrBetter=rows.filter(row=>PLAYABLE_STATUSES.has(row.status)).length,ready=playableOrBetter===rows.length;
  return {level,label:level===0?'Cantrips':'Level '+level,total:rows.length,counts,playableOrBetter,playablePercent:rows.length?100*playableOrBetter/rows.length:100,completePercent:rows.length?100*counts.complete/rows.length:100,ready,spells:rows};
 });
 const counts=Object.fromEntries(statuses.map(status=>[status,[...entries.values()].filter(row=>row.status===status).length])),playableOrBetter=[...entries.values()].filter(row=>PLAYABLE_STATUSES.has(row.status)).length;
 return {schemaVersion:2,benchmark:SPELL_BENCHMARK,primaryMilestone:'playable',reviewedAt:review.reviewedAt,reviewBasis:review.reviewBasis,currentLevel:levels.find(level=>!level.ready)?.level??null,total:spells.length,counts,playableOrBetter,playablePercent:100*playableOrBetter/spells.length,completePercent:100*counts.complete/spells.length,dmGuidedWorkflows:[...entries.values()].filter(row=>row.playability.resolutionMode==='dm-guided').length,pendingEssentialReviews:[...entries.values()].filter(row=>row.playability.reviewState==='pending-level-review').length,supportedRecipes:[...entries.values()].filter(row=>row.recipeSupported).length,levels};
}
const cell=value=>String(value).replaceAll('|','/').replaceAll('\n',' ');
const fileFor=level=>level===0?'00-cantrips.md':String(level).padStart(2,'0')+'-level-'+level+'.md';
export function renderSpellCompletion(audit){
 const current=audit.levels.find(level=>level.level===audit.currentLevel);
 let overview='# Spell playability by level\n\nGenerated from the existing catalog review by `pnpm audit:spell-completion`. The primary milestone is **Playable**, with reasonable recorded DM resolution where automation is unavailable. A valid result recipe alone is not acceptance evidence.\n\n';
 overview+='Work order: **Cantrips → Level 1 → Levels 2–9 individually**. Advance when every spell at the current level is Playable or better. Preserve existing higher-level work and saved content.\n\n';
 overview+='**Not Started:** no meaningful spell-specific casting functionality. **Partial:** some core work exists, but essential playability or its evidence is incomplete. **Playable:** all applicable essential mechanics work, including reasonable DM-controlled resolution. **Advanced:** additional reviewed automation and complex interactions. **Complete:** all intended mechanics, optional features and polish are implemented and verified.\n\n';
 overview+='DM-guided describes the resolution method, not a separate completion rank. Narrative answers and judgments remain genuine DM decisions.\n\n';
 overview+='Catalog: **'+audit.playableOrBetter+'/'+audit.total+' ('+audit.playablePercent.toFixed(1)+'%) Playable or better**. Fully Complete: **'+audit.counts.complete+'/'+audit.total+' ('+audit.completePercent.toFixed(1)+'%)**. '+audit.pendingEssentialReviews+' preserved higher-level profiles still need per-spell essential acceptance review when their level becomes current.\n\n';
 overview+=current?'**Current milestone: '+current.label+' — '+current.playableOrBetter+'/'+current.total+' ('+current.playablePercent.toFixed(1)+'%) Playable or better.**\n\n':'All ten levels meet the Playable milestone; advanced work and final verification remain separate phases.\n\n';
 overview+='| Milestone | Total | Not Started | Partial | Playable | Advanced | Complete | Playable or better | State |\n| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |\n';
 overview+=audit.levels.map(level=>'| ['+level.label+'](spell-levels/'+fileFor(level.level)+') | '+level.total+' | '+statuses.map(status=>level.counts[status]).join(' | ')+' | '+level.playablePercent.toFixed(1)+'% | '+(level.ready?'Playable milestone met':level.level===audit.currentLevel?'Current':'Queued; existing work retained')+' |').join('\n')+'\n\n';
 overview+='## Essential acceptance\n\nReview casting and targeting; applicable attacks/saves, damage/healing and effects; actual resources/upcasting and actions; concentration/duration and cleanup; reliable saving and multiplayer; and a usable recorded DM resolution path. Irrelevant mechanics require an explicit not-applicable reason. Missing or unreviewed essentials prevent Playable status. Security, data integrity and multiplayer protections remain mandatory.\n\n';
 overview+='## Deferred optional enforcement and polish\n\n'+OPTIONAL_SPELL_FEATURES.map(feature=>'- '+feature.label+(feature.defaultEnforcement===false?' — planned campaign enforcement defaults to disabled.':'.')).join('\n')+'\n\nThese do not block Playable. Preserve catalog data and implemented behavior; defer configurable campaign settings until Phase 4 and visual polish until Phase 5. Advanced automation such as automatic geometry, special senses and rare interaction handling can remain DM-reviewed during the breadth-first sweep.\n\n';
 overview+='## Review and reporting\n\nAfter each batch, report the current level, five classification counts, Playable-or-better and fully Complete percentages, actual changes, essential blockers, deferred optional features, and local/pushed/confirmed-live status. Recipe support remains secondary: '+audit.supportedRecipes+'/'+audit.total+' ('+(100*audit.supportedRecipes/audit.total).toFixed(1)+'%). A documentation-only reclassification does not claim new automation.\n\n';
 overview+='The earlier strict audit is retained in `data/spellCompletionLegacyAudit.json`; historical batch reports and testing evidence are preserved. Higher-level generic profile support is not silently promoted without essential per-spell review. See [the roadmap](SPELL_SYSTEM_ROADMAP.md) and [current sweep](SPELL_SWEEP_PROGRESS.md).\n\nReview date: '+audit.reviewedAt+'. Basis: '+audit.reviewBasis+'. Release status comes from the verified release report.\n';
 const outputs=new Map([['docs/SPELL_LEVEL_MILESTONES.md',overview],['docs/spell-completion-audit.json',JSON.stringify(audit,null,2)+'\n']]);
 for(const level of audit.levels){
  let text='# '+level.label+' playability checklist\n\n[All milestones](../SPELL_LEVEL_MILESTONES.md) · '+level.total+' spells · '+statuses.map(status=>labels[status]+': '+level.counts[status]).join(' / ')+'\n\n';
  text+='**Playable or better: '+level.playableOrBetter+'/'+level.total+' ('+level.playablePercent.toFixed(1)+'%). Fully Complete: '+level.completePercent.toFixed(1)+'%.** DM-guided resolution is allowed; optional enforcement and polish do not block this milestone.\n\n';
  for(const [group,family]of Object.entries(SPELL_BEHAVIOR_FAMILIES)){
   const rows=level.spells.filter(row=>row.group===group);if(!rows.length)continue;text+='## '+family.label+'\n\n';
   for(const row of rows){
    text+='### '+row.name+' — '+labels[row.status]+'\n\n';
    text+='- **Present:** '+row.implemented.map(cell).join(' ')+'\n';
    text+='- **Resolution:** '+row.playability.resolutionMode+'. Review: '+row.playability.reviewState+'.\n';
    text+='- **Essential blockers:** '+(row.playability.essentialBlockers.length?row.playability.essentialBlockers.map(cell).join(' '):'None identified in the reviewed essential path; see its DM decisions and limits.')+'\n';
    if(row.playability.deferredFeatures.length)text+='- **Deferred automation / optional features:** '+row.playability.deferredFeatures.map(cell).join(' ')+'\n';
    if(row.limitations.length)text+='- **DM decisions and limits:** '+row.limitations.map(cell).join(' ')+'\n';
    text+='\n<details>\n<summary>Essential gameplay evidence</summary>\n\n| Requirement | State | Evidence / not-applicable reason |\n| --- | --- | --- |\n'+Object.entries(row.playability.requirements).map(([axis,item])=>'| '+axis+' | '+item.state+' | '+cell(item.evidence)+' |').join('\n')+'\n\n</details>\n\n';
    text+='Reviewed code: '+row.reviewedCode.map(file=>'['+file+'](../../'+file+')').join(', ')+'. Catalog selector: `getDefaultSpellById("'+row.id+'")`.\n\n';
   }
  }
  outputs.set('docs/spell-levels/'+fileFor(level.level),text);
 }
 return outputs;
}

async function main(){
 const review=JSON.parse(await readFile(path.join(root,'data/spellCompletionAudit.json'),'utf8')),audit=auditSpellCompletion(DEFAULT_SPELLS,review);
 if(process.argv.includes('--report')){const current=audit.levels.find(level=>level.level===audit.currentLevel);console.log(JSON.stringify({currentSpellLevel:current?.label??'All milestones verified',total:current?.total??0,counts:current?.counts??{},playableOrBetter:current?.playableOrBetter??audit.playableOrBetter,playablePercent:current?.playablePercent??100,fullyCompletePercent:current?.completePercent??audit.completePercent,secondary:{catalogTotal:audit.total,complete:audit.counts.complete,supportedResultRecipes:audit.supportedRecipes}},null,2));return;}
 const outputs=renderSpellCompletion(audit),check=process.argv.includes('--check');
 for(const [file,expected]of outputs){if(check){let actual;try{actual=await readFile(path.join(root,file),'utf8');}catch{}if(actual?.replaceAll('\r\n','\n')!==expected)throw Error('Regenerate the spell-level checklist: '+file);}else{await mkdir(path.dirname(path.join(root,file)),{recursive:true});await writeFile(path.join(root,file),expected);}}
 console.log((check?'Checked':'Generated')+' '+audit.total+' spell records across ten level milestones; current: '+audit.levels.find(level=>level.level===audit.currentLevel)?.label+'.');
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))await main();

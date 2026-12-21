import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {DEFAULT_SPELLS} from '../data/defaultSpells.js';
import {getSpellBehavior,getPresetSpellDuration} from '../spells/spellBehaviorPresets.js';
import {SPELL_BEHAVIOR_FAMILIES} from '../data/spellBehaviorCatalog.js';
import {canDeclareGuidedSpell} from '../spells/guidedSpellCasts.js';

const root=fileURLToPath(new URL('../',import.meta.url));
const statuses=['complete','partial','dm-guided','not-started'];
const labels={complete:'Complete',partial:'Partial','dm-guided':'DM-guided','not-started':'Not started'};
const canonical=value=>Array.isArray(value)?value.map(canonical):value&&typeof value==='object'?Object.fromEntries(Object.keys(value).sort().map(key=>[key,canonical(value[key])])):value;
export function spellCompletionFingerprint(spell){
 const levels=spell.level===0?[0]:Array.from({length:10-spell.level},(_,i)=>i+spell.level);
 return createHash('sha256').update(JSON.stringify(canonical({spell,behavior:getSpellBehavior(spell),durations:levels.map(level=>getPresetSpellDuration(spell,level))}))).digest('hex');
}
export function auditSpellCompletion(spells,review){
 if(review?.schemaVersion!==1||!Array.isArray(review.spells))throw Error('Use a versioned explicit spell-completion review.');
 const catalog=new Map(spells.map(spell=>[spell.id,spell])),entries=new Map();
 for(const row of review.spells){
  if(!catalog.has(row.id)||entries.has(row.id))throw Error('Unknown or repeated audited spell: '+row.id);
  const spell=catalog.get(row.id),behavior=getSpellBehavior(spell);
  if(row.level!==spell.level||row.catalogFingerprint!==spellCompletionFingerprint(spell))throw Error('Re-audit the changed catalog or implementation profile: '+row.id);
  if(!statuses.includes(row.status)||!SPELL_BEHAVIOR_FAMILIES[row.group])throw Error('Use a named status and shared mechanic group: '+row.id);
  for(const field of ['implemented','missingMechanics','limitations','sharedBlockers','reviewedCode'])if(!Array.isArray(row[field])||row[field].some(value=>typeof value!=='string'||!value.trim()))throw Error('List the actual '+field+' for '+row.id);
  if(!row.reviewedCode.length)throw Error('Inspect the implementation before classifying '+row.id);
  if(row.status==='partial'&&!row.missingMechanics.length&&!row.sharedBlockers.length)throw Error('Partial spells need exact missing mechanics: '+row.id);
  if(row.status==='dm-guided'&&(!canDeclareGuidedSpell(spell)||row.guidedJudgmentReviewed!==true||!row.limitations.length))throw Error('A guided spell needs a working declaration/decision/cleanup path and explicit limits: '+row.id);
  if(row.status==='not-started'&&behavior.supported)throw Error('Retain existing executable work instead of marking it Not started: '+row.id);
  if(row.status==='complete'){
   if(!behavior.supported&&!(typeof row.verification?.executionPath==='string'&&/\.js$/.test(row.verification.executionPath)&&row.reviewedCode.includes(row.verification.executionPath)))throw Error('A spell without a generic result recipe needs an explicitly reviewed dedicated execution path: '+row.id);
   if(row.missingMechanics.length||row.sharedBlockers.length)throw Error('A blocked spell cannot be Complete: '+row.id);
   for(const axis of ['casting','resources','targeting','effects','duration','cleanup'])if(typeof row.verification?.[axis]!=='string'||!row.verification[axis].trim())throw Error('Independent lifecycle evidence is missing for '+row.id+': '+axis);
   if(!row.verification.release)throw Error('Complete requires checked live-release evidence: '+row.id);
  }
  entries.set(row.id,{...row,name:spell.name,recipeSupported:behavior.supported});
 }
 for(const spell of spells)if(!entries.has(spell.id))throw Error('No spell may be silently skipped: '+spell.id);
 const levels=Array.from({length:10},(_,level)=>{
  const rows=[...entries.values()].filter(row=>row.level===level).sort((a,b)=>a.name.localeCompare(b.name));
  const counts=Object.fromEntries(statuses.map(status=>[status,rows.filter(row=>row.status===status).length]));
  const ready=rows.every(row=>row.status==='complete'||row.status==='dm-guided'&&!row.missingMechanics.length&&!row.sharedBlockers.length&&['casting','resources','targeting','effects','duration','cleanup','release'].every(axis=>row.verification?.[axis]));
  return {level,label:level===0?'Cantrips':'Level '+level,total:rows.length,counts,ready,spells:rows};
 });
 return {schemaVersion:1,reviewedAt:review.reviewedAt,reviewBasis:review.reviewBasis,currentLevel:levels.find(level=>!level.ready)?.level??null,total:spells.length,counts:Object.fromEntries(statuses.map(status=>[status,[...entries.values()].filter(row=>row.status===status).length])),supportedRecipes:[...entries.values()].filter(row=>row.recipeSupported).length,levels};
}
const cell=value=>String(value).replaceAll('|','/').replaceAll('\n',' ');
const fileFor=level=>level===0?'00-cantrips.md':String(level).padStart(2,'0')+'-level-'+level+'.md';
export function renderSpellCompletion(audit){
 const current=audit.levels.find(level=>level.level===audit.currentLevel);
 let overview='# Spell completion by level\n\nGenerated from the catalog and explicit implementation review by `pnpm audit:spell-completion`. The generator checks inventory, fingerprints and report consistency; it does not prove a spell works. Promotion to Complete requires an independent lifecycle review and live evidence.\n\n';
 overview+='Work order: **Cantrips → Level 1 → Levels 2–9 individually**. Finish the current level before implementing higher-level spells. Shared foundations needed for that level are allowed. Existing higher-level code, saved content and recipes are retained.\n\n';
 overview+='**Complete:** all applicable casting, resources, targeting, effects, duration and cleanup work and are verified. **Partial:** implemented behavior exists; exact missing mechanics remain. **DM-guided:** judgment-based effects have a declaration, reviewed decision, recorded outcome and cleanup path; limitations remain visible. **Not started:** spell-specific mechanics have no executable implementation; catalog entries, class access, animation and the generic declaration framework are preserved.\n\n';
 overview+='DM-guided is a workflow classification, not an automatic milestone pass. Outstanding deterministic mechanics, shared blockers and missing level-specific runtime/release evidence must be resolved before clearing the level. Narrative answers, illusions and wishes remain DM decisions.\n\n';
 overview+=current?'**Current milestone: '+current.label+' — '+current.total+' spells.**\n\n':'Every level has passed its audited completion gate.\n\n';
 overview+='| Milestone | Total | Complete | Partial | DM-guided | Not started | State |\n| --- | ---: | ---: | ---: | ---: | ---: | --- |\n';
 overview+=audit.levels.map(level=>'| ['+level.label+'](spell-levels/'+fileFor(level.level)+') | '+level.total+' | '+statuses.map(status=>level.counts[status]).join(' | ')+' | '+(level.ready?'Verified gate met':level.level===audit.currentLevel?'Current — unfinished':'Queued; existing work retained')+' |').join('\n')+'\n\n';
 overview+='## Reporting after each batch\n\nReport the current level and total; Complete / Partial / DM-guided / Not-started counts; the actual spells and shared mechanics improved; remaining blockers; and whether the change is local, pushed or confirmed live. Counts come from this review, not the result-recipe inventory. A test-only or documentation-only batch does not complete another spell.\n\n';
 overview+='## Current blockers and reuse\n\nFinish cantrip target contracts, secondary effects, conditions and typed casting requirements; extend the optional one-use bonus flow to remaining check/save entry points; then finish attack/item riders, persistent lights/entities, movement and environmental modes. Reuse the current saved attack/save, movement, condition, duration and DM-decision engines. Maintain the [sixteen original requirements](SPELL_SYSTEM_ROADMAP.md); this changes sequencing and reporting, not scope.\n\n';
 overview+='The cantrip rules and profiles were reviewed individually. Higher-level rows preserve the current catalog/profile baseline and inspected narrative branches; their full end-to-end acceptance review occurs when that level becomes current. No uncertain path is promoted to Complete.\n\n';
 overview+='Lifecycle completion is separate from result-recipe support. Existing implementations are retained and must meet their full per-spell acceptance gate before promotion. Shared components/campaign handling and protected private casting remain explicit blockers. Duration/mode limits, unsupported geometry and disconnected processing are listed where relevant.\n\n';
 overview+='## Secondary catalog measures\n\n'+audit.counts.complete+'/'+audit.total+' spells are classified Complete. '+audit.supportedRecipes+'/'+audit.total+' ('+(100*audit.supportedRecipes/audit.total).toFixed(1)+'%) have supported result recipes. These measure different things. The former rough overall roadmap estimate is historical; spell-level lifecycle counts are now the primary progress measure.\n\nReview date: '+audit.reviewedAt+'. Basis: '+audit.reviewBasis+'. Release state must be taken from the verified release report; an audit file is not deployment evidence.\n';
 const outputs=new Map([['docs/SPELL_LEVEL_MILESTONES.md',overview],['docs/spell-completion-audit.json',JSON.stringify(audit,null,2)+'\n']]);
 for(const level of audit.levels){
  let text='# '+level.label+' completion checklist\n\n[All milestones](../SPELL_LEVEL_MILESTONES.md) · '+level.total+' spells · '+statuses.map(status=>labels[status]+': '+level.counts[status]).join(' / ')+'\n\n';
  text+='Every entry comes from the actual catalog and reviewed execution profile. Shared support is retained. No supported recipe is treated as full completion.\n\n';
  for(const [group,family]of Object.entries(SPELL_BEHAVIOR_FAMILIES)){
   const rows=level.spells.filter(row=>row.group===group);if(!rows.length)continue;
   text+='## '+family.label+'\n\n';
   for(const row of rows){
    text+='### '+row.name+' — '+labels[row.status]+'\n\n';
    text+='- **Present:** '+row.implemented.map(cell).join(' ')+'\n';
    if(row.missingMechanics.length)text+='- **Missing mechanics:** '+row.missingMechanics.map(cell).join(' ')+'\n';
    if(row.sharedBlockers.length)text+='- **Shared blockers:** '+row.sharedBlockers.map(cell).join(' ')+'\n';
    if(row.limitations.length)text+='- **DM limits / verification:** '+row.limitations.map(cell).join(' ')+'\n';
    text+='- **Reviewed code:** '+row.reviewedCode.map(file=>'['+file+'](../../'+file+')').join(', ')+'. Catalog selector: `getDefaultSpellById("'+row.id+'")`.\n\n';
   }
  }
  outputs.set('docs/spell-levels/'+fileFor(level.level),text);
 }
 return outputs;
}
async function main(){
 const review=JSON.parse(await readFile(path.join(root,'data/spellCompletionAudit.json'),'utf8')),audit=auditSpellCompletion(DEFAULT_SPELLS,review);
 if(process.argv.includes('--report')){const current=audit.levels.find(level=>level.level===audit.currentLevel);console.log(JSON.stringify({currentSpellLevel:current?.label??'All milestones verified',total:current?.total??0,counts:current?.counts??{},secondary:{catalogTotal:audit.total,complete:audit.counts.complete,supportedResultRecipes:audit.supportedRecipes}},null,2));return;}
 const outputs=renderSpellCompletion(audit),check=process.argv.includes('--check');
 for(const [file,expected]of outputs){if(check){let actual;try{actual=await readFile(path.join(root,file),'utf8');}catch{}if(actual?.replaceAll('\r\n','\n')!==expected)throw Error('Regenerate the spell-level checklist: '+file);}else{await mkdir(path.dirname(path.join(root,file)),{recursive:true});await writeFile(path.join(root,file),expected);}}
 console.log((check?'Checked':'Generated')+' '+audit.total+' spell records across ten level milestones; current: '+audit.levels.find(level=>level.level===audit.currentLevel)?.label+'.');
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))await main();

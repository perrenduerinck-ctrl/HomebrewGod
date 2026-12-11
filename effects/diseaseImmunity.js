const record=value=>Boolean(value&&typeof value==='object'&&!Array.isArray(value));
const id=value=>typeof value==='string'&&value.length>0&&value.length<=180&&value===value.trim()&&!/[\u0000-\u001f/]/.test(value);
const level=value=>Number.isInteger(value)&&value>=1&&value<=20;
const review=reason=>({status:'review',immune:null,sources:[],reason});
const known=(immune,sources)=>({status:immune?'immune':'susceptible',immune,sources,reason:''});
const tokenActorKey=token=>token?.linkedCharacterId?'characters:'+token.linkedCharacterId:
  token?.linkedMonsterId||token?.linkedMonster?.id?'monsters:'+(token.linkedMonsterId||token.linkedMonster.id):'';

// Supply the actual document key and current physical token, not a spell packet's
// target statistics. Missing legacy information needs a DM fact, never a guess
// based on a display name, total character level or poison damage immunity.
export function getDiseaseImmunityContext({actor=null,actorKey='',token=null}={}){
  if(token&&(!id(token.id)||token.linkedCharacterId&&(token.linkedMonsterId||token.linkedMonster?.id)))return review('Review the current creature’s physical token and link.');
  if(token&&(token.visibility==='dm'||token.collection==='dmTokens'||token.spellForm))return review('Review disease immunity for this private or transformed body.');
  const linked=tokenActorKey(token);
  if(actor){
    if(!/^(characters|monsters):/.test(actorKey)||!id(actorKey.slice(actorKey.indexOf(':')+1))||
      token&&linked!==actorKey||actor.id!==undefined&&actor.id!==actorKey.slice(actorKey.indexOf(':')+1))return review('The disease-immunity fact belongs to a different body.');
  }else if(linked||!token)return review('Read the current creature before reviewing disease immunity.');
  const body=actor?actor.combat:token;
  let invalid=false,declared=null;const sources=[];
  if(body?.diseaseImmunity!==undefined){
    const fact=body.diseaseImmunity;
    if(!record(fact)||Object.keys(fact).length!==2||fact.version!==1||typeof fact.immune!=='boolean')invalid=true;
    else{declared=fact.immune;if(declared)sources.push({kind:'declared',ownerKey:actor?actorKey:'tokens:'+token.id});}
  }
  if(actorKey.startsWith('characters:')&&actor){
    const entries=actor.classProgression?.classes,rows=actor.classMechanics?.passiveEffects;
    if(rows!==undefined&&!Array.isArray(rows))invalid=true;
    for(const row of Array.isArray(rows)?rows:[]){
      if(row?.type!=='diseaseImmunity')continue;
      const matches=Array.isArray(entries)?entries.filter(entry=>entry?.entryId===row.classEntryId&&entry.classId===row.classId):[];
      if(row.version!==1||!id(row.classEntryId)||!id(row.classId)||!id(row.featureId)||!level(row.minimumClassLevel)||
        matches.length!==1||!level(matches[0].level)||matches[0].level!==row.classLevel||row.classLevel<row.minimumClassLevel){invalid=true;continue;}
      sources.push({kind:'class-feature',classEntryId:row.classEntryId,classId:row.classId,featureId:row.featureId});
    }
  }
  // A verified positive source suffices even when another old source is unknown.
  if(sources.length)return known(true,sources);
  if(invalid)return review('Disease-immunity information is stale or unsupported; review it with the DM.');
  if(declared===false)return known(false,[]);
  return review('Disease immunity is unspecified; the DM must confirm whether this creature is immune.');
}

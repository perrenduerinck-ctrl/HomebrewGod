const plain=value=>Boolean(value&&typeof value==='object'&&!Array.isArray(value));
const actorKey=value=>typeof value==='string'&&/^(characters|monsters):[^/]{1,180}$/.test(value);
const identifier=value=>typeof value==='string'&&value.length>0&&value.length<=180&&!value.includes('/');
const copy=structuredClone;

export function validTerrainConcentration(binding){
 return plain(binding)&&Object.keys(binding).every(key=>['actorKey','spellId','startedAtMillis'].includes(key))&&actorKey(binding.actorKey)&&identifier(binding.spellId)&&Number.isFinite(binding.startedAtMillis)&&binding.startedAtMillis>0;
}
export function terrainConcentrationValue(actor,kind){
 if(actor==null)return null;
 if(!['characters','monsters'].includes(kind))throw Error('The terrain caster needs a public character or monster record.');
 const state=kind==='characters'?actor.combat:actor.spellcasting,value=state?.concentration;
 if(value==null)return null;
 if(!plain(value)||!identifier(value.spellId)||!Number.isFinite(value.startedAtMillis)||value.startedAtMillis<=0)throw Error('The terrain caster concentration needs DM review.');
 return {spellId:value.spellId,startedAtMillis:value.startedAtMillis};
}
export function terrainConcentrationStatus(binding,values={}){
 if(binding===null)return 'unbound';
 if(!validTerrainConcentration(binding))throw Error('The saved terrain concentration binding needs DM review.');
 if(!Object.hasOwn(values,binding.actorKey))return 'unknown';
 const value=values[binding.actorKey];
 return value&&value.spellId===binding.spellId&&value.startedAtMillis===binding.startedAtMillis?'active':'ended';
}
function bindings(zones){
 if(!Array.isArray(zones)||zones.length>64)throw Error('Too many or invalid terrain areas to verify concentration.');
 const result=new Map();
 for(const zone of zones){
  if(zone?.version!==2||zone.concentration==null)continue;
  const binding=zone.concentration;
  if(!validTerrainConcentration(binding)||binding.actorKey!==zone.sourceActorKey||binding.spellId!==zone.spellId)throw Error('The terrain concentration belongs to another caster or spell.');
  result.set(binding.actorKey,binding);
 }
 return result;
}

// Commands call this inside their existing read phase. Only the two fields
// needed for an exact concentration identity leave the source actor snapshot.
export async function readTerrainConcentrations(transaction,{db,doc,roomCode,zones=[]}){
 const values={};
 for(const key of bindings(zones).keys()){
  const split=key.indexOf(':'),kind=key.slice(0,split),id=key.slice(split+1),snapshot=await transaction.get(doc(db,'rooms',roomCode,kind,id));
  values[key]=terrainConcentrationValue(snapshot.exists()?snapshot.data():null,kind);
 }
 return values;
}

// Player clients do not subscribe to the complete monster collection. Observe
// only public casters already named by shared terrain, and retain no statistics,
// names, notes, positions or other fields from those snapshots.
export function createTerrainConcentrationObserver({db,doc,onSnapshot,onChange=()=>{}}){
 let scope='',generation=0,values={},errors={},queuedGeneration=null;
 const watchers=new Map();
 function changed(){
  const version=generation;if(queuedGeneration===version)return;queuedGeneration=version;
  queueMicrotask(()=>{if(queuedGeneration===version)queuedGeneration=null;if(version===generation)onChange();});
 }
 function detach(key){const watcher=watchers.get(key);if(watcher){watcher.active=false;watcher.unsubscribe?.();watchers.delete(key);}delete values[key];delete errors[key];}
 function stop(){generation++;for(const key of [...watchers.keys()])detach(key);scope='';values={};errors={};}
 function setContext({roomCode='',userUid=''}={}){
  const next=roomCode&&userUid?JSON.stringify([roomCode,userUid]):'';if(next===scope)return;
  stop();scope=next;changed();
 }
 function update(zones=[]){
  const requested=bindings(zones),desired=scope?requested:new Map();
  for(const key of [...watchers.keys()])if(!desired.has(key)){detach(key);changed();}
  if(!scope)return;
  const [roomCode]=JSON.parse(scope),version=generation;
  for(const key of desired.keys()){
   if(watchers.has(key))continue;
   const split=key.indexOf(':'),kind=key.slice(0,split),id=key.slice(split+1),watcher={active:true,unsubscribe:null};watchers.set(key,watcher);
   const current=()=>watcher.active&&version===generation&&watchers.get(key)===watcher;
   try{
    watcher.unsubscribe=onSnapshot(doc(db,'rooms',roomCode,kind,id),{includeMetadataChanges:true},snapshot=>{
     if(!current()||snapshot.metadata?.hasPendingWrites||snapshot.metadata?.fromCache)return;
     try{values[key]=terrainConcentrationValue(snapshot.exists()?snapshot.data():null,kind);delete errors[key];}
     catch{delete values[key];errors[key]='The terrain caster concentration needs DM review.';}
     changed();
    },()=>{if(!current())return;delete values[key];errors[key]='The terrain caster concentration could not be checked.';changed();});
   }catch{delete values[key];errors[key]='The terrain caster concentration could not be checked.';changed();}
  }
 }
 function retry(){for(const key of Object.keys(errors))detach(key);changed();}
 return {setContext,update,stop,retry,getSnapshot:()=>copy(values),getState:()=>({values:copy(values),errors:copy(errors),loading:[...watchers.keys()].filter(key=>!Object.hasOwn(values,key)&&!Object.hasOwn(errors,key))})};
}

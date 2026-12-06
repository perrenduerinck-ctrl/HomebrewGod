const plain=value=>Boolean(value&&typeof value==='object'&&!Array.isArray(value));
const bounded=(value,max)=>typeof value==='string'&&value.trim().length>0&&value.length<=max;
function validRow(row){
 return plain(row)&&Object.keys(row).every(key=>['id','label','instructions','targetKind','prompts'].includes(key))&&typeof row.id==='string'&&/^[a-z][a-z0-9-]{0,79}$/.test(row.id)&&bounded(row.label,100)&&bounded(row.instructions,3000)&&['object','special-target'].includes(row.targetKind)&&Array.isArray(row.prompts)&&row.prompts.length>0&&row.prompts.length<=6&&row.prompts.every(prompt=>bounded(prompt,300));
}
export function validSpellGuidedAlternatives(profile){
 return plain(profile)&&profile.version===1&&Object.keys(profile).every(key=>['version','alternatives'].includes(key))&&Array.isArray(profile.alternatives)&&profile.alternatives.length>0&&profile.alternatives.length<=4&&profile.alternatives.every(validRow)&&new Set(profile.alternatives.map(row=>row.id)).size===profile.alternatives.length;
}
export function getSpellGuidedAlternative(profile,id){
 if(!validSpellGuidedAlternatives(profile))return null;
 const row=profile.alternatives.find(row=>row.id===id);return row?{version:1,...structuredClone(row)}:null;
}
export function validSpellGuidedAlternativeCapture(value){
 if(!plain(value)||value.version!==1)return false;
 const {version,...row}=value;return validRow(row);
}
// Only the new declared alternative represents a known harmful guided mode.
// Legacy narrative declarations retain their existing semantics.
export function isHarmfulGuidedAlternative(request){
 return request?.kind==='guided'&&request.guided?.schemaVersion===3&&validSpellGuidedAlternativeCapture(request.guided.alternative);
}

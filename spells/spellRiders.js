const kinds=new Set('aberration beast celestial construct dragon elemental fey fiend giant humanoid monstrosity ooze plant undead'.split(' '));
export function spellRiderCreatureType(actor={},token={}) {
 const value=String(actor.creatureType||actor.type?.type||(typeof actor.type==='string'?actor.type:'')||actor.species?.creatureType||token.creatureType||'').toLowerCase();
 return kinds.has(value)?value:'';
}
const validModifier=m=>m&&(
 m.kind==='speed'&&m.mode==='penalty'&&Number.isFinite(m.value)&&m.value>0&&m.value<=100||
 ['reaction-restriction','healing-restriction'].includes(m.kind)&&m.mode==='restricted'||
 ['attack-roll','incoming-attack-roll'].includes(m.kind)&&['advantage','disadvantage'].includes(m.mode)&&(!m.attackCategory||['weapon','spell','any'].includes(m.attackCategory))&&(!m.against||m.against==='source')
);
export function validSpellRiders(value) {
 return Array.isArray(value)&&value.length<=8&&new Set(value.map(r=>r?.id)).size===value.length&&value.every(r=>r&&typeof r.id==='string'&&/^[a-z][a-z0-9-]{0,59}$/.test(r.id)&&['hit','failed-save','always'].includes(r.when)&&['until-start-source-turn','until-end-source-turn','until-start-target-turn','until-end-target-turn'].includes(r.duration)&&(!Object.hasOwn(r,'nextTurn')||typeof r.nextTurn==='boolean')&&(!r.consumeOn||['attack-made','attack-against-target'].includes(r.consumeOn))&&(!r.creatureTypes||Array.isArray(r.creatureTypes)&&r.creatureTypes.length>0&&r.creatureTypes.length<=14&&r.creatureTypes.every(t=>kinds.has(t)))&&Array.isArray(r.modifiers)&&r.modifiers.length>0&&r.modifiers.length<=4&&r.modifiers.every(validModifier)&&(!r.consumeOn||r.modifiers.every(m=>m.kind===(r.consumeOn==='attack-made'?'attack-roll':'incoming-attack-roll'))));
}
export function describeSpellRider(rider){
 const effects=rider.modifiers.map(m=>m.kind==='speed'?'Speed reduced by '+m.value+' feet':m.kind==='healing-restriction'?'Cannot regain hit points':m.kind==='reaction-restriction'?'Cannot take reactions':(m.mode==='advantage'?'Advantage':'Disadvantage')+' on '+(rider.consumeOn?'the next ':'')+(m.attackCategory==='weapon'?'weapon ':'')+'attack'+(m.kind==='incoming-attack-roll'?' against this creature':'')+(m.against==='source'?' against the caster':''));
 const endings={'until-start-source-turn':'until the start of the caster next turn','until-end-source-turn':'until the end of the caster '+(rider.nextTurn?'next ':'')+'turn','until-start-target-turn':'until the start of the target next turn','until-end-target-turn':'until the end of the target '+(rider.nextTurn?'next ':'')+'turn'};
 return (rider.creatureTypes?'For '+rider.creatureTypes.join('/')+' creatures: ':'')+effects.join('; ')+' '+endings[rider.duration]+'.';
}

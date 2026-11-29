
export function validSpellRiders(value) {
 return Array.isArray(value)&&value.length<=8&&new Set(value.map(r=>r?.id)).size===value.length&&value.every(r=>r&&typeof r.id==='string'&&/^[a-z][a-z0-9-]{0,59}$/.test(r.id)&&['hit','failed-save','always'].includes(r.when)&&['until-start-source-turn','until-end-source-turn','until-start-target-turn','until-end-target-turn'].includes(r.duration)&&Array.isArray(r.modifiers)&&r.modifiers.length>0&&r.modifiers.length<=4&&r.modifiers.every(m=>m&&(m.kind==='speed'&&m.mode==='penalty'&&Number.isFinite(m.value)&&m.value>0&&m.value<=100||['reaction-restriction','healing-restriction'].includes(m.kind)&&m.mode==='restricted')));
}

export function describeSpellRider(rider){
 const effects=rider.modifiers.map(m=>m.kind==='speed'?'Speed reduced by '+m.value+' feet':m.kind==='healing-restriction'?'Cannot regain hit points':'Cannot take reactions');
 const endings={'until-start-source-turn':'until the start of the caster next turn','until-end-source-turn':'until the end of the caster turn','until-start-target-turn':'until the start of the target next turn','until-end-target-turn':'until the end of the target turn'};
 return effects.join('; ')+' '+endings[rider.duration]+'.';
}

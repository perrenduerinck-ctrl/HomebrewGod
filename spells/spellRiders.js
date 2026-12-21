import {validActivatedRider} from './spellRiderActivation.js';
import {validPhysicalTurnExpiry} from '../combat/physicalTurnExpiry.js';
import {validRollDieModifier} from '../combat/rollDiceModifiers.js';
const kinds=new Set('aberration beast celestial construct dragon elemental fey fiend giant humanoid monstrosity ooze plant undead'.split(' '));
export function spellRiderCreatureType(actor={},token={}) {
 const value=String(actor.creatureType||actor.type?.type||(typeof actor.type==='string'?actor.type:'')||actor.species?.creatureType||token.creatureType||'').toLowerCase();
 return kinds.has(value)?value:'';
}
const validModifier=m=>m&&(
 validRollDieModifier(m)&&m.kind==='saving-throw-die'||
 m.kind==='scoped-damage-resistance'&&m.mode==='set'&&m.attackCategory==='weapon'&&['bludgeoning','piercing','slashing'].includes(m.damageType)||
 m.kind==='speed'&&m.mode==='penalty'&&Number.isFinite(m.value)&&m.value>0&&m.value<=100||
 ['reaction-restriction','healing-restriction'].includes(m.kind)&&m.mode==='restricted'||
 ['attack-roll','incoming-attack-roll','deferred-incoming-attack-roll'].includes(m.kind)&&['advantage','disadvantage'].includes(m.mode)&&(!m.attackCategory||['weapon','spell','any'].includes(m.attackCategory))&&(!m.against||m.against==='source')
);
export function validSpellRiders(value) {
 return Array.isArray(value)&&value.length<=8&&new Set(value.map(r=>r?.id)).size===value.length&&value.every(r=>r&&validActivatedRider(r)&&typeof r.id==='string'&&/^[a-z][a-z0-9-]{0,59}$/.test(r.id)&&['hit','failed-save','always'].includes(r.when)&&['until-start-source-turn','until-end-source-turn','until-start-target-turn','until-end-target-turn'].includes(r.duration)&&(!Object.hasOwn(r,'nextTurn')||typeof r.nextTurn==='boolean')&&(!r.consumeOn||['attack-made','attack-against-target','saving-throw-made'].includes(r.consumeOn))&&(!r.creatureTypes||Array.isArray(r.creatureTypes)&&r.creatureTypes.length>0&&r.creatureTypes.length<=14&&r.creatureTypes.every(t=>kinds.has(t)))&&Array.isArray(r.modifiers)&&r.modifiers.length>0&&r.modifiers.length<=4&&r.modifiers.every(validModifier)&&(r.consumeOn==='saving-throw-made'?r.saveConsumptionVersion===1&&r.duration==='until-end-source-turn'&&r.nextTurn===true&&r.modifiers.length===1&&r.modifiers.every(m=>validRollDieModifier(m)&&m.kind==='saving-throw-die'):r.saveConsumptionVersion===undefined&&!r.modifiers.some(m=>m.kind==='saving-throw-die')&&(!r.consumeOn||r.modifiers.every(m=>(r.consumeOn==='attack-made'?m.kind==='attack-roll':['incoming-attack-roll','deferred-incoming-attack-roll'].includes(m.kind))))));
}
export function describeSpellRider(rider){
 const effects=rider.modifiers.map(m=>m.kind==='saving-throw-die'?(m.mode==='penalty'?'Subtract':'Add')+' 1d'+m.value+(m.mode==='penalty'?' from':' to')+' the next '+(m.ability?m.ability.toUpperCase()+' ':'')+'saving throw':m.kind==='scoped-damage-resistance'?'Resistance to '+m.damageType+' damage from weapon attacks':m.kind==='speed'?'Speed reduced by '+m.value+' feet':m.kind==='healing-restriction'?'Cannot regain hit points':m.kind==='reaction-restriction'?'Cannot take reactions':(m.mode==='advantage'?'Advantage':'Disadvantage')+' on '+(rider.consumeOn?'the next ':'')+(m.attackCategory==='weapon'?'weapon ':'')+'attack'+(['incoming-attack-roll','deferred-incoming-attack-roll'].includes(m.kind)?' against this creature':'')+(m.against==='source'?' against the caster':''));
 const endings={'until-start-source-turn':'until the start of the caster next turn','until-end-source-turn':'until the end of the caster '+(rider.nextTurn?'next ':'')+'turn','until-start-target-turn':'until the start of the target next turn','until-end-target-turn':'until the end of the target '+(rider.nextTurn?'next ':'')+'turn'};
 return (rider.activation?'Wait until the caster’s next turn. Only the caster’s first attack against this creature qualifies; using it ends this one-use spell. ':'')+(rider.creatureTypes?'For '+rider.creatureTypes.join('/')+' creatures: ':'')+effects.join('; ')+' '+endings[rider.duration]+'.';
}

// A changed next-save declaration cannot silently spend a resource under old rules.
export function assertSavingThrowRiderPayment(request,spellId,riders=[],visibility){
 if(!request||request.kind==='guided')return;
 const expected=(Array.isArray(riders)?riders:[]).filter(r=>r?.consumeOn==='saving-throw-made'),captured=(Array.isArray(request.riders)?request.riders:[]).filter(r=>r?.consumeOn==='saving-throw-made');
 if(!expected.length&&!captured.length)return;
 const canonical=value=>JSON.stringify(value,(_key,row)=>row&&typeof row==='object'&&!Array.isArray(row)?Object.fromEntries(Object.entries(row).sort(([a],[b])=>a.localeCompare(b))):row);
 if(visibility==='dm'||request.sourceCollection!=='tokens'||request.spellId!==spellId||!expected.length||!validSpellRiders(expected)||!validSpellRiders(captured)||canonical(expected)!==canonical(captured)||request.schemaVersion!==4||!request.capabilities?.includes('rider-save-consumption-v1'))throw Error('The next-save effect rules changed. Review the original spell before spending its resource.');
}

export function validSavingThrowRiderTiming(spell={},duration={}){
 if(spell.consumeOn!=='saving-throw-made'||!spell.riderId)return true;
 if(duration.mode==='world-time')return Number.isFinite(duration.expiresAtWorldTime)&&duration.expiresAtWorldTime>0;
 const expiry=spell.turnExpiry;
 if(spell.turnExpiryNeedsReview)return false;
 if(expiry?.version===undefined&&expiry?.key?.startsWith('monsters:'))return false;
 if(expiry?.version!==undefined)return duration.mode==='until-end-source-turn'&&expiry.phase==='ends'&&expiry.key===spell.sourceActorKey&&validPhysicalTurnExpiry(expiry);
 return duration.mode==='until-end-source-turn'&&Boolean(expiry&&expiry.phase==='ends'&&typeof expiry.key==='string'&&/^(characters|monsters):[^/]{1,180}$/.test(expiry.key)&&expiry.key===spell.sourceActorKey&&typeof expiry.tokenId==='string'&&expiry.tokenId.length>0&&expiry.tokenId.length<=180&&!expiry.tokenId.includes('/')&&Number.isSafeInteger(expiry.threshold)&&expiry.threshold>0&&Number.isSafeInteger(expiry.combatSerial)&&expiry.combatSerial>=0&&Number.isSafeInteger(expiry.revision)&&expiry.revision>=0);
}

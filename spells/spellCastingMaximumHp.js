import {expireCharacterMaximumHp} from './spellMaximumHpCharacter.js';
import {settleTokenMaximumHpTarget} from './spellMaximumHpToken.js';

// Casting settles only the caster's own pool. Paying for a spell never grants
// a player permission to change a target's HP or another monster body.
export function settleSpellcastingMaximumHp(actor,token,{actorKind='characters',actorId,worldTime}={}){
 if(!['characters','monsters'].includes(actorKind)||!actorId)throw Error('Identify the spellcaster before settling maximum HP.');
 const tracked=actorKind==='characters'?actor?.combat?.spellMaximumHp!==undefined:token?.spellMaximumHp!==undefined;
 if(!tracked)return {changed:false};
 if(actor.visibility==='dm'||token.visibility==='dm'||token.collection==='dmTokens')return {changed:false,deferred:'private'};
 if(token.spellForm||actor[actorKind==='characters'?'combat':'spellcasting']?.activeSpellForm)return {changed:false,deferred:'transformed'};
 if(actorKind==='characters'?(token.linkedCharacterId!==actorId||token.linkedMonsterId||token.linkedMonster?.id):
  (token.linkedCharacterId||(token.linkedMonsterId||token.linkedMonster?.id)!==actorId))throw Error('The caster’s physical HP pool changed. Select its current token again.');
 const result=actorKind==='characters'?expireCharacterMaximumHp(actor,{characterId:actorId,worldTime}):settleTokenMaximumHpTarget(token,{tokenId:token.id,worldTime});
 if(result.needsReview)throw Error(result.reason);
 return {...result,...(actorKind==='monsters'&&result.changed?{tokenPatch:{currentHp:token.currentHp,maxHp:token.maxHp,hp:token.hp,spellMaximumHp:token.spellMaximumHp}}:{})};
}

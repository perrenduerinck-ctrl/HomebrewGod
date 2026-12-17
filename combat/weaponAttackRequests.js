import {isSpellOutcomeRequest} from '../spells/spellOutcomes.js';
const bonus=value=>value==null||String(value).trim()===''?null:/^[+-]?\d+$/.test(String(value).trim())?Math.max(-100,Math.min(100,Number(value))):null;
// Weapon attacks reuse the saved roll/condition workflow. Their damage remains
// a separate DM decision until the weapon-hit damage presets are implemented.
export function createWeaponAttackRequest({id,action,casterToken,targetIds,tokens,castingContext={},mapId=''}) {
 if(!casterToken||casterToken.visibility==='dm')return null;
 const raw=action.raw||action,typed=action.kind==='weapon'||['weapon','natural-weapon','attack','magic-attack'].includes(raw.contentKind)||['melee','ranged'].includes(raw.attackType||raw.attack?.type)||bonus(raw.attackBonus??raw.toHit??raw.attack?.bonus)!==null;
 if(!typed)return null;
 if(!Array.isArray(targetIds)||targetIds.length!==1)throw new Error('Choose one target for each weapon attack.');
 const target=tokens.find(t=>t.id===targetIds[0]);if(!target)throw new Error('The attack target no longer exists.');if(target.visibility==='dm')return null;
 const request={schemaVersion:1,id,status:'pending',spellId:'weapon:'+String(action.id||raw.id||'attack').slice(0,140),spellName:action.name||raw.name||'Weapon attack',createdAtMillis:Date.now(),sourceTokenId:casterToken.id,sourceCollection:'tokens',sceneId:casterToken.sceneId||'',floorId:casterToken.floorId||'',mapId,slotLevel:0,attackCategory:raw.contentKind==='magic-attack'?'spell':'weapon',rollOnly:true,maxTargets:1,targets:[{tokenId:target.id,name:target.name||'Target',collection:'tokens',characterId:target.linkedCharacterId||'',monsterId:target.linkedMonsterId||target.linkedMonster?.id||'',sceneId:target.sceneId||'',floorId:target.floorId||''}],attack:{type:raw.ranged===true||/ranged/i.test(String(raw.attackType||raw.attack?.type||''))?'ranged':'melee',bonus:bonus(raw.attackBonus??raw.toHit??raw.attack?.bonus)},save:null,damage:[],healing:[],temporaryHp:0,conditions:[],removesConditions:[],modifiers:[],units:[],concentration:false,spellDuration:'Instantaneous',rules:{},castingContext:structuredClone(castingContext),notes:'This records the weapon attack roll and consumes applicable next-attack effects. Resolve weapon damage separately using the existing HP controls.'};
 if(raw.contentKind==='weapon'&&typeof raw.id==='string'&&raw.id){request.schemaVersion=4;request.capabilities=['held-weapon-attack-v1'];request.heldWeaponAttack={version:1,itemId:raw.id};}
 if(!isSpellOutcomeRequest(request))throw new Error('This attack needs manual resolution.');return request;
}

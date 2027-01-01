import {validNextHitProfile} from './spellNextHitCapture.js';
import {LEVEL_ONE_WEAPON_HIT_PROFILES} from '../data/levelOneWeaponHitProfiles.js';
const exact=(value,fields)=>Boolean(value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length===fields.length&&fields.every(key=>Object.hasOwn(value,key)));
const canonical=value=>JSON.stringify(value,(_key,row)=>row&&typeof row==='object'&&!Array.isArray(row)?Object.fromEntries(Object.entries(row).sort(([a],[b])=>a.localeCompare(b))):row);
export function declareNextHitSpell(profile){
 if(!validNextHitProfile(profile))throw Error('Choose the original pre-cast next-hit spell rules.');
 return{version:1,profile:structuredClone(profile)};
}
export function validNextHitDeclaration(request){
 const declaration=request?.nextHitSpell;if(declaration===undefined)return true;
 if(!exact(declaration,['version','profile'])||declaration.version!==1||!validNextHitProfile(declaration.profile)||canonical(LEVEL_ONE_WEAPON_HIT_PROFILES[request.spellId])!==canonical(declaration.profile))return false;
 const target=request.targets?.[0],key=target?.characterId?'characters:'+target.characterId:target?.monsterId?'monsters:'+target.monsterId:'';
 return request.kind==='guided'&&request.guided?.schemaVersion===2&&request.guided.duration?.kind==='timed'&&request.guided.duration.seconds===declaration.profile.durationSeconds&&request.concentration===true&&Number.isInteger(request.slotLevel)&&request.slotLevel>=1&&request.slotLevel<=9&&request.sourceCollection==='tokens'&&request.targets?.length===1&&target.tokenId===request.sourceTokenId&&key===request.sourceActorKey&&!(request.guided.decisions||[]).some(row=>row.outcome==='resolved');
}

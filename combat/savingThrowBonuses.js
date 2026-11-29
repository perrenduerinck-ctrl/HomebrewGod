import {getCharacterSavingThrowBonus} from '../characterSheet/index.js';
const names={str:'strength',dex:'dexterity',con:'constitution',int:'intelligence',wis:'wisdom',cha:'charisma'};
export function getActorSavingThrowBonus(actor={},kind,ability){
 if(kind==='characters')return getCharacterSavingThrowBonus(actor,ability);
 if(kind!=='monsters'||!names[ability])return null;
 const entries=Array.isArray(actor.savingThrows)?actor.savingThrows:typeof actor.savingThrows==='string'?actor.savingThrows.split(/[,;]/):[];
 for(const entry of entries){if(typeof entry!=='string')continue;const value=entry.trim().toLowerCase(),prefix=value.match(/^([a-z]+)/)?.[1];if(![ability,names[ability]].includes(prefix))continue;const number=value.match(/^[a-z]+\s*([+-]?\d+)$/);return number?Number(number[1]):null;}
 const score=actor.abilities?.[ability];return typeof score==='number'&&Number.isFinite(score)?Math.floor((score-10)/2):null;
}

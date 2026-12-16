const bonuses=new Set([0,2,5]);
const plain=value=>Boolean(value&&typeof value==='object'&&!Array.isArray(value));
export function validSavingThrowCover(value,ability){
 if(value===undefined)return true;
 return plain(value)&&Object.keys(value).length===4&&Object.keys(value).every(k=>['version','declaredBonus','appliedBonus','ignored'].includes(k))&&value.version===1&&ability==='dex'&&bonuses.has(value.declaredBonus)&&typeof value.ignored==='boolean'&&value.appliedBonus===(value.ignored?0:value.declaredBonus);
}
export function savingThrowCover({ability,coverBonus=0,ignoreCover=false}={}){
 if(!bonuses.has(coverBonus)||typeof ignoreCover!=='boolean')throw Error('Choose a valid declared cover bonus: none, half cover (+2), or three-quarters cover (+5).');
 if(coverBonus===0&&!ignoreCover)return null;
 if(ability!=='dex')throw Error('Cover bonuses and this cover exception apply only to Dexterity saving throws.');
 return {version:1,declaredBonus:coverBonus,appliedBonus:ignoreCover?0:coverBonus,ignored:ignoreCover};
}

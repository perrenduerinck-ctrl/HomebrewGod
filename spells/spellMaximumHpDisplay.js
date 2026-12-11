const record=value=>Boolean(value&&typeof value==='object'&&!Array.isArray(value));
const id=value=>typeof value==='string'&&value.length>0&&value.length<=180&&value===value.trim()&&!/[\u0000-\u001f/]/.test(value);

export function readMaximumHpSpellNames(state){
  const saved=state?.spellMaximumHpDisplay;if(saved===undefined)return {};
  if(!record(saved)||saved.version!==1||Object.keys(saved).length!==2||!record(saved.spells)||Object.keys(saved.spells).length>128||
    Object.entries(saved.spells).some(([key,row])=>!id(key)||!record(row)||Object.keys(row).length!==4||!id(row.spellId)||!id(row.castId)||
      typeof row.name!=='string'||!row.name.trim()||row.name.length>160||typeof row.sourceActorKey!=='string'||!/^(characters|monsters):/.test(row.sourceActorKey)||!id(row.sourceActorKey.slice(row.sourceActorKey.indexOf(':')+1)))){
    throw Error('The saved maximum-HP effect names need DM review; they were preserved.');
  }
  return structuredClone(saved.spells);
}

export function rememberMaximumHpSpell(state,entry,name){
  const spells=readMaximumHpSpellNames(state),ledger=state.spellMaximumHp;
  const retained=[...ledger.entries,...ledger.history.map(row=>row.entry)],ids=new Set(retained.map(row=>row.id));
  const display={spellId:entry.spellId,castId:entry.castId,sourceActorKey:entry.sourceActorKey,name:typeof name==='string'&&name.trim()?name.trim().slice(0,160):'Spell'};
  if(spells[entry.id]&&['spellId','castId','sourceActorKey','name'].some(key=>spells[entry.id][key]!==display[key]))throw Error('The maximum-HP effect identity already has a different saved spell name.');
  state.spellMaximumHpDisplay={version:1,spells:{...Object.fromEntries(Object.entries(spells).filter(([key])=>ids.has(key))),[entry.id]:display}};
}

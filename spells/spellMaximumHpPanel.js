import {readCharacterMaximumHp} from './spellMaximumHpCharacter.js';
import {maximumHpTokenContext,readMaximumHpToken} from './spellMaximumHpToken.js';
import {readMaximumHpSpellNames} from './spellMaximumHpDisplay.js';
import {changeSpellMaximumHp} from './spellMaximumHpPersistence.js';

const escape=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const labels={manual:'DM ending or correction','disease-removal':'Confirm disease-removing magic','maximum-hp-restoration':'Confirm maximum-HP restoration','spell-ending':'Confirm the spell ended'};
const characterAlias=(token,id)=>token.visibility!=='dm'&&token.collection!=='dmTokens'&&!token.spellForm&&!token.linkedMonsterId&&!token.linkedMonster?.id&&token.type!=='object'&&token.sourceType!=='object'&&!token.linkedObjectId&&token.linkedCharacterId===id;
const clock=value=>typeof value==='number'&&Number.isFinite(value)&&value>=0&&value<=1000000000000;
const remainingTime=seconds=>seconds>=3600?Math.ceil(seconds/3600)+' h':seconds>=60?Math.ceil(seconds/60)+' min':seconds+' sec';

export function createMaximumHpPanel({root,getActors,getTokens,getRoomData,getIsDm,getUserUid,getDependencies,onNotice=()=>{},onChange=()=>{}}){
  let scope='',generation=0,signature='',processSignature='',busy=false,again=false,rows=new Map();
  const notices=new Map(),drafts=new Map(),working=new Set();
  const identity=()=>{const d=getDependencies();return JSON.stringify([d.roomCode||'',d.userUid||'',getIsDm()]);};
  const aliases=ownerKey=>ownerKey.startsWith('characters:')?getTokens().filter(token=>characterAlias(token,ownerKey.slice(11))).map(token=>token.id):[];
  function collect(){
    const sources=getActors(),result=[],now=getRoomData().worldTime;
    for(const source of sources){
      if(source.kind!=='characters'||source.value.visibility==='dm'||source.value.combat?.spellMaximumHp===undefined||!getIsDm()&&source.value.ownerUid!==getUserUid())continue;
      const ownerKey='characters:'+source.id,state=source.value.combat;
      try{
        if(state.activeSpellForm)throw Error('Review the original HP pool while this creature is transformed.');
        const current=readCharacterMaximumHp(source.value,{characterId:source.id});if(current.needsReview)throw Error(current.reason);
        const aliasState=getTokens().filter(token=>characterAlias(token,source.id)).map(token=>[token.id,token.currentHp,token.maxHp,token.hp?.current,token.hp?.maximum]);
        const needsSync=aliasState.some(([,hp,max,nestedHp,nestedMax])=>hp!==state.currentHp||max!==state.maxHp||nestedHp!==state.currentHp||nestedMax!==state.maxHp);
        result.push({ownerKey,name:source.value.name||source.value.identity?.name||'Character',state,names:readMaximumHpSpellNames(state),ledger:current.ledger,aliasState,needsSync});
      }catch(error){result.push({ownerKey,name:source.value.name||source.value.identity?.name||'Character',reason:error.message});}
    }
    if(getIsDm())for(const token of getTokens()){
      if(token.visibility==='dm'||token.linkedCharacterId||token.spellMaximumHp===undefined)continue;
      const ownerKey='tokens:'+token.id;
      try{
        const context=maximumHpTokenContext(token,{tokenId:token.id,worldTime:now}),state=readMaximumHpToken(token,context);
        const actor=context.bodyKey==='unlinked'?null:sources.find(source=>source.kind==='monsters'&&'monsters:'+source.id===context.bodyKey)?.value;
        if(context.bodyKey!=='unlinked'&&(!actor||actor.visibility==='dm'||actor.spellcasting?.activeSpellForm))throw Error('Review the public creature occupying this HP pool.');
        result.push({ownerKey,name:token.name||'Creature',state,names:readMaximumHpSpellNames(token),ledger:state.spellMaximumHp});
      }catch(error){result.push({ownerKey,name:token.name||'Creature',reason:error.message});}
    }
    for(const row of result)if(row.ledger&&(!clock(now)||now<row.ledger.asOfWorldTime))row.reason='Review the campaign clock before processing maximum-HP effects.';
    return result.filter(row=>row.reason||row.ledger?.entries.length||row.needsSync);
  }
  function render(){
    const next=JSON.stringify([scope,[...rows.values()].map(row=>[row.ownerKey,row.name,row.reason,row.ledger,row.names,row.state?.maxHp,row.state?.currentHp,row.aliasState]),getRoomData().worldTime,[...notices],[...working],[...drafts]]);if(next===signature)return;signature=next;
    root.hidden=rows.size===0;if(root.hidden){root.replaceChildren();return;}
    const now=getRoomData().worldTime;
    root.innerHTML='<h3>Maximum-HP effects</h3>'+[...rows.values()].map(row=>{
      const key=escape(row.ownerKey),message=notices.get(row.ownerKey)||row.reason;
      if(row.reason)return '<article data-maximum-hp-owner="'+key+'"><strong>'+escape(row.name)+'</strong><p role="alert">'+escape(message)+'</p><button type="button" data-maximum-hp-retry>Review again</button></article>';
      return '<article data-maximum-hp-owner="'+key+'"><strong>'+escape(row.name)+'</strong><p>Maximum '+row.state.maxHp+' · base '+row.ledger.baseMaximum+'. Ending a reduction does not heal lost HP.</p>'+(row.needsSync?'<p>Linked HP displays need synchronization. A connected DM repairs them using this creature’s current HP.</p>':'')+row.ledger.entries.map(entry=>{
        const entryKey=row.ownerKey+'/'+entry.id,reason=drafts.get(entryKey)||'manual',remaining=Math.max(0,Math.ceil(entry.expiresAtWorldTime-now)),name=row.names[entry.id]?.name||'Spell';
        const options=['manual',...entry.removalTags];
        const stronger=row.ledger.entries.some(other=>other.kind===entry.kind&&other.spellId===entry.spellId&&other.amount>entry.amount);
        return '<div data-maximum-hp-effect="'+escape(entry.id)+'"><span>'+escape(name)+' · '+(entry.kind==='increase'?'+':'−')+entry.amount+' maximum HP'+(stronger?' (suppressed by a stronger casting)':'')+' · '+(remaining?'ends in '+remainingTime(remaining)+' of campaign time':'expiration pending')+'</span>'+(getIsDm()?'<label>Recovery<select data-maximum-hp-reason '+(working.has(row.ownerKey)?'disabled':'')+'>'+options.map(value=>'<option value="'+escape(value)+'" '+(reason===value?'selected':'')+'>'+escape(labels[value])+'</option>').join('')+'</select></label><button type="button" data-maximum-hp-end '+(working.has(row.ownerKey)?'disabled':'')+'>End this effect</button>':'<p>The DM manages recovery and expiration.</p>')+'</div>';
      }).join('')+(message?'<p role="alert">'+escape(message)+'</p><button type="button" data-maximum-hp-retry>Review again</button>':'')+'</article>';
    }).join('');
  }
  async function process(){
    if(!getIsDm()||!getDependencies().roomCode)return;if(busy){again=true;return;}
    const now=getRoomData().worldTime,next=JSON.stringify([scope,now,[...rows.values()].map(row=>[row.ownerKey,row.reason,row.ledger?.revision,row.state?.currentHp,row.state?.maxHp,row.aliasState])]);
    if(next===processSignature)return;processSignature=next;busy=true;const version=generation;
    try{
      for(const row of rows.values()){
        if(version!==generation||!getIsDm())return;
        if(row.reason||!row.needsSync&&!row.ledger?.entries.some(entry=>entry.expiresAtWorldTime<=now)||working.has(row.ownerKey))continue;
        try{await changeSpellMaximumHp({...getDependencies(),ownerKey:row.ownerKey,action:'expire',aliasTokenIds:aliases(row.ownerKey)});if(version===generation){notices.delete(row.ownerKey);onChange();}}
        catch(error){if(version===generation){notices.set(row.ownerKey,error.message);onNotice(error.message);}}
      }
    }finally{busy=false;if(version===generation)render();if(again){again=false;queueMicrotask(refresh);}}
  }
  function stop(){generation++;scope='';signature='';processSignature='';again=false;rows.clear();notices.clear();drafts.clear();working.clear();root.hidden=true;root.replaceChildren();}
  function refresh(){
    const next=identity();if(next!==scope){stop();scope=next;}
    if(!getDependencies().roomCode)return;
    rows=new Map(collect().map(row=>[row.ownerKey,row]));render();void process();
  }
  root.addEventListener('change',event=>{
    const field=event.target.closest('[data-maximum-hp-reason]'),card=field?.closest('[data-maximum-hp-owner]'),effect=field?.closest('[data-maximum-hp-effect]');
    if(card&&effect)drafts.set(card.dataset.maximumHpOwner+'/'+effect.dataset.maximumHpEffect,field.value);
  });
  root.addEventListener('click',async event=>{
    const retry=event.target.closest('[data-maximum-hp-retry]');if(retry){processSignature='';refresh();return;}
    const button=event.target.closest('[data-maximum-hp-end]'),card=button?.closest('[data-maximum-hp-owner]'),effect=button?.closest('[data-maximum-hp-effect]'),row=card&&rows.get(card.dataset.maximumHpOwner);
    if(!row||!effect||!getIsDm()||working.has(row.ownerKey))return;
    const entry=row.ledger.entries.find(value=>value.id===effect.dataset.maximumHpEffect);if(!entry)return;
    const version=generation,reason=drafts.get(row.ownerKey+'/'+entry.id)||'manual';working.add(row.ownerKey);render();
    try{
      await changeSpellMaximumHp({...getDependencies(),ownerKey:row.ownerKey,action:'end',expectedEntry:structuredClone(entry),reason,aliasTokenIds:aliases(row.ownerKey)});
      if(version===generation){notices.delete(row.ownerKey);onNotice('Maximum-HP recovery recorded. Lost HP was not healed.');onChange();}
    }catch(error){if(version===generation){notices.set(row.ownerKey,error.message);onNotice(error.message);}}
    finally{if(version===generation){working.delete(row.ownerKey);refresh();}}
  });
  return {refresh,stop,hasVisible:()=>!root.hidden};
}

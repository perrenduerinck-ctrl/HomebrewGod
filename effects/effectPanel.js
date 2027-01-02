import {createTurnBuffControls} from './turnBuffControls.js';
import {createCommandControls} from './commandControls.js';
import {createNextHitControls} from './nextHitControls.js';
import {SPELL_CREATURE_TYPES} from '../spells/spellConditionRules.js';
import {createAfterHitTurnControls} from './afterHitTurnControls.js';
import {createEnsnaringEscapeControls} from './ensnaringEscapeControls.js';
import {conditionEffectMatchesToken,conditionActorKey} from './conditionSourceRules.js';
import {getEffectExpirationReason} from './effectDuration.js';
import {spellTurnReviewReason,spellTurnReviewSignature} from './spellTurnReviewModel.js';
import {conditionRepeatOpportunity,describeConditionRepeatReview} from './conditionRepeatSaves.js';
import {captureConditionBinding} from './conditionSourceRules.js';
import {
  EFFECT_DURATION_MODES,
  EFFECT_MODIFIER_KINDS,
  EFFECT_MODIFIER_MODES,
  EFFECT_TYPES,
  normalizeEffectModifier
} from "./effectModel.js";
import { formatEffectDuration } from "./effectDuration.js";

const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (character) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
})[character]);
const label = (value) => String(value || "").replace(/-/g, " ")
  .replace(/\b\w/g, (character) => character.toUpperCase());

function ensureStyles(document) {
  if (document.getElementById("gameplayEffectPanelStyles")) return;
  const link = document.createElement("link");
  link.id = "gameplayEffectPanelStyles";
  link.rel = "stylesheet";
  link.href = new URL("./effectPanel.css?v=level1-command-20270102", import.meta.url).href;
  document.head.append(link);
}

export function createEffectPanel({
  root,
  registry,
  runtime,
  getTokens = () => [],
  getIsDm = () => false,
  getRoomCode = () => "",
  getUserId = () => "",
  getContext = () => ({}),
  getTimingHistory = () => [],
  getOptionalRollHistory = () => [],
  getEscapeHistory = () => [],
  getWakeHistory = () => [],
  getAnimationOptions = () => [],
  onApply = null,
  onRemove = null,
  onResolveSave = null,
  onResolveHitTurn = null,
  onResolveEnsnaringEscape = null,
  onResolveNextHit = null,
  onResolveTurnBuff = null,
  onResolveCommandSave = null,
  onResolveCommandTurn = null,
  getTurnBuffRecipient = () => null,
  // Panels may mount before the first room snapshot or fixture seed arrives.
  getHitSpellRoom = () => ({}),
  onResolveDamageSave = null,
  onWakeCondition = null,
  onReviewTurn = null,
  onUseOptionalBonus = null
} = {}) {
  if (!root || !registry?.list || !runtime?.getSnapshot) {
    throw new Error("Effects panel requires a root, registry, and runtime.");
  }
  const document = root.ownerDocument || globalThis.document;
  ensureStyles(document);
  let customModifiers = [];
  let focusedTokenId = "";
  let tokenOptionsSignature = null;
  let targetNeedsChoice = false;
  let activeSignature = '';
  const afterHitTurnControls=new Map();
  root.innerHTML = `
    <section class="hg-gameplay-effects">
      <div class="hg-effect-intro"><div><span>GAMEPLAY STATE</span><h3>Conditions, Buffs & Debuffs</h3><p>Rules remain authoritative. Visual effects are optional and cannot block changes.</p></div></div>
      <form data-effect-form>
        <div class="hg-effect-grid">
          <label>Effect<select data-effect-field="definitionId"><option value="__custom__">Custom effect</option></select></label>
          <label>Type<select data-effect-field="type">${EFFECT_TYPES.map((value) => `<option value="${value}">${label(value)}</option>`).join("")}</select></label>
          <label class="hg-effect-wide">Name<input data-effect-field="name" maxlength="120" placeholder="Blessed, slowed, marked…"></label>
          <label>Target<select required data-effect-field="targetTokenId"></select></label>
          <label>Source<select data-effect-field="sourceId"><option value="">No source</option></select></label>
          <label>Duration<select data-effect-field="durationMode">${EFFECT_DURATION_MODES.map((value) => `<option value="${value}">${label(value)}</option>`).join("")}</select></label>
          <label data-duration-value>Value<input data-effect-field="durationValue" type="number" min="1" max="9999" value="1"></label>
          <label data-duration-unit>World-time unit<select data-effect-field="durationUnit"><option>minutes</option><option>seconds</option><option>hours</option><option>days</option></select></label>
        </div>
        <fieldset data-ward-manual-review hidden style="min-width:0"><legend>Creature-ward source review</legend><p>This target has a creature ward. Known source types are checked automatically. For an unknown source, record the actual type and circumstances; the ward never cures an existing condition.</p><label>Unknown source classification<select data-effect-field="wardSourceCreatureType"><option value="">Use the known source type, or confirm below</option>${SPELL_CREATURE_TYPES.map(type=>`<option value="${type}">${label(type)}</option>`).join('')}<option value="non-creature">Environmental or other non-creature source</option></select></label><label>Source review<textarea data-effect-field="wardSourceReviewNote" rows="2" maxlength="1000"></textarea></label></fieldset>
        <details class="hg-effect-advanced"><summary>Custom modifiers and animation IDs</summary>
          <div class="hg-effect-modifier-builder">
            <label>Modifier<select data-effect-modifier="kind">${EFFECT_MODIFIER_KINDS.map((value) => `<option value="${value}">${label(value)}</option>`).join("")}</select></label>
            <label>Mode<select data-effect-modifier="mode">${EFFECT_MODIFIER_MODES.map((value) => `<option value="${value}">${label(value)}</option>`).join("")}</select></label>
            <label>Value<input data-effect-modifier="value" type="number" value="0"></label>
            <label>Ability / damage type<input data-effect-modifier="qualifier" maxlength="40"></label>
            <button type="button" data-effect-action="add-modifier">Add modifier</button>
          </div>
          <div data-effect-modifier-list></div>
          <datalist data-effect-animation-list></datalist>
          <div class="hg-effect-grid">
            <label>Start animation<input list="gameplayEffectAnimationIds" data-effect-field="startAnimationId" maxlength="180"></label>
            <label>Sustain animation<input list="gameplayEffectAnimationIds" data-effect-field="sustainAnimationId" maxlength="180"></label>
            <label>End animation<input list="gameplayEffectAnimationIds" data-effect-field="endAnimationId" maxlength="180"></label>
          </div>
        </details>
        <button class="hg-effect-apply" type="submit">Apply Effect</button>
        <p class="hg-effect-status" role="status" data-effect-status></p>
      </form>
      <div class="hg-effect-list" data-gameplay-effect-list></div>
    </section>`;

  const form = root.querySelector("[data-effect-form]");
  const field = (name) => root.querySelector(`[data-effect-field="${name}"]`);
  const status = root.querySelector("[data-effect-status]");
  const modifierList = root.querySelector("[data-effect-modifier-list]");
  const definitionSelect = field("definitionId");
  const typeSelect = field("type");
  const nameInput = field("name");
  const targetSelect = field("targetTokenId");
  const sourceSelect = field("sourceId");

  const setStatus = (message) => { status.textContent = message || ""; };

  let wardDraftScope='';
  function clearWardSourceDraft(){field('wardSourceCreatureType').value='';field('wardSourceReviewNote').value='';}
  function refreshWardSourceReview(){const scope=JSON.stringify([getRoomCode(),getUserId()]);if(scope!==wardDraftScope){wardDraftScope=scope;clearWardSourceDraft();}const token=getTokens().find(token=>token.id===targetSelect.value),condition=typeSelect.value==='condition'&&['charmed','frightened'].includes(definitionSelect.value),ward=token&&runtime.getSnapshot().some(effect=>(effect.spell||effect.timing?.spell)?.defense?.profile?.kind==='creature-ward'&&conditionEffectMatchesToken(effect,token)&&!getEffectExpirationReason(effect,getContext()));root.querySelector('[data-ward-manual-review]').hidden=!condition||!ward;}
  function renderModifierList() {
    modifierList.replaceChildren(...customModifiers.map((modifier, index) => {
      const item = document.createElement("span");
      item.className = "hg-effect-modifier-chip";
      item.textContent = `${label(modifier.kind)} · ${label(modifier.mode)}${modifier.value ? ` ${modifier.value}` : ""}`;
      const remove = document.createElement("button");
      remove.type = "button";
      remove.textContent = "×";
      remove.title = "Remove modifier";
      remove.addEventListener("click", () => {
        customModifiers.splice(index, 1);
        renderModifierList();
      });
      item.append(remove);
      return item;
    }));
  }

  function refreshDefinitions() {
    const selected = definitionSelect.value;
    definitionSelect.innerHTML = '<option value="__custom__">Custom effect</option>' +
      registry.list().map((entry) =>
        `<option value="${escapeHtml(entry.id)}">${escapeHtml(entry.name)}</option>`).join("");
    definitionSelect.value = [...definitionSelect.options].some((option) => option.value === selected)
      ? selected
      : definitionSelect.options[0]?.value || "__custom__";
  }

  function refreshTokens() {
    const tokens = getTokens() || [];
    const signature = JSON.stringify(tokens.map(token=>[token.id||token.tokenId,token.name||'Token']));
    if (signature === tokenOptionsSignature) return;
    tokenOptionsSignature = signature;
    const selectedTarget = targetSelect.value;
    const selectedSource = sourceSelect.value;
    const options = tokens.map((token) =>
      `<option value="${escapeHtml(token.id || token.tokenId)}">${escapeHtml(token.name || "Token")}</option>`).join("");
    targetSelect.innerHTML = options || '<option value="">No tokens on this map</option>';
    sourceSelect.innerHTML = '<option value="">No source</option>' + options;
    if ([...targetSelect.options].some((option) => option.value === selectedTarget)) targetSelect.value = selectedTarget;
    if ([...sourceSelect.options].some((option) => option.value === selectedSource)) sourceSelect.value = selectedSource;
    else if (selectedSource) { sourceSelect.add(new Option('Source no longer available — choose again',selectedSource,true,true)); }
    if (selectedTarget && !tokens.some(token=>(token.id||token.tokenId)===selectedTarget)) targetNeedsChoice = true;
    if (targetNeedsChoice) { targetSelect.insertBefore(new Option('Choose a target again','',true,true),targetSelect.firstChild);targetSelect.value=''; }
  }

  function refreshAnimations() {
    const list = root.querySelector("[data-effect-animation-list]");
    list.id = "gameplayEffectAnimationIds";
    const values = [
      "status-debuff-poison", "status-debuff-entangle", "status-debuff-sleep",
      "status-debuff-confusion", "status-debuff-shock", "status-buff-blessing",
      ...(getAnimationOptions() || []).map((entry) => entry.id || entry)
    ];
    list.innerHTML = [...new Set(values.filter(Boolean))]
      .map((value) => `<option value="${escapeHtml(value)}"></option>`).join("");
  }

  function updateDefinitionFields() {
    const definition = registry.get(definitionSelect.value);
    const custom = !definition;
    nameInput.readOnly = !custom;
    typeSelect.disabled = !custom;
    if (definition) {
      nameInput.value = definition.name;
      typeSelect.value = definition.type;
      field("startAnimationId").value = definition.animation.startAnimationId || "";
      field("sustainAnimationId").value = definition.animation.sustainAnimationId || "";
      field("endAnimationId").value = definition.animation.endAnimationId || "";
    } else {
      nameInput.value = "";
      typeSelect.value = "condition";
    }
  }

  function updateDurationFields() {
    const mode = field("durationMode").value;
    root.querySelector("[data-duration-value]").hidden =
      !["rounds", "turns", "world-time"].includes(mode);
    root.querySelector("[data-duration-unit]").hidden = mode !== "world-time";
  }

  let timingHistoryLimit=50;
  function renderTimingHistory(){
    let section=root.querySelector('[data-spell-turn-history]');
    if(!section){section=document.createElement('details');section.dataset.spellTurnHistory='';const title=document.createElement('summary');title.textContent='Timing decisions';const content=document.createElement('div');content.dataset.spellTurnHistoryList='';section.append(title,content);root.append(section);}
    const records=(getTimingHistory()||[]).filter(row=>!focusedTokenId||row.targetTokenId===focusedTokenId).sort((a,b)=>b.createdAtMillis-a.createdAtMillis),list=section.querySelector('[data-spell-turn-history-list]');
    const signature=JSON.stringify([records.length,timingHistoryLimit,records.slice(0,timingHistoryLimit).map(record=>[record.id,record.createdAtMillis,record.name,record.timing.spellTurnReview.action,record.timing.spellTurnReview.reason])]);if(list.dataset.signature===signature)return;list.dataset.signature=signature;
    if(!records.length){list.textContent='No recorded timing decisions.';return;}
    list.replaceChildren(...records.slice(0,timingHistoryLimit).map(record=>{const row=document.createElement('p'),history=record.timing.spellTurnReview,action={keep:'Kept active for review',end:'Ended',reanchor:'Set a new turn ending'}[history.action];row.dataset.spellTurnHistoryId=history.id;row.textContent=record.name.replace(/^\[History\]\s*/,'')+': '+action+'. '+history.reason;return row;}));
    if(records.length>timingHistoryLimit){const more=document.createElement('button');more.type='button';more.dataset.spellTurnHistoryMore='';more.textContent='Show earlier decisions';more.addEventListener('click',()=>{timingHistoryLimit+=50;renderTimingHistory();});list.append(more);}
  }
  function turnReviewControls(record,reason){
    const box=document.createElement('details');box.dataset.spellTurnReview=record.id;box.className='hg-effect-turn-review';const title=document.createElement('summary');title.textContent='Review turn ending';const note=document.createElement('p');note.textContent=reason+' The effect remains active while awaiting the DM’s decision.';
    const actionLabel=document.createElement('label');actionLabel.textContent='Decision';const action=document.createElement('select');action.dataset.spellTurnDecision='';for(const [value,text]of [['keep','Keep active for review'],['end','End now'],['reanchor','Set a new upcoming turn ending']]){const option=document.createElement('option');option.value=value;option.textContent=text;action.append(option);}actionLabel.append(action);
    const reasonLabel=document.createElement('label');reasonLabel.textContent='Reason';const input=document.createElement('textarea');input.maxLength=1000;input.required=true;input.dataset.spellTurnReason='';reasonLabel.append(input);
    const skipLabel=document.createElement('label'),skip=document.createElement('input');skip.type='checkbox';skip.dataset.spellTurnSkipCurrent='';skipLabel.className='hg-effect-turn-choice';skipLabel.append(skip,document.createTextNode('Skip the current turn’s end if the bound creature is acting now'));skipLabel.hidden=!record.duration.mode.includes('end');
    const save=document.createElement('button');save.type='button';save.dataset.spellTurnRecord='';save.textContent='Record decision';save.disabled=getIsDm()!==true;let busy=false,pending=null;
    const update=()=>{skip.disabled=action.value!=='reanchor';};action.addEventListener('change',update);update();
    save.addEventListener('click',async()=>{if(busy||getIsDm()!==true)return;if(!input.value.trim()){setStatus('Record a reason for this timing decision.');input.focus();return;}const room=getRoomCode(),user=getUserId(),context=getContext(),initiative=context.initiative||context.initiativeState||{},decision={action:action.value,reason:input.value.trim(),nextTurn:skip.checked===true,...(action.value==='reanchor'?{expectedTurn:{combatSerial:context.spellTurns?.combatSerial,revision:context.spellTurns?.revision,currentCombatantId:initiative.currentCombatantId}}:{})},signature=JSON.stringify(decision);if(!pending||pending.signature!==signature)pending={signature,id:globalThis.crypto.randomUUID()};busy=true;save.disabled=true;try{await onReviewTurn(record,{reviewId:pending.id,decision,expectedSignature:spellTurnReviewSignature(record)});if(room!==getRoomCode()||user!==getUserId())return;pending=null;input.value='';box.open=false;setStatus('Timing decision recorded.');renderActive();}catch(error){if(room===getRoomCode()&&user===getUserId())setStatus(error.message||'The timing decision could not be saved.');}finally{busy=false;save.disabled=getIsDm()!==true;}});
    box.append(title,note,actionLabel,reasonLabel,skipLabel,save);return box;
  }
  function renderOptionalHistory(){let section=root.querySelector('[data-optional-roll-history]');if(!section){section=document.createElement('details');section.dataset.optionalRollHistory='';const title=document.createElement('summary');title.textContent='Recorded bonus checks';const list=document.createElement('div');list.dataset.optionalRollHistoryList='';section.append(title,list);root.append(section);}const rows=(getOptionalRollHistory()||[]).filter(row=>!focusedTokenId||row.targetTokenId===focusedTokenId).slice().reverse(),signature=JSON.stringify(rows);section.hidden=!rows.length;if(section.dataset.signature===signature)return;section.dataset.signature=signature;section.querySelector('[data-optional-roll-history-list]').replaceChildren(...rows.map(row=>{const item=document.createElement('p');item.dataset.optionalRollHistoryId=row.id;item.textContent=row.description+' · '+(row.roll.external?'external total '+row.roll.externalTotal:'d20 '+row.roll.dice.join(', '))+' · '+(row.roll.total===null?'automatic failure':'total '+row.roll.total)+(row.roll.dc===null?' (DC not recorded)':' vs DC '+row.roll.dc)+' · '+row.roll.outcome+'. '+(row.roll.optionalBonus?.used?.map(bonus=>bonus.name+' d'+bonus.sides+' = '+bonus.roll).join('; ')||'Optional bonus not used.');return item;}));}
  function renderEscapeHistory(){
    let section=root.querySelector('[data-condition-escape-history]');
    if(!section){section=document.createElement('details');section.dataset.conditionEscapeHistory='';const title=document.createElement('summary');title.textContent='Recorded escape checks';const list=document.createElement('div');list.dataset.conditionEscapeHistoryList='';section.append(title,list);root.append(section);}
    const rows=(getEscapeHistory()||[]).filter(row=>!focusedTokenId||row.targetTokenId===focusedTokenId).slice().reverse(),signature=JSON.stringify([getRoomCode(),getIsDm(),rows]);
    section.hidden=getIsDm()!==true||!rows.length;if(section.dataset.signature===signature)return;section.dataset.signature=signature;
    section.querySelector('[data-condition-escape-history-list]').replaceChildren(...rows.map(row=>{const item=document.createElement('p');item.dataset.conditionEscapeHistoryId=row.id;item.textContent=(row.targetName||row.targetTokenId)+' · '+(row.conditionName||'Spell condition')+' · '+String(row.ability).toUpperCase()+(row.skill?' ('+row.skill+')':'')+' check: '+row.total+' vs DC '+row.dc+' — '+(row.passed?'escaped':'condition remains')+'. '+(row.actionSpent===true?'Action spent.':'Action use reviewed by the DM.');return item;}));
  }
  function renderNextHitHistory(){let section=root.querySelector('[data-next-hit-history]');if(!section){section=document.createElement('details');section.dataset.nextHitHistory='';const title=document.createElement('summary');title.textContent='Recorded next-hit spells';const list=document.createElement('div');list.dataset.nextHitHistoryList='';section.append(title,list);root.append(section);}const rows=(getHitSpellRoom().nextHitSpellEvents||[]).filter(row=>!focusedTokenId||row.trigger.targetTokenId===focusedTokenId||row.trigger.sourceTokenId===focusedTokenId);section.hidden=!getIsDm()||!rows.length;const signature=JSON.stringify(rows);if(section.dataset.signature===signature)return;section.dataset.signature=signature;section.querySelector('[data-next-hit-history-list]').replaceChildren(...rows.slice().reverse().map(row=>{const p=document.createElement('p');p.dataset.nextHitHistoryId=row.commandId;p.textContent='Wrathful Smite · '+row.trigger.opportunityId+' · '+row.externalResolution.damage+' original damage after defenses, concentration: '+row.externalResolution.concentrationOutcome+'. Initial WIS save '+(row.roll.total===null?row.roll.outcome:row.roll.total+' vs DC '+row.capture.saveDc)+'. '+(row.ended?'Spell ended.':'Frightened applied; use an Action WIS ability check to escape.')+' '+row.externalResolution.summary;return p;}));}
  function renderWakeHistory(){
    let section=root.querySelector('[data-condition-wake-history]');if(!section){section=document.createElement('details');section.dataset.conditionWakeHistory='';const title=document.createElement('summary');title.textContent='Recorded wake actions';section.append(title);root.append(section);}const rows=(getWakeHistory()||[]).filter(row=>!focusedTokenId||row.targetTokenId===focusedTokenId||row.wakerTokenId===focusedTokenId);section.hidden=getIsDm()!==true||!rows.length;for(const old of section.querySelectorAll('p'))old.remove();for(const row of rows.slice().reverse()){const item=document.createElement('p');item.textContent=(row.wakerName||row.wakerTokenId)+' woke '+(row.targetName||row.targetTokenId)+'. '+(row.actionSpent===true?'Action spent. ':'Action use reviewed outside initiative. ')+(row.note||'');section.append(item);}
  }
  function renderTurnBuffHistory(){
    let section=root.querySelector('[data-turn-buff-history]');if(!section){section=document.createElement('details');section.dataset.turnBuffHistory='';const summary=document.createElement('summary');summary.textContent='Recorded Heroism turns';const list=document.createElement('div');list.dataset.turnBuffHistoryList='';section.append(summary,list);root.append(section);}
    const saved=getHitSpellRoom().turnBuffEvents??[],valid=Array.isArray(saved)&&saved.every(row=>row?.version===1&&typeof row.commandId==='string'&&typeof row.targetTokenId==='string'&&typeof row.targetActorKey==='string'&&Number.isFinite(row.remaining)),list=section.querySelector('[data-turn-buff-history-list]');if(!valid){section.hidden=!getIsDm();list.textContent='Recorded Heroism turn history needs DM review.';return;}
    const tokenList=getTokens()||[],focus=tokenList.find(t=>t.id===focusedTokenId),rows=saved.filter(row=>!focusedTokenId||row.targetTokenId===focusedTokenId||row.targetActorKey.startsWith('characters:')&&conditionActorKey(focus)===row.targetActorKey);section.hidden=!getIsDm()||!rows.length;const signature=JSON.stringify(rows);if(section.dataset.signature===signature)return;section.dataset.signature=signature;
    list.replaceChildren(...rows.slice().reverse().map(row=>{const p=document.createElement('p');p.dataset.turnBuffHistoryId=row.commandId;const name=tokenList.find(t=>t.id===row.targetTokenId)?.name||row.targetTokenId;p.textContent='Heroism · '+name+' · '+(row.applied?'replaced the pool':row.amount===0?'no positive HP grant':'kept the existing pool')+'; '+row.remaining+' temporary HP remain.'+(row.reason?' DM timing review: '+row.reason:'')+(row.temporaryHpCleanup?.changed?' The previous spell-owned pool had ended.':'');return p;}));
  }
  function renderCommandHistory(){
    let section=root.querySelector('[data-command-history]');if(!section){section=document.createElement('details');section.dataset.commandHistory='';const title=document.createElement('summary');title.textContent='Recorded Command decisions';const list=document.createElement('div');list.dataset.commandHistoryList='';section.append(title,list);root.append(section);}
    const saved=getHitSpellRoom().commandEvents??[],list=section.querySelector('[data-command-history-list]');if(!Array.isArray(saved)||saved.length>64||saved.some(row=>!row||row.version!==1||typeof row.word!=='string'||!(['declaration','dismissal','save','turn'].includes(row.kind))||['declaration','dismissal'].includes(row.kind)&&(!row.resourceSelection||typeof row.note!=='string')||row.kind==='save'&&(!row.save||typeof row.save.eligible!=='boolean'||row.save.eligible&&!row.save.roll)||row.kind==='turn'&&typeof row.summary!=='string')){section.hidden=!getIsDm();list.textContent='Recorded Command history needs DM review.';return;}
    const rows=saved.filter(row=>row?.version===1&&(!focusedTokenId||row.targetTokenId===focusedTokenId||row.targetTokenIds?.includes(focusedTokenId)));section.hidden=!getIsDm()||!rows.length;const signature=JSON.stringify(rows);if(section.dataset.signature===signature)return;section.dataset.signature=signature;
    list.replaceChildren(...rows.slice().reverse().map(row=>{const p=document.createElement('p');p.dataset.commandHistoryId=row.id;const target=getTokens().find(t=>t.id===row.targetTokenId)?.name||row.targetTokenId||'original recipients';p.textContent='Command: '+row.word+' · '+(['declaration','dismissal'].includes(row.kind)?(row.kind==='dismissal'?'Dismissed original cast; retained ':'Confirmed original ')+row.resourceSelection.kind+' level '+row.resourceSelection.level+' and Action. '+row.note:row.kind==='save'?target+' · '+(row.save.eligible?'Wisdom '+(row.save.roll.total??'external '+row.save.roll.outcome)+'; '+(row.ended?'no ongoing Command.':'awaiting original next turn.'):'ineligible; no save or effect.')+' '+row.save.note:target+' · '+row.operation+' · '+row.summary+(row.proneEffectId?' Ordinary Prone remains after Command ends.':''));return p;}));
  }
  function renderActive() {
    renderCommandHistory();
    refreshWardSourceReview();
    renderNextHitHistory();
    renderTurnBuffHistory();
    renderOptionalHistory();
    renderEscapeHistory();
    renderWakeHistory();
    renderTimingHistory();
    const list = root.querySelector("[data-gameplay-effect-list]");
    const records = runtime.getSnapshot().filter((record) => (
      !focusedTokenId || String(record.targetTokenId) === focusedTokenId
    ));
    const tokenNames=new Map((getTokens()||[]).map(token=>[String(token.id||token.tokenId),token.name]));
    const nextSignature=JSON.stringify([getRoomCode(),getUserId(),getIsDm(),focusedTokenId,records,records.map(record=>spellTurnReviewReason(record,getContext())),records.map(record=>tokenNames.get(record.targetTokenId))]);
    if(nextSignature===activeSignature){refreshRepeatSaves();return;}activeSignature=nextSignature;
    if (!records.length) {
      list.innerHTML = `<p class="small">${focusedTokenId ? "No active conditions or effects on this token." : "No active gameplay effects."}</p>`;
      return;
    }
    const tokens = new Map((getTokens() || []).map((token) => [String(token.id || token.tokenId), token]));
    afterHitTurnControls.clear();
    list.replaceChildren(...records.map((record) => {
      const item = document.createElement("article");
      item.className = "hg-gameplay-effect-card"+((record.spell?.afterHitSpell||record.spell?.nextHitSpell||record.spell?.turnBuff||record.spell?.commandDeclaration)?' hg-effect-hit-spell':'');
      const heading = document.createElement("div");
      heading.className = "hg-effect-card-heading";
      const icon = document.createElement("span");
      icon.className = "hg-effect-card-icon";
      icon.textContent = record.icon || "◆";
      const copy = document.createElement("div");
      const title = document.createElement("strong");
      title.textContent = record.name;
      const detail = document.createElement("p");
      detail.textContent = `${tokens.get(record.targetTokenId)?.name || record.targetTokenId} · ${formatEffectDuration(record.duration)}`;
      copy.append(title, detail);
      heading.append(icon, copy);
      item.append(heading);
      if(record.spell?.commandDeclaration&&onResolveCommandSave&&onResolveCommandTurn){try{const controls=createCommandControls({document,record,getRoomData:getHitSpellRoom,getRecipient:getTurnBuffRecipient,getIsDm,onSave:onResolveCommandSave,onTurn:onResolveCommandTurn,onNotice:setStatus,onChange:()=>renderActive()});afterHitTurnControls.set(record.id+':command',controls);item.append(controls.root);}catch(error){const note=document.createElement('p');note.textContent=error.message;item.append(note);}}
      if(record.spell?.commandNeedsReview){const note=document.createElement('p');note.textContent='The original Command declaration, save or turn record needs explicit DM review.';item.append(note);}
      if(record.spell?.turnBuff){const note=document.createElement('p');note.textContent=record.description;item.append(note);if(onResolveTurnBuff){try{const controls=createTurnBuffControls({document,record,getRoomData:getHitSpellRoom,getContext,getRecipient:getTurnBuffRecipient,getIsDm,onResolve:onResolveTurnBuff,onNotice:setStatus,onChange:()=>renderActive()});afterHitTurnControls.set(record.id+':turn-buff',controls);item.append(controls.root);}catch(error){const note=document.createElement('p');note.textContent=error.message;item.append(note);}}}
      if(record.spell?.turnBuffNeedsReview){const note=document.createElement('p');note.textContent='The original Heroism recipient or turn schedule needs DM review.';item.append(note);}
      if(record.spell?.nextHitSpell){const note=document.createElement('p');note.textContent=record.description;item.append(note);if(record.definitionId==='spell-next-hit-armed'&&onResolveNextHit){const controls=createNextHitControls({document,record,getTokens,getRoomData:getHitSpellRoom,getIsDm,onResolve:onResolveNextHit,onNotice:setStatus,onChange:()=>renderActive()});afterHitTurnControls.set(record.id+':next-hit',controls);item.append(controls.root);}}
      if(record.spell?.nextHitSpellNeedsReview){const note=document.createElement('p');note.textContent='The original next-hit capture needs DM review before another result.';item.append(note);}
      if(record.spell?.afterHitSpell){const note=document.createElement('p');note.textContent=record.description;note.dataset.afterHitSpellRules=record.id;item.append(note);}
      if(record.spell?.afterHitSpell&&onResolveHitTurn){const controls=createAfterHitTurnControls({document,record,getContext,getIsDm,onResolve:onResolveHitTurn,onNotice:setStatus,onChange:()=>renderActive()});afterHitTurnControls.set(record.id,controls);item.append(controls.root);}
      if(record.spell?.afterHitSpell?.spellId==='ensnaring-strike'&&onResolveEnsnaringEscape){const controls=createEnsnaringEscapeControls({document,record,getTokens,getRoomData:getHitSpellRoom,getIsDm,onResolve:onResolveEnsnaringEscape,onNotice:setStatus,onChange:()=>renderActive()});afterHitTurnControls.set(record.id+':escape',controls);item.append(controls.root);}
      if(record.spell?.afterHitSpellNeedsReview){const note=document.createElement('p');note.textContent='The saved after-hit spell needs DM review before resolving more damage.';item.append(note);}
      if(record.timing?.wardSourceReview){const note=document.createElement('p');note.dataset.wardManualSourceHistory=record.id;note.textContent='Ward source review · '+record.timing.wardSourceReview.creatureType+': '+record.timing.wardSourceReview.note;item.append(note);}
      if(record.timing?.wardSourceReviewNeedsReview){const note=document.createElement('p');note.textContent='This older ward source review needs DM verification.';item.append(note);}
      if (record.modifiers.length) {
        const summary = document.createElement("small");
        summary.textContent = record.modifiers.map((modifier) =>
          `${label(modifier.kind)} ${label(modifier.mode)}`).join(" · ");
        item.append(summary);
      }
      const remove = document.createElement("button");
      remove.type = "button";
      if(record.spell?.optionalBonusNeedsReview){const note=document.createElement('p');note.textContent='This saved one-use bonus needs DM review.';item.append(note);}
      if(record.spell?.optionalBonus){const note=document.createElement('p');note.textContent='One optional d'+record.spell.optionalBonus.die+' on one '+record.spell.optionalBonus.kind+'. Choose before or after rolling; using it ends the spell.';item.append(note);if(onUseOptionalBonus){const use=document.createElement('button');use.type='button';use.dataset.optionalBonusUse=record.id;use.textContent='Use on '+record.spell.optionalBonus.kind;use.disabled=getIsDm()!==true;use.addEventListener('click',async()=>{if(getIsDm()!==true)return;const room=getRoomCode(),user=getUserId();use.disabled=true;try{const saved=await onUseOptionalBonus(record);if(saved&&room===getRoomCode()&&user===getUserId()){setStatus('Recorded '+record.name+' check: '+(saved.roll.total===null?'automatic failure':saved.roll.total)+'.');renderActive();}}catch(error){if(room===getRoomCode()&&user===getUserId())setStatus(error.message);}finally{use.disabled=getIsDm()!==true;}});item.append(use);}}
      remove.textContent = "Remove";
      remove.disabled = getIsDm() !== true||Boolean(record.spell?.commandDeclaration);
      if(record.spell?.commandDeclaration){remove.textContent='Use recorded Command cleanup above';}
      remove.addEventListener("click", async () => {
        try {
          if (onRemove) await onRemove(record);
          else runtime.removeEffect(record.id, "manual");
          setStatus(`${record.name} removed.`);
          renderActive();
        } catch (error) {
          setStatus(error?.message || "Effect could not be removed.");
        }
      });
      if(record.spell?.afterHitSpell?.spellId!=='ensnaring-strike'&&(record.spell?.repeatSave||record.spell?.escapeCheck) && record.spell.saveDc != null && onResolveSave) {
        const save=document.createElement("button");save.type="button";
        save.textContent=record.spell.escapeCheck?"Use action: "+record.spell.escapeCheck.toUpperCase()+" check (DC "+record.spell.saveDc+")":(record.spell.repeatWhen==='end-turn-out-of-sight'?"End turn out of caster sight: ":"Resolve ")+record.spell.repeatSave.toUpperCase()+" save (DC "+record.spell.saveDc+")";
        if(!record.spell.escapeCheck)save.dataset.conditionRepeatSave=record.id;
        else save.dataset.conditionEscape=record.id;
        save.disabled=getIsDm()!==true;
        save.addEventListener('click',async()=>{const room=getRoomCode(),user=getUserId();save.dataset.repeatBusy='true';save.disabled=true;try{const passed=await onResolveSave(record);if(passed===null||room!==getRoomCode()||user!==getUserId())return;setStatus(passed?record.name+(record.spell.escapeCheck?' ended after its escape check.':' ended after its save.'):record.name+' remains active.');renderActive();}catch(error){if(room===getRoomCode()&&user===getUserId())setStatus(error.message);}finally{delete save.dataset.repeatBusy;refreshRepeatSaves();if(record.spell.escapeCheck)save.disabled=getIsDm()!==true;}});
        item.append(save);
      }
      if(record.spell?.wakeActionNeedsReview){const note=document.createElement('p');note.textContent='This saved wake-action rule needs DM review.';item.append(note);}
      if(record.spell?.wakeActionVersion===1&&!record.spell.wakeActionNeedsReview&&onWakeCondition){
        const controls=document.createElement('fieldset');controls.dataset.conditionWakeControls=record.id;const legend=document.createElement('legend');legend.textContent='Wake this sleeper with an action';const select=document.createElement('select');select.dataset.conditionWaker=record.id;select.setAttribute('aria-label','Creature using the wake action');const blank=document.createElement('option');blank.value='';blank.textContent='Choose another creature';select.append(blank);const target=(getTokens()||[]).find(token=>token.id===record.targetTokenId);for(const token of getTokens()||[]){if(token.id===record.targetTokenId||token.visibility==='dm'||token.spellForm||!token.linkedCharacterId&&!token.linkedMonsterId&&!token.linkedMonster?.id||target?.linkedCharacterId&&target.linkedCharacterId===token.linkedCharacterId)continue;const option=document.createElement('option');option.value=token.id;option.textContent=token.name||token.id;select.append(option);}const note=document.createElement('input');note.dataset.conditionWakeNote=record.id;note.maxLength=600;note.placeholder='Confirm how this creature reaches and shakes the sleeper.';note.setAttribute('aria-label','Wake action reach and method');const checkLabel=document.createElement('label'),check=document.createElement('input');check.type='checkbox';check.dataset.conditionWakeReviewed=record.id;checkLabel.append(check,document.createTextNode('I confirmed the reach, method and action used.'));const button=document.createElement('button');button.type='button';button.dataset.conditionWake=record.id;button.textContent='Use action: wake sleeper';button.disabled=getIsDm()!==true;button.addEventListener('click',async()=>{if(getIsDm()!==true)return;const room=getRoomCode(),user=getUserId();button.disabled=true;try{await onWakeCondition(record,{wakerTokenId:select.value,note:note.value,confirmed:check.checked});if(room===getRoomCode()&&user===getUserId()){setStatus('Original sleep condition ended; the wake action was recorded.');renderActive();}}catch(error){if(room===getRoomCode()&&user===getUserId())setStatus(error.message);}finally{button.disabled=getIsDm()!==true;}});controls.append(legend,select,note,checkLabel,button);item.append(controls);
      }
      if(record.spell?.damageSaveNeedsReview){const note=document.createElement('p');note.textContent='This saved damage-save rule needs DM review.';item.append(note);}
      const damageEvent=record.spell?.pendingDamageSaves?.[0];
      if(damageEvent&&onResolveDamageSave){
        const save=document.createElement('button');save.type='button';save.dataset.conditionDamageSave=record.id;save.textContent='Damage: roll '+record.spell.damageSave.ability.toUpperCase()+' save ('+record.spell.damageSave.rollMode+')'+(record.spell.pendingDamageSaves.length>1?' · '+record.spell.pendingDamageSaves.length+' pending':'');save.disabled=getIsDm()!==true||record.spell.saveDc==null;save.title=record.spell.saveDc==null?'Review the missing saved spell DC before rolling.':'Includes current conditions and saving throw effects.';
        save.addEventListener('click',async()=>{const room=getRoomCode(),user=getUserId(),current=()=>room===getRoomCode()&&user===getUserId();save.disabled=true;try{const result=await onResolveDamageSave(record,damageEvent);if(result===null||!current())return;setStatus(record.name+': '+(result.roll.total==null?'automatic failure':'total '+result.roll.total+' · '+result.roll.mode+' · d20 '+result.roll.dice.join(', '))+'; '+(result.passed?'condition ended.':'condition remains active.'));renderActive();}catch(error){if(current())setStatus(error.message);}finally{save.disabled=getIsDm()!==true||record.spell.saveDc==null;}});item.append(save);
      }
      const timingReview=spellTurnReviewReason(record,getContext());
      if(timingReview&&onReviewTurn)item.append(turnReviewControls(record,timingReview));
      item.append(remove);
      return item;
    }));
    refreshRepeatSaves();
  }

  function refreshRepeatSaves(){
    for(const controls of afterHitTurnControls.values())controls.refresh();
    const records=new Map(runtime.getSnapshot().map(record=>[record.id,record]));
    for(const button of root.querySelectorAll('[data-condition-repeat-save]')){
      const record=records.get(button.dataset.conditionRepeatSave),item=button.closest('.hg-gameplay-effect-card');let review='',timingNote='';
      try{const opportunity=record&&conditionRepeatOpportunity(record,getContext());if(!opportunity)review='Wait until the affected creature has ended its turn.';else {timingNote=opportunity.needsReview?describeConditionRepeatReview(opportunity)+' The DM must confirm one eligible save.':'';button.title=timingNote||'Includes current conditions and saving throw effects.';}}catch(error){review=error.message;}
      button.disabled=getIsDm()!==true||Boolean(review)||button.dataset.repeatBusy==='true';
      const noteText=review||timingNote;let note=item.querySelector('[data-condition-repeat-review]');if(noteText){if(!note){note=document.createElement('p');note.dataset.conditionRepeatReview=record?.id||'';item.append(note);}note.textContent=noteText;}else note?.remove();
    }
  }

  function refresh() {
    refreshDefinitions();
    refreshTokens();
    refreshAnimations();
    renderActive();
    const controls = form.querySelectorAll("input, textarea, select, button");
    controls.forEach((control) => {
      control.disabled = getIsDm() !== true;
    });
    if (getIsDm() !== true) setStatus("Room members can inspect effects. Only the DM can change them.");
    updateDurationFields();
  }

  targetSelect.addEventListener("change", () => { targetNeedsChoice = !targetSelect.value;clearWardSourceDraft();refreshWardSourceReview(); });
  sourceSelect.addEventListener("change",()=>{clearWardSourceDraft();refreshWardSourceReview();});
  definitionSelect.addEventListener("change",()=>{updateDefinitionFields();clearWardSourceDraft();refreshWardSourceReview();});
  field("durationMode").addEventListener("change", updateDurationFields);
  root.querySelector('[data-effect-action="add-modifier"]').addEventListener("click", () => {
    const kind = root.querySelector('[data-effect-modifier="kind"]').value;
    const mode = root.querySelector('[data-effect-modifier="mode"]').value;
    const value = root.querySelector('[data-effect-modifier="value"]').value;
    const qualifier = root.querySelector('[data-effect-modifier="qualifier"]').value;
    const modifier = normalizeEffectModifier({
      kind, mode, value,
      ...(kind === "saving-throw" || kind === "saving-throw-die" || kind === "ability-check" ? { ability: qualifier } : {}),
      ...(kind.startsWith("damage-") ? { damageType: qualifier } : {})
    });
    if (!modifier) {setStatus(["attack-roll-die","saving-throw-die"].includes(kind)?"For a roll die, choose Bonus or Penalty and a whole die size from 2 to 100. A save qualifier must be a standard ability.":"Choose a supported modifier rule.");return;}
    customModifiers.push(modifier);
    renderModifierList();
  });
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (getIsDm() !== true) return;
    try {
      const definition = registry.get(definitionSelect.value);
      const available=getTokens();
      if(!available.some(token=>(token.id||token.tokenId)===targetSelect.value))throw Error('Choose an available target before applying this effect.');
      if(sourceSelect.value&&!available.some(token=>(token.id||token.tokenId)===sourceSelect.value))throw Error('The selected source is no longer available. Choose its source again.');
      const input = {
        definitionId: definition?.id || `custom:${Date.now()}`,
        name: nameInput.value,
        type: typeSelect.value,
        icon: definition?.icon || "◆",
        roomCode: getRoomCode(),
        createdByUid: getUserId(),
        sourceId: sourceSelect.value,
        targetTokenId: targetSelect.value,
        duration: {
          mode: field("durationMode").value,
          value: Number(field("durationValue").value) || 1,
          unit: field("durationUnit").value
        },
        modifiers: customModifiers,
        animation: {
          startAnimationId: field("startAnimationId").value,
          sustainAnimationId: field("sustainAnimationId").value,
          endAnimationId: field("endAnimationId").value
        }
      };
      if(input.type==='condition'){
        const tokens=getTokens();input.timing={conditionBinding:captureConditionBinding({sourceToken:tokens.find(token=>token.id===input.sourceId),targetToken:tokens.find(token=>token.id===input.targetTokenId),sourceTokenId:input.sourceId,targetTokenId:input.targetTokenId})};
      }
      if(!root.querySelector('[data-ward-manual-review]').hidden&&field('wardSourceCreatureType').value)input.wardSourceReview={creatureType:field('wardSourceCreatureType').value,note:field('wardSourceReviewNote').value};
      const applied = onApply
        ? await onApply(input, getContext())
        : runtime.applyEffect(input, getContext());
      setStatus(`${applied.name} applied.`);
      customModifiers = [];
      renderModifierList();
      renderActive();
    } catch (error) {
      setStatus(error?.message || "Effect could not be applied.");
    }
  });

  refresh();
  updateDefinitionFields();
  return Object.freeze({
    refresh,
    refreshTargets() { refreshTokens(); renderActive(); },
    renderActive,
    refreshRepeatSaves,
    setStatus,
    focusToken(tokenId, { edit = false } = {}) {
      focusedTokenId = String(tokenId || "").trim();
      refreshTokens();
      if (focusedTokenId && [...targetSelect.options].some((option) => option.value === focusedTokenId)) {
        targetSelect.value = focusedTokenId;
      }
      renderActive();
      setStatus(edit && getIsDm() === true
        ? "Showing this token's active effects. Choose an effect above to add another."
        : "Showing conditions and effects for the selected token.");
      return focusedTokenId;
    },
    clearTokenFocus() {
      focusedTokenId = "";
      renderActive();
    },
    setVisualEffects(records = []) {
      const list = root.querySelector("[data-visual-effect-list]");
      if (!list) return;
      list.innerHTML = records.length
        ? records.map((record) => `<p><strong>${escapeHtml(record.contentName || "Visual effect")}</strong> <span>${escapeHtml(formatEffectDuration(record.duration))}</span></p>`).join("")
        : '<p class="small">No presentation-only effects.</p>';
    }
  });
}

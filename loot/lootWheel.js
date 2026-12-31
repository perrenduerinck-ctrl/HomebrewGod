import { LOOT_RARITIES, normalizeLootConfig, mergeLootEntries, buildLootPool, parseLootImport, labelForCategory } from "./lootWheelModel.js";

const emptyState = () => ({ pending: null, uniqueClaims: [], originClaims: [], history: [] });
const scopeKey = s => s?.isDm && s.roomCode && s.userId ? s.userId + ":" + s.roomCode : "";
const formatPercent = n => (n * 100).toFixed(n && n < .01 ? 2 : 1) + "%";
const TAU = Math.PI * 2;
const css = `
.hg-loot-wheel{color:inherit;display:grid;gap:12px;min-width:0;padding:4px;font:inherit}
.hg-loot-wheel *{box-sizing:border-box}.hg-loot-wheel h3,.hg-loot-wheel h4,.hg-loot-wheel p{margin:0}
.hg-loot-wheel .lw-head,.hg-loot-wheel .lw-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.hg-loot-wheel .lw-head{justify-content:space-between}.hg-loot-wheel .lw-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(115px,1fr));gap:8px}
.hg-loot-wheel label{display:grid;gap:4px;min-width:0;font-size:.82rem}.hg-loot-wheel input,.hg-loot-wheel select,.hg-loot-wheel textarea{width:100%;min-width:0;font:inherit;padding:7px;border-radius:5px;border:1px solid #727374;background:#20232b;color:#f4f1e8}
.hg-loot-wheel input[type=checkbox]{width:auto}.hg-loot-wheel .lw-check{display:flex;gap:6px;align-items:center}
.hg-loot-wheel button{font:inherit;cursor:pointer;padding:8px 10px;border-radius:5px;border:1px solid #766b55;background:#34343a;color:#f4eee2}
.hg-loot-wheel button:disabled{opacity:.45;cursor:not-allowed}.hg-loot-wheel .lw-primary{background:#b78a45;color:#14120d;font-weight:700;border-color:#dfba74}
.hg-loot-wheel fieldset{margin:0;border:0;padding:0;display:grid;gap:10px;min-width:0}
.hg-loot-wheel .lw-box,.hg-loot-wheel details{border:1px solid #7775;border-radius:8px;padding:10px;display:grid;gap:9px}
.hg-loot-wheel details>summary{cursor:pointer;font-weight:600}.hg-loot-wheel details[open]>summary{margin-bottom:9px}
.hg-loot-wheel .lw-wheel-wrap{position:relative;margin:auto;width:min(100%,310px);aspect-ratio:1}
.hg-loot-wheel canvas{width:100%;height:100%;display:block;border-radius:50%}
.hg-loot-wheel .lw-pointer{position:absolute;top:0;left:50%;transform:translate(-50%,-10%);width:0;height:0;border-left:10px solid transparent;border-right:10px solid transparent;border-top:22px solid #f5dd99;filter:drop-shadow(0 2px 2px #000)}
.hg-loot-wheel .lw-status,.hg-loot-wheel .lw-muted{font-size:.82rem;opacity:.86;line-height:1.4;overflow-wrap:anywhere}
.hg-loot-wheel .lw-result{font-size:1.1rem;font-weight:700;overflow-wrap:anywhere}
.hg-loot-wheel .lw-odds{display:flex;gap:5px;flex-wrap:wrap;font-size:.75rem}
.hg-loot-wheel .lw-chip{padding:3px 6px;border:1px solid currentColor;border-radius:5px}
.hg-loot-wheel .lw-rules{display:grid;grid-template-columns:minmax(62px,1fr) 1fr 1fr;gap:5px;align-items:center;font-size:.78rem}
.hg-loot-wheel .lw-history{max-height:185px;overflow:auto;display:grid;gap:5px;font-size:.8rem}
.hg-loot-wheel .lw-history p{padding-bottom:5px;border-bottom:1px solid #7774;overflow-wrap:anywhere}
.hg-loot-wheel [hidden]{display:none!important}
`;

export function createLootWheel({ document, getScope, loadCharacters, loadLibrary, persistence, storage, confirm = message => globalThis.confirm(message) }) {
  if (!document.getElementById("hg-loot-wheel-styles")) {
    const style = document.createElement("style"); style.id = "hg-loot-wheel-styles"; style.textContent = css; document.head.append(style);
  }
  const root = document.createElement("section"); root.className = "hg-loot-wheel";
  root.innerHTML = `
    <div class="lw-head"><h3>Loot Roulette</h3><button type="button" data-refresh>Refresh</button></div>
    <p class="lw-status" data-status role="status" aria-live="polite">Loading campaign loot…</p>
    <fieldset data-controls disabled>
      <div class="lw-grid">
        <label>Roll type<select data-mode><option value="chest">Chest / exploration</option><option value="origin">Backstory (one pull)</option></select></label>
        <label>Source<select data-source><option value="all">All sources</option><option value="library">Magic Item Library</option><option value="import">Uploaded loot</option></select></label>
        <label data-chest>Loot level cap<input data-level type="number" min="1" max="20" value="1"></label>
        <label data-chest>Chest difficulty<select data-difficulty><option value="easy">Easy</option><option value="normal">Normal</option><option value="guarded">Guarded</option><option value="boss">Boss</option></select></label>
        <label data-chest>Hiddenness<select data-hiddenness><option value="obvious">Obvious</option><option value="concealed">Concealed</option><option value="hidden">Hidden</option><option value="secret">Secret</option></select></label>
        <label data-origin hidden>Backstory level cap<input data-origin-max type="number" min="1" max="20" value="10"></label>
        <label data-origin hidden>Backstory chances<select data-origin-odds><option value="equal">Equal per eligible item</option><option value="weighted">Rarity weighted</option></select></label>
        <label>Category<select data-category></select></label>
      </div>
      <div data-origin hidden class="lw-muted">Select the character before spinning. Each character gets one pull; discarding does not reset it.</div>
      <label class="lw-check"><input type="checkbox" data-blind checked> Hide item names before the spin</label>
      <details><summary>Rarity rules</summary><div class="lw-rules" data-rules></div><p class="lw-muted">Weights apply among eligible rarities. Difficulty and hiddenness improve rare-item chances but never bypass the level cap.</p></details>
      <details><summary>Upload loot list</summary>
        <div class="lw-grid"><label>Default category<select data-import-type><option value="devil-fruit">Devil fruits</option><option value="magic-item">Magic items</option><option value="treasure">Treasure</option><option value="other">Other</option></select></label>
        <label>Default rarity<select data-import-rarity></select></label></div>
        <label class="lw-check"><input data-import-unique type="checkbox" checked> Unique (only one awarded per campaign)</label>
        <label>Import TXT, CSV or JSON<input data-file type="file" accept=".txt,.csv,.json,text/plain,text/csv,application/json"></label>
        <label>Or paste names (one per line)<textarea data-paste rows="3" placeholder="One fruit or item per line"></textarea></label>
        <div class="lw-row"><button data-import type="button">Add pasted list</button><button data-export type="button">Export list</button><button data-clear type="button">Clear uploads</button></div>
        <p class="lw-muted">CSV: name, category, rarity, minLevel, weight, unique. Uploaded lists and settings stay in this browser; export a backup to move them.</p>
      </details>
    </fieldset>
    <div class="lw-wheel-wrap"><canvas width="620" height="620" aria-label="Loot rarity wheel"></canvas><div class="lw-pointer"></div></div>
    <div class="lw-head"><strong data-count>0 eligible</strong><span class="lw-muted" data-source-count></span></div>
    <div class="lw-odds" data-odds></div>
    <label>Recipient (saved character)<select data-recipient><option value="">Choose a character</option></select></label>
    <button data-spin class="lw-primary" type="button" disabled>Spin for loot</button>
    <div class="lw-box" data-reward hidden><span class="lw-muted">Pending reward</span><div data-reward-name class="lw-result"></div><p data-reward-meta class="lw-muted"></p><div class="lw-row"><button data-award class="lw-primary" type="button">Add to player inventory</button><button data-discard type="button">Discard</button></div></div>
    <details><summary>Recent rolls</summary><div data-history class="lw-history"></div></details>`;
  const $ = name => root.querySelector("[data-" + name + "]");
  const controls = $("controls"), canvas = root.querySelector("canvas"), ctx = canvas.getContext("2d");
  const makeOption = (value, name) => { const option = document.createElement("option"); option.value = value; option.textContent = name; return option; };
  let key = "", ready = false, busy = false, generation = 0, config = normalizeLootConfig(), privateState = emptyState(), library = [], imported = [], characters = [], pool = buildLootPool([]), rotation = 0;
  const status = message => { $("status").textContent = message; };
  const storageKey = () => "homebrew-god:loot-wheel:v1:" + key;
  function browserStorage() { try { return storage || globalThis.localStorage; } catch { return null; } }
  function saveLocal() {
    try {
      const local = browserStorage(); if (!local) throw new Error();
      local.setItem(storageKey(), JSON.stringify({ config, imported }));
      return true;
    } catch { status("Browser storage is full or unavailable. Export your list before leaving."); return false; }
  }
  function loadLocal() {
    config = normalizeLootConfig(); imported = [];
    try {
      const saved = JSON.parse(browserStorage()?.getItem(storageKey()) || "{}");
      config = normalizeLootConfig(saved.config);
      if (Array.isArray(saved.imported)) imported = mergeLootEntries([], saved.imported);
    } catch { status("Could not read the saved upload list."); }
  }
  const ruleBox = $("rules");
  for (const title of ["Rarity", "Weight", "Min level"]) { const span = document.createElement("span"); span.textContent = title; ruleBox.append(span); }
  for (const r of LOOT_RARITIES) {
    const name = document.createElement("span"); name.textContent = r.label; name.style.color = r.color;
    const weight = document.createElement("input"); weight.type = "number"; weight.min = "0"; weight.max = "1000000"; weight.step = "any"; weight.dataset.ruleWeight = r.key; weight.setAttribute("aria-label", r.label + " weight");
    const min = document.createElement("input"); min.type = "number"; min.min = "1"; min.max = "20"; min.dataset.ruleLevel = r.key; min.setAttribute("aria-label", r.label + " minimum level");
    ruleBox.append(name, weight, min);
    $("import-rarity").append(makeOption(r.key, r.label));
  }
  $("import-rarity").value = "uncommon";
  function inputsFromConfig() {
    for (const [field, name] of [["mode","mode"],["source","source"],["level","level"],["difficulty","difficulty"],["hiddenness","hiddenness"],["originMax","origin-max"],["originOdds","origin-odds"]]) $(name).value = config[field];
    $("blind").checked = config.blind;
    for (const r of LOOT_RARITIES) {
      ruleBox.querySelector('[data-rule-weight="'+r.key+'"]').value = config.rules[r.key].weight;
      ruleBox.querySelector('[data-rule-level="'+r.key+'"]').value = config.rules[r.key].minLevel;
    }
  }
  function readConfig() {
    const oldMode = config.mode, nextMode = $("mode").value;
    const category = oldMode === nextMode ? $("category").value : config[nextMode === "origin" ? "originCategory" : "category"];
    const rules = Object.fromEntries(LOOT_RARITIES.map(r => [r.key, {
      weight: ruleBox.querySelector('[data-rule-weight="'+r.key+'"]').value,
      minLevel: ruleBox.querySelector('[data-rule-level="'+r.key+'"]').value
    }]));
    config = normalizeLootConfig({ ...config, mode: nextMode, source: $("source").value, level: $("level").value, difficulty: $("difficulty").value,
      hiddenness: $("hiddenness").value, originMax: $("origin-max").value, originOdds: $("origin-odds").value, blind: $("blind").checked,
      [nextMode === "origin" ? "originCategory" : "category"]: category, rules });
    saveLocal(); render();
  }
  function draw(sectors, angle = 0) {
    if (!ctx) return;
    const size = canvas.width, center = size / 2, radius = center - 6;
    ctx.clearRect(0,0,size,size); ctx.fillStyle="#272a31"; ctx.beginPath();ctx.arc(center,center,radius,0,TAU);ctx.fill();
    for (const s of sectors) {
      const start = s.start*TAU + angle - Math.PI/2, end = s.end*TAU + angle - Math.PI/2;
      ctx.beginPath(); ctx.moveTo(center,center);ctx.arc(center,center,radius,start,end);ctx.closePath();
      ctx.fillStyle=LOOT_RARITIES[s.rarityIndex].color;ctx.fill();
      if (sectors.length <= 160) {ctx.strokeStyle="#12151b99";ctx.lineWidth=1;ctx.stroke();}
      if (!config.blind && sectors.length <= 16 && s.probability >= .035) {
        ctx.save();ctx.translate(center,center);ctx.rotate((start+end)/2);ctx.textAlign="right";ctx.fillStyle="#15171b";ctx.font="bold 15px sans-serif";ctx.fillText(s.entry.name.slice(0,22),radius-14,5);ctx.restore();
      }
    }
    ctx.beginPath();ctx.arc(center,center,radius,0,TAU);ctx.strokeStyle="#a19477";ctx.lineWidth=5;ctx.stroke();
    ctx.beginPath();ctx.arc(center,center,55,0,TAU);ctx.fillStyle="#25272c";ctx.fill();ctx.strokeStyle="#a19477";ctx.stroke();
    ctx.textAlign="center";ctx.fillStyle="#f5e9ce";ctx.font="bold 24px sans-serif";ctx.fillText(sectors.length?"LOOT":"EMPTY",center,center+8);
  }
  function render() {
    const all = mergeLootEntries(library, imported), mode = config.mode, pending = privateState.pending;
    const cats = [...new Set(all.map(e => e.category))].sort();
    const category = mode === "origin" ? config.originCategory : config.category;
    $("category").replaceChildren(makeOption("all","All categories"), ...[...new Set([...cats, ...(category !== "all" ? [category] : [])])].map(c => makeOption(c,labelForCategory(c))));
    $("category").value = category;
    root.querySelectorAll("[data-chest]").forEach(e => e.hidden = mode === "origin");
    root.querySelectorAll("[data-origin]").forEach(e => e.hidden = mode !== "origin");
    pool = buildLootPool(all, config, privateState.uniqueClaims);
    $("count").textContent = pool.count.toLocaleString() + " eligible";
    $("source-count").textContent = library.length + " library · " + imported.length + " uploaded";
    $("odds").replaceChildren(...LOOT_RARITIES.filter((_,i) => pool.odds[i] > 0).map(r => {
      const el=document.createElement("span");el.className="lw-chip";el.style.color=r.color;el.textContent=r.label+" "+formatPercent(pool.odds[LOOT_RARITIES.indexOf(r)]);return el;
    }));
    const recipient = $("recipient"), selected = pending?.originCharacterId || recipient.value;
    const options = characters.map(ch => makeOption(ch.id, ch.name + (privateState.originClaims.includes(ch.id) ? " · backstory used" : "")));
    recipient.replaceChildren(makeOption("","Choose a character"), ...options);
    recipient.value = selected;
    controls.disabled = !ready || busy || Boolean(pending);
    $("refresh").disabled = busy;
    recipient.disabled = !ready || busy || Boolean(pending?.originCharacterId);
    $("spin").hidden = Boolean(pending);
    $("spin").disabled = !ready || busy || !pool.count || (mode==="origin" && (!recipient.value || privateState.originClaims.includes(recipient.value)));
    $("reward").hidden = !pending;
    $("award").disabled = busy || !ready || !recipient.value || !pending;
    $("discard").disabled = busy || !ready;
    if (pending) {
      $("reward-name").textContent = pending.name;
      $("reward-name").style.color = LOOT_RARITIES.find(r=>r.key===pending.rarity)?.color || "";
      $("reward-meta").textContent = labelForCategory(pending.rarity)+" · "+labelForCategory(pending.category)+" · loot level "+pending.itemLevel+(pending.unique?" · Unique":"");
    }
    $("history").replaceChildren(...privateState.history.map(h => {
      const line = document.createElement("p"), person = characters.find(ch=>ch.id===h.characterId);
      line.textContent = h.name+" — "+(h.status==="awarded" ? "Awarded to "+(person?.name || "saved character") : "Discarded")+(h.mode==="origin"?" (backstory)":"");return line;
    }));
    if (!privateState.history.length) $("history").textContent = "No completed rolls yet.";
    if (!busy) draw(pool.sectors, rotation);
  }
  function current(ticket = generation) { return ticket === generation && key && key === scopeKey(getScope()); }
  async function refresh() {
    const s = getScope(), next = scopeKey(s), ticket = ++generation;
    if (key !== next) { key = next; library=[];characters=[];privateState=emptyState();rotation=0;loadLocal();inputsFromConfig();$("recipient").value="";$("paste").value="";$("file").value=""; }
    ready=false;busy=true;render();
    if (!next) { busy=false;render();status("Only the room DM can use Loot Roulette.");return; }
    status("Loading room characters and loot…");
    try {
      const [items, roster, state] = await Promise.all([loadLibrary(s),loadCharacters(s),persistence.load()]);
      if (!current(ticket)) return;
      library=items;characters=roster;privateState=state;ready=true;
      status(state.pending?"A pending reward is ready to assign.":"Ready. Choose your loot conditions and spin.");
    } catch(error) { if (current(ticket)) status(error.message || "Couldn't load loot."); }
    finally { if(current(ticket)){busy=false;render();} }
  }
  function invalidateScope() {
    if (key && key !== scopeKey(getScope())) { generation++;key="";ready=false;busy=false;privateState=emptyState();library=[];imported=[];characters=[];config=normalizeLootConfig();render();status("Reopen the wheel in the active DM room."); }
  }
  async function animate(result, ticket) {
    const start = rotation, center = (result.sector.start+result.sector.end)/2*TAU;
    const destination = start+TAU*4+(((-center-start)%TAU+TAU)%TAU);
    const reduced = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    if (reduced || !globalThis.requestAnimationFrame) {rotation=destination%TAU;draw(result.pool.sectors,rotation);return;}
    // Render dense sectors once to an offscreen canvas; rotate that cached image.
    draw(result.pool.sectors,0);
    const cached=document.createElement("canvas");cached.width=canvas.width;cached.height=canvas.height;cached.getContext("2d").drawImage(canvas,0,0);
    await new Promise(resolve=>{
      let first;
      const frame = time => {
        if(!current(ticket)){resolve();return;}
        first ??= time;
        const t=Math.min(1,(time-first)/2350), angle=start+(destination-start)*(1-Math.pow(1-t,4));
        ctx.clearRect(0,0,canvas.width,canvas.height);ctx.save();ctx.translate(canvas.width/2,canvas.height/2);ctx.rotate(angle);ctx.drawImage(cached,-canvas.width/2,-canvas.height/2);ctx.restore();
        if(t<1)globalThis.requestAnimationFrame(frame);else {rotation=destination%TAU;resolve();}
      };
      globalThis.requestAnimationFrame(frame);
    });
  }
  async function action(task, message, after) {
    if (busy || !ready || !current()) return;
    const ticket=generation;busy=true;render();status(message);
    try { const result=await task();if(!current(ticket))return;if(after)await after(result,ticket);if(!current(ticket))return;privateState=result.state; }
    catch(error){if(current(ticket))status(error.message || "Loot update failed. Refresh to check saved state.");}
    finally{if(current(ticket)){busy=false;render();}}
  }
  $("spin").addEventListener("click",()=>action(
    ()=>persistence.roll({entries:mergeLootEntries(library,imported),config,characterId:$("recipient").value}),
    "Rolling…",async(result,ticket)=>{try{await animate(result,ticket);}catch{ /* The committed reward is still available. */ }if(current(ticket))status("Roll complete. Choose a recipient and add the reward.");}
  ));
  $("award").addEventListener("click",()=>action(
    ()=>persistence.award({rollId:privateState.pending.id,characterId:$("recipient").value}),
    "Adding reward to inventory…",result=>status(result.alreadyAwarded?"Reward was already added.":"Reward added to player inventory.")
  ));
  $("discard").addEventListener("click",()=>{if(privateState.pending && confirm("Discard this reward? A backstory pull will still count as used."))void action(()=>persistence.discard({rollId:privateState.pending.id}),"Discarding…",()=>status("Reward discarded."));});
  $("recipient").addEventListener("change",render);
  $("refresh").addEventListener("click",refresh);
  for (const name of ["mode","source","level","difficulty","hiddenness","origin-max","origin-odds","category","blind"]) $(name).addEventListener("change",readConfig);
  ruleBox.addEventListener("change",readConfig);
  function addImported(value, filename="") {
    const result=parseLootImport(value,{filename,defaultCategory:$("import-type").value,defaultRarity:$("import-rarity").value,defaultUnique:$("import-unique").checked});
    const previous=imported.length;imported=mergeLootEntries([], [...imported,...result.entries]);const saved=saveLocal();render();
    if(saved)status("Imported "+(imported.length-previous)+" new entries ("+result.entries.length+" valid; "+result.skipped+" skipped duplicates or blanks).");
  }
  $("import-type").addEventListener("change",()=>{$("import-unique").checked=$("import-type").value==="devil-fruit";});
  $("import").addEventListener("click",()=>{try{if(!current())return;addImported($("paste").value);$("paste").value="";}catch(error){status(error.message);}});
  $("file").addEventListener("change",async()=>{const file=$("file").files?.[0],ticket=generation;if(!file)return;try{const value=await file.text();if(current(ticket)&&!busy&&!privateState.pending)addImported(value,file.name);}catch(error){if(current(ticket))status(error.message);}finally{$("file").value="";}});
  $("clear").addEventListener("click",()=>{if(current()&&confirm("Clear uploaded entries from this browser? Awarded unique items and backstory claims remain saved.")){imported=[];saveLocal();render();}});
  $("export").addEventListener("click",()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(imported,null,2)],{type:"application/json"}));const link=document.createElement("a");link.href=url;link.download="homebrew-god-loot-list.json";link.click();URL.revokeObjectURL(url);});
  return {root,refresh,invalidateScope};
}

import test from "node:test";
import assert from "node:assert/strict";
import { buildLootPool, mergeLootEntries, parseLootImport, pickLootSector, createLootInventoryItem } from "../loot/lootWheelModel.js";
import { createLootWheelPersistence } from "../loot/lootWheelPersistence.js";
import { visibleSidebarSections } from "../ui/navigation/sidebarSections.js";

test("10,000 distinct uploaded entries have selectable sectors", () => {
  const imported = parseLootImport(Array.from({ length: 10000 }, (_, i) => "Fruit " + i).join("\n")).entries;
  assert.equal(imported.length, 10000);
  const pool = buildLootPool(mergeLootEntries([], imported), { level: 1 });
  assert.equal(pool.count, 10000);
  assert.ok(Math.abs(pool.sectors.reduce((sum, s) => sum + s.probability, 0) - 1) < 1e-10);
  for (const i of [0, 300, 9999]) {
    const sector = pool.sectors[i];
    assert.equal(pickLootSector(pool, () => (sector.start + sector.end) / 2).entry.key, sector.entry.key);
  }
});

const entries = mergeLootEntries([], parseLootImport(JSON.stringify([
  { name: "Plain", rarity: "common", category: "treasure", unique: false },
  { name: "Mist Fruit", rarity: "uncommon", weight: 4 },
  { name: "Spark Fruit", rarity: "uncommon", weight: 1 },
  { name: "Rare", rarity: "rare" },
  { name: "Very Rare", rarity: "very rare" },
  { name: "Legendary", rarity: "legendary" },
  { name: "Locked", rarity: "common", minLevel: 12 }
])).entries);
test("rarity caps remain absolute while chest difficulty and hiddenness change odds", () => {
  assert.equal(buildLootPool(entries, { level: 1 }).count, 3);
  const ordinary = buildLootPool(entries, { level: 10 });
  const boss = buildLootPool(entries, { level: 10, difficulty: "boss", hiddenness: "secret" });
  assert.equal(ordinary.count, 4); assert.equal(boss.count, 4);
  assert.ok(boss.odds[2] > ordinary.odds[2]); assert.equal(boss.odds[4], 0);
  const weighted = ordinary.sectors.filter(s => s.entry.rarity === "uncommon");
  const chances = Object.fromEntries(weighted.map(s=>[s.entry.name,s.probability]));
  assert.equal(chances["Mist Fruit"] / chances["Spark Fruit"], 4);
  const origin = buildLootPool(entries, { mode: "origin" });
  assert.equal(origin.count, 4);
  assert.ok(origin.sectors.every(s => s.probability === .25));
  assert.equal(buildLootPool(entries, { mode: "origin", originCategory: "devil-fruit" }).count, 3);
  assert.equal(buildLootPool(entries, { level: 1 }, [entries[1].key]).count, 2);
});
test("CSV import, export roundtrip and library item copies", () => {
  const imported = parseLootImport('name,category,rarity,minLevel,weight,unique,itemWeight\n"Mist, Fruit",devil-fruit,uncommon,3,12,true,0.5').entries;
  const [entry] = mergeLootEntries([], JSON.parse(JSON.stringify(imported)));
  assert.equal(entry.name, "Mist, Fruit"); assert.equal(entry.weight,12); assert.equal(entry.minLevel,3); assert.equal(entry.data.weight,.5);
  assert.equal(entry.unique,true);
  const [library] = mergeLootEntries([{id:"sword",name:"Sword",itemType:"weapon",rarity:"rare",weight:3,charges:{maximum:4,current:2},effects:[{name:"Flash",description:"Light"}],tags:["loot-unique"]}]);
  const item = createLootInventoryItem(library,"roll123",100);
  assert.equal(item.sourceLibraryItemId,"sword");assert.equal(item.weight,3);assert.equal(item.charges.current,2);
  assert.equal(item.effects[0].name,"Flash");assert.equal(item.equipped,false);assert.equal(item.attuned,false);
  assert.equal(item.id,"loot-roll123");assert.equal(item.sourceLootRollId,"roll123");
});
test("DM-only sidebar placement", () => {
  const has = role => visibleSidebarSections({role,roomOpen:true}).flatMap(s=>s.items).some(item=>item.target==="lootWheel");
  assert.equal(has("dm"),true);assert.equal(has("player"),false);
  assert.equal(visibleSidebarSections({role:"dm",roomOpen:false}).flatMap(s=>s.items).some(i=>i.target==="lootWheel"),false);
});
function fixture() {
  const docs=new Map([
    ["rooms/ABC",{dmUid:"dm"}],
    ["users/dm/rooms/ABC",{roomName:"Pirates",role:"dm"}],
    ["rooms/ABC/characters/a",{ownerUid:"player",roomCode:"ABC",revision:8,equipment:{gold:7,items:[{id:"old",name:"Rope"}]},builder:{other:"preserve"},identity:{name:"Anne"}}],
    ["rooms/ABC/characters/b",{ownerUid:"player2",roomCode:"ABC",revision:1,equipment:{items:[]}}]
  ]);
  const clone=x=>structuredClone(x);
  const snap=path=>({exists:()=>docs.has(path),data:()=>clone(docs.get(path))});
  let scope={roomCode:"ABC",userId:"dm",isDm:true},counter=0;
  let chain=Promise.resolve();
  const make=()=>createLootWheelPersistence({db:{},doc:(_,...p)=>p.join("/"),getDoc:async p=>snap(p),
    runTransaction:(_,fn)=>{
      const run=chain.then(async()=>{
        const staged=[];
        const value=await fn({get:async p=>snap(p),set:(p,value)=>staged.push([p,value]),update:(p,value)=>staged.push([p,value])});
        for(const [p,v] of staged)docs.set(p,{...docs.get(p),...clone(v)});
        return value;
      });chain=run.catch(()=>{});return run;
    },serverTimestamp:()=>123,getScope:()=>scope,now:()=>100,idFactory:()=>"test-"+(++counter),random:()=>.1});
  return {docs,make,changeScope:s=>{scope=s;}};
}
test("one pending roll, atomic award, replay safe, inventory and private state persisted across instances", async () => {
  const f=fixture(), service=f.make(), other=f.make();
  const fruit=entries.find(e=>e.name==="Mist Fruit");
  const {receipt}=await service.roll({entries:[fruit],config:{level:1}});
  assert.equal((await other.load()).pending.id,receipt.id);
  await assert.rejects(other.roll({entries:[fruit],config:{level:1}}),/pending/);
  await Promise.all([service.award({rollId:receipt.id,characterId:"a"}),other.award({rollId:receipt.id,characterId:"a"})]);
  const a=f.docs.get("rooms/ABC/characters/a"), b=f.docs.get("rooms/ABC/characters/b");
  assert.equal(a.revision,9);assert.equal(a.equipment.gold,7);assert.equal(a.equipment.items.length,2);assert.equal(a.equipment.items[1].ownerCharacterId,"a");
  assert.equal(a.ownerUid,"player"); assert.equal(a.builder.other,"preserve");assert.equal(b.equipment.items.length,0);
  const state=await other.load();assert.equal(state.pending,null);assert.equal(state.history.length,1);assert.deepEqual(state.uniqueClaims,[fruit.key]);
  assert.equal(f.docs.get("users/dm/rooms/ABC").roomName,"Pirates");
  await assert.rejects(service.roll({entries:[fruit],config:{level:1}}),/eligible/);
  await assert.rejects(other.award({rollId:receipt.id,characterId:"b"}),/another character/);
});
test("backstory pull is locked to its saved character and survives discard; unique item may still drop",async()=>{
  const f=fixture(),service=f.make(),other=f.make();
  const fruit=entries.find(e=>e.name==="Mist Fruit");
  const {receipt}=await service.roll({entries:[fruit],config:{mode:"origin"},characterId:"a"});
  await assert.rejects(other.award({rollId:receipt.id,characterId:"b"}),/original character/);
  await service.discard({rollId:receipt.id});
  await assert.rejects(other.roll({entries:[fruit],config:{mode:"origin"},characterId:"a"}),/already used/);
  const {receipt:next}=await other.roll({entries:[fruit],config:{mode:"origin"},characterId:"b"});
  await other.award({rollId:next.id,characterId:"b"});
  assert.deepEqual((await service.load()).originClaims,["a","b"]);
});
test("non-DM and mismatched room owner cannot roll or load",async()=>{
  const f=fixture(),service=f.make();
  f.changeScope({roomCode:"ABC",userId:"player",isDm:false});
  await assert.rejects(service.load(),/Only the room DM/);
  f.changeScope({roomCode:"ABC",userId:"player",isDm:true});
  await assert.rejects(service.roll({entries,config:{level:1}}),/no longer its DM/);
});

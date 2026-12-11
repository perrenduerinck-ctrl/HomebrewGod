const plain=value=>Boolean(value&&typeof value==='object'&&[Object.prototype,null].includes(Object.getPrototypeOf(value)));

// Snapshot maps and arrays are mutable working data. Firestore timestamps,
// references, bytes and geographic points are opaque SDK values; retain them
// instead of flattening their prototypes with structuredClone or JSON copying.
export function cloneFirestoreData(value){
  if(Array.isArray(value))return value.map(cloneFirestoreData);
  if(value instanceof Date)return new Date(value.getTime());
  if(!plain(value))return value;
  const result=Object.fromEntries(Object.entries(value).map(([key,child])=>[key,cloneFirestoreData(child)]));
  if(Object.getPrototypeOf(value)===null)Object.setPrototypeOf(result,null);
  return result;
}

function sameData(before,after){
  if(before===after)return true;
  if(before instanceof Date&&after instanceof Date)return before.getTime()===after.getTime();
  if(Array.isArray(before)||Array.isArray(after))return Array.isArray(before)&&Array.isArray(after)&&before.length===after.length&&before.every((value,index)=>sameData(value,after[index]));
  // Also recognize a legacy structuredClone projection of an SDK value. This
  // preserves an unchanged original field when an older mutator returns it.
  if(!before||!after||typeof before!=='object'||typeof after!=='object'||!plain(before)&&!plain(after))return false;
  const keys=Object.keys(before);
  return keys.length===Object.keys(after).length&&keys.every(key=>Object.hasOwn(after,key)&&sameData(before[key],after[key]));
}

export function retainFirestoreData(before,after){
  if(sameData(before,after))return before;
  if(Array.isArray(before)&&Array.isArray(after))return after.map((value,index)=>{
    const previous=value&&typeof value==='object'&&typeof value.id==='string'?before.find(row=>row?.id===value.id):before[index];
    return retainFirestoreData(previous,value);
  });
  if(plain(before)&&plain(after))return Object.fromEntries(Object.entries(after).map(([key,value])=>[key,retainFirestoreData(before[key],value)]));
  return after;
}

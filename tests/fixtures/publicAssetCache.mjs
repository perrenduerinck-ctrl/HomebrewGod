// Test-only, per-worker cache of successful public static downloads. Each test
// still gets its own browser context, document, storage and application state.
export function createPublicAssetCache(baseUrl,{maxEntries=4096,maxBytes=64*1024*1024}={}){
 const base=new URL(baseUrl),prefix=base.pathname.endsWith('/')?base.pathname:base.pathname+'/',entries=new Map(),pending=new Map();let bytes=0,hits=0,downloads=0;
 const eligible=request=>{const url=new URL(request.url());return request.method()==='GET'&&url.origin===base.origin&&url.pathname.startsWith(prefix)&&/\.(?:js|mjs|css|json)$/.test(url.pathname);};
 async function handle(route){
  const request=route.request();if(!eligible(request))return route.continue();const key=request.url();let entry=entries.get(key);
  if(entry){hits++;return route.fulfill(entry);}
  if(!pending.has(key))pending.set(key,(async()=>{
   downloads++;const response=await route.fetch(),body=await response.body(),headers={...response.headers()};delete headers['content-encoding'];delete headers['content-length'];
   const result={status:response.status(),headers,body};
   if(response.status()===200&&!/no-store/i.test(headers['cache-control']||'')&&entries.size<maxEntries&&bytes+body.length<=maxBytes){entries.set(key,result);bytes+=body.length;}
   return result;
  })());
  try{entry=await pending.get(key);return await route.fulfill(entry);}finally{pending.delete(key);}
 }
 return{attach:context=>context.route('**/*',handle),stats:()=>({entries:entries.size,bytes,hits,downloads})};
}
